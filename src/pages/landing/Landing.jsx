import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Check, Menu, X, ChevronDown, Star, ShoppingBag, CalendarDays, Home, BookOpen, Briefcase, MapPin } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { ThemeToggle } from '../../components/common/Misc';
import { Badge, Avatar } from '../../components/common/Card';
import { FullScreenLoader } from '../../components/loaders/Skeletons';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useApi';
import { REVIEWS } from '../../constants/reviews';

const NAV = [['Features', '#features'], ['Preview', '#preview'], ['How it works', '#how'], ['Safety', '#safety'], ['Reviews', '#reviews'], ['FAQ', '#faq']];
const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8';

const FEATURES = [
  ['Marketplace', ShoppingBag, 'Buy, sell, rent or swap textbooks, electronics, furniture and more, only with other verified students.'],
  ['Events and clubs', CalendarDays, 'Find what is happening this week, register in a tap, and keep every ticket and reminder in one place.'],
  ['Housing and roommates', Home, 'Browse hostels and rooms on a map, see how far they are from campus, and find people to share with.'],
  ['Study groups', BookOpen, 'Start or join a group for any course. Set the schedule, invite members and keep everyone on the same page.'],
  ['Opportunities', Briefcase, 'Scholarships, internships, fellowships and campus jobs, with deadlines you can actually see coming.'],
  ['Around campus', MapPin, 'A campus map and directory, food vendors that show when they are open, and student services from people you can message.'],
];

const STEPS = [
  ['Create your account', 'Sign up with your university email. It takes under a minute and costs nothing.'],
  ['Get verified', 'Upload your student ID or admission letter. An administrator reviews it and adds a verified badge to your profile.'],
  ['Start using campus', 'Buy and sell, join events, find a room, message other students and follow campus announcements.'],
];

const SAFETY = [
  ['Verified students', 'Posting, registering and listing are for verified students, and the badge shows next to their name.'],
  ['Real people moderating', 'Report anything that looks wrong. Campus administrators review it and every action is logged.'],
  ['Your details stay yours', 'Your phone number is visible only to you and administrators, never on your public profile.'],
  ['Meet in the open', 'Campus Life does not process payments. Listings remind you to meet in public campus locations and check items first.'],
];

const FAQ = [
  ['Who can join Campus Life?', 'Students of participating universities. You sign up with your university email, then verify your student status.'],
  ['Does it cost anything?', 'Creating an account is free.'],
  ['How does verification work?', 'You upload a photo or PDF of your student ID or admission letter. A campus administrator reviews it and you are notified of the decision. Your document is stored privately and only administrators can open it.'],
  ['Do you handle payments?', 'No. Buyers and sellers agree the details between themselves and meet on campus. We recommend meeting in public places and checking items before you pay.'],
  ['Can my club or business use it?', 'Yes. Clubs and societies can have an organisation page with members and events, and student-run businesses can create a business profile and be listed in the campus directory.'],
  ['What if someone behaves badly?', 'Use the Report button on any post, listing or profile. Administrators can hide content, warn, suspend or ban accounts.'],
];

function useActiveSection(ids) {
  const [active, setActive] = useState('');
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-35% 0px -55% 0px' });
    els.forEach((el) => io.observe(el));
    const top = () => { if (window.scrollY < 200) setActive(''); };
    window.addEventListener('scroll', top, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', top); };
  }, [ids]);
  return active;
}
const NAV_IDS = NAV.map(([, h]) => h.slice(1));

