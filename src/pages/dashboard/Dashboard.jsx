import { Link } from 'react-router-dom';
import { ShoppingBag, CalendarDays, MessagesSquare, Users, GraduationCap, Handshake, Bell, ShieldCheck, ArrowRight, Plus, Search, Clock, XCircle, Heart, MessageCircle } from 'lucide-react';
import { Card, PersonChip } from '../../components/common/Card';
import { Section, Stat, StatStrip, ErrorState } from '../../components/common/Feedback';
import Button from '../../components/common/Button';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { ListingCard, EventCard, NewsCard, OpportunityCard } from '../../features/cards';
import Img from '../../components/common/Img';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { dashboardApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { timeAgo, truncate } from '../../utils/format';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function VerificationCard({ status, note }) {
  const cfg = {
    approved: null,
    pending: { icon: Clock, tone: 'border-warn text-warn', title: 'Verification under review', text: 'An administrator is reviewing your document. We\'ll notify you as soon as there\'s a decision.', cta: 'View status' },
    rejected: { icon: XCircle, tone: 'border-bad text-bad', title: 'Verification needs attention', text: note || 'Your last submission was not accepted. Please upload a clearer document.', cta: 'Resubmit' },
    none: { icon: ShieldCheck, tone: 'border-brand text-brand', title: 'Get verified', text: 'Verified students can register for events, post in the community and list items. Upload your student ID or admission letter.', cta: 'Start verification' },
  }[status];
  if (!cfg) return null;
  return (
    <div className={`flex flex-col gap-3 border-l-4 py-3 pl-4 sm:flex-row sm:items-center ${cfg.tone}`}>
      <div className="flex-1"><h3 className="flex items-center gap-2 font-bold text-fg"><cfg.icon size={18} className="shrink-0" />{cfg.title}</h3><p className="mt-0.5 text-sm text-muted">{cfg.text}</p></div>
      <Button to="/verification" variant={status === 'pending' ? 'secondary' : 'primary'}>{cfg.cta}</Button>
    </div>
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
    { to: '/marketplace?tab=browse', label: 'Marketplace', icon: ShoppingBag }, { to: '/events', label: 'Events', icon: CalendarDays },
    { to: '/accommodation', label: 'Find a room', icon: Search }, { to: '/study-groups', label: 'Study groups', icon: GraduationCap },
    { to: '/community', label: 'Community', icon: MessagesSquare }, { to: '/roommates', label: 'Roommates', icon: Users },
  ];
  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-5 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-subtle">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{greet()}, {user.full_name.split(' ')[0]}</h1>
          <p className="mt-1.5 max-w-xl text-muted">{user.department} · {user.level === 'Postgraduate' ? user.level : `${user.level} Level`}. Here's what's happening around campus today.</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button to="/marketplace" icon={Plus}>Sell something</Button><Button to="/community" variant="secondary" icon={MessageCircle}>Post to community</Button></div>
      </header>

      <VerificationCard status={d.verification_status} note={null} />

      <StatStrip>
        <Stat label="Events registered" value={d.summary.registered_events ?? '-'}  to="/events?tab=registered" />
        <Stat label="My active listings" value={d.summary.my_listings ?? '-'} to="/marketplace?tab=mine" />
        <Stat label="Study groups" value={d.summary.study_groups ?? '-'}  to="/study-groups?tab=mine" />
        <Stat label="Organizations" value={d.summary.organizations ?? '-'}  to="/organizations?tab=mine" />
        <Stat label="Unread alerts" value={unread}  to="/notifications" />
      </StatStrip>

      <nav aria-label="Quick links" className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
                {actions.map((a) => <Link key={a.to} to={a.to} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 font-medium text-fg transition-colors hover:border-brand hover:text-brand"><a.icon size={16} />{a.label}</Link>)}
      </nav>

      <div className="grid gap-x-10 gap-y-10 xl:grid-cols-3">
        <div className="space-y-8 xl:col-span-2">
          <Section title="Campus news" action={<Link to="/announcements" className="flex items-center gap-1 text-sm font-semibold text-brand">All <ArrowRight size={15} /></Link>}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">{d.announcements.length ? d.announcements.slice(0, 3).map((a) => <NewsCard key={a.id} item={a} />) : <p className="text-sm text-muted">No news right now.</p>}</div>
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
            <div>{d.opportunities.map((o) => <OpportunityCard key={o.id} item={o} compact />)}</div>
          </Section>
          <Section title="From the community" action={<Link to="/community" className="flex items-center gap-1 text-sm font-semibold text-brand">Feed <ArrowRight size={15} /></Link>}>
            <div className="space-y-3">
              {d.community_posts.map((p) => (
                <Card key={p.id} className="p-4">
                  <div className="flex items-center justify-between"><PersonChip person={p.author} size="sm" sub={timeAgo(p.created_at)} /></div>
                  <Link to="/community" className="mt-2 block text-sm text-muted hover:text-fg">{truncate(p.content, 140)}</Link>
                  {p.media?.length > 0 && <Link to="/community" className="mt-3 block"><Img path={p.media[0]} alt="" seed={p.id} className="aspect-[16/9] rounded-md" /></Link>}
                  <div className="mt-2 flex gap-4 text-xs text-subtle"><span className="flex items-center gap-1"><Heart size={13} />{p.likes_count}</span><span className="flex items-center gap-1"><MessageCircle size={13} />{p.comments_count}</span></div>
                </Card>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
