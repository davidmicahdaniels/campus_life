import { Megaphone } from 'lucide-react';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import { AnnouncementCard } from '../../features/cards';
import { announcementsApi } from '../../services/api';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useApi';
import { ANNOUNCEMENT_PRIORITY } from '../../constants/enums';

export default function Announcements() {
  useDocumentTitle('Announcements');
  const [params, setParams] = useListParams({});
  return (
    <>
      <PageHeader title="Campus announcements" subtitle="Official notices from the university." />
      <FilterBar params={params} setParams={setParams} searchPlaceholder="Search announcements…" filters={[{ name: 'priority', label: 'Priority', options: ANNOUNCEMENT_PRIORITY }, { name: 'sort', label: 'Sort', noAll: true, default: '', options: [{ value: '', label: 'Newest first' }, { value: 'priority', label: 'Highest priority' }] }]} />
      <ResourceList layout="list" fetcher={announcementsApi.list} params={params} setParams={setParams} limit={10} renderItem={(a) => <AnnouncementCard key={a.id} item={a} />} empty={{ icon: Megaphone, title: 'No announcements', message: 'Official notices will show up here.' }} />
    </>
  );
}
