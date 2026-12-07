import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { GraduationCap, Clock, MapPin, Users, LogOut, UserPlus } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import GroupSpace from '../../features/GroupSpace';
import { PageSkeleton, RowSkeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { useConfirm } from '../../components/modals/Modal';
import { studyGroupsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { groupFields } from './groupForm';
import { timeAgo } from '../../utils/format';

export default function StudyGroupDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const { data: g, loading, error, reload, setData } = useApi(() => studyGroupsApi.get(id), [id]);
  const members = useApi(() => studyGroupsApi.members(id), [id]);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(g?.name);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !g) return <PageSkeleton />;
  const owner = g.creator_id === user.id; const m = g.my_membership;
  const refresh = () => { reload({ silent: true }); members.reload({ silent: true }); };
  async function join() { setBusy(true); try { const r = await studyGroupsApi.join(g.id); toast.success(r.message); refresh(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }
  async function leave() { if (!(await confirm({ title: 'Leave this group?', message: 'You can rejoin later if the group is still open.', confirmLabel: 'Leave group', danger: true }))) return; setBusy(true); try { const r = await studyGroupsApi.leave(g.id); toast.success(r.message); refresh(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }
  const full = g.max_members ? g.members_count >= g.max_members : false;
  return (
    <>
      <BackLink to="/study-groups">Study groups</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          {m ? <><div className="rounded-md bg-ok-soft p-3 text-center text-sm font-semibold text-ok">{m.status === 'pending' ? 'Request pending approval' : owner ? 'You created this group' : 'You\'re a member'}</div>{!owner && <Button variant="dangerSoft" icon={LogOut} className="w-full" loading={busy} onClick={leave}>Leave group</Button>}</>
            : <Button size="lg" icon={UserPlus} className="w-full" loading={busy} onClick={join} disabled={g.status !== 'open' || full}>{g.status !== 'open' ? 'Group is closed' : full ? 'Group is full' : 'Join group'}</Button>}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={g.name} />{!owner && <ReportButton contentType="study_group" contentId={g.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold text-subtle">Created by</p><PersonChip person={g.creator} size="lg" />{!owner && <div className="mt-3"><MessageButton userId={g.creator_id} label="Message creator" variant="secondary" full /></div>}</Card>
        {(owner || isAdmin) && <OwnerPanel noun="group" fields={groupFields} initial={g} redirect="/study-groups" size="md" onSave={async (v) => { const r = await studyGroupsApi.update(g.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => studyGroupsApi.remove(g.id)} />}
      </>}>
        <Card className="p-5 sm:p-7"><div className="mb-3 flex gap-2"><Badge tone="ok" icon={GraduationCap}>{g.subject}</Badge><StatusBadge status={g.status} /></div>
          <h1 className="text-2xl font-bold sm:text-3xl">{g.name}</h1><p className="mt-1 text-xs text-subtle">Created {timeAgo(g.created_at)}</p>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{g.description}</p>
          <div className="mt-5 grid gap-x-6 border-t border-line pt-3 sm:grid-cols-3"><KV icon={Clock} label="Schedule">{g.schedule}</KV><KV icon={MapPin} label="Meets at">{g.meeting_place}</KV><KV icon={Users} label="Members">{g.max_members ? `${g.members_count} / ${g.max_members}` : g.members_count}</KV></div></Card>
        <Card className="p-5 sm:p-7"><h2 className="mb-3 text-lg font-bold">Members ({members.data?.length ?? g.members_count})</h2>
        <GroupSpace base="/study-groups" id={id} title={g.name} member={m?.status === 'active' || owner} manager={owner} />
          {members.loading && !members.data ? <RowSkeleton n={3} /> : <div className="grid gap-3 sm:grid-cols-2">{members.data?.map((x) => <div key={x.id} className="flex items-center justify-between rounded-md border border-line p-3"><PersonChip person={x.student} size="sm" /><div className="flex items-center gap-2">{x.role === 'creator' && <Badge tone="accent">Creator</Badge>}<MessageButton userId={x.student?.id} label="Message" variant="secondary" size="xs" /></div></div>)}</div>}</Card>
      </DetailGrid>
    </>
  );
}
