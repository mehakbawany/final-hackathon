import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Controller, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { BadgeCheck, CheckCircle2, FileCheck2, FileText, Hourglass, ShieldX, UploadCloud, X } from 'lucide-react';
import api, { assetUrl, errMsg } from '../../lib/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { refreshProvider } from '../../store/authSlice.js';
import { Button, Card, Field, Input, PageHeader, Select, Textarea, VerifiedBadge, cx } from '../../components/ui/index.jsx';
import { AREAS, CATEGORIES, fmtDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

const SLOTS = [{ kind: 'cnic', label: 'CNIC (front & back)', required: true }, { kind: 'certificate', label: 'Skill certificate / licence', required: false }, { kind: 'photo', label: 'Profile photo', required: false }];

function DocInput({ slot, file, onChange }) {
  const ref = useRef(null);
  return (
    <div className={cx('card-flat flex items-center gap-3 p-3', file && 'bg-peacock/15')}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-edge bg-marigold text-[#17130F]">{file ? <FileCheck2 className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}</span>
      <div className="min-w-0 flex-1"><div className="text-sm font-extrabold">{slot.label} {slot.required && <span className="text-chili">*</span>}</div><div className="truncate text-xs text-muted">{file ? file.name : t('JPG, PNG, WEBP or PDF · max 5 MB')}</div></div>
      {file && <button type="button" aria-label={t('Remove file')} onClick={() => onChange(null)} className="rounded-lg p-1.5 hover:bg-soft"><X className="h-4 w-4" /></button>}
      <Button type="button" size="sm" variant="outline" onClick={() => ref.current?.click()}>{file ? t('Replace') : t('Choose')}</Button>
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size > 5 * 1024 * 1024) toast.error(t('File is larger than 5 MB'), { className: 'toast-card' }); else if (f) onChange(f); e.target.value = ''; }} />
    </div>
  );
}

