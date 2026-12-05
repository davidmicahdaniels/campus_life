import { Link } from 'react-router-dom';
import { Users, BadgeCheck, FileCheck2, Flag, ShoppingBag, CalendarDays, MessagesSquare, Building2, ArrowRight, GraduationCap, Handshake, Store } from 'lucide-react';
import { Card, StatusBadge, PersonChip } from '../../components/common/Card';
import { PageHeader, Stat, StatStrip, Section, ErrorState, EmptyState } from '../../components/common/Feedback';
import { LineChart, BarList } from '../../components/common/Charts';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { adminApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/format';
import { labelOf as lbl, REPORT_REASONS } from '../../constants/enums';

export default function AdminDashboard() {
  useDocumentTitle('Admin overview'); const { user } = useAuth();
  const { data: d, loading, error, reload } = useApi(() => adminApi.dashboard());
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !d) return <PageSkeleton />;
  const t = d.totals;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.full_name.split(' ')[0]}`} subtitle="Here’s the state of Campus Life right now." />
      <StatStrip>
        <Stat label="Total users" value={t.users} icon={Users} hint={`${t.suspended_users} suspended/banned`} />
        <Stat label={d.limited ? 'Active users' : 'Verified students'} value={d.limited ? t.active_users : t.verified_users} icon={BadgeCheck} tone="ok" hint={d.limited ? `${t.deleted_users} deleted` : `${Math.round((t.verified_users / Math.max(1, t.users)) * 100)}% of users`} />
        <Stat label="Pending verifications" value={t.pending_verifications} icon={FileCheck2} tone="warn" to="/admin/verifications" />
        <Stat label="Open reports" value={t.open_reports} icon={Flag} tone="bad" to="/admin/reports" />
      </StatStrip>
      {!d.limited && <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-y border-line py-3">
        {[[ShoppingBag, t.listings, 'Listings'], [CalendarDays, t.events, 'Events'], [MessagesSquare, t.posts, 'Posts'], [Building2, t.accommodations, 'Accommodation'], [GraduationCap, t.groups, 'Study groups'], [Store, t.vendors, 'Businesses']].map(([I, n, l]) => (
          <div key={l} className="flex items-baseline gap-2"><p className="text-lg font-bold">{n}</p><p className="text-sm text-muted">{l}</p></div>))}
      </div>}
      {!d.limited && <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2"><h2 className="mb-4 text-lg font-bold">Activity · last 14 days</h2>
          <LineChart series={[{ name: 'New users', color: 'var(--brand)', data: d.activity.users }, { name: 'Posts', color: 'var(--fg)', data: d.activity.posts }, { name: 'Listings', color: '#5aa6cf', data: d.activity.listings }, { name: 'Event sign-ups', color: 'var(--fg-subtle)', data: d.activity.registrations }]} /></Card>
        <Card className="p-5"><h2 className="mb-4 text-lg font-bold">Content by type</h2><BarList items={d.content_breakdown} /><p className="mt-5 flex items-center gap-2 text-xs text-subtle"><Handshake size={14} />{t.organizations} organizations · {t.opportunities} opportunities</p></Card>
      </div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Section title="Awaiting verification" action={<Link to="/admin/verifications" className="flex items-center gap-1 text-sm font-semibold text-brand">Review all <ArrowRight size={15} /></Link>}>
          <Card className="divide-y divide-line">{d.recent_verifications.length ? d.recent_verifications.map((v) => <Link key={v.id} to="/admin/verifications" className="flex items-center justify-between gap-3 p-4 hover:bg-surface-2"><PersonChip person={v.student} link={false} sub={v.student.email} /><span className="shrink-0 text-xs text-subtle">{timeAgo(v.created_at)}</span></Link>) : <EmptyState compact title="All caught up" message="No pending verification requests." className="m-4 border-0" />}</Card>
        </Section>
        <Section title="Open reports" action={<Link to="/admin/reports" className="flex items-center gap-1 text-sm font-semibold text-brand">Review all <ArrowRight size={15} /></Link>}>
          <Card className="divide-y divide-line">{d.recent_reports.length ? d.recent_reports.map((r) => <Link key={r.id} to="/admin/reports" className="flex items-center justify-between gap-3 p-4 hover:bg-surface-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{lbl(REPORT_REASONS, r.reason)} <span className="font-normal text-subtle">· {r.content_type.replace('_', ' ')}</span></p><p className="truncate text-xs text-muted">Reported by {r.reporter?.full_name} · {timeAgo(r.created_at)}</p></div><StatusBadge status={r.status} /></Link>) : <EmptyState compact title="No open reports" className="m-4 border-0" />}</Card>
        </Section>
      </div>
    </>
  );
}
