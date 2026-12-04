import { Link } from 'react-router-dom';
import Logo from '../common/Logo';
import { ThemeToggle } from '../common/Misc';

const POINTS = [
  ['Marketplace', 'Buy, sell, rent and swap with verified students'],
  ['Events and opportunities', 'Clubs, internships, scholarships and gigs'],
  ['Housing and study', 'Hostels, roommates and study groups'],
  ['Community', 'Messages, posts and campus announcements'],
];

export default function AuthLayout({ children, title, subtitle, admin, footer }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className={`hidden p-12 text-white lg:flex lg:flex-col lg:justify-between ${admin ? 'bg-adminside' : 'bg-[#08679f]'}`}>
        <Logo light sub={admin ? 'Admin console' : undefined} />
        <div className="max-w-md">
          {admin ? (
            <>
              <h2 className="text-3xl font-bold">Keep campus safe, verified and running smoothly.</h2>
              <p className="mt-4 leading-relaxed text-white/75">Review verifications, handle reports, moderate content and publish announcements for the whole university.</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold leading-tight">One platform.<br />Everything campus.</h2>
              <p className="mt-3 max-w-sm text-base leading-relaxed text-white/85">Campus Life brings student services, trade, events and community together in one place.</p>
              <ul className="mt-10 space-y-4">
                {POINTS.map(([h, t]) => <li key={h} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white" aria-hidden="true" /><span><span className="block font-semibold">{h}</span><span className="block text-sm text-white/80">{t}</span></span></li>)}
              </ul>
            </>
          )}
        </div>
        <p className="text-xs text-white/65">© {new Date().getFullYear()} Campus Life</p>
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end"><Link to="/" className="lg:hidden"><Logo /></Link><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