function Header() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection(NAV_IDS);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className={`${wrap} flex h-16 items-center gap-6`}>
        <Link to="/" aria-label="Campus Life home"><Logo /></Link>
        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Sections">
          {NAV.map(([l, h]) => <a key={h} href={h} aria-current={active === h.slice(1) ? 'true' : undefined} className={`relative rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-fg ${active === h.slice(1) ? 'text-fg after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-brand' : 'text-muted'}`}>{l}</a>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="max-sm:hidden" />
          <Button to="/login" variant="ghost" className="max-sm:hidden">Log in</Button>
          <Button to="/register" className="max-sm:hidden">Create account</Button>
          <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-surface-2 md:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-surface md:hidden">
          <nav className={`${wrap} flex flex-col py-3`} aria-label="Sections">
            {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="border-b border-line py-3 font-medium last:border-0">{l}</a>)}
            <div className="mt-3 flex gap-2"><Button to="/register" className="flex-1">Create account</Button><Button to="/login" variant="secondary" className="flex-1">Log in</Button></div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="bg-bg">
      <div className={`${wrap} grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24`}>
        <div>
          <p className="mb-4 text-sm font-semibold text-brand">For students, by campus</p>
          <h1 className="text-4xl font-bold leading-[1.1] sm:text-5xl">Everything about campus life, in one place.</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">Buy and sell with people you can trust, find a room, join events and study groups, and hear about every opportunity before the deadline passes.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button to="/register" size="lg" iconRight={<ArrowRight size={18} />}>Create your account</Button>
            <Button to="/login" size="lg" variant="secondary">Log in</Button>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-muted"><Check size={16} className="text-brand" aria-hidden="true" />Free for students. Verified accounts only.</p>
        </div>
        <div className="relative pb-8 lg:pb-0">
          <img src="/images/campus-students.jpg" alt="Four students studying together at a table in a bright campus building" width="1100" height="825" className="aspect-[4/3] w-full rounded-lg object-cover" />
          <div className="absolute -bottom-0 left-4 right-4 rounded-lg border border-line bg-surface p-4 sm:left-6 sm:right-auto sm:w-80 lg:-bottom-6 lg:-left-6">
            <div className="flex items-center justify-between"><Badge tone="brand">Career</Badge><span className="text-xs font-medium text-subtle">This Friday</span></div>
            <p className="mt-2 font-semibold leading-snug">Career Fair: Internships and Graduate Roles</p>
            <p className="mt-1 text-sm text-muted">Sports Complex · 9:00 AM</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm"><span className="text-muted">Sample event</span><span className="font-medium text-brand">Register</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <div className="border-y border-line bg-surface">
      <ul className={`${wrap} grid grid-cols-2 gap-x-6 gap-y-3 py-5 text-sm font-medium md:grid-cols-4`}>
        {['Verified students only', 'Free to join', 'Moderated by campus administrators', 'Works on phone and desktop'].map((t) => <li key={t} className="flex items-center gap-2.5"><Check size={16} className="shrink-0 text-brand" aria-hidden="true" />{t}</li>)}
      </ul>
    </div>
  );
}

const PREVIEWS = [
  ['dashboard', 'Your dashboard', 'Announcements, upcoming events and fresh listings, all on one screen.', '/images/preview/dashboard.jpg'],
  ['events', 'Events', 'See what is on, check how full it is, and register in a tap.', '/images/preview/events.jpg'],
  ['groups', 'Study groups', 'Join a group for your course or start one for yours.', '/images/preview/groups.jpg'],
];

