import { useState } from 'react';
import { ShieldCheck, Clock, XCircle, CheckCircle2, FileText, IdCard, ScrollText, Receipt } from 'lucide-react';
import { Card, StatusBadge } from '../../components/common/Card';
import { PageHeader, ErrorState } from '../../components/common/Feedback';
import { DocumentUploader } from '../../components/forms/ImageUploader';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import Button from '../../components/common/Button';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { verificationApi } from '../../services/api';
import { signedUrl, isPdfPath } from '../../services/supabase/storage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fmtDateTime } from '../../utils/format';
import { useEffect } from 'react';

const EVIDENCE = [[IdCard, 'Student ID card', 'Front side showing your name, photo and matric number.'], [ScrollText, 'Admission letter', 'Official letter for the current session.'], [Receipt, 'School-fees receipt', 'Current session receipt showing your name.']];

function DocPreview({ path }) {
  const [url, setUrl] = useState(null);
  useEffect(() => { let on = true; signedUrl(path).then((u) => on && setUrl(u)).catch(() => {}); return () => { on = false; }; }, [path]);
  if (!url) return <div className="skeleton h-40 w-full" />;
  return isPdfPath(path) ? <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm font-semibold text-brand"><FileText size={18} />Open submitted PDF</a> : <img src={url} alt="Submitted document" className="max-h-56 rounded-xl border border-line object-contain" />;
}

export default function Verification() {
  useDocumentTitle('Verification');
  const { refreshProfile } = useAuth(); const toast = useToast();
  const { data, loading, error, reload } = useApi(() => verificationApi.mine());
  const [doc, setDoc] = useState(null); const [docErr, setDocErr] = useState(''); const [busy, setBusy] = useState(false);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;
  const { status, request, history } = data;

  async function submit() {
    if (!doc) { setDocErr('Please upload a document'); return; }
    setBusy(true);
    try { const r = await verificationApi.submit({ document_path: doc }); toast.success(r.message); setDoc(null); await reload(); refreshProfile(); } catch (e) { setDocErr(e.fieldErrors?.document_path || e.message); } finally { setBusy(false); }
  }
  const hero = {
    approved: { icon: CheckCircle2, tone: 'bg-ok-soft text-ok', title: 'You’re a verified student', text: 'Thanks! You have full access to registrations, posting and listings.' },
    pending: { icon: Clock, tone: 'bg-warn-soft text-warn', title: 'Review in progress', text: 'Submitted documents are usually reviewed within 24 hours. You’ll get a notification when a decision is made.' },
    rejected: { icon: XCircle, tone: 'bg-bad-soft text-bad', title: 'Verification was not approved', text: 'Please read the reviewer’s note below and submit a new document.' },
    none: { icon: ShieldCheck, tone: 'bg-brand-soft text-brand', title: 'Verify your student status', text: 'A quick one-time check keeps Campus Life safe and trusted for everyone.' },
  }[status];
  return (
    <>
      <PageHeader title="Student verification" subtitle="Prove you’re a student to unlock the full platform." />
      <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card className="p-6">
            <div className="flex items-start gap-4"><span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${hero.tone}`}><hero.icon size={28} /></span><div><h2 className="text-xl font-bold">{hero.title}</h2><p className="mt-1 text-muted">{hero.text}</p></div></div>
            {request && status !== 'none' && (
              <div className="mt-5 space-y-3 rounded-2xl bg-surface-2 p-4 text-sm">
                <div className="flex items-center justify-between"><span className="text-muted">Latest submission</span><StatusBadge status={request.status} /></div>
                <p className="text-muted">Submitted {fmtDateTime(request.created_at)}</p>
                {request.reviewed_at && <p className="text-muted">Reviewed {fmtDateTime(request.reviewed_at)}</p>}
                {request.review_note && <div className={`rounded-xl p-3 ${status === 'rejected' ? 'bg-bad-soft text-bad' : 'bg-surface text-fg'}`}><p className="text-xs font-bold uppercase tracking-wide opacity-70">Reviewer note</p><p className="mt-0.5">{request.review_note}</p></div>}
                <DocPreview path={request.document_path} />
              </div>
            )}
          </Card>
          {(status === 'none' || status === 'rejected') && (
            <Card className="space-y-5 p-6">
              <h3 className="text-lg font-bold">{status === 'rejected' ? 'Submit a new document' : 'Upload your document'}</h3>
              <DocumentUploader label="Proof of student status" value={doc} onChange={(v) => { setDoc(v); setDocErr(''); }} error={docErr} hint="Your document is stored privately. Only administrators can view it, and only for review." />
              <Button size="lg" icon={ShieldCheck} loading={busy} onClick={submit} className="w-full sm:w-auto">Submit for review</Button>
            </Card>
          )}
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5"><h3 className="mb-3 font-bold">Accepted documents</h3><ul className="space-y-3">{EVIDENCE.map(([I, t, d]) => <li key={t} className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><I size={18} /></span><div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-muted">{d}</p></div></li>)}</ul></Card>
          {history.length > 1 && <Card className="p-5"><h3 className="mb-3 font-bold">History</h3><ul className="space-y-2.5">{history.map((h) => <li key={h.id} className="flex items-center justify-between text-sm"><span className="text-muted">{fmtDateTime(h.created_at)}</span><StatusBadge status={h.status} /></li>)}</ul></Card>}
        </div>
      </div>
    </>
  );
}
