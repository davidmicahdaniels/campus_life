import { useParams } from 'react-router-dom';
import { MapPin, CalendarDays, Wallet, Users } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { Select } from '../../components/forms/Fields';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { roommatesApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { roommateFields } from './roommateForm';
import { labelOf, GENDER_PREF, ROOMMATE_STATUS } from '../../constants/enums';
import { money, fmtDate, timeAgo } from '../../utils/format';

export default function RoommateDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast();
  const { data: r, loading, error, reload, setData } = useApi(() => roommatesApi.get(id), [id]);
  useDocumentTitle(r?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !r) return <PageSkeleton />;
  const mine = r.student_id === user.id;
  return (
    <>
      <BackLink to="/roommates">Roommate finder</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5"><PersonChip person={r.student} size="lg" />{!mine && ['open', 'active'].includes(r.status) && <MessageButton userId={r.student_id} label="Say hello" full size="lg" />}{r.status !== 'open' && <p className="rounded-md bg-surface-2 p-3 text-center text-sm text-muted">This request is {r.status}.</p>}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={r.title} />{!mine && <ReportButton contentType="roommate" contentId={r.id} />}</div></Card>
        {(mine || isAdmin) && <OwnerPanel noun="request" fields={roommateFields} initial={r} redirect="/roommates" size="md" onSave={async (v) => { const x = await roommatesApi.update(r.id, v); setData((d) => ({ ...d, ...x.data })); return x; }} onDelete={() => roommatesApi.remove(r.id)}>
          <Select label="Status" options={ROOMMATE_STATUS} value={r.status} onChange={async (e) => { try { const x = await roommatesApi.update(r.id, { status: e.target.value }); setData((d) => ({ ...d, ...x.data })); toast.success('Status updated'); } catch (er) { toast.error(er.message); } }} />
        </OwnerPanel>}
      </>}>
        <Card className="p-5 sm:p-7"><div className="mb-3 flex gap-2"><Badge tone="brand" icon={Users}>Looking for a roommate</Badge><StatusBadge status={r.status} /></div>
          <h1 className="text-2xl font-bold sm:text-3xl">{r.title}</h1><p className="mt-1 text-xs text-subtle">Posted {timeAgo(r.created_at)}</p>
          <div className="mt-5 grid gap-x-6 sm:grid-cols-2"><KV icon={MapPin} label="Preferred location">{r.preferred_location}</KV><KV icon={Wallet} label="Budget (per year)">{money(r.budget)}</KV><KV icon={CalendarDays} label="Move-in date">{fmtDate(r.move_in_date)}</KV><KV icon={Users} label="Roommate gender">{labelOf(GENDER_PREF, r.gender_preference)}</KV></div>
          <h2 className="mb-2 mt-5 text-lg font-bold">About & preferences</h2><p className="whitespace-pre-line leading-relaxed text-muted">{r.preferences}</p></Card>
      </DetailGrid>
    </>
  );
}
