import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import Logo from '../common/Logo';
import { ThemeToggle } from '../common/Misc';

const POINTS = ['Marketplace for verified students', 'Events, clubs and opportunities', 'Hostels, roommates and study groups', 'Campus announcements and community'];

const ADMIN_POINTS = ['Approve student verifications', 'Review and act on reports', 'Moderate content and users', 'Publish campus announcements'];

export default function AuthLayout({ children, title, subtitle, admin, footer }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-[#0b2a3d] text-white lg:flex lg:flex-col">
        <img src={admin ? '/images/university-gate.jpg' : '/images/campus-students.jpg'} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(0deg, rgba(${admin ? '11,42,61' : '8,103,159'},.97) 0%, rgba(${admin ? '11,42,61' : '8,103,159'},.93) 36%, rgba(${admin ? '11,42,61' : '8,103,159'},.55) 58%, rgba(${admin ? '11,42,61' : '8,103,159'},.15) 78%, rgba(${admin ? '11,42,61' : '8,103,159'},.8) 100%)` }} />
        <div className="relative flex flex-1 flex-col p-12">
          <Logo light sub={admin ? 'Admin console' : undefined} />
          <div className="mt-auto max-w-lg">
            {admin ? (
              <>
                <h2 className="text-4xl font-bold leading-tight">Keep campus safe, verified and running smoothly.</h2>
                <p className="mt-4 text-lg leading-relaxed text-white/90">Review verifications, handle reports, moderate content and publish announcements for the whole university.</p>
                <ul className="mt-8 grid max-w-md gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {ADMIN_POINTS.map((t) => <li key={t} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><span className="text-white/95">{t}</span></li>)}
                </ul>
              </>
            ) : (
              <>
                <h2 className="text-4xl font-bold leading-tight">One platform.<br />Everything campus.</h2>
                <p className="mt-4 text-lg leading-relaxed text-white/90">Student services, trade, events and community, together in one place.</p>
                <ul className="mt-8 grid max-w-md gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {POINTS.map((t) => <li key={t} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><span className="text-white/95">{t}</span></li>)}
                </ul>
              </>
            )}
          </div>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end"><Link to="/" className="lg:hidden"><Logo /></Link><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
        </div>
        <p className="text-center text-xs text-subtle">© {new Date().getFullYear()} Campus Life</p>
      </main>
    </div>
  );
}
