import { Link } from 'react-router-dom';
import { ShoppingBag, CalendarDays, Users, Building2, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';
import { ThemeToggle } from '../common/Misc';

const PERKS = [[ShoppingBag, 'Buy, sell, rent and swap on a trusted campus marketplace'], [CalendarDays, 'Discover and register for events, clubs and opportunities'], [Building2, 'Find hostels, roommates and study groups in minutes'], [Users, 'Chat, post and connect with students across campus']];

export default function AuthLayout({ children, title, subtitle, admin, footer }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      <aside className={`relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between ${admin ? 'bg-adminside' : 'bg-gradient-to-br from-indigo-600 via-violet-600 to-orange-500'}`}>
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" /><div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-orange-300/20 blur-3xl" />
        <Logo light sub={admin ? 'Admin console' : undefined} className="relative" />
        <div className="relative max-w-md">
          {admin ? <><ShieldCheck size={44} className="mb-5 text-orange-400" /><h2 className="text-4xl font-extrabold leading-tight">Keep campus safe, verified and thriving.</h2><p className="mt-4 text-white/70">Review verifications, handle reports, moderate content and publish announcements for the whole university.</p></>
            : <><h2 className="text-4xl font-extrabold leading-tight">One Platform.<br />Everything Campus.</h2><ul className="mt-8 space-y-4">{PERKS.map(([I, t]) => <li key={t} className="flex items-start gap-3 text-white/90"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15"><I size={18} /></span><span className="pt-1 text-sm">{t}</span></li>)}</ul></>}
        </div>
        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} Campus Life</p>
      </aside>
      <main className="relative flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end"><Link to="/" className="lg:hidden"><Logo /></Link><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