function Preview() {
  const [i, setI] = useState(0);
  const cur = PREVIEWS[i];
  return (
    <section id="preview" className="scroll-mt-16 bg-surface py-16 sm:py-24">
      <div className={wrap}>
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand">See it in action</p>
          <h2 className="mt-2 text-3xl font-bold">Clear, quick and made for your phone as much as your laptop.</h2>
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[17rem_1fr] lg:gap-12">
          <div role="tablist" aria-label="Product screens" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-0 lg:divide-y lg:divide-line lg:border-y lg:border-line lg:px-0">
            {PREVIEWS.map(([id, t, d], n) => (
              <button key={id} role="tab" type="button" aria-selected={n === i} onClick={() => setI(n)} className={`shrink-0 rounded-md border px-4 py-3 text-left transition-colors lg:rounded-none lg:border-0 lg:border-l-2 lg:py-5 ${n === i ? 'border-brand bg-surface lg:border-l-brand' : 'border-line text-muted hover:text-fg lg:border-l-transparent'}`}>
                <span className={`block font-semibold ${n === i ? 'text-fg' : ''}`}>{t}</span>
                <span className="mt-1 hidden text-sm leading-relaxed text-muted lg:block">{d}</span>
              </button>
            ))}
          </div>
          <figure>
            <div className="overflow-hidden rounded-lg border border-line bg-surface">
              <img key={cur[0]} src={cur[3]} alt={`${cur[1]} screen of Campus Life`} width="1280" height="800" className="aspect-[8/5] w-full object-cover object-top" loading="lazy" />
            </div>
            <figcaption className="mt-3 text-sm text-subtle">{cur[2]} Sample data shown.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-bg py-16 sm:py-24">
      <div className={wrap}>
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand">What you can do</p>
          <h2 className="mt-2 text-3xl font-bold">One account for the whole of campus.</h2>
          <p className="mt-3 text-lg text-muted">Stop hunting through group chats and noticeboards. Everything students need day to day is here, and it all works together.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, Icon, d], i) => (
            <div key={t} className="group relative flex flex-col rounded-2xl border border-line bg-surface p-7 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand hover:shadow-lg">
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white"><Icon size={24} aria-hidden="true" /></span>
                <span className="text-sm font-semibold text-subtle">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="mt-6 text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function How() {
  return (
    <section id="how" className="scroll-mt-16 bg-[#08679f] py-16 text-white sm:py-24">
      <div className={wrap}>
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-white/80">How it works</p>
          <h2 className="mt-2 text-3xl font-bold">From sign-up to your first meet-up in three steps.</h2>
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative flex flex-col rounded-2xl border border-white/25 bg-white/10 p-7 transition duration-200 hover:-translate-y-1 hover:border-white/60 hover:bg-white/15">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold text-[#08679f]">{i + 1}</span>
                {i < STEPS.length - 1 && <span aria-hidden="true" className="hidden h-px flex-1 border-t-2 border-dashed border-white/40 md:block" />}
              </div>
              <h3 className="mt-6 text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-white/85">{d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12"><Link to="/register" className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 font-semibold text-[#08679f] hover:bg-white/90">Create your account <ArrowRight size={18} /></Link></div>
      </div>
    </section>
  );
}

function Safety() {
  return (
    <section id="safety" className="scroll-mt-16 bg-bg py-16 sm:py-24">
      <div className={`${wrap} grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20`}>
        <div>
          <p className="text-sm font-semibold text-brand">Trust and safety</p>
          <h2 className="mt-2 text-3xl font-bold">A community you can rely on.</h2>
          <p className="mt-3 text-lg text-muted">Marketplaces and message boards only work when people trust each other. Campus Life is built around that.</p>
          <div className="mt-8 rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center gap-3"><Avatar name="Amara Okafor" size="lg" /><div><p className="font-semibold">Amara Okafor <Badge tone="ok" icon={Check} className="ml-1 align-middle">Verified student</Badge></p><p className="text-sm text-muted">Computer Science · 300 Level</p></div></div>
            <p className="mt-3 border-t border-line pt-3 text-sm text-subtle">Example profile. The badge appears after an administrator approves your student ID.</p>
          </div>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {SAFETY.map(([t, d]) => (
            <div key={t} className="py-6 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-6">
              <dt className="text-lg font-semibold">{t}</dt>
              <dd className="mt-1 leading-relaxed text-muted sm:mt-0">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Groups() {
  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className={`${wrap} grid items-center gap-10 lg:grid-cols-2 lg:gap-20`}>
        <div>
          <p className="text-sm font-semibold text-brand">Clubs and student businesses</p>
          <h2 className="mt-2 text-3xl font-bold">Run your club or business where students already are.</h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">Give your society a home with members and events, or list your food stall, print shop or service with a profile students can message.</p>
          <ul className="mt-6 space-y-3">
            {['Publish events and manage registrations', 'Add members and keep them informed', 'Show up in the campus directory and map', 'Earn a verified-business badge'].map((t) => <li key={t} className="flex items-start gap-3"><Check size={18} className="mt-1 shrink-0 text-brand" aria-hidden="true" /><span>{t}</span></li>)}
          </ul>
          <div className="mt-8"><Button to="/register" size="lg" variant="secondary" iconRight={<ArrowRight size={18} />}>Get started</Button></div>
        </div>
        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-bg p-5 sm:p-6">
            <p className="text-xs font-semibold text-subtle">Sample business profile</p>
            <div className="mt-4 flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-[#08679f] text-lg font-bold text-white" aria-hidden="true">PH</span>
              <div className="min-w-0"><p className="font-semibold">Campus Print Hub <Badge tone="info" icon={Star} className="ml-1 align-middle">Verified</Badge></p><p className="text-sm text-muted">Printing and stationery · Student Union Building</p></div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
              <div><dd className="font-semibold text-ok">Open now</dd><dt className="text-xs text-subtle">8am to 6pm</dt></div>
              <div><dd className="font-semibold">On the map</dd><dt className="text-xs text-subtle">Campus directory</dt></div>
              <div><dd className="font-semibold">Message</dd><dt className="text-xs text-subtle">Direct to owner</dt></div>
            </dl>
          </div>
          <div className="rounded-lg border border-line bg-bg p-5 sm:p-6">
            <p className="text-xs font-semibold text-subtle">Sample club event</p>
            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md border border-line bg-surface text-center"><span className="text-xs font-semibold leading-none text-brand">Dec</span><span className="mt-0.5 text-xl font-bold leading-tight">12</span></div>
              <div className="min-w-0 flex-1"><p className="font-semibold">Photography Walk and Portfolio Review</p><p className="text-sm text-muted">Photo Society · Library Steps · 4:00 PM</p></div>
              <Badge tone="ok" icon={Check}>Registered</Badge>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Reviews() {
  const feat = REVIEWS.find((r) => r.featured) || REVIEWS[0];
  const rest = REVIEWS.filter((r) => r !== feat);
  const Who = ({ r }) => (
    <figcaption className="mt-5 flex items-center gap-3">
      <Avatar name={r.name} size="md" />
      <div className="min-w-0 text-sm"><p className="font-semibold">{r.name}{r.sample && <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-subtle">Sample review</span>}</p><p className="text-muted">{r.detail}</p></div>
    </figcaption>
  );
  return (
    <section id="reviews" className="scroll-mt-16 bg-bg py-16 sm:py-24">
      <div className={wrap}>
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand">Reviews</p>
          <h2 className="mt-2 text-3xl font-bold">What students and clubs say.</h2>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <figure className="border-l-4 border-brand pl-6 sm:pl-8">
            <blockquote className="text-2xl font-semibold leading-snug sm:text-3xl">"{feat.quote}"</blockquote>
            <Who r={feat} />
          </figure>
          <div className="divide-y divide-line border-y border-line">
            {rest.map((r) => (
              <figure key={r.quote} className="py-6 first:pt-6">
                <blockquote className="leading-relaxed text-fg">"{r.quote}"</blockquote>
                <Who r={r} />
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 bg-surface py-16 sm:py-24">
      <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20`}>
        <div>
          <p className="text-sm font-semibold text-brand">Questions</p>
          <h2 className="mt-2 text-3xl font-bold">Good to know before you join.</h2>
          <p className="mt-3 text-muted">Still unsure? Create an account and ask in the community feed.</p>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronDown size={20} className="shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-bg py-16 sm:py-20">
      <div className={wrap}>
        <div className="flex flex-col items-start justify-between gap-8 rounded-lg bg-[#08679f] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center md:py-12">
          <div className="max-w-xl"><h2 className="text-3xl font-bold">Join your campus community today.</h2><p className="mt-2 text-lg text-white/85">Create a free account and get verified in a few minutes.</p></div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="/register" className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-white px-6 font-semibold text-[#08679f] transition-colors hover:bg-white/90">Create account <ArrowRight size={18} /></Link>
            <Link to="/login" className="inline-flex h-12 items-center justify-center rounded-md border border-white/50 px-6 font-semibold text-white transition-colors hover:bg-white/10">Log in</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mobile-only bar that appears once the hero has scrolled out of view. */
function StickyCta({ watch }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = watch.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el); return () => io.disconnect();
  }, [watch]);
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface p-3 transition-transform duration-200 md:hidden ${show ? 'translate-y-0' : 'translate-y-full'}`} aria-hidden={!show}>
      <div className="flex gap-2"><Button to="/register" className="flex-1" tabIndex={show ? 0 : -1}>Create account</Button><Button to="/login" variant="secondary" className="flex-1" tabIndex={show ? 0 : -1}>Log in</Button></div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="bg-[#0b2a3d] text-white">
      <div className={`${wrap} grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr]`}>
        <div className="max-w-xs"><Logo light /><p className="mt-4 text-sm leading-relaxed text-white/70">One platform for student life: trade, events, housing, study groups and community.</p></div>
        {[
          ['Platform', [['Features', '#features'], ['Preview', '#preview'], ['How it works', '#how'], ['Trust and safety', '#safety']]],
          ['Account', [['Create account', '/register'], ['Log in', '/login'], ['Forgot password', '/forgot-password']]],
          ['Help', [['FAQ', '#faq'], ['Admin sign-in', '/admin/login']]],
        ].map(([h, links]) => (
          <div key={h}>
            <h3 className="text-sm font-semibold text-white">{h}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([l, to]) => <li key={l}>{to.startsWith('#') ? <a href={to} className="text-white/70 hover:text-white">{l}</a> : <Link to={to} className="text-white/70 hover:text-white">{l}</Link>}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/15"><div className={`${wrap} flex flex-col gap-2 py-5 text-xs text-white/60 sm:flex-row sm:justify-between`}><p>© {new Date().getFullYear()} Campus Life. All rights reserved.</p><p>Made for students.</p></div></div>
    </footer>
  );
}

export default function Landing() {
  useDocumentTitle('Campus Life - One platform. Everything campus.');
  const { status, user, session } = useAuth();
  const heroRef = useRef(null);
  if (status === 'loading') return <FullScreenLoader />;
  // Anyone signed in never sees the marketing page: send them to their home.
  // `blocked` (e.g. server unreachable or suspended) goes to /dashboard, whose guard shows the explanation and a retry/sign-out.
  if (status === 'needs_profile') return <Navigate to="/onboarding" replace />;
  if (status === 'ready') return <Navigate to={user?.roles?.includes('admin') ? '/admin' : '/dashboard'} replace />;
  if (status === 'blocked' || session) return <Navigate to="/dashboard" replace />;
  return (
    <div className="min-h-screen bg-bg text-fg">
      <Header />
      <main><div ref={heroRef}><Hero /></div><TrustStrip /><Features /><Preview /><How /><Safety /><Groups /><Reviews /><Faq /><FinalCta /></main>
      <Footer />
      <StickyCta watch={heroRef} />
    </div>
  );
}
