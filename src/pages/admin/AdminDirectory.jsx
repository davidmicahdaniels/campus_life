import { useState } from 'react';
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '../../components/common/Card';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import { MapView, defaultCenter } from '../../components/common/MapView';
import { FormModal } from '../../components/forms/FormBuilder';
import { useConfirm } from '../../components/modals/Modal';
import Button from '../../components/common/Button';
import { adminApi, directoryApi } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { DIRECTORY_CATEGORIES } from '../../constants/enums';
import { truncate } from '../../utils/format';

const fields = [
  { name: 'name', label: 'Name', required: true, min: 2, max: 120, half: true },
  { name: 'category', label: 'Category', type: 'select', options: DIRECTORY_CATEGORIES, required: true, half: true },
  { name: 'address', label: 'Address / landmark', max: 200 },
  { name: 'description', label: 'Description', type: 'textarea', max: 1000, rows: 3 },
  { name: 'latitude', lngName: 'longitude', label: 'Location', type: 'location', required: true },
];

export default function AdminDirectory() {
  useDocumentTitle('Campus directory · Admin');
  const { user } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const [params, setParams] = useListParams({}); const [edit, setEdit] = useState(null); const [v, setV] = useState(0); const [markers, setMarkers] = useState([]);
  async function del(l) { if (!(await confirm({ title: 'Delete location?', message: `"${l.name}" will be removed from the directory and map.`, danger: true, confirmLabel: 'Delete' }))) return; try { const r = await adminApi.directory.remove(l.id); toast.success(r.message); setV((x) => x + 1); } catch (e) { toast.error(e.message); } }
  const cols = [
    { key: 'n', header: 'Location', primary: true, cell: (r) => <div className="min-w-0"><p className="font-semibold">{r.name}</p><p className="truncate text-xs text-muted">{truncate(r.description || r.address || '', 70)}</p></div> },
    { key: 'c', header: 'Category', cell: (r) => <Badge>{r.category}</Badge> },
    { key: 'g', header: 'Coordinates', cell: (r) => <span className="font-mono text-xs text-muted">{r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}</span> },
    { key: 'a', header: '', className: 'text-right', cell: (r) => <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="xs" variant="secondary" icon={Pencil} onClick={() => setEdit(r)}>Edit</Button><Button size="xs" variant="dangerSoft" icon={Trash2} aria-label="Delete" onClick={() => del(r)} /></div> },
  ];
  return (
    <>
      <PageHeader title="Campus directory" subtitle="Manage the places shown in the student map and directory." actions={<Button icon={Plus} onClick={() => setEdit({})}>Add location</Button>} />
      <MapView markers={markers} center={defaultCenter(user.university_id)} className="mb-5 h-64" onSelect={(m) => setEdit(markers.find((x) => x.id === m.id)?.raw)} />
      <FilterBar params={params} setParams={setParams} searchPlaceholder="Search locations…" filters={[{ name: 'category', label: 'Category', options: DIRECTORY_CATEGORIES }]} />
      <ResourceList fetcher={(q) => (q.q ? directoryApi.search(q) : directoryApi.list(q))} params={params} setParams={setParams} limit={12} refreshKey={v} empty={{ icon: MapPin, title: 'No locations yet', action: <Button icon={Plus} onClick={() => setEdit({})}>Add location</Button> }}
        onLoaded={({ data }) => { const m = (data || []).map((l) => ({ id: l.id, position: [l.latitude, l.longitude], title: l.name, subtitle: l.category, raw: l })); if (JSON.stringify(m.map((x) => x.id)) !== JSON.stringify(markers.map((x) => x.id))) setMarkers(m); }}
        renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={setEdit} />} />
      {edit && <FormModal open title={edit.id ? 'Edit location' : 'Add location'} fields={fields} initial={edit.id ? edit : {}} submitLabel={edit.id ? 'Save changes' : 'Create'} id="loc-form" onClose={() => setEdit(null)}
        onSubmit={async (b) => { const r = edit.id ? await adminApi.directory.update(edit.id, b) : await adminApi.directory.create(b); toast.success(r.message); setEdit(null); setV((x) => x + 1); }} />}
    </>
  );
}
