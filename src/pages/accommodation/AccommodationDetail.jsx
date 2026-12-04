import { useParams } from 'react-router-dom';
import { Building2, MapPin, BedDouble, Check, Navigation } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { Gallery, MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { MapView } from '../../components/common/MapView';
import { Select } from '../../components/forms/Fields';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { accommodationApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { accFields } from './accForm';
import { labelOf, ROOM_TYPES, ACCOMMODATION_STATUS } from '../../constants/enums';
import { money, timeAgo } from '../../utils/format';

export default function AccommodationDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast();
  const { data: a, loading, error, reload, setData } = useApi(() => accommodationApi.get(id), [id]);
  useDocumentTitle(a?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !a) return <PageSkeleton />;
  const mine = a.owner_id === user.id;
  const hasPos = a.latitude != null && a.longitude != null;
  return (
    <>
      <BackLink to="/accommodation">Accommodation</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          <div className="flex items-start justify-between"><div><p className="text-3xl font-extrabold text-brand">{money(a.rent)}</p><p className="text-sm text-muted">per year</p></div><Badge tone={a.available_rooms > 0 ? 'ok' : 'bad'}>{a.available_rooms > 0 ? `${a.available_rooms} room${a.available_rooms > 1 ? 's' : ''} available` : 'Fully booked'}</Badge></div>
          {!mine && <MessageButton userId={a.owner_id} label="Contact owner" full size="lg" />}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={a.title} />{!mine && <ReportButton contentType="accommodation" contentId={a.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-subtle">Listed by</p><PersonChip person={a.owner} size="lg" /><p className="mt-3 text-xs text-subtle">Always view the property in person and confirm details before paying. Campus Life doesn’t collect rent.</p></Card>
        {(mine || isAdmin) && <OwnerPanel noun="listing" fields={accFields} initial={a} redirect="/accommodation" onSave={async (v) => { const r = await accommodationApi.update(a.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => accommodationApi.remove(a.id)}>
          <Select label="Status" options={ACCOMMODATION_STATUS} value={a.status} onChange={async (e) => { try { const r = await accommodationApi.update(a.id, { status: e.target.value }); setData((d) => ({ ...d, ...r.data })); toast.success('Status updated'); } catch (er) { toast.error(er.message); } }} />
        </OwnerPanel>}
      </>}>
        <Gallery images={a.images} alt={a.title} seed={a.id} icon={Building2} />
        <Card className="p-5 sm:p-7">
          <div className="mb-3 flex flex-wrap gap-2"><Badge tone="brand" icon={BedDouble}>{labelOf(ROOM_TYPES, a.room_type)}</Badge>{a.status !== 'available' && <StatusBadge status={a.status} />}</div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{a.title}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-muted"><MapPin size={16} />{a.address}</p><p className="mt-1 text-xs text-subtle">Posted {timeAgo(a.created_at)}</p>
          <h2 className="mb-2 mt-5 text-lg font-bold">About this place</h2><p className="whitespace-pre-line leading-relaxed text-muted">{a.description}</p>
          {a.amenities?.length > 0 && <><h2 className="mb-3 mt-6 text-lg font-bold">Amenities</h2><ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{a.amenities.map((x) => <li key={x} className="flex items-center gap-2 text-sm"><Check size={16} className="text-ok" />{x}</li>)}</ul></>}
        </Card>
        {hasPos && <Card className="p-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Location</h2><a className="flex items-center gap-1 text-sm font-semibold text-brand" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/directions?to=${a.latitude},${a.longitude}`}><Navigation size={14} />Directions</a></div>
          <MapView markers={[{ id: a.id, position: [a.latitude, a.longitude], title: a.title, subtitle: a.address }]} zoom={16} className="h-72" /><KV label="Coordinates">{a.latitude.toFixed(5)}, {a.longitude.toFixed(5)}</KV></Card>}
      </DetailGrid>
    </>
  );
}
