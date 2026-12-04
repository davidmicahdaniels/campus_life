import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, BadgeCheck, Clock, ShieldAlert, Pencil, UtensilsCrossed, Wrench, CalendarDays, ArrowRight, Eye } from 'lucide-react';
import { Card, Badge, StatusBadge } from '../../components/common/Card';
import { PageHeader, ErrorState, Section } from '../../components/common/Feedback';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import FormBuilder, { FormModal } from '../../components/forms/FormBuilder';
import { DocumentUploader } from '../../components/forms/ImageUploader';
import Button from '../../components/common/Button';
import Img from '../../components/common/Img';
import { vendorsApi, servicesApi, foodVendorsApi } from '../../services/api';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bizFields } from './bizForm';
import { ApiError } from '../../services/api';

function Verification({ vendor, onDone }) {
  const toast = useToast(); const [doc, setDoc] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const s = vendor.verification_status;
  if (s === 'verified') return <Card className="flex items-center gap-4 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ok-soft text-ok"><BadgeCheck size={26} /></span><div><h3 className="font-bold">Verified business</h3><p className="text-sm text-muted">Your “Verified” badge is shown on your public profile.</p></div></Card>;
  if (s === 'pending') return <Card className="flex items-center gap-4 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-warn-soft text-warn"><Clock size={26} /></span><div><h3 className="font-bold">Verification under review</h3><p className="text-sm text-muted">We’re checking your business document. You’ll be notified of the outcome.</p></div></Card>;
  return (
    <Card className="space-y-4 p-5"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><ShieldAlert size={26} /></span><div><h3 className="font-bold">Get your business verified</h3><p className="text-sm text-muted">Upload a business registration, vendor permit or campus trading permit to earn the verified badge and build trust.</p></div></div>
      <DocumentUploader value={doc} onChange={(v) => { setDoc(v); setErr(''); }} error={err} label="Business document" />
      <Button loading={busy} onClick={async () => { if (!doc) { setErr('Please upload a document'); return; } setBusy(true); try { const r = await vendorsApi.submitVerification(vendor.id, { document_path: doc }); toast.success(r.message); onDone(); } catch (e) { setErr(e.fieldErrors?.document_path || e.message); } finally { setBusy(false); } }}>Submit for verification</Button></Card>
  );
}

export default function VendorPortal() {
  useDocumentTitle('Vendor portal');
  const { refreshProfile, user } = useAuth(); const toast = useToast();
  const { data: v, loading, error, reload, setData } = useApi(() => vendorsApi.me());
  const stats = useApi(async () => { const [s, f] = await Promise.all([servicesApi.mine({ limit: 1 }), foodVendorsApi.list({ owner_id: user.id, limit: 1 })]); return { data: { services: s.meta.total, food: f.meta.total } }; }, [v?.id], { enabled: !!v });
  const [editing, setEditing] = useState(false);
  const none = error instanceof ApiError && error.status === 404;
  if (error && !none) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !v) return <PageSkeleton />;

  if (none || !v) {
    return (
      <>
        <PageHeader title="Vendor portal" subtitle="Reach thousands of students with your campus business." />
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-5">
          <Card className="h-fit space-y-4 bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white lg:col-span-2"><Store size={36} /><h2 className="text-2xl font-extrabold">Put your business on campus’s radar</h2>{['A public business profile', 'Message students directly', 'Verified-vendor badge', 'List food, services and events'].map((t) => <p key={t} className="flex items-center gap-2 text-sm text-white/90"><BadgeCheck size={17} />{t}</p>)}</Card>
          <Card className="p-5 sm:p-7 lg:col-span-3"><h2 className="mb-5 text-lg font-bold">Create your business profile</h2>
            <FormBuilder id="biz-create" fields={bizFields} submitLabel="Create business profile" onSubmit={async (b) => { const r = await vendorsApi.create(b); toast.success(r.message); await refreshProfile(); setData(r.data); reload(); }} /></Card>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Vendor portal" subtitle="Manage your business presence on Campus Life." actions={<><Button variant="secondary" icon={Eye} to={`/businesses/${v.id}`}>View public page</Button><Button icon={Pencil} onClick={() => setEditing(true)}>Edit profile</Button></>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5 sm:p-7"><div className="flex items-center gap-4"><Img path={v.logo_path} seed={v.id} icon={Store} className="h-20 w-20 shrink-0 rounded-2xl" /><div className="min-w-0"><h2 className="text-2xl font-extrabold">{v.business_name}</h2><div className="mt-1.5 flex flex-wrap gap-2"><Badge tone="brand">{v.category}</Badge><StatusBadge status={v.verification_status} /></div><p className="mt-1.5 text-sm text-muted">{v.location}</p></div></div><p className="mt-4 leading-relaxed text-muted">{v.description}</p></Card>
          <Verification vendor={v} onDone={() => reload({ silent: true })} />
        </div>
        <div className="space-y-4">
          <Section title="Grow your reach">
            <div className="space-y-3">
              {[[UtensilsCrossed, 'Food business', `${stats.data?.food ?? '…'} listed`, '/food-vendors?tab=mine', 'bg-accent-soft text-accent'], [Wrench, 'Services', `${stats.data?.services ?? '…'} active`, '/services?tab=mine', 'bg-brand-soft text-brand'], [CalendarDays, 'Events you host', 'Create & manage', '/events?tab=organizing', 'bg-info-soft text-info']].map(([I, t, d, to, c]) => (
                <Link key={t} to={to} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-brand/40"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${c}`}><I size={22} /></span><div className="flex-1"><p className="font-semibold">{t}</p><p className="text-xs text-muted">{d}</p></div><ArrowRight size={16} className="text-subtle" /></Link>))}
            </div>
          </Section>
        </div>
      </div>
      {editing && <FormModal open title="Edit business profile" fields={bizFields} initial={v} id="biz-edit" onClose={() => setEditing(false)} submitLabel="Save changes" onSubmit={async (b) => { const r = await vendorsApi.updateMe(b); setData(r.data); toast.success(r.message); setEditing(false); }} />}
    </>
  );
}
