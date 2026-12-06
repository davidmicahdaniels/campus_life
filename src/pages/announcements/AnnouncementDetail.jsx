import { useParams } from 'react-router-dom';
import { Newspaper } from 'lucide-react';
import Img from '../../components/common/Img';
import { useAuth } from '../../context/AuthContext';
import { OwnerPanel } from '../../features/detail';
import { ReportButton } from '../../components/common/Misc';
import { newsFields } from './newsForm';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { ErrorState } from '../../components/common/Feedback';
import { BackLink } from '../../components/common/Misc';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { announcementsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { fmtDateTime } from '../../utils/format';
import { labelOf, ANNOUNCEMENT_PRIORITY } from '../../constants/enums';

const tone = { urgent: 'bad', high: 'warn', normal: 'brand', low: 'neutral' };
export default function AnnouncementDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: a, loading, error, reload, setData } = useApi(() => announcementsApi.get(id), [id]);
  useDocumentTitle(a?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !a) return <PageSkeleton />;
  return (
    <div className="mx-auto max-w-3xl"><BackLink to="/announcements">Campus news</BackLink>
      {a.status && a.status !== 'published' && <p className="mb-4 border-l-2 border-warn bg-surface-2 px-4 py-3 text-sm text-muted">{a.status === 'pending' ? 'This story is waiting for an admin to approve it. Only you can see it until then.' : 'This story is not published. Edit it and send it again for approval.'}</p>}
      {a.image_path && <Img path={a.image_path} seed={a.id} icon={Newspaper} className="mb-4 aspect-[16/8] overflow-hidden rounded-lg" />}
      <Card className="p-6 sm:p-8">{a.priority !== 'normal' && <Badge tone={tone[a.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, a.priority)} priority</Badge>}
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{a.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted"><PersonChip person={a.author} size="sm" link={false} sub={a.author_id === user.id ? 'You' : undefined} /><span>· {fmtDateTime(a.published_at)}</span></div>
        <div className="mt-6 whitespace-pre-line leading-relaxed">{a.content}</div>{a.author_id !== user.id && <div className="mt-6 border-t border-line pt-3"><ReportButton contentType="announcement" contentId={a.id} /></div>}</Card>
      {a.author_id === user.id && <div className="mt-4"><OwnerPanel noun="news post" fields={newsFields} initial={a} redirect="/announcements" onSave={async (v) => { const r = await announcementsApi.update(a.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => announcementsApi.remove(a.id)} /></div>}
    </div>
  );
}
