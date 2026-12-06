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
  const [params, setParams] = useListParams({ status: CONFIG.useMockApi ? 'all' : 'pending' }); const [edit, setEdit] = useState(null); const [v, setV] = useState(0);
  async function del(a) { if (!(await confirm({ title: 'Delete announcement?', message: `"${a.title}" will be removed for everyone.`, danger: true, confirmLabel: 'Delete' }))) return; try { const r = await adminApi.announcements.remove(a.id); toast.success(r.message); setV((x) => x + 1); } catch (e) { toast.error(e.message); } }
  async function review(a, status) { try { const r = await adminApi.announcements.update(a.id, { status }); toast.success(status === 'published' ? 'News approved and live.' : 'News turned down.'); setV((x) => x + 1); return r; } catch (e) { toast.error(e.message); } }
  const cols = [
    { key: 't', header: 'Announcement', primary: true, cell: (r) => <div className="min-w-0"><p className="font-semibold">{r.title}</p><p className="line-clamp-1 text-xs text-muted">{truncate(r.content, 90)}</p></div> },
    { key: 'p', header: 'Priority', cell: (r) => <Badge tone={TONE[r.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, r.priority)}</Badge> },
    { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'by', header: 'Author', cell: (r) => <span className="whitespace-nowrap text-muted">{r.author?.full_name || 'Administration'}</span> },
    { key: 'rv', header: 'Review', cell: (r) => (r.status === 'pending' ? <div className="flex gap-1" onClick={(e) => e.stopPropagation()}><Button size="xs" onClick={() => review(r, 'published')}>Approve</Button><Button size="xs" variant="secondary" onClick={() => review(r, 'archived')}>Turn down</Button></div> : null) },
    { key: 'd', header: 'Published', cell: (r) => <span className="whitespace-nowrap text-muted">{fmtDateTime(r.published_at)}</span> },
    { key: 'a', header: '', className: 'text-right', cell: (r) => <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="xs" variant="secondary" icon={Pencil} onClick={() => setEdit(r)}>Edit</Button><Button size="xs" variant="dangerSoft" icon={Trash2} onClick={() => del(r)} aria-label="Delete" /></div> },
  ];
  return (
    <>
      <PageHeader title="Campus news" subtitle="Publish official news and notices to the whole campus." actions={<Button icon={Plus} onClick={() => setEdit({})}>New announcement</Button>} />
      <FilterBar search={CONFIG.useMockApi} params={params} setParams={setParams} searchPlaceholder="Search news…" filters={[{ name: 'status', label: 'Status', noAll: true, default: CONFIG.useMockApi ? 'all' : 'pending', options: CONFIG.useMockApi ? [{ value: 'all', label: 'All statuses' }, ...PUBLISH_STATUS] : [{ value: 'pending', label: 'Waiting for approval' }, { value: 'published', label: 'Live' }, { value: 'archived', label: 'Turned down or archived' }, { value: 'draft', label: 'Drafts' }, { value: 'all', label: 'Everything' }] }]} />
      <ResourceList fetcher={CONFIG.useMockApi ? announcementsApi.list : adminApi.announcements.list} params={params} setParams={setParams} limit={10} refreshKey={v} hasFilters={!!params.q || params.status !== 'all'} empty={{ icon: Megaphone, title: 'No announcements yet', message: 'Publish your first campus notice.', action: <Button icon={Plus} onClick={() => setEdit({})}>New announcement</Button> }} renderBody={({ items }) => <DataTable columns={cols} rows={items} onRowClick={setEdit} />} />
      {edit && <FormModal open size="lg" title={edit.id ? 'Edit announcement' : 'New announcement'} fields={fields} initial={edit.id ? edit : { priority: 'normal', status: 'published' }} submitLabel={edit.id ? 'Save changes' : 'Publish'} id="ann-form" onClose={() => setEdit(null)}
        onSubmit={async (b) => { const r = edit.id ? await adminApi.announcements.update(edit.id, b) : await adminApi.announcements.create(b); toast.success(r.message); setEdit(null); setV((x) => x + 1); }} />}
    </>
  );
}