export default function Verification() {
  const dispatch = useDispatch();
  const provider = useSelector((s) => s.auth.provider);
  const root = useRef(null);
  const { data: svc } = useFetch('/services');
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, control, reset, formState: { errors } } = useForm({ defaultValues: { serviceId: '', areas: [], yearsExperience: 0, bio: '' } });
  useEnter(root, []);
  useEffect(() => { dispatch(refreshProvider()); }, [dispatch]);
  useEffect(() => { if (provider) reset({ serviceId: provider.service?._id || '', areas: provider.areas || [], yearsExperience: provider.yearsExperience || 0, bio: provider.bio || '' }); }, [provider?._id, provider?.status]); // eslint-disable-line

  const status = provider?.status || 'incomplete';
  const locked = status === 'verified';
  const steps = [['Apply', FileText], ['Under review', Hourglass], [status === 'rejected' ? 'Needs changes' : 'Verified', status === 'rejected' ? ShieldX : BadgeCheck]];
  const stepIdx = { incomplete: 0, pending: 1, rejected: 2, verified: 2 }[status];

  const submit = handleSubmit(async (v) => {
    const chosen = SLOTS.filter((s) => files[s.kind]);
    if (!chosen.length && !provider?.documents?.length) return toast.error(t('Upload at least your CNIC'), { className: 'toast-card' });
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('serviceId', v.serviceId);
      fd.append('areas', v.areas.join(','));
      fd.append('yearsExperience', v.yearsExperience);
      fd.append('bio', v.bio);
      fd.append('kinds', chosen.map((s) => s.kind).join(','));
      chosen.forEach((s) => fd.append('documents', files[s.kind]));
      await api.put('/providers/me/application', fd);
      toast.success(t('Application submitted — an admin will review it soon'), { className: 'toast-card', icon: '📨' });
      setFiles({});
      dispatch(refreshProvider());
    } catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(false); }
  });

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Provider')} title={t('Verification')} sub={t('Get the Verified badge so customers can trust and book you.')} actions={locked && <VerifiedBadge />} />
      <div data-enter className="space-y-6">
        <Card className="p-5">
          <ol className="flex items-center">
            {steps.map(([label, I], i) => (
              <li key={label} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-3"><span className={cx('grid h-11 w-11 place-items-center rounded-full border-2 border-edge', i < stepIdx || (i === stepIdx && status === 'verified') ? 'bg-peacock text-white' : i === stepIdx ? (status === 'rejected' ? 'bg-chili text-white' : 'bg-marigold text-[#17130F] shadow-hard-sm') : 'bg-surface text-muted')}><I className="h-5 w-5" /></span><span className="hidden text-sm font-extrabold sm:block">{label}</span></div>
                {i < 2 && <span className={cx('mx-3 h-0.5 flex-1', i < stepIdx ? 'bg-peacock' : 'bg-edge/20')} />}
              </li>
            ))}
          </ol>
          {status === 'rejected' && <div className="mt-4 rounded-xl border-2 border-edge bg-chili/15 p-3 text-sm"><b>{t('Reason from admin:')}</b> {provider.rejectionReason}</div>}
          {status === 'pending' && <div className="mt-4 rounded-xl border-2 border-edge bg-marigold/25 p-3 text-sm font-semibold">{t('Submitted — waiting for an admin. You can still update your details below.')}</div>}
          {status === 'verified' && <div className="mt-4 flex items-center gap-2 rounded-xl border-2 border-edge bg-peacock/15 p-3 text-sm font-semibold"><CheckCircle2 className="h-5 w-5 text-peacock" /> {t('Verified')} {provider.verifiedAt ? ` ${t('on')} ${fmtDate(provider.verifiedAt)}` : ''}{t('. Publish your')} <a className="underline" href="/app/availability">{t('availability')}</a> {t('to start receiving bookings.')}</div>}
        </Card>

        {!locked && (
          <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2" noValidate>
            <Card className="space-y-4 p-6">
              <h2 className="text-xl font-extrabold">{t('Your service')}</h2>
              <Field label={t('Service you offer')} error={t(errors.serviceId?.message)}>
                <Select invalid={!!errors.serviceId} {...register('serviceId', { required: 'Choose a service' })}><option value="">{t('Select a service')}</option>{CATEGORIES.map((c) => <optgroup key={c} label={t(c)}>{svc?.items?.filter((s) => s.category === c).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</optgroup>)}</Select>
              </Field>
              <Field label={t('Years of experience')} error={t(errors.yearsExperience?.message)}><Input type="number" min={0} max={60} invalid={!!errors.yearsExperience} {...register('yearsExperience', { valueAsNumber: true, min: { value: 0, message: '0 or more' }, max: { value: 60, message: 'Max 60' } })} /></Field>
              <Controller name="areas" control={control} rules={{ validate: (v) => v.length > 0 || 'Choose at least one area' }} render={({ field, fieldState }) => (
                <div><span className="label">{t('Areas you serve')}</span><div className="flex flex-wrap gap-2">{AREAS.map((a) => { const on = field.value.includes(a); return <button type="button" key={a} onClick={() => field.onChange(on ? field.value.filter((x) => x !== a) : [...field.value, a])} className={cx('chip', on && 'chip-on')}>{a}</button>; })}</div>{fieldState.error && <span className="mt-1 block text-xs font-bold text-chili">{fieldState.error.message}</span>}</div>
              )} />
              <Field label={t('About you')} hint={t('Shown on your public profile')}><Textarea maxLength={600} {...register('bio')} /></Field>
            </Card>
            <div className="space-y-6">
              <Card className="space-y-3 p-6">
                <h2 className="text-xl font-extrabold">{t('Documents')}</h2>
                {SLOTS.map((s) => <DocInput key={s.kind} slot={s} file={files[s.kind]} onChange={(f) => setFiles((x) => ({ ...x, [s.kind]: f }))} />)}
                {provider?.documents?.length > 0 && (
                  <div className="pt-2"><div className="label">{t('Already uploaded')}</div><ul className="space-y-1.5">{provider.documents.map((d) => <li key={d._id}><a href={assetUrl(d.url)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-bold underline"><FileText className="h-4 w-4" />{d.name || d.kind} <span className="text-xs font-normal text-muted">· {fmtDate(d.uploadedAt)}</span></a></li>)}</ul></div>
                )}
              </Card>
              <Button type="submit" size="lg" className="w-full" loading={busy}>{status === 'pending' ? t('Update application') : t('Submit for verification')}</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
