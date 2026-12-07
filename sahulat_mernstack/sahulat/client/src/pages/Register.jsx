import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Briefcase, Eye, EyeOff, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { register as registerUser } from '../store/authSlice.js';
import { Button, Field, Input, Jaali, Select, cx } from '../components/ui/index.jsx';
import { AREAS } from '../lib/format.js';
import { useEnter } from '../hooks/useGsap.js';
import { t, useT } from '../lib/i18n.js';

const strength = (p = '') => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;
  return s;
};

export default function Register() {
  const t = useT();
  const dispatch = useDispatch();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState(false);
  const root = useRef(null);
  useEnter(root, []);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({ defaultValues: { role: sp.get('role') === 'provider' ? 'provider' : 'customer', name: '', email: '', phone: '', area: '', password: '', confirm: '', inviteCode: '' } });
  const role = watch('role');
  const pw = watch('password');
  const sc = useMemo(() => strength(pw), [pw]);

  const roles = [
    { v: 'customer', label: t('auth.customer'), sub: t('Book & pay for services'), icon: UserRound },
    { v: 'provider', label: t('auth.provider'), sub: t('Offer services, get jobs'), icon: Briefcase },
  ];

  const onSubmit = async (v) => {
    setBusy(true);
    try {
      const body = { name: v.name, email: v.email, password: v.password, phone: v.phone, area: v.area, role: v.role };
      if (v.role === 'admin') body.inviteCode = v.inviteCode;
      const res = await dispatch(registerUser(body)).unwrap();
      toast.success(t('Account created — welcome to Sahulat!'), { className: 'toast-card' });
      nav(res.user.role === 'admin' ? '/admin' : res.user.role === 'provider' ? '/app/verification' : '/app', { replace: true });
    } catch (e) {
      toast.error(t(e.message || 'Could not create account'), { className: 'toast-card' });
    } finally { setBusy(false); }
  };

  return (
    <div ref={root} className="container-x py-8 lg:py-14">
      <div className="card grid overflow-hidden lg:grid-cols-[1fr_1.25fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden border-e-2 border-edge bg-ink p-10 text-bg lg:flex">
          <Jaali className="text-bg/10" id="j-reg" />
          <span className="sticker relative w-fit rotate-2">{t('Join in under a minute')}</span>
          <div className="relative">
            <h2 className="text-6xl font-extrabold leading-[0.95]">{t('Karachi\'s')}<br />{t('services,')}<br /><span className="text-marigold">{t('sorted.')}</span></h2>
            <ul className="mt-6 space-y-2 text-sm font-semibold text-bg/80">
              <li>{t('✓ Rs 5,000 welcome wallet credit (customers)')}</li>
              <li>{t('✓ Verified-badge programme for providers')}</li>
              <li>{t('✓ Live status updates & stored notifications')}</li>
            </ul>
          </div>
          <p className="relative text-xs text-bg/50">{t('Passwords are hashed with bcrypt. Sessions use signed JWTs.')}</p>
        </div>

        <div className="p-6 sm:p-10">
          <form data-enter onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-xl space-y-5" noValidate>
            <div><h1 className="text-4xl font-extrabold">{t('auth.register')}</h1><p className="mt-1 text-muted">{t('auth.registerSub')}</p></div>

            {role !== 'admin' && (
              <div>
                <span className="label">{t('auth.iam')}</span>
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {roles.map((r) => (
                    <label key={r.v} className={cx('card-flat flex cursor-pointer items-center gap-3 p-3 transition', role === r.v ? 'bg-marigold text-[#17130F] shadow-hard-sm' : 'hover:bg-soft')}>
                      <input type="radio" value={r.v} className="sr-only" {...register('role')} />
                      <r.icon className="h-6 w-6 shrink-0" />
                      <span><span className="block font-extrabold">{r.label}</span><span className="block text-[11px] opacity-70">{r.sub}</span></span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {role === 'admin' && <div className="flex items-center gap-2 rounded-xl border-2 border-edge bg-rose/25 p-3 text-sm font-bold"><ShieldCheck className="h-5 w-5" /> {t('Admin sign-up (invite only)')}</div>}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('auth.name')} error={t(errors.name?.message)} className="sm:col-span-2"><Input autoComplete="name" invalid={!!errors.name} {...register('name', { required: 'Enter your full name', minLength: { value: 2, message: 'Too short' } })} /></Field>
              <Field label={t('auth.email')} error={t(errors.email?.message)}><Input type="email" autoComplete="email" invalid={!!errors.email} {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} /></Field>
              <Field label={t('auth.phone')} error={t(errors.phone?.message)}><Input type="tel" autoComplete="tel" placeholder="03xx-xxxxxxx" invalid={!!errors.phone} {...register('phone', { pattern: { value: /^[0-9+\-\s]{10,16}$/, message: 'Enter a valid phone number' } })} /></Field>
              <Field label={t('Area')} className="sm:col-span-2"><Select {...register('area')}><option value="">{t('Select your area')}</option>{AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}</Select></Field>
              <Field label={t('auth.password')} error={t(errors.password?.message)}>
                <div className="relative"><Input type={show ? 'text' : 'password'} autoComplete="new-password" invalid={!!errors.password} className="!pe-10" {...register('password', { required: 'Create a password', minLength: { value: 8, message: 'At least 8 characters' }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Use letters and numbers' })} />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={t('Toggle password visibility')} className="absolute end-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-ink">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                <div className="mt-2 flex gap-1" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full border border-edge', i < sc ? ['bg-chili', 'bg-marigold', 'bg-sky', 'bg-peacock'][sc - 1] : 'bg-soft')} />)}</div>
                <span className="mt-1 block text-[11px] text-muted">{['Use 8+ characters', 'Weak', 'Okay', 'Good', 'Strong'][sc]}</span>
              </Field>
              <Field label={t('Confirm password')} error={t(errors.confirm?.message)}><Input type={show ? 'text' : 'password'} autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm', { required: 'Repeat your password', validate: (v) => v === pw || 'Passwords do not match' })} /></Field>
            </div>

            {role === 'admin' && (
              <Field label={t('Admin invite code')} error={t(errors.inviteCode?.message)}><div className="relative"><KeyRound className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="!ps-9 font-mono" invalid={!!errors.inviteCode} {...register('inviteCode', { required: 'Invite code required' })} /></div></Field>
            )}

            <Button type="submit" size="lg" className="w-full" loading={busy}>{t('nav.join')}</Button>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
              <span>{t('auth.haveAccount')} <Link to="/login" className="link-u font-extrabold text-ink">{t('nav.login')}</Link></span>
              <button type="button" className="text-xs font-bold underline" onClick={() => { setInvite((i) => !i); setValue('role', role === 'admin' ? 'customer' : 'admin'); }}>{role === 'admin' ? t('Back to normal sign-up') : t('I have an admin invite code')}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
