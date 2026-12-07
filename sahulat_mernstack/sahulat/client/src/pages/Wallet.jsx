import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import api, { errMsg } from '../lib/api.js';
import useFetch from '../hooks/useFetch.js';
import { useEnter } from '../hooks/useGsap.js';
import { fetchMe } from '../store/authSlice.js';
import { Button, Card, CountUp, Empty, Input, Jaali, PageHeader, Pagination, Skeleton, cx } from '../components/ui/index.jsx';
import { fmtDateTime, pkr, uuid } from '../lib/format.js';
import { t } from '../lib/i18n.js';

const REASON = { topup: 'Top-up', welcome: 'Welcome bonus', payment: 'Payment', refund: 'Refund', payout: 'Job payout' };

export default function WalletPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const root = useRef(null);
  const [page, setPage] = useState(1);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(uuid());
  const { data, loading, reload } = useFetch('/wallet', { page, limit: 10 });
  useEnter(root, [loading]);
  const isCustomer = user.role === 'customer';

  const topup = async (amt) => {
    const n = Number(amt);
    if (!n || n < 100) return toast.error(t('Minimum top-up is Rs 100'), { className: 'toast-card' });
    setBusy(true);
    try {
      await api.post('/wallet/topup', { amount: n }, { headers: { 'Idempotency-Key': key.current } });
      key.current = uuid();
      toast.success(t('{amount} added to your wallet', { amount: pkr(n) }), { className: 'toast-card' });
      setAmount(''); dispatch(fetchMe()); reload(true);
    } catch (e) { if (e.response) key.current = uuid(); toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(false); }
  };

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Simulated')} title={isCustomer ? t('Sahulat Wallet') : t('Earnings wallet')} sub={isCustomer ? t('Pay for bookings in one tap.') : t('Payouts from completed, paid jobs (90% after 10% commission).')} />
      <div data-enter className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card className="relative overflow-hidden bg-ink p-7 text-bg">
            <Jaali className="text-bg/10" id="j-wal" />
            <div className="relative flex justify-between"><span className="sticker">{t('Balance')}</span><span className="font-mono text-xs text-bg/60">{t('PKR')}</span></div>
            <div className="relative mt-8 font-display text-5xl font-extrabold sm:text-7xl"><CountUp to={user.walletBalance || 0} prefix="Rs " /></div>
            <div className="relative mt-8 flex items-center justify-between text-xs text-bg/60"><span className="font-mono tracking-widest">•••• {user._id.slice(-4).toUpperCase()}</span><span>{user.name}</span></div>
          </Card>
          {isCustomer && (
            <Card className="p-6">
              <h2 className="text-xl font-extrabold">{t('Add money')}</h2>
              <p className="mb-3 text-xs text-muted">{t('Demo top-up — no real money moves.')}</p>
              <div className="mb-3 grid grid-cols-4 gap-2">{[500, 1000, 2500, 5000].map((a) => <button key={a} onClick={() => setAmount(String(a))} className={cx('chip justify-center', Number(amount) === a && 'chip-on')}>{a.toLocaleString()}</button>)}</div>
              <div className="flex gap-2"><Input type="number" inputMode="numeric" min={100} max={100000} placeholder={t('Custom amount')} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label={t('Amount')} /><Button loading={busy} onClick={() => topup(amount)}><Plus className="h-4 w-4" /> {t('Add')}</Button></div>
            </Card>
          )}
        </div>

        <Card className="p-5">
          <h2 className="mb-3 text-xl font-extrabold">{t('Transactions')}</h2>
          {loading ? <Skeleton className="h-40" /> : data?.items?.length ? (
            <ul className="divide-y-2 divide-dashed divide-edge/20">
              {data.items.map((tx) => (
                <li key={tx._id} className="flex items-center gap-3 py-3">
                  <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-edge text-[#17130F]', tx.type === 'credit' ? 'bg-peacock/60' : 'bg-rose/60')}>{tx.type === 'credit' ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}</span>
                  <div className="min-w-0 flex-1"><div className="truncate font-bold">{t(REASON[tx.reason])}{tx.booking?.trackingNo ? ` · ${tx.booking.trackingNo}` : ''}</div><div className="truncate text-xs text-muted">{t(tx.note)} · {fmtDateTime(tx.createdAt)}</div></div>
                  <div className="text-end"><div className={cx('font-mono font-extrabold', tx.type === 'credit' ? 'text-peacock' : 'text-chili')}>{tx.type === 'credit' ? '+' : '−'}{pkr(tx.amount)}</div><div className="text-[10px] text-muted">{t('Bal')} {pkr(tx.balanceAfter)}</div></div>
                </li>
              ))}
            </ul>
          ) : <Empty title={t('No transactions yet')} />}
          <Pagination page={data?.page || 1} pages={data?.pages} onChange={setPage} />
        </Card>
      </div>
    </div>
  );
}
