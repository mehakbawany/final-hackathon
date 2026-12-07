import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { googleLogin } from '../store/authSlice.js';
import { Button } from './ui/index.jsx';
import { t } from '../lib/i18n.js';

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const SRC = 'https://accounts.google.com/gsi/client';

let scriptPromise;
const loadGsi = () => {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  scriptPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => { scriptPromise = null; reject(new Error('gsi')); };
    document.head.appendChild(s);
  });
  return scriptPromise;
};

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
    <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

/**
 * "Continue with Google" (Google Identity Services popup).
 * The browser only receives a short-lived access token; the API verifies it with Google before logging anyone in.
 * Needs VITE_GOOGLE_CLIENT_ID (client) and GOOGLE_CLIENT_ID (server) — see README.
 */
export default function GoogleButton({ role = 'customer', className }) {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const clientRef = useRef(null);
  const roleRef = useRef(role);
  roleRef.current = role;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let dead = false;
    loadGsi().then(() => {
      if (dead) return;
      clientRef.current = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (resp) => {
          if (resp.error || !resp.access_token) { setBusy(false); return; }
          try {
            const res = await dispatch(googleLogin({ accessToken: resp.access_token, role: roleRef.current })).unwrap();
            toast.success(`${t('Welcome back,')} ${res.user.name.split(' ')[0]}!`, { className: 'toast-card' });
            const next = sp.get('next');
            nav(next && next.startsWith('/') ? next : res.user.role === 'admin' ? '/admin' : res.user.role === 'provider' && res.provider?.status === 'incomplete' ? '/app/verification' : '/app', { replace: true });
          } catch (e) {
            toast.error(t(e.message || 'Google sign-in failed'), { className: 'toast-card' });
          } finally {
            setBusy(false);
          }
        },
        error_callback: () => setBusy(false), // popup closed / blocked
      });
      setReady(true);
    }).catch(() => {});
    return () => { dead = true; };
  }, [dispatch, nav, sp]);

  const click = () => {
    if (!GOOGLE_CLIENT_ID) {
      toast.error(t('Google sign-in is not set up yet. Add VITE_GOOGLE_CLIENT_ID (see README).'), { className: 'toast-card', duration: 6000 });
      return;
    }
    if (!clientRef.current) {
      toast.error(t('Google is still loading or blocked by your browser. Please try again.'), { className: 'toast-card' });
      return;
    }
    setBusy(true);
    clientRef.current.requestAccessToken({ prompt: 'select_account' });
  };

  return (
    <Button type="button" variant="outline" size="lg" className={className || 'w-full'} onClick={click} loading={busy} disabled={GOOGLE_CLIENT_ID ? !ready && !busy : false}>
      {!busy && <GoogleG />}
      {t('Continue with Google')}
    </Button>
  );
}
