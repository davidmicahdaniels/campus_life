import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { notificationsApi } from '../services/api';
import { subscribeNotifications } from '../services/realtime';
import { notificationLink } from '../utils/links';

const Ctx = createContext(null);

/** Unread counters + Realtime delivery of new notifications (architecture §13). */
export function NotificationsProvider({ children }) {
  const { user, status } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [tick, setTick] = useState(0); // bumps when a new notification arrives so open lists can refresh

  const refresh = useCallback(async () => {
    try {
      const [{ data }, m] = await Promise.all([notificationsApi.unreadCount(), notificationsApi.list({ type: 'message', unread: 'true', limit: 1 })]);
      setUnread(data.unread_count); setUnreadMessages(m.meta?.total || 0);
    } catch { /* non-critical */ }
  }, []);

  useEffect(() => {
    if (status !== 'ready' || !user) { setUnread(0); setUnreadMessages(0); return undefined; }
    refresh();
    return subscribeNotifications(user.id, ({ type, row }) => {
      if (type === 'INSERT') {
        toast.info(row.message, { title: row.title, action: notificationLink(row) ? { label: 'View', onClick: () => navigate(notificationLink(row)) } : undefined });
      }
      refresh(); setTick((t) => t + 1);
    });
  }, [status, user, refresh, toast, navigate]);

  const value = useMemo(() => ({ unread, unreadMessages, tick, refresh, setUnread }), [unread, unreadMessages, tick, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useNotifications = () => useContext(Ctx);
