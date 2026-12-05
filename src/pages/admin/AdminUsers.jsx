import { useState } from 'react';
import { Ban, CheckCircle2, PauseCircle, Users, Mail, Phone, ShieldCheck } from 'lucide-react';
import { Badge, StatusBadge, PersonChip, Avatar } from '../../components/common/Card';
import { PageHeader, ErrorState, KV, Section } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import { Drawer, Modal } from '../../components/modals/Modal';
import { Textarea } from '../../components/forms/Fields';
import { Skeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { adminApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { ACCOUNT_STATUS, ROLE_LABELS, ROLES, labelOf, REPORT_REASONS, MODERATION_ACTIONS } from '../../constants/enums';
import { fmtDate, fmtDateTime } from '../../utils/format';

function StatusDialog({ user, target, onClose, onDone }) {
  const toast = useToast(); const [reason, setReason] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const verb = { suspended: 'Suspend', deleted: 'Deactivate', banned: 'Deactivate', active: 'Reactivate' }[target];
  async function go() {
    if (CONFIG.useMockApi && target !== 'active' && !reason.trim()) { setErr('A reason is required'); return; }
    setBusy(true);
    try { const r = await adminApi.setUserStatus(user.id, { status: target, reason: reason.trim() }); toast.success(r.message); onDone(); onClose(); } catch (e) { setErr(e.fieldErrors?.reason || e.message); } finally { setBusy(false); }
  }
  return <Modal open onClose={onClose} size="sm" title={`${verb} ${user.full_name}?`} description={target === 'active' ? 'They will regain access immediately.' : target === 'deleted' ? 'The account is marked deleted and the user is blocked on every screen until an administrator reactivates it.' : 'They are blocked on every screen until an administrator reactivates them.'}
    footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={target === 'active' ? 'success' : 'danger'} loading={busy} onClick={go}>{verb}</Button></>}>
    {CONFIG.useMockApi && <Textarea label={target === 'active' ? 'Note (optional)' : 'Reason'} required={target !== 'active'} rows={3} maxLength={300} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} error={err} />}{!CONFIG.useMockApi && err && <p className="text-sm font-medium text-bad">{err}</p>}</Modal>;
}

function UserDrawer({ id, onClose, onChanged }) {
  const { user: me } = useAuth();
  const { data: u, loading, error, reload } = useApi(() => adminApi.user(id), [id]);
  const [target, setTarget] = useState(null);
  const protectedUser = u?.roles.includes('admin') || u?.id === me.id;
  return (
    <Drawer open onClose={onClose} title="User details" width="sm:max-w-xl">
      {error ? <ErrorState error={error} onRetry={reload} /> : loading || !u ? <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-40" /></div> : (
        <div className="space-y-6">
          <div className="flex items-center gap-4"><Avatar person={u} size="lg" /><div className="min-w-0"><h3 className="truncate text-xl font-bold">{u.full_name}</h3><div className="mt-1 flex flex-wrap gap-1.5">{u.roles.map((r) => <Badge key={r} tone={r === 'admin' ? 'accent' : 'brand'}>{ROLE_LABELS[r]}</Badge>)}<StatusBadge status={u.status} /></div></div></div>
          <div className="grid gap-x-4 rounded-lg bg-surface-2 px-4 py-2 sm:grid-cols-2"><KV icon={Mail} label="Email">{u.email}</KV><KV icon={Phone} label="Phone">{u.phone}</KV><KV label="Department">{u.department}</KV><KV label="Level">{u.level}</KV><KV label="Joined">{fmtDate(u.created_at)}</KV>{u.verification_status && <KV icon={ShieldCheck} label="Verification"><StatusBadge status={u.verification_status}>{u.verification_status === 'none' ? 'Not verified' : u.verification_status}</StatusBadge></KV>}</div>
          {u.deletion_requested_at && <p className="rounded-md bg-warn-soft p-3 text-sm text-warn">Account deletion requested on {fmtDate(u.deletion_requested_at)}.</p>}
          {u.activity && <Section title="Activity"><div className="grid grid-cols-4 gap-2 text-center">{Object.entries(u.activity).map(([k, v]) => <div key={k} className="rounded-md border border-line p-3"><p className="text-xl font-bold">{v}</p><p className="text-[11px] capitalize text-muted">{k}</p></div>)}</div></Section>}
          {u.reports_against && <Section title={`Reports against this user (${u.reports_against.length})`}>{u.reports_against.length ? <ul className="space-y-2">{u.reports_against.map((r) => <li key={r.id} className="flex items-center justify-between rounded-md border border-line p-3 text-sm"><span>{labelOf(REPORT_REASONS, r.reason)} · <span className="text-muted">{r.content_type}</span></span><StatusBadge status={r.status} /></li>)}</ul> : <p className="text-sm text-muted">None.</p>}</Section>}
          {u.moderation_history && <Section title="Moderation history">{u.moderation_history.length ? <ul className="space-y-2">{u.moderation_history.map((m) => <li key={m.id} className="rounded-md border border-line p-3 text-sm"><p className="font-semibold">{labelOf(MODERATION_ACTIONS, m.action)}</p><p className="text-muted">{m.reason}</p><p className="mt-1 text-xs text-subtle">{fmtDateTime(m.created_at)}</p></li>)}</ul> : <p className="text-sm text-muted">No actions recorded.</p>}</Section>}
          <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap gap-2 border-t border-line bg-surface px-5 py-4">
            {protectedUser ? <p className="text-sm text-muted">Administrator accounts and your own account can’t be changed here.</p> : <>
              {u.status !== 'active' && <Button variant="success" icon={CheckCircle2} onClick={() => setTarget('active')}>Reactivate</Button>}
              {u.status === 'active' && <Button variant="secondary" icon={PauseCircle} onClick={() => setTarget('suspended')}>Suspend</Button>}
              {u.status !== 'deleted' && u.status !== 'banned' && <Button variant="danger" icon={Ban} onClick={() => setTarget('deleted')}>Deactivate</Button>}</>}
          </div>
          {target && <StatusDialog user={u} target={target} onClose={() => setTarget(null)} onDone={() => { reload({ silent: true }); onChanged(); }} />}
        </div>)}
    </Drawer>
  );
}

