import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CalendarClock, Check, Copy, MapPin, Phone, ReceiptText, ShieldAlert, Star, Wallet, X, XCircle, Zap } from 'lucide-react';
import api, { errMsg } from '../lib/api.js';
import useFetch from '../hooks/useFetch.js';
import { useEnter, useLiveBooking } from '../hooks/useGsap.js';
import { fetchMe } from '../store/authSlice.js';
import { Avatar, Button, Card, ErrorBox, Modal, Skeleton, StarInput, StatusPill, Textarea, VerifiedBadge, ServiceIcon, cx } from '../components/ui/index.jsx';
import Tracker from '../components/ui/Tracker.jsx';
import { fmtDateTime, pkr, slotLabel, uuid } from '../lib/format.js';
import { t } from '../lib/i18n.js';

// What the PROVIDER can do from each state (server enforces the same rules)
const PROVIDER_ACTIONS = {
  Requested: [{ to: 'Accepted', label: 'Accept job', icon: Check, variant: 'primary' }, { to: 'Rejected', label: 'Reject', icon: XCircle, variant: 'danger', confirm: true }],
  Accepted: [{ to: 'On the way', label: "I'm on my way", icon: Zap, variant: 'primary' }, { to: 'Cancelled', label: 'Cancel', icon: XCircle, variant: 'outline', confirm: true }],
  'On the way': [{ to: 'In Progress', label: 'Start the job', icon: Zap, variant: 'primary' }, { to: 'Cancelled', label: 'Cancel', icon: XCircle, variant: 'outline', confirm: true }],
  'In Progress': [{ to: 'Completed', label: 'Mark completed', icon: Check, variant: 'primary' }],
};

