import { Link } from 'react-router-dom';
import { ShoppingBag, CalendarDays, MessagesSquare, Users, GraduationCap, Handshake, Bell, ShieldCheck, ArrowRight, Plus, Search, Clock, XCircle, Heart, MessageCircle } from 'lucide-react';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { Section, Stat, ErrorState } from '../../components/common/Feedback';
import Button from '../../components/common/Button';
import { Skeleton, PageSkeleton } from '../../components/loaders/Skeletons';
import { ListingCard, EventCard, AnnouncementCard, OpportunityCard } from '../../features/cards';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { dashboardApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { timeAgo, truncate } from '../../utils/format';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function VerificationCard({ status, note }) {
  const cfg = {
    approved: null,
    pending: { icon: Clock, tone: 'bg-warn-soft text-warn', title: 'Verification under review', text: 'An administrator is reviewing your document. We’ll notify you as soon as there’s a decision.', cta: 'View status' },
    rejected: { icon: XCircle, tone: 'bg-bad-soft text-bad', title: 'Verification needs attention', text: note || 'Your last submission was not accepted. Please upload a clearer document.', cta: 'Resubmit' },
    none: { icon: ShieldCheck, tone: 'bg-brand-soft text-brand', title: 'Get verified', text: 'Verified students can register for events, post in the community and list items. Upload your student ID or admission letter.', cta: 'Start verification' },
  }[status];
  if (!cfg) return null;
  return (
    <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${cfg.tone}`}><cfg.icon size={24} /></span>
      <div className="flex-1"><h3 className="font-bold">{cfg.title}</h3><p className="text-sm text-muted">{cfg.text}</p></div>
      <Button to="/verification" variant={status === 'pending' ? 'secondary' : 'primary'}>{cfg.cta}</Button>
    </Card>
  );
}

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth(); const { unread, tick } = useNotifications();
  const { data, loading, error, reload } = useApi(() => dashboardApi.get(), [tick]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <PageSkeleton />;
  const d = data;
  const actions = [
    { to: '/marketplace?tab=browse', label: 'Marketplace', icon: ShoppingBag, c: 'bg-brand-soft text-brand' }, { to: '/events', label: 'Events', icon: CalendarDays, c: 'bg-accent-soft text-accent' },
    { to: '/accommodation', label: 'Find a room', icon: Search, c: 'bg-info-soft text-info' }, { to: '/study-groups', label: 'Study groups', icon: GraduationCap, c: 'bg-ok-soft text-ok' },
    { to: '/community', label: 'Community', icon: MessagesSquare, c: 'bg-warn-soft text-warn' }, { to: '/roommates', label: 'Roommates', icon: Users, c: 'bg-bad-soft text-bad' },
  ];
  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-orange-500 p-6 text-white shadow-pop sm:p-8">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <p className="relative text-sm font-medium text-white/80">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="relative mt-1 text-2xl font-extrabold sm:text-4xl">{greet()}, {user.full_name.split(' ')[0]} 👋</h1>
        <p className="relative mt-2 max-w-xl text-white/85">{user.department} · {user.level === 'Postgraduate' ? user.level : `${user.level} Level`}. Here’s what’s happening around campus today.</p>
        <div className="relative mt-5 flex flex-wrap gap-2"><Button to="/marketplace" variant="secondary" icon={Plus} size="sm">Sell something</Button><Button to="/community" variant="secondary" size="sm" icon={MessageCircle}>Post to community</Button></div>
      </div>

      <VerificationCard status={d.verification_status} note={null} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Events registered" value={d.summary.registered_events} icon={CalendarDays} tone="accent" to="/events?tab=registered" />
        <Stat label="My active listings" value={d.summary.my_listings} icon={ShoppingBag} to="/marketplace?tab=mine" />
        <Stat label="Study groups" value={d.summary.study_groups} icon={GraduationCap} tone="ok" to="/study-groups?tab=mine" />
        <Stat label="Organizations" value={d.summary.organizations} icon={Handshake} tone="info" to="/organizations?tab=mine" />
        <Stat label="Unread alerts" value={unread} icon={Bell} tone="warn" to="/notifications" />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {actions.map((a) => <Link key={a.to} to={a.to} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-3 text-center text-xs font-semibold shadow-card transition hover:-translate-y-0.5 hover:border-brand/40"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${a.c}`}><a.icon size={20} /></span>{a.label}</Link>)}
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        <div className="space-y-8 xl:col-span-2">
          <Section title="Announcements" action={<Link to="/announcements" className="flex items-center gap-1 text-sm font-semibold text-brand">All <ArrowRight size={15} /></Link>}>
            <div className="grid gap-3">{d.announcements.length ? d.announcements.map((a) => <AnnouncementCard key={a.id} item={a} />) : <p className="text-sm text-muted">No announcements right now.</p>}</div>
          </Section>
          <Section title="Upcoming events" action={<Link to="/events" className="flex items-center gap-1 text-sm font-semibold text-brand">Browse <ArrowRight size={15} /></Link>}>
            {d.upcoming_events.length ? <div className="grid gap-4 sm:grid-cols-2">{d.upcoming_events.slice(0, 4).map((e) => <EventCard key={e.id} item={e} />)}</div> : <p className="text-sm text-muted">No upcoming events.</p>}
          </Section>
          <Section title="Fresh on the marketplace" action={<Link to="/marketplace" className="flex items-center gap-1 text-sm font-semibold text-brand">See all <ArrowRight size={15} /></Link>}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{d.marketplace_listings.map((l) => <ListingCard key={l.id} item={l} />)}</div>
          </Section>
        </div>
        <div className="space-y-8">
          <Section title="Closing soon" action={<Link to="/opportunities" className="flex items-center gap-1 text-sm font-semibold text-brand">More <ArrowRight size={15} /></Link>}>
            <div className="space-y-3">{d.opportunities.map((o) => <OpportunityCard key={o.id} item={o} compact />)}</div>
          </Section>
          <Section title="From the community" action={<Link to="/community" className="flex items-center gap-1 text-sm font-semibold text-brand">Feed <ArrowRight size={15} /></Link>}>
            <div className="space-y-3">
              {d.community_posts.map((p) => (
                <Card key={p.id} className="p-4">
                  <div className="flex items-center justify-between"><PersonChip person={p.author} size="sm" sub={timeAgo(p.created_at)} /></div>
                  <Link to="/community" className="mt-2 block text-sm text-muted hover:text-fg">{truncate(p.content, 140)}</Link>
                  <div className="mt-2 flex gap-4 text-xs text-subtle"><span className="flex items-center gap-1"><Heart size={13} />{p.likes_count}</span><span className="flex items-center gap-1"><MessageCircle size={13} />{p.comments_count}</span></div>
                </Card>
              ))}
            </div>
          </Section>
        </div>
      </div>
      {loading && <Skeleton className="h-0" />}
      <Badge className="hidden" />
    </div>
  );
}
