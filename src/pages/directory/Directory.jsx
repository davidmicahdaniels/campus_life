import { useMemo, useState } from 'react';
import { MapPin, LocateFixed, List, Map as MapIcon, Navigation, ExternalLink } from 'lucide-react';
import { Card, Badge } from '../../components/common/Card';
import { PageHeader, EmptyState, ErrorState, NoResults } from '../../components/common/Feedback';
import { FilterBar } from '../../components/common/ResourceList';
import { MapView, defaultCenter } from '../../components/common/MapView';
import { Segmented } from '../../components/common/Tabs';
import Button from '../../components/common/Button';
import { GridSkeleton } from '../../components/loaders/Skeletons';
import { directoryApi } from '../../services/api';
import { useApi, useDocumentTitle, useGeolocation } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useAuth } from '../../context/AuthContext';
import { DIRECTORY_CATEGORIES } from '../../constants/enums';
import { distanceKm, fmtDistance, clsx } from '../../utils/format';

export default function Directory() {
  useDocumentTitle('Campus directory');
  const { user } = useAuth(); const geo = useGeolocation();
  const [params, setParams] = useListParams({});
  const [view, setView] = useState('map'); const [selected, setSelected] = useState(null);
  const { data, loading, error, reload } = useApi(() => (params.q ? directoryApi.search({ q: params.q, category: params.category, limit: 100 }) : directoryApi.list({ category: params.category, limit: 100 })), [params.q, params.category]);
  const items = data || [];
  const center = defaultCenter(user.university_id);
  const withDist = useMemo(() => items.map((l) => ({ ...l, dist: geo.pos ? distanceKm(geo.pos, [l.latitude, l.longitude]) : null })).sort((a, b) => (geo.pos ? a.dist - b.dist : a.name.localeCompare(b.name))), [items, geo.pos]);
  const markers = withDist.map((l) => ({ id: l.id, position: [l.latitude, l.longitude], title: l.name, subtitle: l.category }));
  const sel = withDist.find((l) => l.id === selected);

  return (
    <>
      <PageHeader title="Campus directory & map" subtitle="Find lecture halls, offices, hostels, food and services." actions={<Segmented value={view} onChange={setView} options={[{ value: 'map', label: 'Map', icon: MapIcon }, { value: 'list', label: 'List', icon: List }]} />} />
      <FilterBar params={params} setParams={setParams} searchPlaceholder="Search places, e.g. library…" filters={[{ name: 'category', label: 'Category', options: DIRECTORY_CATEGORIES }]}
        extra={<Button variant="secondary" icon={LocateFixed} onClick={geo.request} className="shrink-0"><span className="hidden sm:inline">{geo.pos ? 'Located' : 'Near me'}</span></Button>} />
      {geo.error && <p className="mb-3 text-sm text-warn">{geo.error}</p>}
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <GridSkeleton n={6} /> : !items.length ? (params.q || params.category ? <NoResults /> : <EmptyState icon={MapPin} title="No locations yet" />) : (
        <div className={clsx('grid gap-5', view === 'map' && 'lg:grid-cols-[1fr_22rem]')}>
          {view === 'map' && <div className="order-1"><MapView markers={markers} center={center} selectedId={selected} onSelect={(m) => setSelected(m.id)} userPos={geo.pos} className="h-[55vh] min-h-[22rem] lg:h-[calc(100vh-17rem)]" />
            {sel && <Card className="mt-3 p-4 lg:hidden"><b>{sel.name}</b><p className="text-sm text-muted">{sel.description}</p></Card>}</div>}
          <div className={clsx('order-2 space-y-3', view === 'map' ? 'lg:max-h-[calc(100vh-17rem)] lg:overflow-y-auto lg:pr-1' : 'grid gap-4 space-y-0 sm:grid-cols-2 xl:grid-cols-3')}>
            {withDist.map((l) => (
              <Card key={l.id} hover onClick={() => setSelected(l.id)} className={clsx('cursor-pointer p-4', selected === l.id && 'border-brand ring-2 ring-brand/25')}>
                <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><MapPin size={19} /></span>
                  <div className="min-w-0 flex-1"><h3 className="font-semibold leading-tight">{l.name}</h3><div className="mt-1 flex flex-wrap items-center gap-1.5"><Badge>{l.category}</Badge>{l.dist != null && <span className="text-xs text-subtle">{fmtDistance(l.dist)}</span>}</div></div></div>
                {l.description && <p className="mt-2 text-sm text-muted">{l.description}</p>}
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-subtle"><span className="truncate">{l.address}</span>
                  <a href={`https://www.openstreetmap.org/directions?to=${l.latitude},${l.longitude}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="flex shrink-0 items-center gap-1 font-semibold text-brand"><Navigation size={13} />Directions<ExternalLink size={11} /></a></div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