export default function BookingDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const root = useRef(null);
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState('');
  const [cancelOpen, setCancelOpen] = useState(null);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const payKey = useRef(uuid()); // one key per payment *intent*; reused on retry, renewed after a final result
  const { data, loading, error, reload } = useFetch(`/bookings/${id}`);
  useEnter(root, [data?.booking?._id]);

  const refresh = useCallback(() => reload(true), [reload]);
  useLiveBooking(useCallback((d) => { if (d._id === id) { refresh(); setFlash(true); setTimeout(() => setFlash(false), 1500); } }, [id, refresh]));

  if (loading) return <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-72" /></div>;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { booking: b, history, payment } = data;
  const isCustomer = user.role === 'customer' && b.customer._id === user._id;
  const isProvider = user.role === 'provider';
  const isAdmin = user.role === 'admin';
  const final = ['Completed', 'Rejected', 'Cancelled'].includes(b.status);
  const publicUrl = `${window.location.origin}/track/${b.publicToken}`;
  const walletOk = (user.walletBalance || 0) >= b.price;

  const change = async (status, noteText) => {
    setBusy(status);
    try {
      const { data: r } = await api.patch(`/bookings/${id}/status`, { status, note: noteText || undefined });
      toast.success(r.refund && ['Cancelled', 'Rejected'].includes(status) ? t(status === 'Rejected' ? 'Rejected · {amount} refunded' : 'Cancelled · {amount} refunded', { amount: pkr(r.refund) }) : t('Marked as {status}', { status: t(status) }), { className: 'toast-card' });
      setCancelOpen(null); setNote('');
      reload(true);
      if (r.refund) dispatch(fetchMe());
    } catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); reload(true); } finally { setBusy(''); }
  };

  const pay = async () => {
    setBusy('pay');
    try {
      const { data: r } = await api.post(`/bookings/${id}/pay`, {}, { headers: { 'Idempotency-Key': payKey.current } });
      toast.success(r.replayed ? 'Already paid — no extra charge made' : 'Payment successful', { className: 'toast-card', icon: '✅' });
      payKey.current = uuid();
      dispatch(fetchMe());
      reload(true);
    } catch (e) {
      // Network error → keep the SAME key so a retry can never double-charge. Definitive server answers → new key.
      if (e.response) payKey.current = uuid();
      toast.error(errMsg(e), { className: 'toast-card' });
    } finally { setBusy(''); }
  };

  const review = async () => {
    if (!rating) return toast.error(t('Choose a star rating'), { className: 'toast-card' });
    setBusy('review');
    try { await api.post('/reviews', { bookingId: id, rating, comment }); toast.success(t('Thanks for your review!'), { className: 'toast-card' }); reload(true); }
    catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(''); }
  };

  const copy = async () => { try { await navigator.clipboard.writeText(publicUrl); toast.success(t('Tracking link copied'), { className: 'toast-card' }); } catch { toast.error(t('Copy failed'), { className: 'toast-card' }); } };
  const other = isProvider ? { label: t('Customer'), name: b.customer.name, avatar: b.customer.avatarUrl, phone: b.customer.phone } : { label: t('Provider'), name: b.provider.user.name, avatar: b.provider.user.avatarUrl, phone: b.provider.user.phone };

  return (
    <div ref={root}>
      <Link to={isProvider ? '/app/jobs' : isAdmin ? '/admin/bookings' : '/app/bookings'} className="mb-4 inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('Back')}</Link>
      <div data-enter className="space-y-6">
        <Card className={cx('relative overflow-hidden', flash && 'animate-flash')}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-edge bg-marigold px-5 py-4 text-[#17130F] sm:px-7">
            <div><div className="text-[11px] font-extrabold uppercase tracking-widest">{t('Tracking number')}</div><div className="tag-mono text-2xl sm:text-3xl">{b.trackingNo}</div></div>
            <div className="flex items-center gap-2"><StatusPill status={b.status} className="bg-surface" /><span className={cx('rounded-full border-2 border-edge px-2.5 py-0.5 text-[11px] font-extrabold uppercase', b.paymentStatus === 'paid' ? 'bg-peacock text-white' : b.paymentStatus === 'refunded' ? 'bg-sky text-[#17130F]' : 'bg-surface')}>{t(b.paymentStatus)}</span></div>
          </div>
          <div className="px-4 sm:px-8"><Tracker status={b.status} /></div>
          {['Cancelled', 'Rejected'].includes(b.status) && <div className="mx-5 mb-5 flex items-center gap-2 rounded-xl border-2 border-edge bg-chili/15 p-3 text-sm font-bold sm:mx-7"><XCircle className="h-5 w-5 text-chili" /> {b.status === 'Rejected' ? t('The provider rejected this booking.') : <>{t('Cancelled')}{b.cancelledBy ? ` ${t('by')} ${t(b.cancelledBy)}` : ''}{b.noShow ? t(' (no-show)') : ''}.</>}</div>}
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-edge bg-marigold text-[#17130F] shadow-hard-sm"><ServiceIcon name={b.service?.icon} /></span><div><h1 className="text-2xl font-extrabold sm:text-3xl">{t(b.serviceName)}</h1><p className="text-sm text-muted">{t(b.category)}</p></div></div>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="flex gap-3"><CalendarClock className="mt-0.5 h-5 w-5 shrink-0" /><div><dt className="label !mb-0">{t('Scheduled')}</dt><dd className="font-bold">{fmtDateTime(b.scheduledFor)}{b.slot ? ` (${slotLabel(b.slot)})` : ''}</dd></div></div>
                <div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0" /><div><dt className="label !mb-0">{t('Address')}</dt><dd className="font-bold">{b.address || '—'}<div className="font-medium text-muted">{t(b.area)}</div></dd></div></div>
                <div className="flex gap-3"><Wallet className="mt-0.5 h-5 w-5 shrink-0" /><div><dt className="label !mb-0">{t('Price')}</dt><dd className="font-display text-2xl font-extrabold">{pkr(b.price)}</dd></div></div>
                <div className="flex gap-3"><ReceiptText className="mt-0.5 h-5 w-5 shrink-0" /><div><dt className="label !mb-0">{t('Notes')}</dt><dd className="font-medium">{b.notes || '—'}</dd></div></div>
              </dl>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-edge bg-soft p-3">
                <div className="flex items-center gap-3"><Avatar name={other.name} src={other.avatar} size={44} /><div><div className="text-[10px] font-extrabold uppercase text-muted">{other.label}</div><div className="flex items-center gap-2 font-bold">{other.name}{!isProvider && b.provider.status === 'verified' && <VerifiedBadge />}</div></div></div>
                <div className="flex gap-2">{other.phone && !isAdmin && <Button href={`tel:${other.phone}`} size="sm" variant="outline"><Phone className="h-4 w-4" /> {t('Call')}</Button>}{!isProvider && <Button to={`/providers/${b.provider._id}`} size="sm" variant="outline">{t('Profile')}</Button>}</div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="mb-1 text-xl font-extrabold">{t('Status history')}</h2>
              <p className="mb-4 flex items-center gap-1.5 text-xs text-muted"><ShieldAlert className="h-3.5 w-3.5" /> {t('Saved permanently. History entries can never be edited or deleted.')}</p>
              <ol className="relative space-y-4 border-s-2 border-dashed border-edge/40 ps-6">
                {history.map((h, i) => (
                  <li key={h._id} className="relative">
                    <span className={cx('absolute -start-[1.95rem] top-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-edge', ['Cancelled', 'Rejected'].includes(h.status) ? 'bg-chili' : i === history.length - 1 ? 'bg-marigold' : 'bg-peacock')}>{['Cancelled', 'Rejected'].includes(h.status) ? <X className="h-3 w-3 text-white" strokeWidth={3} /> : <Check className="h-3 w-3 text-[#17130F]" strokeWidth={3} />}</span>
                    <div className="flex flex-wrap items-center gap-x-3"><b>{t(h.status)}</b><span className="text-xs text-muted">{fmtDateTime(h.at)}</span><span className="chip !py-0 !text-[10px] uppercase">{t(h.byRole)}</span></div>
                    {h.note && <p className="text-sm text-muted">{h.note}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <aside className="space-y-6">
            {/* CUSTOMER actions */}
            {isCustomer && b.paymentStatus === 'unpaid' && !['Cancelled', 'Rejected'].includes(b.status) && (
              <Card className="bg-marigold/25 p-5">
                <h2 className="text-xl font-extrabold">{t('Pay from wallet')}</h2>
                <div className="mt-3 space-y-1 text-sm"><div className="flex justify-between"><span className="text-muted">{t('Amount')}</span><b className="font-mono">{pkr(b.price)}</b></div><div className="flex justify-between"><span className="text-muted">{t('Wallet balance')}</span><b className={cx('font-mono', !walletOk && 'text-chili')}>{pkr(user.walletBalance)}</b></div></div>
                {walletOk ? <Button onClick={pay} loading={busy === 'pay'} className="mt-4 w-full" size="lg"><Wallet className="h-4 w-4" /> {t('Pay')} {pkr(b.price)}</Button> : <Button to="/app/wallet" className="mt-4 w-full" variant="ink">{t('Top up wallet first')}</Button>}
                <p className="mt-2 text-[11px] text-muted">{t('Safe to retry — each payment has an idempotency key, so you are never charged twice.')}</p>
              </Card>
            )}
            {isCustomer && b.paymentStatus === 'paid' && <Card className="p-5"><div className="flex items-center gap-2 font-extrabold text-peacock"><Check className="h-5 w-5" /> {t('Paid')} {payment ? `· ${payment.receiptNo}` : ''}</div><Button to={`/app/bookings/${b._id}/receipt`} variant="outline" className="mt-3 w-full"><ReceiptText className="h-4 w-4" /> {t('View receipt')}</Button></Card>}
            {isCustomer && b.status === 'Completed' && !b.reviewed && (
              <Card className="p-5"><h2 className="text-xl font-extrabold">{t('How was it?')}</h2><div className="my-3"><StarInput value={rating} onChange={setRating} /></div><Textarea placeholder={t('Tell others what went well (optional)')} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} /><Button onClick={review} loading={busy === 'review'} className="mt-3 w-full"><Star className="h-4 w-4" /> {t('Submit review')}</Button></Card>
            )}
            {isCustomer && b.reviewed && <Card className="p-4 text-center text-sm font-bold">{t('⭐ Thanks — you reviewed this booking.')}</Card>}
            {isCustomer && ['Requested', 'Accepted'].includes(b.status) && <Button variant="outline" className="w-full" onClick={() => setCancelOpen('Cancelled')}><XCircle className="h-4 w-4" /> {t('Cancel booking')}</Button>}

            {/* PROVIDER actions */}
            {isProvider && !final && (
              <Card className="p-5"><h2 className="mb-3 text-xl font-extrabold">{t('Next step')}</h2><div className="space-y-2">
                {PROVIDER_ACTIONS[b.status]?.map((a) => <Button key={a.to} variant={a.variant} className="w-full" size="lg" loading={busy === a.to} onClick={() => (a.confirm ? setCancelOpen(a.to) : change(a.to))}><a.icon className="h-4 w-4" />{t(a.label)}</Button>)}
              </div><p className="mt-3 text-[11px] text-muted">{t('The customer is notified instantly.')}</p></Card>
            )}
            {isProvider && b.paymentStatus === 'paid' && <Card className="p-4 text-sm font-bold text-peacock"><Check className="mr-1 inline h-4 w-4" /> {t('Customer has paid — payout arrives when you complete the job.')}</Card>}
            {isAdmin && !final && <Button variant="danger" className="w-full" onClick={() => setCancelOpen('Cancelled')}>{t('Cancel as admin')}</Button>}

            {/* Share + QR */}
            <Card className="p-5">
              <h2 className="text-xl font-extrabold">{t('Public tracking link')}</h2>
              <p className="mb-3 text-xs text-muted">{t('Limited info only — no address, price or phone numbers.')}</p>
              <div className="flex items-center gap-4"><div className="rounded-xl border-2 border-edge bg-white p-2"><QRCodeSVG value={publicUrl} size={92} /></div><div className="min-w-0 flex-1 space-y-2"><Button size="sm" variant="outline" className="w-full" onClick={copy}><Copy className="h-4 w-4" /> {t('Copy link')}</Button><Button size="sm" variant="outline" className="w-full" to={`/track/${b.publicToken}`}>{t('Open')}</Button></div></div>
            </Card>
          </aside>
        </div>
      </div>

      <Modal open={Boolean(cancelOpen)} onClose={() => setCancelOpen(null)} title={t(cancelOpen === 'Rejected' ? 'Reject this booking?' : 'Cancel this booking?')} footer={<><Button variant="outline" onClick={() => setCancelOpen(null)}>{t('Keep it')}</Button><Button variant="danger" loading={busy === cancelOpen} onClick={() => change(cancelOpen, note)}>{t(cancelOpen === 'Rejected' ? 'Yes, reject' : 'Yes, cancel')}</Button></>}>
        <p className="text-sm text-muted">{cancelOpen === 'Rejected' ? t('Rejecting this request will notify the customer.') : isCustomer ? t('Free cancellation up to 2 hours before the slot. Home services cancelled later pay a PKR 200 fee. ') : ''}{b.paymentStatus === 'paid' ? t('Your payment will be refunded to the wallet.') : ''}</p>
        <Textarea className="mt-3" placeholder={t('Reason (optional)')} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>
    </div>
  );
}
