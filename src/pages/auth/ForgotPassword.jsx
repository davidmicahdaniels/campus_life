import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { resetPassword, authProvider } from '../../services/supabase/auth';
import { useDocumentTitle } from '../../hooks/useApi';

export default function ForgotPassword() {
  useDocumentTitle('Reset password');
  const nav = useNavigate();
  const [email, setEmail] = useState(''); const [err, setErr] = useState(''); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr('Enter a valid email address'); return; }
    setBusy(true); setErr('');
    try { await resetPassword(email.trim()); setSent(true); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }
  return (
    <AuthLayout title={sent ? 'Check your email' : 'Forgot password?'} subtitle={sent ? undefined : 'Enter your email and we’ll send a reset link.'} footer={<Link to="/login" className="font-semibold text-brand hover:underline">← Back to sign in</Link>}>
      {sent ? (
        <div className="text-center"><span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-ok-soft text-ok"><MailCheck size={32} /></span>
          <p className="text-muted">If an account exists for <b className="text-fg">{email}</b>, a password reset link is on its way.</p>
          {authProvider === 'mock' && <Button className="mt-5 w-full" onClick={() => nav('/reset-password')}>Demo: open the reset link</Button>}</div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Input label="Email" type="email" icon={Mail} value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} error={err} autoComplete="email" />
          <Button type="submit" size="lg" className="w-full" loading={busy}>Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}
