import { ScrollText } from 'lucide-react';
import { Badge, PersonChip } from '../../components/common/Card';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import DataTable from '../../components/common/DataTable';
import { adminApi } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { MODERATION_ACTIONS, labelOf } from '../../constants/enums';
import { fmtDateTime, truncate } from '../../utils/format';

const TONE = { hide_content: 'warn', remove_content: 'bad', restore_content: 'ok', warn_user: 'warn', suspend_user: 'bad', ban_user: 'bad', restore_user: 'ok', dismiss: 'neutral' };
export default function AdminModeration() {
  useDocumentTitle('Moderation log · Admin');
  const [params, setParams] = useListParams({});
  const cols = [
    { key: 'a', header: 'Action', primary: true, cell: (r) => <Badge tone={TONE[r.action]}>{labelOf([...MODERATION_ACTIONS, { value: 'restore_user', label: 'Reactivate user' }], r.action)}</Badge> },
    { key: 't', header: 'Target', cell: (r) => (r.target ? <span className="text-sm"><span className="capitalize text-muted">{r.target.type.replace('_', ' ')}</span>{r.target.exists ? <> · {truncate(r.target.title || '', 40)}</> : ' · removed'}</span> : '-') },
    { key: 'r', header: 'Reason', cell: (r) => <span className="line-clamp-2 text-muted">{r.reason}</span> },
    { key: 'ad', header: 'Admin', cell: (r) => <PersonChip person={r.admin} link={false} size="sm" /> },
    { key: 'w', header: 'When', cell: (r) => <span className="whitespace-nowrap text-muted">{fmtDateTime(r.created_at)}</span> },
  ];
  return (
    <>
      <PageHeader title="Moderation log" subtitle="An audit trail of who did what, to what, and when." />
      <FilterBar search={false} params={params} setParams={setParams} searchPlaceholder="Search reasons or admins…" filters={[{ name: 'action', label: 'Action', options: MODERATION_ACTIONS }]} />
      <ResourceList fetcher={adminApi.moderation} params={params} setParams={setParams} limit={15} empty={{ icon: ScrollText, title: 'No moderation actions yet' }} renderBody={({ items }) => <DataTable columns={cols} rows={items} />} />
    </>
  );
}
