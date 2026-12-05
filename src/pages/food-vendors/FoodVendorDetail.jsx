import { useParams } from 'react-router-dom';
import { UtensilsCrossed, MapPin, Phone, Clock, Navigation } from 'lucide-react';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { ErrorState } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { MapView } from '../../components/common/MapView';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import Img from '../../components/common/Img';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { foodVendorsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { foodFields } from './foodForm';
import { WEEKDAYS } from '../../constants/enums';
import { clsx } from '../../utils/format';

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const t12 = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };

export default function FoodVendorDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth();
  const { data: v, loading, error, reload, setData } = useApi(() => foodVendorsApi.get(id), [id]);
  useDocumentTitle(v?.business_name);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !v) return <PageSkeleton />;
  const mine = v.owner_id === user.id; const today = DAY_KEYS[new Date().getDay()];
  return (
    <>
      <BackLink to="/food-vendors">Food & vendors</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          <Badge tone={v.is_open_now ? 'ok' : 'neutral'}>{v.is_open_now ? '● Open now' : 'Closed right now'}</Badge>
          {v.phone && <a href={`tel:${v.phone}`} className="flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold hover:border-brand"><Phone size={17} className="text-brand" />{v.phone}</a>}
          {!mine && <MessageButton userId={v.owner_id} label="Message vendor" full />}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={v.business_name} />{!mine && <ReportButton contentType="food_vendor" contentId={v.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-subtle"><Clock size={13} />Opening hours</p>
          {typeof v.opening_hours === 'string' ? <p className="text-sm text-muted">{v.opening_hours || 'Not provided'}</p> : <ul className="space-y-1.5 text-sm">{WEEKDAYS.map(({ key, label }) => { const h = v.opening_hours?.[key]; const closed = !h || h === 'closed'; return <li key={key} className={clsx('flex justify-between rounded-lg px-2.5 py-1.5', key === today && 'bg-brand-soft font-semibold text-brand')}><span>{label}</span><span className={closed ? 'text-subtle' : ''}>{closed ? 'Closed' : h.split('-').map(t12).join(' – ')}</span></li>; })}</ul>}</Card>
        {(mine || isAdmin) && <OwnerPanel noun="food business" fields={foodFields} initial={v} redirect="/food-vendors" onSave={async (x) => { const r = await foodVendorsApi.update(v.id, x); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => foodVendorsApi.remove(v.id)} />}
      </>}>
        <div className="overflow-hidden rounded-lg"><Img path={v.image_path} seed={v.id} icon={UtensilsCrossed} label={v.category} className="aspect-[16/8]" /></div>
        <Card className="p-5 sm:p-7"><div className="mb-2 flex flex-wrap items-center gap-2"><Badge tone="accent">{v.category}</Badge><span className="text-sm font-semibold text-subtle">{v.price_range}</span></div>
          <h1 className="text-2xl font-bold sm:text-3xl">{v.business_name}</h1><p className="mt-1 flex items-center gap-1.5 text-muted"><MapPin size={16} />{v.location}</p>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{v.description}</p><div className="mt-5 border-t border-line pt-4"><PersonChip person={v.owner} sub="Owner" /></div></Card>
        {v.latitude != null && <Card className="p-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Find us</h2><a className="flex items-center gap-1 text-sm font-semibold text-brand" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/directions?to=${v.latitude},${v.longitude}`}><Navigation size={14} />Directions</a></div><MapView markers={[{ id: v.id, position: [v.latitude, v.longitude], title: v.business_name, subtitle: v.location }]} zoom={17} className="h-64" /></Card>}
      </DetailGrid>
    </>
  );
}
