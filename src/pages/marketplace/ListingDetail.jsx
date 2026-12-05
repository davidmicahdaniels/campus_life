import { CONFIG } from '../../constants/config';
import { useParams } from 'react-router-dom';
import { ShoppingBag, Tag, CalendarDays, Package, ShieldCheck } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { Gallery, MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { Select } from '../../components/forms/Fields';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { PriceTag } from '../../features/cards';
import { OwnerPanel, ShareButton, DetailGrid } from '../../features/detail';
import { marketplaceApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { listingFields } from './listingForm';
import { labelOf, LISTING_TYPES, CONDITIONS, LISTING_STATUS } from '../../constants/enums';
import { fmtDate, timeAgo } from '../../utils/format';

export default function ListingDetail() {
  const { id } = useParams(); const { user, isAdmin } = useAuth(); const toast = useToast();
  const { data: l, loading, error, reload, setData } = useApi(() => marketplaceApi.get(id), [id]);
  useDocumentTitle(l?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !l) return <PageSkeleton />;
  const mine = l.seller_id === user.id; const manage = mine || isAdmin;
  const closed = { sale: 'sold', rent: 'rented', exchange: 'exchanged' }[l.listing_type];
  const statusOpts = LISTING_STATUS.filter((o) => (CONFIG.useMockApi ? ['active', 'hidden', closed] : ['active', 'sold', 'archived']).includes(o.value)); // owners cannot set `hidden` on the real API
  return (
    <>
      <BackLink to="/marketplace">Marketplace</BackLink>
      <DetailGrid aside={<>
        <Card className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-2"><div className="text-2xl"><PriceTag price={l.price} type={l.listing_type} /></div><StatusBadge status={l.status} /></div>
          {!mine && l.status === 'active' && <MessageButton userId={l.seller_id} label="Message seller" full size="lg" />}
          {!mine && l.status !== 'active' && <p className="rounded-md bg-surface-2 p-3 text-center text-sm text-muted">This listing is no longer available.</p>}
          <div className="flex items-center justify-between border-t border-line pt-3"><ShareButton title={l.title} />{!mine && <ReportButton contentType="listing" contentId={l.id} />}</div>
        </Card>
        <Card className="p-5"><p className="mb-3 text-xs font-bold text-subtle">Seller</p><PersonChip person={l.seller} size="lg" />
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm"><div><dd className="font-bold">{l.seller_listings}</dd><dt className="text-xs text-muted">Active listings</dt></div><div><dd className="font-bold">{fmtDate(l.seller_since, { month: 'short', year: 'numeric' })}</dd><dt className="text-xs text-muted">Member since</dt></div></dl>
          <p className="mt-4 flex items-start gap-2 border-l-4 border-brand py-1 pl-3 text-xs text-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" />Meet in a public campus location and inspect items before you pay. Campus Life does not process payments.</p></Card>
        {manage && <OwnerPanel noun="listing" fields={listingFields} initial={l} redirect="/marketplace" onSave={async (v) => { const r = await marketplaceApi.update(l.id, v); setData(r.data); return r; }} onDelete={() => marketplaceApi.remove(l.id)}>
          <Select label="Availability" options={statusOpts} value={l.status} onChange={async (e) => { try { const r = await marketplaceApi.setStatus(l.id, e.target.value); setData((d) => ({ ...d, ...r.data })); toast.success(r.message); } catch (er) { toast.error(er.message); } }} />
        </OwnerPanel>}
      </>}>
        <Gallery images={l.images} alt={l.title} seed={l.id} icon={ShoppingBag} />
        <Card className="p-5 sm:p-7">
          <div className="mb-3 flex flex-wrap gap-2"><Badge tone="brand">{labelOf(LISTING_TYPES, l.listing_type)}</Badge><Badge>{l.category}</Badge><Badge tone="info">{labelOf(CONDITIONS, l.condition)}</Badge></div>
          <h1 className="text-2xl font-bold sm:text-3xl">{l.title}</h1>
          <p className="mt-1 text-sm text-subtle">Posted {timeAgo(l.created_at)}</p>
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{l.description}</p>
          <div className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line pt-4 sm:grid-cols-4"><KV icon={Tag} label="Category">{l.category}</KV><KV icon={Package} label="Condition">{labelOf(CONDITIONS, l.condition)}</KV><KV icon={ShoppingBag} label="Type">{labelOf(LISTING_TYPES, l.listing_type)}</KV><KV icon={CalendarDays} label="Posted">{fmtDate(l.created_at)}</KV></div>
        </Card>
      </DetailGrid>
    </>
  );
}
