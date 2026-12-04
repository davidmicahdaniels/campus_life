import { useParams } from 'react-router-dom';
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
  const { data: a, loading, error, reload } = useApi(() => announcementsApi.get(id), [id]);
  useDocumentTitle(a?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !a) return <PageSkeleton />;
  return (
    <div className="mx-auto max-w-3xl"><BackLink to="/announcements">All announcements</BackLink>
      <Card className="p-6 sm:p-8"><Badge tone={tone[a.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, a.priority)} priority</Badge>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{a.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted"><PersonChip person={a.author} size="sm" link={false} sub="Campus administration" /><span>· {fmtDateTime(a.published_at)}</span></div>
        <div className="mt-6 whitespace-pre-line leading-relaxed">{a.content}</div></Card>
    </div>
  );
}
