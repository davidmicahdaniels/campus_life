import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, FileCheck2, ExternalLink, FileText } from 'lucide-react';
import { StatusBadge, PersonChip } from '../../components/common/Card';
import { PageHeader, ErrorState, KV } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import Tabs from '../../components/common/Tabs';
import { Drawer, useConfirm } from '../../components/modals/Modal';
import { Textarea } from '../../components/forms/Fields';
import { Skeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { adminApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { signedUrl, isPdfPath } from '../../services/supabase/storage';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../context/ToastContext';
import { fmtDateTime, timeAgo } from '../../utils/format';

function Review({ id, onClose, onChanged }) {
  const toast = useToast(); const confirm = useConfirm();
  const { data: v, loading, error, reload } = useApi(() => adminApi.verification(id), [id]);
  const [url, setUrl] = useState(null); const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState('');
  useEffect(() => {
    setUrl(null);
    if (v?.document_url) { setUrl(v.document_url); return; } // backend already signed it (valid ~10 min)
    if (v?.document_path) signedUrl(v.document_path, 300).then(setUrl).catch(() => setUrl(''));
  }, [v?.document_path, v?.document_url]);
  async function decide(status) {
    if (status === 'rejected' && !note.trim()) { setErr('A note explaining the rejection is required'); return; }
    if (status === 'approved' && !(await confirm({ title: 'Approve verification?', message: `${v.student.full_name} will be marked as a verified student.`, confirmLabel: 'Approve' }))) return;
    setBusy(status);
    try { const r = await adminApi.reviewVerification(id, { status, review_note: note.trim() }); toast.success(r.message); onChanged(); reload({ silent: true }); } catch (e) { setErr(e.fieldErrors?.review_note || e.message); } finally { setBusy(''); }
  }
  return (
    <Drawer open onClose={onClose} title="Review verification" width="sm:max-w-xl">
      {error ? <ErrorState error={error} onRetry={reload} /> : loading || !v ? <Skeleton className="h-80" /> : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3"><PersonChip person={v.student} link={false} size="lg" sub={v.student.email} /><StatusBadge status={v.status} /></div>
          <div className="grid gap-x-4 rounded-lg bg-surface-2 px-4 py-2 sm:grid-cols-2"><KV label="Department">{v.student.department}</KV><KV label="Level">{v.student.level}</KV><KV label="Submitted">{fmtDateTime(v.created_at)}</KV></div>
          <div><p className="mb-2 text-sm font-semibold">Submitted document <span className="font-normal text-subtle">(private · link expires in a few minutes)</span></p>
            {url === null ? <Skeleton className="h-56" /> : !url ? <p className="rounded-md bg-bad-soft p-4 text-sm text-bad">Could not load the document.</p> : isPdfPath(v.document_path) ? <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-line p-4 font-semibold text-brand"><FileText size={22} />Open PDF in new tab<ExternalLink size={15} /></a>
              : <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-line bg-surface-2"><img src={url} alt="Verification document" className="max-h-96 w-full object-contain" /></a>}</div>
          {v.status === 'pending' ? (
            <div className="space-y-3 border-t border-line pt-4">
              <Textarea label="Note to student" hint="Required when rejecting; optional when approving." rows={3} maxLength={500} value={note} onChange={(e) => { setNote(e.target.value); setErr(''); }} error={err} placeholder="e.g. The photo is blurry - please upload a clearer scan." />
              <div className="flex gap-2"><Button variant="success" icon={CheckCircle2} className="flex-1" loading={busy === 'approved'} onClick={() => decide('approved')}>Approve</Button><Button variant="danger" icon={XCircle} className="flex-1" loading={busy === 'rejected'} onClick={() => decide('rejected')}>Reject</Button></div>
            </div>
          ) : <div className="rounded-lg border border-line p-4 text-sm"><p className="font-semibold">Reviewed by {v.reviewer?.full_name || 'an administrator'}</p><p className="text-muted">{fmtDateTime(v.reviewed_at)}</p>{v.review_note && <p className="mt-2 rounded-md bg-surface-2 p-3">{v.review_note}</p>}</div>}
        </div>)}
    </Drawer>
  );
}

export default function AdminVerifications() {
  useDocumentTitle('Verifications · Admin');
  const [params, setParams] = useListParams({ status: 'pending' }); const [openId, setOpenId] = useState(null); const [v, setV] = useState(0);
  const cols = [
    { key: 's', header: 'Student', primary: true, cell: (r) => <PersonChip person={r.student} link={false} sub={r.student.email} /> },
    { key: 'd', header: 'Department', cell: (r) => <span className="text-muted">{r.student.department}</span> },
    { key: 't', header: 'Submitted', cell: (r) => <span className="text-muted">{timeAgo(r.created_at)}</span> },
    { key: 'st', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'a', header: '', hideMobile: true, className: 'text-right', cell: (r) => <Button size="xs" variant={r.status === 'pending' ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }}>{r.status === 'pending' ? 'Review' : 'View'}</Button> },
  ];
  return (
    <>
      <PageHeader title="Student verifications" subtitle="Approve or reject student proof-of-enrolment documents." />
      <Tabs className="mb-5" value={params.status || 'all'} onChange={(s) => setParams({ status: s === 'all' ? 'all' : s })} tabs={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: 'all', label: 'All' }]} />
      <FilterBar search={CONFIG.useMockApi} params={params} setParams={setParams} searchPlaceholder="Search student name or email…" />
      <ResourceList fetcher={(q) => adminApi.verifications({ ...q, status: q.status === 'all' ? '' : q.status })} params={params} setParams={setParams} refreshKey={v} limit={10} hasFilters={params.status !== 'pending' || !!params.q}
        empty={{ icon: FileCheck2, title: 'Nothing to review', message: 'New requests will appear here.' }} renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={(r) => setOpenId(r.id)} />} />
      {openId && <Review id={openId} onClose={() => setOpenId(null)} onChanged={() => setV((x) => x + 1)} />}
    </>
  );
}
