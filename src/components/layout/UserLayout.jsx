import { CONFIG } from '../../constants/config';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Bell, Menu, X, ShieldAlert, MoreHorizontal } from 'lucide-react';
import Logo from '../common/Logo';
import NavList from '../navigation/NavList';
import UserMenu from '../navigation/UserMenu';
import { IconButton } from '../common/Button';
import { ThemeToggle } from '../common/Misc';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { USER_NAV, USER_TABS } from '../../constants/navigation';
import { clsx } from '../../utils/format';

export default function UserLayout() {
  const { user, isVerified } = useAuth();
  const { unread, unreadMessages } = useNotifications();
  const [drawer, setDrawer] = useState(false);
  const [bannerOff, setBannerOff] = useState(() => sessionStorage.getItem('cl_vbanner') === '1');
  const loc = useLocation();
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [loc.pathname]);
  const nav = USER_NAV.filter((n) => !n.roles || (n.openToAll && !CONFIG.useMockApi) || n.roles.some((r) => user.roles.includes(r)));
  const messagesPage = loc.pathname.startsWith('/messages');

  return (
    <div className="min-h-screen bg-bg">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center px-5"><Link to="/dashboard" aria-label="Campus Life home"><Logo /></Link></div>
        <div className="flex-1 overflow-y-auto px-3 py-3"><NavList items={nav} badges={{ messages: unreadMessages }} /></div>
        <p className="border-t border-line px-5 py-3 text-[11px] text-subtle">One Platform. Everything Campus.</p>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface px-3 sm:px-6">
          <IconButton icon={Menu} label="Open menu" className="lg:hidden" onClick={() => setDrawer(true)} />
          <Link to="/dashboard" className="lg:hidden" aria-label="Home"><Logo compact /></Link>
          <div className="flex-1" />
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link to="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg">
            <Bell size={20} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-surface">{unread > 99 ? '99+' : unread}</span>}
          </Link>
          <UserMenu />
        </header>

        {!isVerified && !bannerOff && !user.roles.includes('admin') && (
          <div className="flex items-center gap-3 border-b border-warn/30 bg-warn-soft px-4 py-2.5 text-sm text-warn sm:px-6">
            <ShieldAlert size={18} className="shrink-0" />
            <p className="flex-1"><span className="font-semibold">Verify your student status</span><span className="hidden sm:inline"> to register for events and list items.</span> <Link to="/verification" className="font-bold underline">Verify now</Link></p>
            <button aria-label="Dismiss" onClick={() => { sessionStorage.setItem('cl_vbanner', '1'); setBannerOff(true); }}><X size={16} /></button>
          </div>
        )}

        <main className={clsx('mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8', messagesPage ? 'pb-0 sm:pb-6' : 'pb-28 lg:pb-10')}><Outlet /></main>
      </div>

      {/* mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface safe-b lg:hidden" aria-label="Quick navigation">
        {USER_TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => clsx('relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-brand' : 'text-subtle')}>
            <t.icon size={22} />{t.label}
            {t.to === '/messages' && unreadMessages > 0 && <span className="absolute right-[28%] top-1 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-surface" />}
          </NavLink>
        ))}
        <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-subtle"><MoreHorizontal size={22} />More</button>
      </nav>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/55" onClick={() => setDrawer(false)} />
          <div className="slide-in absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col bg-surface shadow-pop">
            <div className="flex h-16 items-center justify-between border-b border-line px-4"><Logo /><IconButton icon={X} label="Close menu" onClick={() => setDrawer(false)} /></div>
            <div className="flex-1 overflow-y-auto px-3 py-4"><NavList items={nav} badges={{ messages: unreadMessages }} onNavigate={() => setDrawer(false)} /></div>
            <div className="border-t border-line p-3"><ThemeToggle withLabel /></div>
          </div>
        </div>
      )}
    </div>
  );
}
