import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, BellRing, CalendarClock, ChevronDown, Languages, LayoutDashboard, LogOut, Menu, Moon, Sun, User, Wallet, X, Briefcase } from 'lucide-react';
import gsap from 'gsap';
import { Avatar, Button, Logo, cx } from '../ui/index.jsx';
import { t, useT } from '../../lib/i18n.js';
import { logout } from '../../store/authSlice.js';
import { clear, markAllRead, markRead } from '../../store/notifSlice.js';
import { setLang, setTheme } from '../../store/uiSlice.js';
import { timeAgo } from '../../lib/format.js';

export function ThemeToggle({ className }) {
  const dispatch = useDispatch();
  const theme = useSelector((s) => s.ui.theme);
  const ref = useRef(null);
  const toggle = () => {
    document.documentElement.classList.add('theme-anim');
    dispatch(setTheme(theme === 'dark' ? 'light' : 'dark'));
    if (ref.current) gsap.fromTo(ref.current, { rotate: -140, scale: 0.4 }, { rotate: 0, scale: 1, duration: 0.55, ease: 'back.out(2)' });
    setTimeout(() => document.documentElement.classList.remove('theme-anim'), 500);
  };
  return (
    <button onClick={toggle} aria-label={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')} title={theme === 'dark' ? t('Light mode') : t('Dark mode')} className={cx('btn btn-outline h-10 w-10 !p-0', className)}>
      <span ref={ref} className="grid place-items-center">{theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</span>
    </button>
  );
}

export function LangToggle({ className }) {
  const dispatch = useDispatch();
  const lang = useSelector((s) => s.ui.lang);
  return (
    <button onClick={() => dispatch(setLang(lang === 'en' ? 'ur' : 'en'))} aria-label={t('Change language')} className={cx('btn btn-outline h-10 gap-1.5 !px-3', className)}>
      <Languages className="h-4 w-4" />
      <span className={lang === 'en' ? 'font-urdu text-sm leading-none' : 'text-xs'}>{lang === 'en' ? 'اردو' : 'EN'}</span>
    </button>
  );
}

function useClickAway(ref, cb) {
  useEffect(() => {
    const fn = (e) => ref.current && !ref.current.contains(e.target) && cb();
    const esc = (e) => e.key === 'Escape' && cb();
    document.addEventListener('mousedown', fn);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fn); document.removeEventListener('keydown', esc); };
  }, [ref, cb]);
}

