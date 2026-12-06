import { useNavigate } from 'react-router-dom';
import { Moon, Sun, Trash2, LogOut, RotateCcw, Palette, Bell, UserX } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { PageHeader, Section } from '../../components/common/Feedback';
import Button from '../../components/common/Button';
import NotificationPrefs from '../../features/NotificationPrefs';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../components/modals/Modal';
import { studentApi } from '../../services/api';
import { CONFIG } from '../../constants/config';
import { useDocumentTitle } from '../../hooks/useApi';
import { clsx } from '../../utils/format';

export default function Settings() {
  useDocumentTitle('Settings');
  const { theme, setTheme } = useTheme(); const { signOut } = useAuth(); const toast = useToast(); const confirm = useConfirm(); const nav = useNavigate();
  async function del() {
    if (!(await confirm({ title: 'Request account deletion?', message: 'Your profile and content will be scheduled for removal. This cannot be undone once processed. You will be signed out now.', danger: true, confirmLabel: 'Request deletion' }))) return;
    try { const r = await studentApi.requestDeletion(); toast.success(r.message); await signOut(); nav('/login'); } catch (e) { toast.error(e.message); }
  }
  async function resetDemo() {
    if (!(await confirm({ title: 'Reset demo data?', message: 'This restores all mock data and signs you out.', danger: true }))) return;
    const { resetMockDb } = await import('../../services/api/mock/server'); resetMockDb(); window.location.href = '/login';
  }
  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, notifications and your account." />
      <div className="mx-auto max-w-3xl space-y-8">
        <Section title="Appearance"><Card className="p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Palette size={17} />Theme</div>
          <div className="grid grid-cols-2 gap-3">{[['light', Sun, 'Light'], ['dark', Moon, 'Dark']].map(([v, I, l]) => <button key={v} onClick={() => setTheme(v)} aria-pressed={theme === v} className={clsx('flex items-center justify-center gap-2 rounded-md border-2 py-4 font-semibold transition', theme === v ? 'border-brand bg-brand-soft text-brand' : 'border-line text-muted hover:border-brand/40')}><I size={20} />{l}</button>)}</div>
        </Card></Section>
        <Section title="Notification preferences" action={<Bell size={18} className="text-subtle" />}><NotificationPrefs /></Section>
        <Section title="Account"><Card className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 p-5"><div><p className="font-semibold">Sign out</p><p className="text-sm text-muted">Sign out of this device.</p></div><Button variant="secondary" icon={LogOut} onClick={async () => { await signOut(); nav('/login'); }}>Sign out</Button></div>
          <div className="flex items-center justify-between gap-4 p-5"><div><p className="flex items-center gap-1.5 font-semibold text-bad"><UserX size={16} />Delete account</p><p className="text-sm text-muted">Request permanent deletion of your account and data.</p></div><Button variant="dangerSoft" icon={Trash2} onClick={del}>Request deletion</Button></div>
          {CONFIG.useMockApi && <div className="flex items-center justify-between gap-4 p-5"><div><p className="font-semibold">Reset demo data</p><p className="text-sm text-muted">Mock API only - restores the seeded campus data.</p></div><Button variant="secondary" icon={RotateCcw} onClick={resetDemo}>Reset</Button></div>}
        </Card></Section>
      </div>
    </>
  );
}
