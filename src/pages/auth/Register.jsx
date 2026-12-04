import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, AlertCircle, Check, X } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input, Checkbox } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { passwordIssues } from '../../utils/validators';
import { useDocumentTitle } from '../../hooks/useApi';
import { clsx } from '../../utils/format';

const RULES = [['8+ characters', (p) => p.length >= 8], ['Uppercase letter', (p) => /[A-Z]/.test(p)], ['Lowercase letter', (p) => /[a-z]/.test(p)], ['A number', (p) => /\d/.test(p)]];

export default function Register() {
  useDocumentTitle('Create account');
  const { signUp } = useAuth(); const nav = useNavigate();
  const [f, setF] = useState({ full_name: '', email: '', password: '', confirm: '', terms: false });
  const [fe, setFe] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setFe((x) => ({ ...x, [k]: '' })); };
  const score = RULES.filter(([, t]) => t(f.password)).length;

  async function submit(e) {
    e.preventDefault();
    const x = {};
    if (f.full_name.trim().length < 2) x.full_name = 'Full name is required';
    if (!f.email.trim()) x.email = 'Email is required'; else if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter a valid email address';
    if (passwordIssues(f.password).length) x.password = `Password needs ${passwordIssues(f.password).join(', ')}`;
    if (f.confirm !== f.password) x.confirm = 'Passwords do not match';
    if (!f.terms) x.terms = 'You must accept the terms to continue';
    setFe(x); if (Object.keys(x).length) return;
    setBusy(true); setErr('');
    try {
      sessionStorage.setItem('cl_signup_name', f.full_name.trim());
      const r = await signUp({ email: f.email.trim(), password: f.password, fullName: f.full_name.trim() });
      nav(`/verify-email?email=${encodeURIComponent(f.email.trim())}`, { state: { needsConfirmation: r.needsConfirmation } });
    } catch (ex) { setErr(ex.message || 'Could not create your account'); } finally { setBusy(false); }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Join your campus community in under a minute." footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <div className="flex items-start gap-2 rounded-md bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0" />{err}</div>}
        <Input label="Full name" icon={User} autoComplete="name" placeholder="Amara Okafor" value={f.full_name} onChange={set('full_name')} error={fe.full_name} required />
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@university.edu" value={f.email} onChange={set('email')} error={fe.email} required hint="Use your university email if you have one." />
        <div>
          <Input label="Password" type="password" icon={Lock} autoComplete="new-password" value={f.password} onChange={set('password')} error={fe.password} required />
          {f.password && (<>
            <div className="mt-2 flex gap-1" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={clsx('h-1.5 flex-1 rounded-full', i < score ? (score < 3 ? 'bg-warn' : 'bg-ok') : 'bg-surface-3')} />)}</div>
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">{RULES.map(([l, t]) => { const ok = t(f.password); return <li key={l} className={clsx('flex items-center gap-1.5 text-xs', ok ? 'text-ok' : 'text-subtle')}>{ok ? <Check size={13} /> : <X size={13} />}{l}</li>; })}</ul>
          </>)}
        </div>
        <Input label="Confirm password" type="password" icon={Lock} autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={fe.confirm} required />
        <Checkbox checked={f.terms} onChange={(v) => { setF((x) => ({ ...x, terms: v })); setFe((x) => ({ ...x, terms: '' })); }} error={fe.terms} label={<>I agree to the Terms of Use and the Privacy Policy, and to follow the campus community guidelines.</>} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
    </AuthLayout>
  );
}
