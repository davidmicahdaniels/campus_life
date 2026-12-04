import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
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
        {err && <div className="flex items-start gap-2 rounded-md bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0" /><span>{err}{/not confirmed/i.test(err) && <> <Link to={`/verify-email?email=${encodeURIComponent(form.email)}`} className="font-bold underline">Resend link</Link></>}</span></div>}
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@university.edu" value={form.email} onChange={set('email')} error={fe.email} />
        <Input label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={fe.password} />
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm font-semibold text-brand hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
      </form>
    </AuthLayout>
  );
}
