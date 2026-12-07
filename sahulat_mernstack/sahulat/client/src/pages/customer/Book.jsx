import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, CalendarDays, Check, MapPin, ReceiptText } from 'lucide-react';
import api, { errMsg } from '../../lib/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { Avatar, Button, Card, Empty, ErrorBox, Field, Input, Select, Skeleton, Stars, Textarea, VerifiedBadge, cx } from '../../components/ui/index.jsx';
import { AREAS, dayLabel, pkr, slotLabel } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

const STEPS = ['When', 'Where', 'Confirm'];

export default function Book() {
  const { providerId } = useParams();
  const nav = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const root = useRef(null);
  const [step, setStep] = useState(0);
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch(`/providers/${providerId}`);
  const { data: av, reload: reloadAv } = useFetch('/availability', { provider: providerId });
  const { register, handleSubmit, getValues, trigger, formState: { errors } } = useForm({ defaultValues: { area: user?.area || '', address: '', notes: '' } });
  useEnter(root, [step, data?.provider?._id]);

  const days = useMemo(() => {
    const m = {};
    (av?.items || []).forEach((s) => (m[s.date] ||= []).push(s));
    return Object.entries(m);
  }, [av]);
  const slots = days.find(([d]) => d === date)?.[1] || [];

  if (loading) return <div className="container-x py-10"><Skeleton className="h-96" /></div>;
  if (error) return <div className="container-x py-10"><ErrorBox message={error} onRetry={reload} /></div>;
  const p = data.provider;
  if (p.status !== 'verified') return <div className="container-x py-10"><Empty title={t('This provider is not bookable')} hint={t('Only verified providers can be booked.')} action={<Button to="/providers">{t('Browse providers')}</Button>} /></div>;

  const next = async () => {
    if (step === 0) {
      if (!date || !slot) return toast.error(t('Pick a day and a time slot'), { className: 'toast-card' });
      setStep(1);
    } else if (step === 1) {
      if (await trigger(['area', 'address'])) setStep(2);
    }
  };

  const submit = handleSubmit(async (v) => {
    setBusy(true);
    try {
      const { data: res } = await api.post('/bookings', { providerId, date, slot, area: v.area, address: v.address, notes: v.notes, channel: 'Web' });
      toast.success(t('Booked! Tracking number {no}', { no: res.booking.trackingNo }), { className: 'toast-card', icon: '🎉' });
      nav(`/app/bookings/${res.booking._id}`, { replace: true });
    } catch (e) {
      toast.error(errMsg(e), { className: 'toast-card' });
      if (e.response?.status === 409) { setSlot(''); setStep(0); reloadAv(); }
    } finally { setBusy(false); }
  });

  const v = getValues();
  return (
    <div ref={root} className="container-x min-w-0 w-full max-w-full py-8">
      <Link to={`/providers/${providerId}`} className="mb-4 inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('Back to profile')}</Link>
      <div className="grid min-w-0 w-full max-w-full gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div data-enter className="min-w-0 space-y-5">
          <div><h1 className="text-4xl font-extrabold">{t('Book')} {p.service?.name}</h1>
            <ol className="mt-4 flex items-center gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-1 items-center gap-2">
                  <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-edge font-mono text-sm font-bold transition', i < step ? 'bg-peacock text-white' : i === step ? 'bg-marigold text-[#17130F] shadow-hard-sm' : 'bg-surface text-muted')}>{i < step ? <Check className="h-4 w-4" /> : i + 1}</span>
                  <span className={cx('hidden text-sm font-bold sm:block', i === step ? 'text-ink' : 'text-muted')}>{s}</span>
                  {i < STEPS.length - 1 && <span className="h-0.5 flex-1 bg-edge/20" />}
                </li>
              ))}
            </ol>
          </div>

          {step === 0 && (
            <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
              <h2 className="mb-1 flex items-center gap-2 text-xl font-extrabold"><CalendarDays className="h-5 w-5" /> {t('Choose a day')}</h2>
              <p className="mb-4 text-xs text-muted">{t('Only real open slots are shown. Karachi time.')}</p>
              {days.length ? (
                <>
                  <div className="no-scrollbar -mx-1 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto px-1 pb-2">
                    {days.map(([d, ss]) => {
                      const open = ss.filter((s) => !s.booked).length;
                      return (
                        <button key={d} onClick={() => { setDate(d); setSlot(''); }} disabled={!open} className={cx('card-flat min-w-[92px] shrink-0 px-3 py-2.5 text-center transition disabled:opacity-40', date === d ? 'bg-ink text-bg shadow-hard-sm' : 'hover:-translate-y-0.5')}>
                          <div className="text-[10px] font-extrabold uppercase opacity-70">{dayLabel(d).split(' ')[0]}</div>
                          <div className="font-display text-lg font-extrabold">{dayLabel(d).split(' ').slice(1).join(' ')}</div>
                          <div className="text-[10px] font-bold opacity-70">{open} {t('open')}</div>
                        </button>
                      );
                    })}
                  </div>
                  {date && (
                    <div className="mt-5">
                      <div className="label">{t('Pick a time')}</div>
                      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
                        {slots.map((s) => (
                          <button key={s.slot} disabled={s.booked} onClick={() => setSlot(s.slot)} className={cx('w-full min-w-0 rounded-xl border-2 border-edge px-3 py-3 text-center font-mono text-sm font-bold transition', s.booked ? 'cursor-not-allowed bg-soft line-through opacity-40' : slot === s.slot ? 'bg-marigold text-[#17130F] shadow-hard-sm' : 'bg-surface hover:-translate-y-0.5 hover:shadow-hard-sm')}>{slotLabel(s.slot)}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : <Empty title={t('No open slots')} hint={t('This provider has no available slots right now. Try another provider.')} action={<Button to={`/providers?service=${p.service?.slug}`} variant="outline">{t('See similar providers')}</Button>} />}
            </Card>
          )}

          {step === 1 && (
            <Card className="min-w-0 w-full max-w-full space-y-4 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-xl font-extrabold"><MapPin className="h-5 w-5" /> {t('Where should they come?')}</h2>
              <Field label={t('Area')} error={t(errors.area?.message)}><Select invalid={!!errors.area} {...register('area', { required: 'Choose your area' })}><option value="">{t('Select area')}</option>{AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}</Select></Field>
              <Field label={t('Full address')} error={t(errors.address?.message)}><Input placeholder={t('House / flat, street, landmark')} invalid={!!errors.address} {...register('address', { required: 'Enter your address', minLength: { value: 5, message: 'Please be more specific' } })} /></Field>
              <Field label={t('Notes for the provider (optional)')} hint={t('Gate code, floor, anything helpful')}><Textarea maxLength={500} {...register('notes')} /></Field>
            </Card>
          )}

          {step === 2 && (
            <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold"><ReceiptText className="h-5 w-5" /> {t('Review & confirm')}</h2>
              <dl className="divide-y-2 divide-dashed divide-edge/25 text-sm">
                {[['Service', p.service?.name], ['Provider', p.user.name], ['When', `${dayLabel(date)} · ${slotLabel(slot)}`], ['Where', `${v.address}, ${v.area}`], ['Notes', v.notes || '—']].map(([k, val]) => (
                  <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-end font-bold">{val}</dd></div>
                ))}
                <div className="flex items-end justify-between py-3"><dt className="font-bold">{t('Quoted price')}</dt><dd className="font-display text-3xl font-extrabold">{pkr(p.price)}</dd></div>
              </dl>
              <p className="rounded-xl border-2 border-edge bg-soft p-3 text-xs text-muted">{t('Your provider confirms the final quote before starting. Free cancellation up to 2 hours before the slot. You pay from your Sahulat Wallet after booking.')}</p>
            </Card>
          )}

          <div className="flex justify-between gap-3">
            <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('Back')}</Button>
            {step < 2 ? <Button onClick={next}>{t('Continue')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Button> : <Button onClick={submit} loading={busy} size="lg">{t('Confirm booking')}</Button>}
          </div>
        </div>

        <aside data-enter className="min-w-0"><div className="lg:sticky lg:top-28">
          <Card className="p-5">
            <div className="flex items-center gap-3"><Avatar name={p.user.name} src={p.user.avatarUrl} size={56} /><div className="min-w-0"><div className="truncate font-display text-xl font-extrabold">{p.user.name}</div><Stars value={p.ratingAvg} count={p.ratingCount} size={14} /></div></div>
            <div className="mt-3"><VerifiedBadge /></div>
            <div className="mt-4 flex items-end justify-between border-t-2 border-dashed border-edge/30 pt-4"><span className="text-sm text-muted">{t('Quoted price')}</span><span className="font-display text-3xl font-extrabold">{pkr(p.price)}</span></div>
            {date && slot && <div className="mt-3 rounded-xl border-2 border-edge bg-marigold/40 p-3 text-sm font-bold">{dayLabel(date)} · {slotLabel(slot)}</div>}
          </Card>
        </div></aside>
      </div>
    </div>
  );
}
