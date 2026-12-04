import { NavLink } from 'react-router-dom';
import { clsx } from '../../utils/format';

/** Grouped sidebar navigation. `variant="admin"` gives the dark console look. */
export default function NavList({ items, onNavigate, badges = {}, variant = 'user' }) {
  const sections = [...new Set(items.map((i) => i.section))];
  const admin = variant === 'admin';
  return (
    <nav className="space-y-5" aria-label="Main">
      {sections.map((s) => (
        <div key={s}>
          <p className={clsx('mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[.12em]', admin ? 'text-white/40' : 'text-subtle')}>{s}</p>
          <ul className="space-y-0.5">
            {items.filter((i) => i.section === s).map((i) => (
              <li key={i.to}>
                <NavLink to={i.to} end={i.end} onClick={onNavigate}
                  className={({ isActive }) => clsx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    admin ? (isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/8 hover:text-white') : (isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-surface-2 hover:text-fg'))}>
                  <i.icon size={19} className="shrink-0" />
                  <span className="flex-1 truncate">{i.label}</span>
                  {badges[i.badge] > 0 && <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-white">{badges[i.badge]}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
