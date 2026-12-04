import { Link } from 'react-router-dom';
import Logo from '../common/Logo';
import { ThemeToggle } from '../common/Misc';

const POINTS = [
  ['Marketplace', 'Buy, sell, rent and swap with verified students.'],
  ['Events & opportunities', 'Register for events, clubs, internships and gigs.'],
  ['Housing & study', 'Find hostels, roommates and study groups.'],
  ['Community', 'Message, post and connect across campus.'],
];

export default function AuthLayout({ children, title, subtitle, admin, footer }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className={`hidden p-12 text-white lg:flex lg:flex-col lg:justify-between ${admin ? 'bg-adminside' : 'bg-brand'}`}>
        <Logo light sub={admin ? 'Admin console' : undefined} />
        <div className="max-w-md">
          {admin ? (
            <>
              <h2 className="text-3xl font-bold">Keep campus safe, verified and running smoothly.</h2>
              <p className="mt-4 leading-relaxed text-white/75">Review verifications, handle reports, moderate content and publish announcements for the whole university.</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold">One platform. Everything campus.</h2>
              <dl className="mt-8 divide-y divide-white/20 border-y border-white/20">
                {POINTS.map(([h, t]) => <div key={h} className="py-3.5"><dt className="font-semibold">{h}</dt><dd className="mt-0.5 text-sm text-white/75">{t}</dd></div>)}
              </dl>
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
