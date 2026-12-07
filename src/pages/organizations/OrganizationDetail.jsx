import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { Handshake, LogOut, UserPlus, Users } from 'lucide-react';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { ErrorState } from '../../components/common/Feedback';
import { ReportButton, BackLink, MessageButton } from '../../components/common/Misc';
import GroupSpace from '../../features/GroupSpace';
import { PageSkeleton, RowSkeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import Img from '../../components/common/Img';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { useConfirm } from '../../components/modals/Modal';
import { organizationsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { orgFields } from './orgForm';
import { fmtDate } from '../../utils/format';

export default function OrganizationDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const { data: o, loading, error, reload, setData } = useApi(() => organizationsApi.get(id), [id]);
  const members = useApi(() => organizationsApi.members(id), [id]);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(o?.name);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !o) return <PageSkeleton />;
  const m = o.my_membership; const manager = m?.role === 'admin' || isAdmin; const creator = o.created_by === user.id;
  const refresh = () => { reload({ silent: true }); members.reload({ silent: true }); };
  const act = async (fn) => { setBusy(true); try { const r = await fn(); toast.success(r.message); refresh(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  return (
    <>
      <BackLink to="/organizations">Clubs & organizations</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          {m ? <><div className="rounded-md bg-ok-soft p-3 text-center text-sm font-semibold text-ok">{m.status === 'pending' ? 'Membership pending approval' : m.role === 'admin' ? 'You manage this organization' : 'You\'re a member'}</div>{!creator && <Button variant="dangerSoft" icon={LogOut} className="w-full" loading={busy} onClick={async () => { if (await confirm({ title: `Leave ${o.name}?`, message: 'You can rejoin at any time.', danger: true, confirmLabel: 'Leave' })) act(() => organizationsApi.leave(o.id)); }}>Leave organization</Button>}</>
            : <Button size="lg" icon={UserPlus} className="w-full" loading={busy} onClick={() => act(() => organizationsApi.join(o.id))}>Join organization</Button>}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={o.name} />{!creator && <ReportButton contentType="organization" contentId={o.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold text-subtle">Founded by</p><PersonChip person={o.creator} size="lg" />{!creator && <div className="mt-3"><MessageButton userId={o.created_by} label="Contact" variant="secondary" full /></div>}</Card>
        {manager && <OwnerPanel noun="organization" title="Manage organization" fields={orgFields} initial={o} redirect="/organizations" size="md" onSave={async (v) => { const r = await organizationsApi.update(o.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => organizationsApi.remove(o.id)} />}
      </>}>
        <Card className="p-5 sm:p-7"><div className="flex items-center gap-4"><Img path={o.logo_path} seed={o.id} icon={Handshake} className="h-20 w-20 shrink-0 rounded-lg" /><div className="min-w-0"><h1 className="text-2xl font-bold sm:text-3xl">{o.name}</h1><div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">{o.category && <Badge tone="brand">{o.category}</Badge>}<span className="flex items-center gap-1"><Users size={14} />{o.members_count} members</span><span>· Since {fmtDate(o.created_at, { month: 'short', year: 'numeric' })}</span></div></div></div>
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{o.description}</p></Card>
        <Card className="p-5 sm:p-7"><h2 className="mb-3 text-lg font-bold">Members</h2>{members.loading && !members.data ? <RowSkeleton n={3} /> : <div className="grid gap-3 sm:grid-cols-2">{members.data?.map((x) => <div key={x.id} className="flex items-center justify-between rounded-md border border-line p-3"><PersonChip person={x.student} size="sm" /><div className="flex items-center gap-2">{x.role === 'admin' && <Badge tone="accent">Admin</Badge>}<MessageButton userId={x.student?.id} label="Message" variant="secondary" size="xs" /></div></div>)}</div>}</Card>
        <GroupSpace base="/organizations" id={id} title={o.name} member={m?.status === 'active' || creator} manager={manager || creator} />
      </DetailGrid>
    </>
  );
}
