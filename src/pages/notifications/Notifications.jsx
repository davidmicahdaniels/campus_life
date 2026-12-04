import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Megaphone, CalendarDays, MessageCircle, ShoppingBag, Heart, GraduationCap, Handshake, Award, ShieldCheck, Info } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { PageHeader, EmptyState, ErrorState } from '../../components/common/Feedback';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import Pagination from '../../components/common/Pagination';
import { Chip } from '../../components/forms/Fields';
import NotificationPrefs from '../../features/NotificationPrefs';
import { RowSkeleton } from '../../components/loaders/Skeletons';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { notificationsApi } from '../../services/api';
import { useNotifications } from '../../context/NotificationsContext';
import { useToast } from '../../context/ToastContext';
import { notificationLink } from '../../utils/links';
import { timeAgo, clsx } from '../../utils/format';
import { NOTIFICATION_TYPES } from '../../constants/enums';

const ICON = { announcement: Megaphone, event: CalendarDays, message: MessageCircle, marketplace: ShoppingBag, community: Heart, study_group: GraduationCap, organization: Handshake, opportunity: Award, verification: ShieldCheck, system: Info };

export default function Notifications() {
  useDocumentTitle('Notifications');
  const nav = useNavigate(); const toast = useToast(); const { refresh, tick } = useNotifications();
  const [tab, setTab] = useState('all'); const [type, setType] = useState(''); const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi(() => notificationsApi.list({ page, limit: 15, type, unread: tab === 'unread' ? 'true' : '' }), [page, type, tab, tick], { enabled: tab !== 'prefs' });

  async function open(n) {
    if (!n.is_read) { setData((d) => d.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))); notificationsApi.markRead(n.id).then(refresh).catch(() => {}); }
    const to = notificationLink(n); if (to) nav(to);
  }
  async function readAll() { try { await notificationsApi.markAllRead(); toast.success('All notifications marked as read'); reload({ silent: true }); refresh(); } catch (e) { toast.error(e.message); } }

  return (
    <>
      <PageHeader title="Notifications" subtitle="Stay on top of everything happening around you." actions={tab !== 'prefs' && <Button variant="secondary" icon={CheckCheck} onClick={readAll}>Mark all as read</Button>} />
      <Tabs className="mb-5" value={tab} onChange={(t) => { setTab(t); setPage(1); }} tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }, { value: 'prefs', label: 'Preferences' }]} />
      {tab === 'prefs' ? <div className="max-w-2xl"><NotificationPrefs /></div> : (
        <>
          <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1"><Chip active={!type} onClick={() => { setType(''); setPage(1); }}>All types</Chip>{NOTIFICATION_TYPES.map((t) => <Chip key={t.value} active={type === t.value} onClick={() => { setType(t.value); setPage(1); }}>{t.label.split(' ')[0]}</Chip>)}</div>
          {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <RowSkeleton /> : !data?.length ? <EmptyState icon={Bell} title={tab === 'unread' ? 'You’re all caught up' : 'No notifications yet'} message="We’ll let you know when something needs your attention." /> : (
            <>
              <Card className="divide-y divide-line overflow-hidden">
                {data.map((n) => { const I = ICON[n.type] || Bell; return (
                  <button key={n.id} onClick={() => open(n)} className={clsx('flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-surface-2 sm:px-5', !n.is_read && 'bg-brand-soft/40')}>
                    <span className={clsx('mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', n.is_read ? 'bg-surface-2 text-subtle' : 'bg-brand-soft text-brand')}><I size={19} /></span>
                    <span className="min-w-0 flex-1"><span className={clsx('block text-sm', n.is_read ? 'font-medium' : 'font-bold')}>{n.title}</span><span className="mt-0.5 block line-clamp-2 text-sm text-muted">{n.message}</span><span className="mt-1 block text-xs text-subtle">{timeAgo(n.created_at)}</span></span>
                    {!n.is_read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  </button>); })}
              </Card>
              <Pagination meta={meta} onPage={setPage} className="mt-6" />
            </>
          )}
        </>
      )}
    </>
  );
}
