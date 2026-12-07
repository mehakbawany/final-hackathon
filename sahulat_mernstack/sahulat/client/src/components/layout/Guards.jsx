import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Spinner } from '../ui/index.jsx';

export const FullLoader = () => (
  <div className="grid min-h-[60vh] place-items-center"><Spinner className="h-8 w-8" /></div>
);

/** Redirects to login when logged out; to the user's own home when the role is wrong. */
export function Protected({ roles, children }) {
  const { user, booting, token } = useSelector((s) => s.auth);
  const loc = useLocation();
  if (booting || (token && !user)) return <FullLoader />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
  return children;
}

/** Login / register pages: bounce logged-in users to their dashboard. */
export function GuestOnly({ children }) {
  const { user, booting, token } = useSelector((s) => s.auth);
  if (booting || (token && !user)) return <FullLoader />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
  return children;
}
