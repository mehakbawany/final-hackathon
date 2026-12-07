import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LogIn, Mail, Lock, Briefcase, ShieldCheck, UserRound, Hourglass } from 'lucide-react';
import { login } from '../store/authSlice.js';
import { Button, Field, Input, Jaali, Logo } from '../components/ui/index.jsx';
import Tracker from '../components/ui/Tracker.jsx';
import { useEnter } from '../hooks/useGsap.js';
import { t, useT } from '../lib/i18n.js';

export const DEMOS = [
  { label: 'Customer', email: 'customer@sahulat.pk', icon: UserRound, hint: 'Wallet Rs 25,000 · live bookings', color: 'bg-sky' },
  { label: 'Provider', email: 'provider@sahulat.pk', icon: Briefcase, hint: 'Verified · jobs & calendar', color: 'bg-peacock' },
  { label: 'Pending provider', email: 'newprovider@sahulat.pk', icon: Hourglass, hint: 'Awaiting admin approval', color: 'bg-marigold' },
  { label: 'Admin', email: 'admin@sahulat.pk', icon: ShieldCheck, hint: 'Dashboard & verification', color: 'bg-rose' },
];
const DEMO_PASSWORD = 'Sahulat@123';

export default function Login() {
  const t = useT();
  const dispatch = useDispatch();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState('');
  const root = useRef(null);
  useEnter(root, []);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({ defaultValues: { email: '', password: '' } });

  const go = async (body, tag = 'form') => {
    setBusy(tag);
    try {
      const res = await dispatch(login(body)).unwrap();
      toast.success(`${t('Welcome back,')} ${res.user.name.split(' ')[0]}!`, { className: 'toast-card' });
      const next = sp.get('next');
      nav(next && next.startsWith('/') ? next : res.user.role === 'admin' ? '/admin' : '/app', { replace: true });
    } catch (e) {
      toast.error(t(e.message || 'Could not log in'), { className: 'toast-card' });
    } finally {
      setBusy('');
    }
  };

  return (
    <div ref={root} className="container-x py-8 lg:py-14">
      <div className="card grid overflow-hidden lg:grid-cols-[1.05fr_1fr]">
        {/* brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-e-2 border-edge bg-marigold p-10 text-[#17130F] lg:flex">
          <Jaali className="text-[#17130F]/15" id="j-login" />
          <div className="relative"><span className="sticker bg-surface -rotate-2">{t('سہولت · Sahulat')}</span></div>
          <div className="relative">
            <h2 className="text-6xl font-extrabold leading-[0.95]">{t('Aaj ka kaam,')}<br />{t('aaj hi.')}</h2>
            <p className="mt-4 max-w-sm font-medium">{t('Book, pay and track everyday services without leaving this page.')}</p>
          </div>
          <div className="relative rounded-2xl border-2 border-edge bg-surface p-4 shadow-hard"><Tracker status="On the way" compact /></div>
        </div>

        {/* form */}
        <div className="p-6 sm:p-10">
          <div data-enter className="mx-auto max-w-md space-y-6">
            <div className="lg:hidden"><Logo /></div>
            <div><h1 className="text-4xl font-extrabold">{t('auth.login')}</h1><p className="mt-1 text-muted">{t('auth.loginSub')}</p></div>
            <form onSubmit={handleSubmit((v) => go(v))} className="space-y-4" noValidate>
              <Field label={t('auth.email')} error={t(errors.email?.message)}>
                <div className="relative"><Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input type="email" autoComplete="email" placeholder="you@example.com" invalid={!!errors.email} className="!ps-9" {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} /></div>
              </Field>
              <Field label={t('auth.password')} error={t(errors.password?.message)}>
                <div className="relative"><Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" invalid={!!errors.password} className="!px-9" {...register('password', { required: 'Enter your password' })} />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t('Hide password') : t('Show password')} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-ink">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
              </Field>
              <Button type="submit" size="lg" className="w-full" loading={busy === 'form'}><LogIn className="h-4 w-4" />{t('auth.submit')}</Button>
            </form>

            <div className="relative text-center"><div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-edge/30" /><span className="relative bg-surface px-3 text-xs font-extrabold uppercase tracking-widest text-muted">{t('auth.demo')}</span></div>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMOS.map((d) => (
                <button key={d.email} type="button" disabled={!!busy} onClick={() => { setValue('email', d.email); setValue('password', DEMO_PASSWORD); go({ email: d.email, password: DEMO_PASSWORD }, d.email); }} className="card-flat group flex items-center gap-3 p-3 text-start transition hover:-translate-y-0.5 hover:shadow-hard-sm disabled:opacity-60">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-edge text-[#17130F] ${d.color}`}><d.icon className="h-5 w-5" /></span>
                  <span className="min-w-0"><span className="block text-sm font-extrabold">{t(d.label)}</span><span className="block truncate text-[11px] text-muted">{t(d.hint)}</span></span>
                </button>
              ))}
            </div>
            <p className="text-center text-sm text-muted">{t('auth.noAccount')} <Link to="/register" className="link-u font-extrabold text-ink">{t('nav.join')}</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
