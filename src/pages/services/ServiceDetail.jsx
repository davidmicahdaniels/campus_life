import { useParams } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { Select } from '../../components/forms/Fields';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { servicesApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { serviceFields } from './serviceForm';
import { money, timeAgo } from '../../utils/format';

export default function ServiceDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast();
  const { data: s, loading, error, reload, setData } = useApi(() => servicesApi.get(id), [id]);
  useDocumentTitle(s?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !s) return <PageSkeleton />;
  const mine = s.provider_id === user.id;
  return (
    <>
      <BackLink to="/services">Student services</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          <div><p className="text-xs font-medium uppercase tracking-wide text-subtle">Starting from</p><p className="text-3xl font-extrabold text-brand">{s.price != null ? money(s.price) : 'Negotiable'}</p></div>
          {!mine && s.status === 'active' ? <MessageButton userId={s.provider_id} label="Contact provider" full size="lg" /> : !mine && <p className="rounded-xl bg-surface-2 p-3 text-center text-sm text-muted">This provider is not taking requests right now.</p>}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={s.title} />{!mine && <ReportButton contentType="service" contentId={s.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-subtle">Provider</p><PersonChip person={s.provider} size="lg" /><p className="mt-3 text-sm text-muted">{s.provider_services} active service{s.provider_services === 1 ? '' : 's'}</p></Card>
        {(mine || isAdmin) && <OwnerPanel noun="service" fields={serviceFields} initial={s} redirect="/services" onSave={async (v) => { const r = await servicesApi.update(s.id, v); setData((d) => ({ ...d, ...r.data })); return r; }} onDelete={() => servicesApi.remove(s.id)}>
          <Select label="Availability" options={[{ value: 'active', label: 'Active — accepting requests' }, { value: 'paused', label: 'Paused' }]} value={s.status} onChange={async (e) => { try { const r = await servicesApi.update(s.id, { status: e.target.value }); setData((d) => ({ ...d, ...r.data })); toast.success('Availability updated'); } catch (er) { toast.error(er.message); } }} />
        </OwnerPanel>}
      </>}>
        <Card className="p-5 sm:p-7"><div className="flex items-center gap-3"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Wrench size={28} /></span><div><Badge>{s.category}</Badge> {s.status !== 'active' && <StatusBadge status={s.status} />}<p className="mt-1 text-xs text-subtle">Posted {timeAgo(s.created_at)}</p></div></div>
          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{s.title}</h1><p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{s.description}</p></Card>
      </DetailGrid>
    </>
  );
}
