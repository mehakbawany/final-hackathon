import { useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, CalendarClock, CircleDollarSign, Plus, Sparkles, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useEnter, useLiveBooking } from '../../hooks/useGsap.js';
import { Button, Card, CountUp, Empty, PageHeader, Skeleton, StatusPill, Stat, ServiceIcon, Jaali } from '../../components/ui/index.jsx';
import Tracker from '../../components/ui/Tracker.jsx';
import { CATEGORIES, CAT_COLOR, fmtDateTime, pkr } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

const bg = { marigold: 'bg-marigold', rose: 'bg-rose', sky: 'bg-sky', peacock: 'bg-peacock' };

export default function CustomerOverview() {
  const user = useSelector((s) => s.auth.user);
  const root = useRef(null);
  const { data, loading, reload } = useFetch('/bookings', { limit: 30 });
  useEnter(root, [loading]);
  useLiveBooking(useCallback(() => reload(true), [reload]));

  const items = data?.items || [];
  const active = items.filter((b) => ['Requested', 'Accepted', 'On the way', 'In Progress'].includes(b.status));
  const live = active.find((b) => b.status === 'On the way') || active.find((b) => b.status === 'In Progress') || active[0];
  const unpaid = items.filter((b) => b.paymentStatus === 'unpaid' && !['Cancelled', 'Rejected'].includes(b.status));

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Customer')} title={t('Salaam, {name} 👋', { name: user.name.split(' ')[0] })} sub={t('Here\'s what\'s happening with your bookings.')} actions={<Button to="/providers"><Plus className="h-4 w-4" /> {t('New booking')}</Button>} />
      <div data-enter className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label={t('Wallet')} icon={Wallet} color="bg-marigold" value={<CountUp to={user.walletBalance || 0} prefix="Rs " />} sub={<Link to="/app/wallet" className="font-bold underline">{t('Top up')}</Link>} />
          <Stat label={t('Active bookings')} icon={CalendarClock} color="bg-sky" value={active.length} sub={t('in progress right now')} />
          <Stat label={t('Awaiting payment')} icon={CircleDollarSign} color="bg-rose" value={unpaid.length} sub={unpaid.length ? t('pay to confirm') : t('all settled')} />
          <Stat label={t('Total bookings')} icon={Sparkles} color="bg-peacock" value={data?.total ?? '—'} sub={t('all time')} />
        </div>

        {loading ? <Skeleton className="h-60" /> : live ? (
          <Card className="relative overflow-hidden p-5 sm:p-7">
            <Jaali className="text-ink/[0.05]" id="j-live-c" />
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div><span className="sticker">{t('Live now')}</span><h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t(live.serviceName)}</h2><p className="text-sm text-muted">{live.provider?.user?.name} · {fmtDateTime(live.scheduledFor)}</p></div>
              <div className="text-end"><div className="tag-mono">{live.trackingNo}</div><StatusPill status={live.status} className="mt-1" /></div>
            </div>
            <div className="relative"><Tracker status={live.status} /></div>
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-2xl font-extrabold">{pkr(live.price)}</span>
              <div className="flex gap-2">{live.paymentStatus === 'unpaid' && <Button to={`/app/bookings/${live._id}`} variant="ink">{t('Pay now')}</Button>}<Button to={`/app/bookings/${live._id}`} variant="outline">{t('Open')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Button></div>
            </div>
          </Card>
        ) : <Empty title={t('No active bookings')} hint={t('Find a verified provider and book your first slot.')} action={<Button to="/providers">{t('Browse providers')}</Button>} />}

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t('Recent bookings')}</h2><Link to="/app/bookings" className="text-sm font-bold underline">{t('View all')}</Link></div>
            <ul className="divide-y-2 divide-dashed divide-edge/20">
              {items.slice(0, 5).map((b) => (
                <li key={b._id}><Link to={`/app/bookings/${b._id}`} className="flex items-center justify-between gap-3 rounded-lg py-3 hover:bg-soft sm:px-2">
                  <div className="min-w-0"><div className="truncate font-bold">{t(b.serviceName)}</div><div className="tag-mono text-muted">{b.trackingNo}</div></div>
                  <div className="flex items-center gap-3"><span className="hidden font-mono text-sm font-bold sm:block">{pkr(b.price)}</span><StatusPill status={b.status} /></div>
                </Link></li>
              ))}
              {!items.length && !loading && <li className="py-6 text-center text-sm text-muted">{t('No bookings yet.')}</li>}
            </ul>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-xl font-extrabold">{t('Book again')}</h2>
            <div className="grid grid-cols-2 gap-3">
              {CATEGORIES.map((c) => <Link key={c} to={`/services?category=${encodeURIComponent(c)}`} className={`card-flat flex flex-col gap-2 p-3 text-[#17130F] transition hover:-translate-y-0.5 hover:shadow-hard-sm ${bg[CAT_COLOR[c]]}`}><ServiceIcon name={{ 'Home Services': 'hammer', Health: 'stethoscope', 'Bills & Top-ups': 'lightbulb', Education: 'book-open' }[c]} /><span className="text-sm font-extrabold leading-tight">{c}</span></Link>)}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
