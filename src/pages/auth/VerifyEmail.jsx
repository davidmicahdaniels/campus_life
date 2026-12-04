import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import { authProvider, resendConfirmation, confirmMockEmail } from '../../services/supabase/auth';
import { useDocumentTitle } from '../../hooks/useApi';

export default function VerifyEmail() {
  useDocumentTitle('Verify your email');
  const [sp] = useSearchParams(); const email = sp.get('email') || ''; const toast = useToast(); const nav = useNavigate();
  const [cool, setCool] = useState(0); const [busy, setBusy] = useState(false);
  useEffect(() => { if (cool <= 0) return undefined; const t = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(t); }, [cool]);
  async function resend() {
    setBusy(true);
    try { await resendConfirmation(email); toast.success('Verification email sent. Check your inbox.'); setCool(45); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <AuthLayout title="Check your inbox" footer={<>Wrong email? <Link to="/register" className="font-semibold text-brand hover:underline">Start over</Link> · <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}>
      <div className="text-center">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand"><MailCheck size={32} /></span>
        <p className="text-muted">We sent a verification link to <b className="text-fg">{email || 'your email'}</b>. Click the link to activate your account, then sign in.</p>
        <div className="mt-6 space-y-3">
          <Button variant="secondary" className="w-full" onClick={resend} loading={busy} disabled={cool > 0 || !email}>{cool > 0 ? `Resend in ${cool}s` : 'Resend verification email'}</Button>
          {authProvider === 'mock' && <Button className="w-full" onClick={async () => { await confirmMockEmail(email); toast.success('Email confirmed (demo). You can sign in now.'); nav('/login'); }}>Demo: simulate clicking the email link</Button>}
        </div>
        <p className="mt-5 text-xs text-subtle">Didn’t get it? Check your spam folder.</p>
      </div>
    </AuthLayout>
  );
}
