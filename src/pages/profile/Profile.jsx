import { Link } from 'react-router-dom';
import { BadgeCheck, Mail, Phone, GraduationCap, Building } from 'lucide-react';
import { Card, Badge, Avatar, StatusBadge } from '../../components/common/Card';
import { PageHeader, KV } from '../../components/common/Feedback';
import FormBuilder from '../../components/forms/FormBuilder';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useApi';
import { profileFields } from '../auth/Onboarding';
import { BUCKETS } from '../../services/supabase/storage';
import { getUniversity } from '../../constants/config';
import { ROLE_LABELS } from '../../constants/enums';
import { fmtDate } from '../../utils/format';

export default function Profile() {
  useDocumentTitle('My profile');
  const { user, updateProfile } = useAuth(); const toast = useToast();
  const uni = getUniversity(user.university_id);
  return (
    <>
      <PageHeader title="My profile" subtitle="Manage how you appear to other students." actions={<Button variant="secondary" to={`/students/${user.id}`}>View public profile</Button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-6 text-center lg:sticky lg:top-24">
          <Avatar person={user} size="xl" className="mx-auto" />
          <h2 className="mt-4 text-xl font-bold">{user.full_name}</h2>
          <p className="text-sm text-muted">{user.department}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {user.roles.map((r) => <Badge key={r} tone={r === 'admin' ? 'accent' : r === 'student' ? 'brand' : 'info'}>{ROLE_LABELS[r]}</Badge>)}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm">{user.verification_status === 'approved' ? <Badge tone="ok" icon={BadgeCheck}>Verified student</Badge> : <><StatusBadge status={user.verification_status}>{user.verification_status === 'none' ? 'Not verified' : `Verification ${user.verification_status}`}</StatusBadge><Link className="font-semibold text-brand hover:underline" to="/verification">Fix</Link></>}</div>
          <div className="mt-5 space-y-1 border-t border-line pt-4 text-left">
            <KV icon={Mail} label="Email">{user.email}</KV><KV icon={Phone} label="Phone">{user.phone}</KV><KV icon={Building} label="University">{uni.name}</KV><KV icon={GraduationCap} label="Faculty / Level">{user.faculty} · {user.level}</KV><KV label="Member since">{fmtDate(user.created_at)}</KV>
          </div>
        </Card>
        <Card className="p-5 sm:p-7 lg:col-span-2">
          <h2 className="mb-5 text-lg font-bold">Edit profile</h2>
          <FormBuilder id="profile-form" initial={user} submitLabel="Save changes"
            fields={[{ name: 'avatar_path', label: 'Profile photo', type: 'image', bucket: BUCKETS.avatars, shape: 'round', hint: 'Square images work best.', mockOnly: true }, ...profileFields()]}
            onSubmit={async (v) => { await updateProfile(v); toast.success('Profile updated'); }} />
        </Card>
      </div>
    </>
  );
}
