import { useState } from 'react';
import { Switch } from '../components/forms/Fields';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/Feedback';
import { Skeleton } from '../components/loaders/Skeletons';
import { useApi } from '../hooks/useApi';
import { notificationsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { NOTIFICATION_TYPES } from '../constants/enums';

export default function NotificationPrefs() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi(() => notificationsApi.preferences());
  const [saving, setSaving] = useState('');
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <Card className="space-y-4 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10" />)}</Card>;
  const toggle = async (type, enabled) => {
    const prev = data; setData(data.map((p) => (p.notification_type === type ? { ...p, enabled } : p))); setSaving(type);
    try { await notificationsApi.updatePreferences({ preferences: [{ notification_type: type, enabled }] }); } catch (e) { setData(prev); toast.error(e.message); } finally { setSaving(''); }
  };
  return (
    <Card className="divide-y divide-line">
      {NOTIFICATION_TYPES.map((t) => <div key={t.value} className="px-5 py-4"><Switch label={t.label} description={t.desc} disabled={saving === t.value} checked={data.find((p) => p.notification_type === t.value)?.enabled ?? true} onChange={(v) => toggle(t.value, v)} /></div>)}
    </Card>
  );
}
