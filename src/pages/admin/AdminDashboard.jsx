import { Link } from 'react-router-dom';
import { Users, BadgeCheck, FileCheck2, Flag, ArrowRight, Newspaper } from 'lucide-react';
import { Card, StatusBadge, PersonChip } from '../../components/common/Card';
import { PageHeader, Stat, StatStrip, Section, ErrorState, EmptyState } from '../../components/common/Feedback';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { adminApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { ADMIN_FEATURES } from './contentFeatures';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/format';
import { labelOf as lbl, REPORT_REASONS } from '../../constants/enums';

const totalOf = (p) => Promise.resolve(p).then((r) => r.meta?.total ?? (r.data || []).length).catch(() => null);

/** How much content each part of Campus Life holds, each tile opening the screen that manages it. */
function ContentOverview() {
  const { data } = useApi(async () => {
    // One request on the real server; if it is not there yet, count each list instead.
    if (!CONFIG.useMockApi) {
      try { const r = await adminApi.contentCounts(); return { data: [...ADMIN_FEATURES.map((f) => r.data[f.key] ?? null), r.data.news_pending ?? null] }; } catch { /* fall back below */ }
    }
    return { data: await Promise.all([...ADMIN_FEATURES.map((f) => totalOf(f.api.list({ limit: 1 }))), CONFIG.useMockApi ? null : totalOf(adminApi.announcements.list({ status: 'pending', limit: 1 }))]) };
  });
  const pendingNews = data ? data[ADMIN_FEATURES.length] : null;
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="text-lg font-bold">Content on campus</h2><p className="text-sm text-muted">Open any part to look over and remove what people posted.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Link to="/admin/announcements" className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-brand"><Newspaper size={20} className="shrink-0 text-brand" aria-hidden /><div className="min-w-0"><p className="text-2xl font-bold leading-none">{data ? (pendingNews ?? '-') : <span className="inline-block h-6 w-10 animate-pulse rounded bg-surface-2 align-middle" aria-label="Loading" />}</p><p className="mt-1 text-sm text-muted">News waiting for approval</p></div></Link>
        {ADMIN_FEATURES.map((f, i) => (
          <Link key={f.key} to={`/admin/content/${f.key}`} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-brand"><f.icon size={20} className="shrink-0 text-brand" aria-hidden /><div className="min-w-0"><p className="text-2xl font-bold leading-none">{data ? (data[i] ?? '-') : <span className="inline-block h-6 w-10 animate-pulse rounded bg-surface-2 align-middle" aria-label="Loading" />}</p><p className="mt-1 truncate text-sm text-muted">{f.label}</p></div></Link>
        ))}
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  useDocumentTitle('Admin overview'); const { user } = useAuth();
  const { data: d, loading, error, reload } = useApi(() => adminApi.dashboard());
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !d) return <PageSkeleton />;
  const t = d.totals;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.full_name.split(' ')[0]}`} subtitle="Here's the state of Campus Life right now." />
      <StatStrip>
        <Stat label="Total users" value={t.users} icon={Users} hint={`${t.suspended_users} suspended/banned`} />
        <Stat label={d.limited ? 'Active users' : 'Verified students'} value={d.limited ? t.active_users : t.verified_users} icon={BadgeCheck} tone="ok" hint={d.limited ? `${t.deleted_users} deleted` : `${Math.round((t.verified_users / Math.max(1, t.users)) * 100)}% of users`} />
        <Stat label="Pending verifications" value={t.pending_verifications} icon={FileCheck2} tone="warn" to="/admin/verifications" />
        <Stat label="Open reports" value={t.open_reports} icon={Flag} tone="bad" to="/admin/reports" />
      </StatStrip>
      <ContentOverview />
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
