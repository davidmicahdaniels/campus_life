import { useParams, Navigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import { useConfirm } from '../../components/modals/Modal';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { fmtDate, truncate } from '../../utils/format';
import { featureByKey } from './contentFeatures';

const titleOf = (i) => i.title || i.name || i.business_name || truncate(i.content || '', 80) || 'Untitled';
const byOf = (i) => (i.seller || i.provider || i.owner || i.organizer || i.student || i.creator || i.author || i.publisher || {}).full_name || '';

/** One screen for looking over and removing any kind of content, so the administrator side needs no copy of each user page. */
export default function AdminContent() {
  const { feature } = useParams();
  // A new key per feature resets the list, the search and the page, so the sidebar always shows the right content at once.
  return <AdminContentScreen key={feature} feature={feature} />;
}

function AdminContentScreen({ feature: key }) {
  const f = featureByKey(key);
  useDocumentTitle(f ? `${f.label} - Admin` : 'Admin');
  const toast = useToast(); const confirm = useConfirm();
  const [params, setParams] = useListParams({}); const [v, setV] = useState(0);
  if (!f) return <Navigate to="/admin" replace />;
  async function remove(i) {
    if (!(await confirm({ title: `Remove this ${f.noun}?`, message: `"${truncate(titleOf(i), 70)}" will be removed for everyone.`, danger: true, confirmLabel: 'Remove' }))) return;
    try { await f.api.remove(i.id); toast.success('Removed.'); setV((x) => x + 1); } catch (e) { toast.error(e.message); }
  }
  const cols = [
    { key: 't', header: f.label, primary: true, cell: (i) => <div className="min-w-0"><p className="font-semibold">{truncate(titleOf(i), 90)}</p>{i.status && <p className="text-xs text-muted">{i.status}</p>}</div> },
    { key: 'by', header: 'Posted by', cell: (i) => <span className="text-muted">{byOf(i) || '-'}</span> },
    { key: 'd', header: 'Date', cell: (i) => <span className="whitespace-nowrap text-muted">{fmtDate(i.created_at || i.start_date)}</span> },
    { key: 'a', header: '', className: 'text-right', cell: (i) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {f.view && <Button size="xs" variant="secondary" icon={ExternalLink} to={f.view(i)}>Open</Button>}
        <Button size="xs" variant="dangerSoft" icon={Trash2} onClick={() => remove(i)}>Remove</Button>
      </div>) },
  ];
  return (
    <>
      <PageHeader title={f.label} subtitle="Everything people have posted here. Remove what should not be on campus." />
      <FilterBar params={params} setParams={setParams} searchPlaceholder={`Search ${f.label.toLowerCase()}...`} />
      <ResourceList fetcher={f.api.list} params={params} setParams={setParams} limit={15} refreshKey={v} hasFilters={!!params.q}
        empty={{ icon: f.icon, title: `No ${f.label.toLowerCase()} yet`, message: 'Nothing has been posted here.' }}
        renderBody={({ items }) => <DataTable columns={cols} rows={items} />} />
    </>
  );
}
