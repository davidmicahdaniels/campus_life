import { useParams } from 'react-router-dom';
import { Store, MapPin, Phone, Mail, Globe, BadgeCheck } from 'lucide-react';
import { Card, Badge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import Img from '../../components/common/Img';
import Button from '../../components/common/Button';
import { ShareButton, DetailGrid } from '../../features/detail';
import { vendorsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { fmtDate } from '../../utils/format';

export default function BusinessDetail() {
  const { id } = useParams(); const { user } = useAuth();
  const { data: v, loading, error, reload } = useApi(() => vendorsApi.get(id), [id]);
  useDocumentTitle(v?.business_name);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !v) return <PageSkeleton />;
  const mine = v.owner_id === user.id;
  return (
    <>
      <BackLink to="/businesses">Campus businesses</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          {v.phone && <a href={`tel:${v.phone}`} className="flex items-center gap-2 rounded-xl border border-line px-4 py-3 text-sm font-semibold hover:border-brand"><Phone size={17} className="text-brand" />{v.phone}</a>}
          {v.email && <a href={`mailto:${v.email}`} className="flex items-center gap-2 rounded-xl border border-line px-4 py-3 text-sm font-semibold hover:border-brand"><Mail size={17} className="text-brand" /><span className="truncate">{v.email}</span></a>}
          {v.website && <Button variant="secondary" href={v.website} icon={Globe} className="w-full">Visit website</Button>}
          {mine ? <Button to="/vendor-portal" className="w-full">Manage in vendor portal</Button> : <MessageButton userId={v.owner_id} label="Message business" full />}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={v.business_name} />{!mine && <ReportButton contentType="user" contentId={v.owner_id} label="Report" />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-subtle">Owner</p><PersonChip person={v.owner} size="lg" /></Card>
      </>}>
        <Card className="p-5 sm:p-7"><div className="flex items-center gap-4"><Img path={v.logo_path} seed={v.id} icon={Store} className="h-20 w-20 shrink-0 rounded-2xl" /><div className="min-w-0"><h1 className="text-2xl font-extrabold sm:text-3xl">{v.business_name}</h1><div className="mt-1.5 flex flex-wrap items-center gap-2"><Badge tone="brand">{v.category}</Badge>{v.verification_status === 'verified' && <Badge tone="info" icon={BadgeCheck}>Verified business</Badge>}</div></div></div>
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{v.description}</p>
          <div className="mt-5 grid gap-x-6 border-t border-line pt-3 sm:grid-cols-2"><KV icon={MapPin} label="Find us at">{v.location}</KV><KV label="On Campus Life since">{fmtDate(v.created_at, { month: 'long', year: 'numeric' })}</KV></div></Card>
      </DetailGrid>
    </>
  );
}
