import { useParams } from 'react-router-dom';
import { Award, ExternalLink, CalendarClock, MapPin, Building } from 'lucide-react';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { ReportButton, BackLink } from '../../components/common/Misc';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { DeadlineBadge } from '../../features/cards';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { opportunitiesApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { oppFields } from './oppForm';
import { labelOf, OPPORTUNITY_TYPES } from '../../constants/enums';
import { fmtDate, daysUntil, timeAgo } from '../../utils/format';

export default function OpportunityDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth();
  const { data: o, loading, error, reload, setData } = useApi(() => opportunitiesApi.get(id), [id]);
  useDocumentTitle(o?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !o) return <PageSkeleton />;
  const closed = o.status === 'closed' || (o.deadline && daysUntil(o.deadline) < 0); const mine = o.publisher_id === user.id;
  return (
    <>
      <BackLink to="/opportunities">Opportunities</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5"><div className="flex items-center justify-between"><DeadlineBadge deadline={o.deadline} />{o.deadline && <span className="text-xs text-subtle">{fmtDate(o.deadline)}</span>}</div>
          <Button size="lg" className="w-full" href={o.application_url} icon={ExternalLink} disabled={closed}>{closed ? 'Applications closed' : 'Apply now'}</Button>
          <p className="text-xs text-subtle">You’ll be taken to the organizer’s website. Campus Life does not submit applications on your behalf.</p>
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={o.title} />{!mine && <ReportButton contentType="opportunity" contentId={o.id} />}</div></Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-subtle">Shared by</p><PersonChip person={o.publisher} size="lg" /></Card>
        {(mine || isAdmin) && <OwnerPanel noun="opportunity" fields={oppFields} initial={o} redirect="/opportunities" onSave={async (v) => { const r = await opportunitiesApi.update(o.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => opportunitiesApi.remove(o.id)} />}
      </>}>
        <Card className="p-5 sm:p-7"><div className="mb-3 flex flex-wrap gap-2"><Badge tone="brand" icon={Award}>{labelOf(OPPORTUNITY_TYPES, o.opportunity_type)}</Badge></div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{o.title}</h1><p className="mt-1 text-xs text-subtle">Posted {timeAgo(o.created_at)}</p>
          <div className="mt-4 grid gap-x-6 sm:grid-cols-3"><KV icon={Building} label="Organization">{o.organization}</KV><KV icon={MapPin} label="Location">{o.location}</KV><KV icon={CalendarClock} label="Deadline">{o.deadline ? fmtDate(o.deadline) : 'Rolling basis'}</KV></div>
          <h2 className="mb-2 mt-5 text-lg font-bold">Details</h2><p className="whitespace-pre-line leading-relaxed text-muted">{o.description}</p></Card>
      </DetailGrid>
    </>
  );
}
