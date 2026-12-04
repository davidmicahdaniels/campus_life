import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { Input } from '../../components/forms/Fields';
import Button from '../../components/common/Button';
import { updatePassword } from '../../services/supabase/auth';
import { useToast } from '../../context/ToastContext';
import { passwordIssues } from '../../utils/validators';
import { useDocumentTitle } from '../../hooks/useApi';

export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const nav = useNavigate(); const toast = useToast();
  const [f, setF] = useState({ password: '', confirm: '' }); const [fe, setFe] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const x = {};
    if (passwordIssues(f.password).length) x.password = `Password needs ${passwordIssues(f.password).join(', ')}`;
    if (f.confirm !== f.password) x.confirm = 'Passwords do not match';
    setFe(x); if (Object.keys(x).length) return;
    setBusy(true); setErr('');
    try { await updatePassword(f.password); toast.success('Password updated. Sign in with your new password.'); nav('/login'); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }
  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something strong you haven’t used before." footer={<Link to="/login" className="font-semibold text-brand hover:underline">← Back to sign in</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <p className="rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert">{err}</p>}
        <Input label="New password" type="password" icon={Lock} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={fe.password} />
        <Input label="Confirm new password" type="password" icon={Lock} autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={fe.confirm} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>Update password</Button>
      </form>
    </AuthLayout>
  );
}
