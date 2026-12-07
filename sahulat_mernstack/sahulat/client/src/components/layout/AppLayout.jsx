import { NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Bell, Briefcase, CalendarClock, CalendarDays, LayoutDashboard, Search, ShieldCheck, User, Users, Wallet, BarChart3, BadgeCheck } from 'lucide-react';
import { cx } from '../ui/index.jsx';
import { t } from '../../lib/i18n.js';

const NAV = {
  customer: [
    { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/providers', label: 'Book', icon: Search },
    { to: '/app/bookings', label: 'Bookings', icon: CalendarClock },
    { to: '/app/wallet', label: 'Wallet', icon: Wallet },
    { to: '/app/notifications', label: 'Alerts', icon: Bell, badge: true },
    { to: '/app/profile', label: 'Profile', icon: User },
  ],
  provider: [
    { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/app/jobs', label: 'Jobs', icon: Briefcase },
    { to: '/app/availability', label: 'Calendar', icon: CalendarDays },
    { to: '/app/verification', label: 'Verify', icon: BadgeCheck },
    { to: '/app/wallet', label: 'Earnings', icon: Wallet },
    { to: '/app/notifications', label: 'Alerts', icon: Bell, badge: true },
    { to: '/app/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
    { to: '/admin/bookings', label: 'Bookings', icon: CalendarClock },
    { to: '/admin/providers', label: 'Providers', icon: ShieldCheck },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/app/notifications', label: 'Alerts', icon: Bell, badge: true },
    { to: '/app/profile', label: 'Profile', icon: User },
  ],
};

export default function AppLayout() {
  const role = useSelector((s) => s.auth.user?.role) || 'customer';
  const unread = useSelector((s) => s.notif.unread);
  const items = NAV[role];

  return (
    <div className="container-x pb-28 pt-6 md:pb-10">
      {/* desktop pill tabs */}
      <nav aria-label={t('Dashboard')} className="no-print mb-8 hidden gap-2 overflow-x-auto rounded-2xl border-2 border-edge bg-surface p-1.5 shadow-hard-sm md:flex">
        {items.map(({ to, label, icon: I, end, badge }) => (
          <NavLink key={to + label} to={to} end={end} className={({ isActive }) => cx('relative flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition', isActive ? 'bg-marigold text-[#17130F] shadow-hard-sm ring-2 ring-edge' : 'hover:bg-soft')}>
            <I className="h-4 w-4" />{t(label)}
            {badge && unread > 0 && <span className="rounded-full bg-chili px-1.5 text-[10px] font-extrabold text-white">{unread}</span>}
          </NavLink>
        ))}
      </nav>

      <Outlet />

      {/* mobile bottom bar */}
      <nav aria-label={t('Dashboard mobile')} className="no-print fixed inset-x-0 bottom-0 z-40 border-t-2 border-edge bg-bg/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg justify-between">
          {items.slice(0, 5).map(({ to, label, icon: I, end, badge }) => (
            <NavLink key={to + label} to={to} end={end} className={({ isActive }) => cx('relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold', isActive ? 'bg-marigold text-[#17130F] ring-2 ring-edge' : 'text-muted')}>
              <I className="h-5 w-5" />
              <span className="truncate">{t(label)}</span>
              {badge && unread > 0 && <span className="absolute end-2 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-chili px-1 text-[9px] font-extrabold text-white">{unread}</span>}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