function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unread } = useSelector((s) => s.notif);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const bellRef = useRef(null);
  const prev = useRef(unread);
  useClickAway(ref, () => setOpen(false));

  useEffect(() => {
    if (unread > prev.current && bellRef.current) gsap.fromTo(bellRef.current, { rotate: -25 }, { rotate: 0, duration: 1, ease: 'elastic.out(1.2,.3)' });
    prev.current = unread;
  }, [unread]);

  const go = (n) => {
    if (!n.read) dispatch(markRead(n._id));
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label={t('Notifications, {n} unread', { n: unread })} aria-expanded={open} className="btn btn-outline relative h-10 w-10 !p-0">
        <span ref={bellRef}>{unread ? <BellRing className="h-[18px] w-[18px]" /> : <Bell className="h-[18px] w-[18px]" />}</span>
        {unread > 0 && <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-edge bg-chili px-1 text-[10px] font-extrabold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="card absolute end-0 z-50 mt-3 w-[min(92vw,22rem)] animate-pop overflow-hidden">
          <div className="flex items-center justify-between border-b-2 border-edge px-4 py-3">
            <span className="font-display text-lg font-extrabold">{t('Notifications')}</span>
            {unread > 0 && <button className="text-xs font-bold underline" onClick={() => dispatch(markAllRead())}>{t('Mark all read')}</button>}
          </div>
          <ul className="max-h-80 divide-y divide-edge/15 overflow-y-auto">
            {items.slice(0, 7).map((n) => (
              <li key={n._id}>
                <button onClick={() => go(n)} className={cx('flex w-full gap-3 px-4 py-3 text-start transition hover:bg-soft', !n.read && 'bg-marigold/15')}>
                  <span className={cx('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-edge', n.read ? 'bg-transparent' : 'bg-chili')} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{t(n.title)}</span>
                    {n.body && <span className="line-clamp-2 text-xs text-muted">{t(n.body)}</span>}
                    <span className="text-[10px] font-bold uppercase text-muted">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
            {!items.length && <li className="px-4 py-8 text-center text-sm text-muted">{t('You\'re all caught up 🎉')}</li>}
          </ul>
          <Link to="/app/notifications" onClick={() => setOpen(false)} className="block border-t-2 border-edge bg-soft px-4 py-2.5 text-center text-sm font-bold hover:bg-marigold/30">{t('See all notifications')}</Link>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const t = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickAway(ref, () => setOpen(false));
  const home = user.role === 'admin' ? '/admin' : '/app';
  const doLogout = () => {
    dispatch(logout());
    dispatch(clear());
    setOpen(false);
    navigate('/');
  };
  const Item = ({ to, icon: I, children }) => (
    <Link to={to} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-soft"><I className="h-4 w-4" />{children}</Link>
  );
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn btn-outline h-10 gap-2 !ps-1 !pe-2.5">
        <Avatar name={user.name} src={user.avatarUrl} size={30} />
        <span className="hidden max-w-[7rem] truncate text-sm sm:block">{user.name.split(' ')[0]}</span>
        <ChevronDown className={cx('h-4 w-4 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="card absolute end-0 z-50 mt-3 w-64 animate-pop p-2">
          <div className="mb-1 flex items-center gap-3 rounded-xl bg-soft p-3">
            <Avatar name={user.name} src={user.avatarUrl} size={40} />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">{user.name}</div>
              <div className="truncate text-xs text-muted">{user.email}</div>
              <span className="sticker mt-1 !px-2 !py-0 text-[10px]">{t(user.role)}</span>
            </div>
          </div>
          <Item to={home} icon={LayoutDashboard}>{t('nav.dashboard')}</Item>
          {user.role === 'customer' && <Item to="/app/bookings" icon={CalendarClock}>{t('nav.bookings')}</Item>}
          {user.role === 'provider' && <Item to="/app/jobs" icon={Briefcase}>{t('nav.jobs')}</Item>}
          {user.role !== 'admin' && <Item to="/app/wallet" icon={Wallet}>{t('nav.wallet')}</Item>}
          <Item to="/app/profile" icon={User}>{t('nav.profile')}</Item>
          <button onClick={doLogout} className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-chili hover:bg-chili/10"><LogOut className="h-4 w-4" />{t('nav.logout')}</button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const t = useT();
  const user = useSelector((s) => s.auth.user);
  const [drawer, setDrawer] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef(null);
  const loc = useLocation();
  const lastY = useRef(0);

  useEffect(() => setDrawer(false), [loc.pathname]);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > lastY.current && y > 140 && !drawer);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [drawer]);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    if (drawer && drawerRef.current) {
      gsap.fromTo(drawerRef.current.querySelectorAll('[data-d]'), { x: -30, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.06, duration: 0.45, ease: 'power3.out' });
    }
  }, [drawer]);

  const links = [
    { to: '/services', label: t('nav.services') },
    { to: '/providers', label: t('nav.providers') },
    { to: '/help', label: t('nav.help') },
    ...(user ? [{ to: user.role === 'admin' ? '/admin' : '/app', label: t('nav.dashboard') }] : []),
  ];
  const linkCls = ({ isActive }) => cx('rounded-xl px-3.5 py-2 text-sm font-bold transition', isActive ? 'bg-ink text-bg' : 'hover:bg-soft');

  return (
    <>
      <header className={cx('sticky top-0 z-40 transition-transform duration-300', hidden && '-translate-y-full')}>
        <div className={cx('border-b-2 border-edge transition-colors', scrolled ? 'bg-bg/90 backdrop-blur-md' : 'bg-bg')}>
          <div className="container-x flex h-[72px] items-center justify-between gap-3">
            <Logo />
            <nav className="hidden items-center gap-1 lg:flex" aria-label={t('Main')}>
              {links.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/app' || l.to === '/admin'} className={linkCls}>{l.label}</NavLink>)}
            </nav>
            <div className="flex items-center gap-2">
              <LangToggle className="hidden sm:inline-flex" />
              <ThemeToggle className="hidden sm:inline-flex" />
              {user && <NotificationBell />}
              {user ? (
                <UserMenu />
              ) : (
                <div className="hidden items-center gap-2 sm:flex">
                  <Button to="/login" variant="outline" size="sm" className="h-10">{t('nav.login')}</Button>
                  <Button to="/register" size="sm" className="h-10">{t('nav.join')}</Button>
                </div>
              )}
              <button className="btn btn-outline h-10 w-10 !p-0 lg:hidden" onClick={() => setDrawer(true)} aria-label={t('Open menu')}><Menu className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden" ref={drawerRef}>
          <div className="absolute inset-0 bg-ink/60" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col gap-2 overflow-y-auto border-e-2 border-edge bg-bg p-5">
            <div className="mb-4 flex items-center justify-between" data-d>
              <Logo />
              <button className="btn btn-outline h-10 w-10 !p-0" onClick={() => setDrawer(false)} aria-label={t('Close menu')}><X className="h-5 w-5" /></button>
            </div>
            {links.map((l, i) => (
              <Link key={l.to} to={l.to} data-d className="card-flat flex items-center justify-between px-4 py-4 font-display text-2xl font-extrabold hover:bg-marigold/30">
                {l.label}<span className="font-mono text-xs text-muted">0{i + 1}</span>
              </Link>
            ))}
            {!user && (
              <div className="mt-2 grid grid-cols-2 gap-2" data-d>
                <Button to="/login" variant="outline" size="lg">{t('nav.login')}</Button>
                <Button to="/register" size="lg">{t('nav.join')}</Button>
              </div>
            )}
            <div className="mt-auto flex gap-2 pt-6" data-d><LangToggle /><ThemeToggle /></div>
          </aside>
        </div>
      )}
    </>
  );
}
