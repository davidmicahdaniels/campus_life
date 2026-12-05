import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import FormBuilder from '../../components/forms/FormBuilder';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import Logo from '../../components/common/Logo';
import { ThemeToggle } from '../../components/common/Misc';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { UNIVERSITIES, UNIVERSITY_PICKER, CONFIG } from '../../constants/config';
import { LEVELS } from '../../constants/enums';
import { useDocumentTitle } from '../../hooks/useApi';

export const profileFields = (extra = []) => [
  { name: 'full_name', label: 'Full name', required: true, min: 2, max: 80 },
  { name: 'phone', label: 'Phone number', type: 'tel', half: true, hint: 'Only visible to you and administrators.' },
  { name: 'level', label: 'Level', type: 'select', options: LEVELS, required: true, half: true },
  { name: 'department', label: 'Department', required: true, half: true, max: 80 },
  { name: 'faculty', label: 'Faculty', half: true, max: 80 },
  ...extra,
  { name: 'bio', label: 'Bio', type: 'textarea', max: 500, rows: 3, placeholder: 'Tell other students a little about yourself…' },
];

export default function Onboarding() {
  useDocumentTitle('Complete your profile');
  const { createProfile, signOut } = useAuth(); const toast = useToast(); const nav = useNavigate();
  const initial = { full_name: sessionStorage.getItem('cl_signup_name') || '', ...(UNIVERSITY_PICKER ? { university_id: CONFIG.defaultUniversityId } : {}) };
  return (
    <div className="min-h-screen bg-bg">
      <header className="flex h-16 items-center justify-between px-5 sm:px-8"><Logo /><div className="flex items-center gap-1"><ThemeToggle /><Button variant="ghost" size="sm" icon={LogOut} onClick={signOut}>Sign out</Button></div></header>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-4 sm:pt-10">
        <div className="mb-6 text-center"><h1 className="text-3xl font-bold">Let’s set up your profile</h1><p className="mt-2 text-muted">Tell us about yourself so we can personalise Campus Life for you.</p></div>
        <Card className="p-5 sm:p-8">
          <FormBuilder initial={initial} submitLabel="Finish and continue"
            fields={profileFields(UNIVERSITY_PICKER ? [{ name: 'university_id', label: 'University', type: 'select', required: true, options: UNIVERSITIES.map((u) => ({ value: u.id, label: u.name })) }].map((f) => ({ ...f, half: false })) : [])}
            onSubmit={async (v) => { await createProfile(v); sessionStorage.removeItem('cl_signup_name'); toast.success('Welcome to Campus Life! 🎉'); nav('/', { replace: true }); }} />
        </Card>
      </main>
    </div>
  );
}
