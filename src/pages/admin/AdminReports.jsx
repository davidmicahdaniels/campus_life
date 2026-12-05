import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, ExternalLink, Gavel } from 'lucide-react';
import { Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { PageHeader, ErrorState, KV, Section } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import Tabs from '../../components/common/Tabs';
import { Drawer } from '../../components/modals/Modal';
import { Select, Textarea } from '../../components/forms/Fields';
import { Skeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { adminApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../context/ToastContext';
import { REPORT_REASONS, REPORT_CONTENT_TYPES, MODERATION_ACTIONS, labelOf } from '../../constants/enums';
import { contentLink } from '../../utils/links';
import { fmtDateTime, timeAgo, truncate } from '../../utils/format';

function ReportDrawer({ id, onClose, onChanged }) {
  const toast = useToast();
  const { data: r, loading, error, reload } = useApi(() => adminApi.report(id), [id]);
  const [action, setAction] = useState(''); const [reason, setReason] = useState(''); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false);
  const closed = r && ['resolved', 'dismissed'].includes(r.status);
  const link = r && r.content?.exists ? contentLink(r.content_type, r.content_id) : null;
  const choices = MODERATION_ACTIONS.filter((a) => (r?.content_type === 'user' ? ['warn_user', 'suspend_user', 'dismiss'] : ['hide_content', 'remove_content', 'warn_user', 'suspend_user', 'dismiss']).includes(a.value));
  async function apply() {
    const e = {}; if (!action) e.action = 'Choose an action'; if (reason.trim().length < 5) e.reason = 'Reason must be at least 5 characters'; setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { const x = await adminApi.recordAction({ report_id: id, action, reason: reason.trim() }); toast.success(x.message); setAction(''); setReason(''); onChanged(); reload({ silent: true }); } catch (er) { setErrs(er.fieldErrors || {}); toast.error(er.message); } finally { setBusy(false); }
  }
  async function setStatus(status) { try { await adminApi.updateReport(id, { status }); toast.success(`Marked as ${status}`); onChanged(); reload({ silent: true }); } catch (e) { toast.error(e.message); } }
  return (
    <Drawer open onClose={onClose} title="Report details" width="sm:max-w-xl">
      {error ? <ErrorState error={error} onRetry={reload} /> : loading || !r ? <Skeleton className="h-96" /> : (
        <div className="space-y-6">
          <div className="flex items-center justify-between"><div className="flex flex-wrap gap-2"><Badge tone="bad">{labelOf(REPORT_REASONS, r.reason)}</Badge><Badge>{labelOf(REPORT_CONTENT_TYPES, r.content_type)}</Badge></div><StatusBadge status={r.status} /></div>
          {r.details && <blockquote className="rounded-lg border-l-4 border-bad bg-surface-2 p-4 text-sm italic text-muted">“{r.details}”</blockquote>}
          <div className="grid gap-4 sm:grid-cols-2"><div><p className="mb-1.5 text-xs font-bold text-subtle">Reported by</p><PersonChip person={r.reporter} link={false} size="sm" /></div><div><p className="mb-1.5 text-xs font-bold text-subtle">Reported user</p>{r.reported_user ? <PersonChip person={r.reported_user} link={false} size="sm" /> : <span className="text-sm text-muted">—</span>}</div></div>
          <Section title="Reported content"><div className="rounded-lg border border-line p-4">{r.content.exists ? <><p className="text-sm font-medium">{truncate(r.content.title, 220)}</p><div className="mt-2 flex items-center gap-3 text-xs text-muted"><span>Status: <b className="text-fg">{r.content.status ?? 'n/a'}</b></span>{link && <Link to={link} target="_blank" className="flex items-center gap-1 font-semibold text-brand">Open <ExternalLink size={12} /></Link>}</div></> : <p className="text-sm text-muted">This content no longer exists.</p>}</div></Section>
          <KV label="Submitted">{fmtDateTime(r.created_at)}</KV>
          {r.actions?.length > 0 && <Section title="Actions taken"><ul className="space-y-2">{r.actions.map((a) => <li key={a.id} className="rounded-md border border-line p-3 text-sm"><p className="font-semibold">{labelOf(MODERATION_ACTIONS, a.action)} <span className="font-normal text-muted">by {a.admin?.full_name}</span></p><p className="text-muted">{a.reason}</p><p className="mt-1 text-xs text-subtle">{fmtDateTime(a.created_at)}</p></li>)}</ul></Section>}
          {!closed ? (
            <Section title="Take action"><div className="space-y-3 rounded-lg border border-brand/30 bg-brand-soft/30 p-4">
              <Select label="Action" required value={action} onChange={(e) => { setAction(e.target.value); setErrs({}); }} placeholder="Choose an action" options={choices.map((a) => ({ value: a.value, label: `${a.label} — ${a.desc}` }))} error={errs.action} />
              <Textarea label="Reason (recorded in the moderation log)" required rows={3} maxLength={500} value={reason} onChange={(e) => { setReason(e.target.value); setErrs({}); }} error={errs.reason} />
              <div className="flex flex-wrap gap-2"><Button icon={Gavel} loading={busy} onClick={apply}>Record action</Button>{r.status === 'open' && <Button variant="secondary" onClick={() => setStatus('reviewing')}>Mark as reviewing</Button>}</div></div></Section>
          ) : <Button variant="secondary" onClick={() => setStatus('open')}>Re-open report</Button>}
        </div>)}
    </Drawer>
  );
}

export default function AdminReports() {
  useDocumentTitle('Reports · Admin');
  const [params, setParams] = useListParams({ status: 'open' }); const [openId, setOpenId] = useState(null); const [v, setV] = useState(0);
  const cols = [
    { key: 'r', header: 'Report', primary: true, cell: (r) => <div className="min-w-0"><p className="font-semibold">{labelOf(REPORT_REASONS, r.reason)} <span className="font-normal text-subtle">· {labelOf(REPORT_CONTENT_TYPES, r.content_type)}</span></p><p className="truncate text-xs text-muted">{r.content.exists ? truncate(r.content.title, 70) : 'Content removed'}</p></div> },
    { key: 'by', header: 'Reporter', cell: (r) => <PersonChip person={r.reporter} link={false} size="sm" /> },
    { key: 'on', header: 'Reported user', cell: (r) => (r.reported_user ? <PersonChip person={r.reported_user} link={false} size="sm" /> : '—') },
    { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 't', header: 'When', cell: (r) => <span className="text-muted">{timeAgo(r.created_at)}</span> },
  ];
  return (
    <>
      <PageHeader title="Reports" subtitle="Review reports submitted by the community." />
      <Tabs className="mb-5" value={params.status || 'all'} onChange={(s) => setParams({ status: s })} tabs={[{ value: 'open', label: 'Open' }, { value: 'reviewing', label: 'Reviewing' }, { value: 'resolved', label: 'Resolved' }, { value: 'dismissed', label: 'Dismissed' }, { value: 'all', label: 'All' }]} />
      <FilterBar search={CONFIG.useMockApi} params={params} setParams={setParams} searchPlaceholder="Search details or names…" filters={[{ name: 'content_type', label: 'Content', options: REPORT_CONTENT_TYPES }, ...(CONFIG.useMockApi ? [{ name: 'reason', label: 'Reason', options: REPORT_REASONS }] : [])]} />
      <ResourceList fetcher={(q) => adminApi.reports({ ...q, status: q.status === 'all' ? '' : q.status })} params={params} setParams={setParams} refreshKey={v} limit={10} hasFilters={params.status !== 'open' || !!params.q}
        empty={{ icon: Flag, title: 'No reports here', message: 'Nothing matches this view right now.' }} renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={(r) => setOpenId(r.id)} />} />
      {openId && <ReportDrawer id={openId} onClose={() => setOpenId(null)} onChanged={() => setV((x) => x + 1)} />}
    </>
  );
}
