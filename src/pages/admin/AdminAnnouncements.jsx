import { useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2 } from 'lucide-react';
import { Badge, StatusBadge } from '../../components/common/Card';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import { FormModal } from '../../components/forms/FormBuilder';
import { useConfirm } from '../../components/modals/Modal';
import Button from '../../components/common/Button';
import { adminApi, announcementsApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../context/ToastContext';
import { ANNOUNCEMENT_PRIORITY, PUBLISH_STATUS, labelOf } from '../../constants/enums';
import { fmtDateTime, truncate } from '../../utils/format';

const fields = [
  { name: 'title', label: 'Title', required: true, min: 3, max: 140 },
  { name: 'priority', label: 'Priority', type: 'select', options: ANNOUNCEMENT_PRIORITY, half: true, default: 'normal', placeholder: undefined },
  { name: 'status', label: 'Status', type: 'select', options: PUBLISH_STATUS, half: true, default: 'published', placeholder: undefined, hint: 'Publishing notifies every active student.' },
  { name: 'content', label: 'Message', type: 'textarea', required: true, min: 10, max: 5000, rows: 7 },
];
const TONE = { urgent: 'bad', high: 'warn', normal: 'brand', low: 'neutral' };

export default function AdminAnnouncements() {
  useDocumentTitle('Announcements · Admin');
  const toast = useToast(); const confirm = useConfirm();
  const [params, setParams] = useListParams({ status: 'all' }); const [edit, setEdit] = useState(null); const [v, setV] = useState(0);
  async function del(a) { if (!(await confirm({ title: 'Delete announcement?', message: `“${a.title}” will be removed for everyone.`, danger: true, confirmLabel: 'Delete' }))) return; try { const r = await adminApi.announcements.remove(a.id); toast.success(r.message); setV((x) => x + 1); } catch (e) { toast.error(e.message); } }
  const cols = [
    { key: 't', header: 'Announcement', primary: true, cell: (r) => <div className="min-w-0"><p className="font-semibold">{r.title}</p><p className="line-clamp-1 text-xs text-muted">{truncate(r.content, 90)}</p></div> },
    { key: 'p', header: 'Priority', cell: (r) => <Badge tone={TONE[r.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, r.priority)}</Badge> },
    { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'd', header: 'Published', cell: (r) => <span className="whitespace-nowrap text-muted">{fmtDateTime(r.published_at)}</span> },
    { key: 'a', header: '', className: 'text-right', cell: (r) => <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="xs" variant="secondary" icon={Pencil} onClick={() => setEdit(r)}>Edit</Button><Button size="xs" variant="dangerSoft" icon={Trash2} onClick={() => del(r)} aria-label="Delete" /></div> },
  ];
  return (
    <>
      <PageHeader title="Announcements" subtitle="Publish official notices to the whole campus." actions={<Button icon={Plus} onClick={() => setEdit({})}>New announcement</Button>} />
      {!CONFIG.useMockApi && <p className="mb-4 border-l-2 border-brand bg-surface-2 px-4 py-3 text-sm text-muted">This list shows live announcements only. Drafts, scheduled and archived announcements are saved but the server does not list them for admins yet.</p>}
      <FilterBar search={CONFIG.useMockApi} params={params} setParams={setParams} searchPlaceholder="Search announcements…" filters={[...(CONFIG.useMockApi ? [{ name: 'status', label: 'Status', noAll: true, default: 'all', options: [{ value: 'all', label: 'All statuses' }, ...PUBLISH_STATUS] }] : []), { name: 'priority', label: 'Priority', options: ANNOUNCEMENT_PRIORITY }]} />
      <ResourceList fetcher={announcementsApi.list} params={params} setParams={setParams} limit={10} refreshKey={v} hasFilters={!!params.q || params.status !== 'all'} empty={{ icon: Megaphone, title: 'No announcements yet', message: 'Publish your first campus notice.', action: <Button icon={Plus} onClick={() => setEdit({})}>New announcement</Button> }} renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={setEdit} />} />
      {edit && <FormModal open size="lg" title={edit.id ? 'Edit announcement' : 'New announcement'} fields={fields} initial={edit.id ? edit : { priority: 'normal', status: 'published' }} submitLabel={edit.id ? 'Save changes' : 'Publish'} id="ann-form" onClose={() => setEdit(null)}
        onSubmit={async (b) => { const r = edit.id ? await adminApi.announcements.update(edit.id, b) : await adminApi.announcements.create(b); toast.success(r.message); setEdit(null); setV((x) => x + 1); }} />}
    </>
  );
}
