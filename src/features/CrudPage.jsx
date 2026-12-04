import { useEffect, useRef, useState } from 'react';
import { Plus, LocateFixed, Map as MapIcon, LayoutGrid, X } from 'lucide-react';
import { PageHeader } from '../components/common/Feedback';
import Button from '../components/common/Button';
import Tabs, { Segmented } from '../components/common/Tabs';
import ResourceList, { FilterBar } from '../components/common/ResourceList';
import { FormModal } from '../components/forms/FormBuilder';
import { MapView } from '../components/common/MapView';
import { Card } from '../components/common/Card';
import { useListParams } from '../hooks/useListParams';
import { useDocumentTitle, useGeolocation } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

/**
 * Browse + "My listings" page shared by marketplace, services, accommodation, opportunities, study groups, food vendors…
 * Handles: create modal, URL-synced filters, tabs, optional map view + "near me" (distance filtering), refresh after mutations.
 */
export default function CrudPage({
  title, subtitle, api, fields, filters, sortOptions, card, tabs = [], createLabel = 'New listing', canCreate = true, createdMsg, toInitial, toPayload,
  searchPlaceholder, gridClass, icon, emptyMine, onCreated, extraActions, limit = 12, mineFetcher, defaultTab = 'browse', layout, mapMarker, nearMe, mineLabel = 'My listings', createSize = 'lg',
}) {
  useDocumentTitle(title);
  const { user } = useAuth(); const toast = useToast(); const geo = useGeolocation();
  const [params, setParams] = useListParams({ tab: defaultTab });
  const [creating, setCreating] = useState(false); const [version, setVersion] = useState(0);
  const [view, setView] = useState('grid'); const [selected, setSelected] = useState(null);
  const tab = params.tab;
  const can = typeof canCreate === 'function' ? canCreate(user) : canCreate;
  const hasMine = Boolean(api.mine || mineFetcher);
  const allTabs = [{ value: 'browse', label: 'Browse' }, ...(hasMine ? [{ value: 'mine', label: mineLabel }] : []), ...tabs.map((t) => ({ value: t.value, label: t.label }))];
  const Card_ = card;
  const extraTab = tabs.find((t) => t.value === tab);
  const nearActive = Boolean(params.lat);
  const createBtn = can && <Button icon={Plus} onClick={() => setCreating(true)}>{createLabel}</Button>;

  const wantNear = useRef(false);
  useEffect(() => {
    if (geo.pos && wantNear.current) { wantNear.current = false; setParams({ lat: geo.pos[0], lng: geo.pos[1], sort: 'distance' }); }
    // eslint-disable-next-line
  }, [geo.pos]);
  const toggleNear = () => {
    if (nearActive) { setParams({ lat: '', lng: '', sort: '', radius_km: '' }); return; }
    wantNear.current = true;
    if (geo.pos) { wantNear.current = false; setParams({ lat: geo.pos[0], lng: geo.pos[1], sort: 'distance' }); } else geo.request();
  };
  const nearBtn = nearMe && (
    <Button variant={nearActive ? 'soft' : 'secondary'} icon={nearActive ? X : LocateFixed} className="shrink-0" onClick={toggleNear}>
      <span className="hidden sm:inline">{nearActive ? 'Clear location' : 'Near me'}</span>
    </Button>
  );

  const body = ({ items }) => {
    const markers = mapMarker ? items.map(mapMarker).filter(Boolean) : [];
    const sel = items.find((i) => i.id === selected);
    return view === 'map' && mapMarker ? (
      <div className="space-y-4">
        <MapView markers={markers} selectedId={selected} onSelect={(m) => setSelected(m.id)} userPos={geo.pos} className="h-[50vh] min-h-[20rem]" />
        {sel && <div className="max-w-sm"><Card_ item={sel} /></div>}
        {!sel && <p className="text-center text-sm text-subtle">Tap a pin to preview a listing.</p>}
      </div>
    ) : <div className={layout === 'list' ? 'space-y-3' : gridClass || 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>{items.map((it) => <Card_ key={it.id} item={it} />)}</div>;
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={<>{extraActions}{createBtn}</>} />
      {allTabs.length > 1 && <Tabs tabs={allTabs} value={tab} onChange={(v) => setParams({ tab: v, q: '', page: '' })} className="mb-5" />}
      {extraTab ? extraTab.render({ refreshKey: version, params, setParams }) : tab === 'mine' ? (
        <ResourceList key="mine" fetcher={(q) => (mineFetcher ? mineFetcher(q, user) : api.mine(q))} params={params} setParams={setParams} refreshKey={version} limit={limit} gridClass={gridClass} layout={layout}
          renderItem={(it) => <Card_ key={it.id} item={it} />} hasFilters={false}
          empty={{ icon, title: emptyMine?.title || 'You haven’t posted anything yet', message: emptyMine?.message || 'Create your first listing and it will show up here.', action: createBtn }} />
      ) : (
        <>
          <FilterBar params={params} setParams={setParams} searchPlaceholder={searchPlaceholder || `Search ${title.toLowerCase()}…`}
            filters={[...(filters || []), ...(sortOptions ? [{ name: 'sort', label: 'Sort', options: sortOptions, placeholder: 'Sort: newest' }] : [])]}
            extra={<>{nearBtn}{mapMarker && <Segmented className="shrink-0" value={view} onChange={setView} options={[{ value: 'grid', label: 'Grid', icon: LayoutGrid }, { value: 'map', label: 'Map', icon: MapIcon }]} />}</>} />
          {geo.error && <p className="mb-3 text-sm text-warn">{geo.error}</p>}
          <ResourceList key="browse" fetcher={api.list} params={params} setParams={setParams} limit={view === 'map' ? 50 : limit} refreshKey={version} renderBody={body} paginate={view !== 'map'}
            empty={{ icon, title: `No ${title.toLowerCase()} yet`, message: 'Be the first to post something.', action: createBtn }} />
        </>
      )}
      {creating && (
        <FormModal open title={createLabel} size={createSize} fields={fields} initial={toInitial?.(user) || {}} submitLabel="Publish" id="create-form" onClose={() => setCreating(false)}
          onSubmit={async (v) => { const r = await api.create(toPayload ? toPayload(v) : v); toast.success(createdMsg || r.message); setCreating(false); setVersion((x) => x + 1); onCreated?.(r.data); }} />
      )}
    </>
  );
}
