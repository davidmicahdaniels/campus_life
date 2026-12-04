import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ShieldCheck } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { authProvider } from '../../services/supabase/auth';
import { DEMO_PASSWORD } from '../../services/api/mock/accounts';
import { useDocumentTitle } from '../../hooks/useApi';

export default function AdminLogin() {
  useDocumentTitle('Admin sign in');
  const { signIn } = useAuth(); const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!form.email || !form.password) { setErr('Enter your administrator email and password.'); return; }
    setBusy(true); setErr('');
    try { await signIn(form); nav('/admin', { replace: true }); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }
  return (
    <AuthLayout admin title="Admin console" subtitle="Restricted to platform administrators." footer={<Link to="/login" className="font-semibold text-brand hover:underline">← Back to Campus Life sign in</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <div className="flex items-start gap-2 rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0" />{err}</div>}
        <Input label="Admin email" type="email" icon={Mail} autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Password" type="password" icon={Lock} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button type="submit" size="lg" icon={ShieldCheck} className="w-full" loading={busy}>Sign in to console</Button>
      </form>
      {authProvider === 'mock' && <button type="button" onClick={() => setForm({ email: 'admin@campus.edu', password: DEMO_PASSWORD })} className="mt-6 w-full rounded-xl border border-dashed border-line bg-surface-2/60 p-3 text-left text-xs text-muted hover:border-brand"><b className="text-fg">Demo admin:</b> admin@campus.edu · {DEMO_PASSWORD} <span className="text-brand">(click to fill)</span></button>}
    </AuthLayout>
  );
}
