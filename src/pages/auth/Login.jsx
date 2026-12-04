import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Zap } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { authProvider } from '../../services/supabase/auth';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../../services/api/mock/accounts';
import { useDocumentTitle } from '../../hooks/useApi';

export default function Login() {
  useDocumentTitle('Sign in');
  const { signIn } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [fe, setFe] = useState({});
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setFe((x) => ({ ...x, [k]: '' })); };

  async function submit(e, creds = form) {
    e?.preventDefault();
    const fx = {};
    if (!creds.email.trim()) fx.email = 'Email is required'; else if (!/^\S+@\S+\.\S+$/.test(creds.email)) fx.email = 'Enter a valid email address';
    if (!creds.password) fx.password = 'Password is required';
    setFe(fx); if (Object.keys(fx).length) return;
    setBusy(true); setErr('');
    try { await signIn(creds); nav(loc.state?.from || '/', { replace: true }); }
    catch (ex) { setErr(ex.message || 'Could not sign in'); } finally { setBusy(false); }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your Campus Life account." footer={<>New to Campus Life? <Link to="/register" className="font-semibold text-brand hover:underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <div className="flex items-start gap-2 rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0" /><span>{err}{/not confirmed/i.test(err) && <> <Link to={`/verify-email?email=${encodeURIComponent(form.email)}`} className="font-bold underline">Resend link</Link></>}</span></div>}
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@university.edu" value={form.email} onChange={set('email')} error={fe.email} />
        <Input label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={fe.password} />
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm font-semibold text-brand hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
      </form>
      {authProvider === 'mock' && (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface-2/60 p-4">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-subtle"><Zap size={13} />Demo mode · one-click sign in</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.filter((a) => a.id !== 'u-admin').map((a) => (
              <button key={a.id} type="button" disabled={busy} onClick={() => { const c = { email: a.email, password: DEMO_PASSWORD }; setForm(c); submit(null, c); }} className="rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm transition hover:border-brand">
                <span className="block font-semibold">{a.label}</span><span className="block truncate text-xs text-subtle">{a.email}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-subtle">Password for all demo accounts: <code className="rounded bg-surface-3 px-1">{DEMO_PASSWORD}</code>. Admin console: <Link to="/admin/login" className="font-semibold text-brand">/admin/login</Link></p>
        </div>
      )}
    </AuthLayout>
  );
}
