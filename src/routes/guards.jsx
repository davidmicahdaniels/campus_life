import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldOff, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FullScreenLoader } from '../components/loaders/Skeletons';
import Button from '../components/common/Button';

export function RequireAuth({ allowNoProfile }) {
  const { status, blockedMessage, signOut } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'anon') return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (status === 'blocked') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <div className="max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bad-soft text-bad"><ShieldOff size={28} /></span>
          <h1 className="text-xl font-bold">Access unavailable</h1>
          <p className="mt-2 text-sm text-muted">{blockedMessage}</p>
          <div className="mt-6 flex justify-center gap-2"><Button variant="secondary" onClick={() => window.location.reload()}>Retry</Button><Button variant="dangerSoft" icon={LogOut} onClick={signOut}>Sign out</Button></div>
        </div>
      </div>
    );
  }
  if (status === 'needs_profile' && !allowNoProfile) return <Navigate to="/onboarding" replace />;
  if (status === 'ready' && allowNoProfile) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!roles.some((r) => user?.roles?.includes(r))) return <Navigate to="/" replace />;
  return children || <Outlet />;
}

/** Admin console gate. Authorization is re-checked by Express on every /admin call. */
export function RequireAdmin() {
  const { status, user, signOut } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'anon') return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (status !== 'ready') return <Navigate to="/admin/login" replace />;
  if (!user.roles.includes('admin')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <div className="max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-warn-soft text-warn"><ShieldOff size={28} /></span>
          <h1 className="text-xl font-bold">Administrators only</h1>
          <p className="mt-2 text-sm text-muted">Your account does not have access to the admin console.</p>
          <div className="mt-6 flex justify-center gap-2"><Button to="/">Back to Campus Life</Button><Button variant="secondary" onClick={signOut}>Sign out</Button></div>
        </div>
      </div>
    );
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { status } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'ready' || status === 'needs_profile') return <Navigate to={loc.state?.from || '/'} replace />;
  return <Outlet />;
}
