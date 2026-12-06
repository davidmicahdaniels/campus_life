import { Users, MapPin, CalendarDays, Wallet } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { roommatesApi } from '../../services/api';
import { roommateFields } from './roommateForm';
import { GENDER_PREF, labelOf } from '../../constants/enums';
import { money, fmtDate, timeAgo } from '../../utils/format';

export function RoommateCard({ item: r }) {
  return (
    <Card hover to={`/roommates/${r.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2"><PersonChip person={r.student} link={false} /><span className="text-xs text-subtle">{timeAgo(r.created_at)}</span></div>
      <h3 className="font-semibold leading-snug">{r.title}</h3>
      <p className="line-clamp-2 text-sm text-muted">{r.preferences}</p>
      <div className="mt-auto grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs text-muted"><span className="flex items-center gap-1.5"><MapPin size={14} className="shrink-0" /><span className="truncate">{r.preferred_location}</span></span><span className="flex items-center gap-1.5"><Wallet size={14} />{money(r.budget)}</span><span className="flex items-center gap-1.5"><CalendarDays size={14} />{fmtDate(r.move_in_date, { day: 'numeric', month: 'short' })}</span><Badge className="w-fit">{labelOf(GENDER_PREF, r.gender_preference)}</Badge></div>
    </Card>
  );
}

export default function Roommates() {
  // GET /roommates/mine returns the user's single listing → adapt to the paginated list shape
  const mineFetcher = async () => { const r = await roommatesApi.mine(); const rows = Array.isArray(r.data) ? r.data : (r.data ? [r.data] : []); return { data: rows, meta: { page: 1, limit: Math.max(rows.length, 1), total: rows.length, totalPages: 1 } }; };
  return (
    <CrudPage title="Roommate finder" subtitle="Find someone compatible to share a room or flat with." icon={Users} api={roommatesApi} card={RoommateCard} fields={roommateFields} mineFetcher={mineFetcher}
      createLabel="Post a roommate request" createdMsg="Your roommate request is live!" mineLabel="My request" searchPlaceholder="Search by area or lifestyle…" toInitial={() => ({ gender_preference: 'any' })}
      emptyMine={{ title: 'You have no active request', message: 'Tell others what you\'re looking for - you can have one active request at a time.' }}
      filters={[{ name: 'max_budget', label: 'Max budget', type: 'number' }, { name: 'gender_preference', label: 'Gender', options: GENDER_PREF }]} />
  );
}
