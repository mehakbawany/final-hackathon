import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Camera, Moon, Sun } from 'lucide-react';
import api, { errMsg } from '../lib/api.js';
import { setUser } from '../store/authSlice.js';
import { setLang, setTheme } from '../store/uiSlice.js';
import { useEnter } from '../hooks/useGsap.js';
import { Avatar, Button, Card, Field, Input, PageHeader, Select, cx } from '../components/ui/index.jsx';
import { AREAS, fmtDate } from '../lib/format.js';
import { t } from '../lib/i18n.js';

export default function Profile() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const { theme, lang } = useSelector((s) => s.ui);
  const root = useRef(null);
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  useEnter(root, []);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { name: user.name, phone: user.phone || '', area: user.area || '', language: user.language || 'English' } });
  const pwf = useForm({ defaultValues: { current: '', next: '', confirm: '' } });

  const save = handleSubmit(async (v) => {
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(v).forEach(([k, val]) => fd.append(k, val));
      if (file) fd.append('avatar', file);
      const { data } = await api.put('/users/me', fd);
      dispatch(setUser(data.user)); setFile(null); setPreview(null);
      toast.success(t('Profile updated'), { className: 'toast-card' });
    } catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(false); }
  });
  const savePw = pwf.handleSubmit(async (v) => {
    try { await api.put('/users/me/password', { current: v.current, next: v.next }); toast.success(t('Password changed'), { className: 'toast-card' }); pwf.reset(); }
    catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); }
  });

  return (
    <div ref={root}>
      <PageHeader title={t('Your profile')} sub={t('Keep your details up to date.')} />
      <div data-enter className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <Card className="p-6 text-center">
            <div className="relative mx-auto w-fit">
              {preview ? <img src={preview} alt="" className="h-28 w-28 rounded-full border-2 border-edge object-cover" /> : <Avatar name={user.name} src={user.avatarUrl} size={112} />}
              <button onClick={() => fileRef.current?.click()} aria-label={t('Change photo')} className="absolute -bottom-1 -end-1 grid h-10 w-10 place-items-center rounded-full border-2 border-edge bg-marigold text-[#17130F] shadow-hard-sm hover:scale-110"><Camera className="h-4 w-4" /></button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold">{user.name}</h2>
            <p className="text-sm text-muted">{user.email}</p>
            <span className="sticker mt-2">{t(user.role)}</span>
            <p className="mt-3 text-xs text-muted">{t('Member since')} {fmtDate(user.createdAt)}</p>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-lg font-extrabold">{t('Appearance')}</h3>
            <div className="mb-3 grid grid-cols-2 gap-2">
              {[['light', Sun, 'Chai (light)'], ['dark', Moon, 'Raat (dark)']].map(([v, I, l]) => <button key={v} onClick={() => dispatch(setTheme(v))} className={cx('card-flat flex items-center justify-center gap-2 p-3 text-sm font-bold transition', theme === v && 'bg-marigold text-[#17130F] shadow-hard-sm')}><I className="h-4 w-4" />{l}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-2">{[['en', 'English'], ['ur', 'اردو']].map(([v, l]) => <button key={v} onClick={() => dispatch(setLang(v))} className={cx('card-flat p-3 text-sm font-bold transition', lang === v && 'bg-marigold text-[#17130F] shadow-hard-sm')}>{l}</button>)}</div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="mb-4 text-xl font-extrabold">{t('Personal details')}</h3>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Field label={t('Full name')} error={t(errors.name?.message)} className="sm:col-span-2"><Input invalid={!!errors.name} {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Too short' } })} /></Field>
              <Field label={t('Phone')} error={t(errors.phone?.message)}><Input type="tel" invalid={!!errors.phone} {...register('phone', { pattern: { value: /^[0-9+\-\s]{10,16}$/, message: 'Enter a valid phone' } })} /></Field>
              <Field label={t('Area')}><Select {...register('area')}><option value="">{t('Select area')}</option>{AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}</Select></Field>
              <Field label={t('Preferred language')} className="sm:col-span-2"><Select {...register('language')}><option>{t('English')}</option><option>{t('Urdu')}</option><option>{t('Roman Urdu')}</option></Select></Field>
              <div className="sm:col-span-2"><Button type="submit" loading={busy}>{t('Save changes')}</Button></div>
            </form>
          </Card>
          <Card className="p-6">
            <h3 className="mb-4 text-xl font-extrabold">{t('Change password')}</h3>
            <form onSubmit={savePw} className="grid gap-4 sm:grid-cols-3" noValidate>
              <Field label={t('Current')} error={t(pwf.formState.errors.current?.message)}><Input type="password" autoComplete="current-password" {...pwf.register('current', { required: 'Required' })} /></Field>
              <Field label={t('New')} error={t(pwf.formState.errors.next?.message)}><Input type="password" autoComplete="new-password" {...pwf.register('next', { required: 'Required', minLength: { value: 8, message: '8+ characters' }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Letters and numbers' })} /></Field>
              <Field label={t('Confirm')} error={t(pwf.formState.errors.confirm?.message)}><Input type="password" autoComplete="new-password" {...pwf.register('confirm', { validate: (v) => v === pwf.getValues('next') || 'Does not match' })} /></Field>
              <div className="sm:col-span-3"><Button type="submit" variant="ink">{t('Update password')}</Button></div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
