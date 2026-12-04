import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, ExternalLink } from 'lucide-react';
import Logo from '../common/Logo';
import NavList from '../navigation/NavList';
import UserMenu from '../navigation/UserMenu';
import { IconButton } from '../common/Button';
import { ThemeToggle } from '../common/Misc';
import { ADMIN_NAV } from '../../constants/navigation';

/** Distinct administrator console: dark sidebar, denser content area. */
export default function AdminLayout() {
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [loc.pathname]);
  const side = (close) => (
    <>
      <div className="flex h-16 items-center px-5"><Link to="/admin" aria-label="Admin home"><Logo light sub="Admin console" /></Link></div>
      <div className="flex-1 overflow-y-auto px-3 py-3"><NavList variant="admin" items={ADMIN_NAV} onNavigate={close} /></div>
      <div className="border-t border-white/10 p-3"><Link to="/" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 hover:bg-white/8 hover:text-white"><ExternalLink size={17} />Open Campus Life</Link></div>
    </>
  );
  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-adminside text-white lg:flex">{side()}</aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur-md sm:px-6">
          <IconButton icon={Menu} label="Open menu" className="lg:hidden" onClick={() => setDrawer(true)} />
          <span className="hidden rounded-md bg-accent-soft px-2 py-1 text-[11px] font-extrabold uppercase tracking-widest text-accent lg:inline">Admin</span>
          <div className="flex-1" />
          <ThemeToggle className="hidden sm:inline-flex" />
          <UserMenu admin />
        </header>
        <main className="mx-auto w-full max-w-[88rem] px-4 py-6 pb-12 sm:px-6 lg:py-8"><Outlet /></main>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} />
          <div className="slide-in absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col bg-adminside text-white"><button aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute right-3 top-4 text-white/70"><X size={22} /></button>{side(() => setDrawer(false))}</div>
        </div>
      )}
    </div>
  );
}
