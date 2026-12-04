import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, ChevronDown } from 'lucide-react';
import { Avatar } from '../common/Card';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../constants/enums';
import { USER_MENU } from '../../constants/navigation';
import { ThemeToggle } from '../common/Misc';
import { clsx } from '../../utils/format';

export default function UserMenu({ admin }) {
  const { user, signOut, isAdmin } = useAuth(); const nav = useNavigate();
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  if (!user) return null;
  const role = ['admin', 'org_admin', 'vendor', 'student'].find((r) => user.roles.includes(r));
  const item = 'flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-surface-2">
        <Avatar person={user} size="sm" /><span className="hidden max-w-[9rem] truncate text-sm font-semibold md:block">{user.full_name.split(' ')[0]}</span><ChevronDown size={15} className={clsx('hidden text-subtle transition md:block', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="pop-in absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
          <div className="border-b border-line px-4 py-3"><p className="truncate text-sm font-bold">{user.full_name}</p><p className="truncate text-xs text-subtle">{user.email}</p><p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-brand">{ROLE_LABELS[role]}</p></div>
          <div className="py-1.5">
            {!admin && USER_MENU.map((m) => <Link key={m.to} to={m.to} role="menuitem" onClick={() => setOpen(false)} className={item}><m.icon size={17} />{m.label}</Link>)}
            {isAdmin && <Link to={admin ? '/' : '/admin'} role="menuitem" onClick={() => setOpen(false)} className={item}><ShieldCheck size={17} />{admin ? 'Back to Campus Life' : 'Admin console'}</Link>}
            <div className="sm:hidden"><ThemeToggle withLabel className="!rounded-none px-4" /></div>
            <button role="menuitem" onClick={async () => { await signOut(); nav(admin ? '/admin/login' : '/login'); }} className={clsx(item, 'text-bad hover:text-bad')}><LogOut size={17} />Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}
