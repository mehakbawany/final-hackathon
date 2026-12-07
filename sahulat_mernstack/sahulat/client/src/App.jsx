import { Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import gsap from 'gsap';
import Navbar from './components/layout/Navbar.jsx';
import Footer from './components/layout/Footer.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { FullLoader, GuestOnly, Protected } from './components/layout/Guards.jsx';
import LiveBridge from './components/LiveBridge.jsx';
import { setRuntimeLang } from './lib/i18n.js';
import { fetchMe, logout } from './store/authSlice.js';
import { clear } from './store/notifSlice.js';
import Home from './pages/Home.jsx';
import Services from './pages/Services.jsx';
import Providers from './pages/Providers.jsx';
import ProviderDetail from './pages/ProviderDetail.jsx';
import Help from './pages/Help.jsx';
import Track from './pages/Track.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import { t } from './lib/i18n.js';

const Book = lazy(() => import('./pages/customer/Book.jsx'));
const CustomerHome = lazy(() => import('./pages/customer/Overview.jsx'));
const Bookings = lazy(() => import('./pages/Bookings.jsx'));
const BookingDetail = lazy(() => import('./pages/BookingDetail.jsx'));
const Receipt = lazy(() => import('./pages/customer/Receipt.jsx'));
const WalletPage = lazy(() => import('./pages/Wallet.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const ProviderHome = lazy(() => import('./pages/provider/Overview.jsx'));
const Verification = lazy(() => import('./pages/provider/Verification.jsx'));
const Availability = lazy(() => import('./pages/provider/Availability.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AdminProviders = lazy(() => import('./pages/admin/Providers.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/Users.jsx'));

function Overview() {
  const role = useSelector((s) => s.auth.user?.role);
  return role === 'provider' ? <ProviderHome /> : <CustomerHome />;
}

function Page({ children }) {
  const ref = useRef(null);
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (ref.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(ref.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'all' });
  }, [pathname]);
  return <div ref={ref}>{children}</div>;
}

export default function App() {
  const dispatch = useDispatch();
  const { theme, lang } = useSelector((s) => s.ui);
  const token = useSelector((s) => s.auth.token);
  setRuntimeLang(lang); // before children render, so every t() call below uses the new language

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('sahulat_theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0E1015' : '#FFB81C');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('sahulat_lang', lang);
  }, [lang]);
  useEffect(() => {
    if (token) dispatch(fetchMe());
    const off = () => { dispatch(logout()); dispatch(clear()); };
    window.addEventListener('sahulat:unauthorized', off);
    return () => window.removeEventListener('sahulat:unauthorized', off);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lazyEl = (el) => <Suspense fallback={<FullLoader />}>{el}</Suspense>;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-marigold focus:px-4 focus:py-2 focus:font-bold focus:text-[#17130F]">{t('Skip to content')}</a>
      <Navbar />
      <LiveBridge />
      <main id="main" className="flex-1">
        <Page>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/providers" element={<Providers />} />
            <Route path="/providers/:id" element={<ProviderDetail />} />
            <Route path="/help" element={<Help />} />
            <Route path="/track" element={<Track />} />
            <Route path="/track/:token" element={<Track />} />
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="/book/:providerId" element={<Protected roles={['customer']}>{lazyEl(<Book />)}</Protected>} />

            <Route path="/app" element={<Protected roles={['customer', 'provider', 'admin']}><AppLayout /></Protected>}>
              <Route index element={<Protected roles={['customer', 'provider']}>{lazyEl(<Overview />)}</Protected>} />
              <Route path="bookings" element={<Protected roles={['customer', 'admin']}>{lazyEl(<Bookings mode="customer" />)}</Protected>} />
              <Route path="jobs" element={<Protected roles={['provider']}>{lazyEl(<Bookings mode="provider" />)}</Protected>} />
              <Route path="bookings/:id" element={lazyEl(<BookingDetail />)} />
              <Route path="jobs/:id" element={lazyEl(<BookingDetail />)} />
              <Route path="bookings/:id/receipt" element={lazyEl(<Receipt />)} />
              <Route path="wallet" element={<Protected roles={['customer', 'provider']}>{lazyEl(<WalletPage />)}</Protected>} />
              <Route path="notifications" element={lazyEl(<Notifications />)} />
              <Route path="profile" element={lazyEl(<Profile />)} />
              <Route path="verification" element={<Protected roles={['provider']}>{lazyEl(<Verification />)}</Protected>} />
              <Route path="availability" element={<Protected roles={['provider']}>{lazyEl(<Availability />)}</Protected>} />
            </Route>

            <Route path="/admin" element={<Protected roles={['admin']}><AppLayout /></Protected>}>
              <Route index element={lazyEl(<AdminDashboard />)} />
              <Route path="bookings" element={lazyEl(<Bookings mode="admin" />)} />
              <Route path="providers" element={lazyEl(<AdminProviders />)} />
              <Route path="users" element={lazyEl(<AdminUsers />)} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Page>
      </main>
      <Footer />
      <Toaster position="top-center" toastOptions={{ className: 'toast-card' }} />
    </div>
  );
}