export default function AdminUsers() {
  useDocumentTitle('Users · Admin');
  const [params, setParams] = useListParams({}); const [openId, setOpenId] = useState(null); const [v, setV] = useState(0);
  const cols = [
    { key: 'u', header: 'User', primary: true, cell: (r) => <PersonChip person={r} link={false} sub={r.email} /> },
    { key: 'r', header: 'Roles', cell: (r) => <div className="flex flex-wrap gap-1">{r.roles.filter((x) => x !== 'student' || r.roles.length === 1).map((x) => <Badge key={x} tone={x === 'admin' ? 'accent' : x === 'student' ? 'brand' : 'info'}>{ROLE_LABELS[x]}</Badge>)}</div> },
    ...(CONFIG.useMockApi ? [{ key: 'v', header: 'Verification', cell: (r) => <StatusBadge status={r.verification_status}>{r.verification_status === 'none' ? 'Unverified' : r.verification_status}</StatusBadge> }] : []),
    { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'd', header: 'Joined', hideMobile: false, cell: (r) => <span className="text-muted">{fmtDate(r.created_at)}</span> },
  ];
  return (
    <>
      <PageHeader title="Users" subtitle="Search, review and manage accounts." />
      <FilterBar params={params} setParams={setParams} searchPlaceholder={CONFIG.useMockApi ? 'Search by name, email or department…' : 'Search by name or email…'} filters={[{ name: 'status', label: 'Status', options: ACCOUNT_STATUS }, ...(CONFIG.useMockApi ? [{ name: 'role', label: 'Role', options: Object.values(ROLES).map((r) => ({ value: r, label: ROLE_LABELS[r] })) }, { name: 'verified', label: 'Verification', options: [{ value: 'true', label: 'Verified' }, { value: 'false', label: 'Not verified' }] }] : [])]} />
      <ResourceList fetcher={adminApi.users} params={params} setParams={setParams} refreshKey={v} limit={10} empty={{ icon: Users, title: 'No users yet' }} renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={(r) => setOpenId(r.id)} />} />
      {openId && <UserDrawer id={openId} onClose={() => setOpenId(null)} onChanged={() => setV((x) => x + 1)} />}
    </>
  );
}
