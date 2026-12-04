/**
 * Realtime delivery (architecture §13): only messaging and notifications subscribe.
 * Express writes the records; Realtime merely pushes them. PostgreSQL stays the source of truth.
 */
import { USE_SUPABASE } from '../../constants/config';
import { getSupabase } from '../supabase/client';
import { bus } from '../api/mock/bus';

function realChannel(name, table, filter, events, cb) {
  let ch; let dead = false;
  getSupabase().then((sb) => {
    if (dead) return;
    ch = sb.channel(name);
    events.forEach((event) => ch.on('postgres_changes', { event, schema: 'public', table, ...(filter ? { filter } : {}) }, (p) => cb({ type: event, row: p.new?.id ? p.new : p.old })));
    ch.subscribe();
  });
  return () => { dead = true; if (ch) getSupabase().then((sb) => sb.removeChannel(ch)); };
}

/** Subscribe to message INSERT/UPDATE/DELETE. Pass conversationId to narrow; RLS limits rows to the user's conversations. */
export function subscribeMessages(cb, conversationId) {
  if (USE_SUPABASE) return realChannel(`messages:${conversationId || 'all'}`, 'messages', conversationId ? `conversation_id=eq.${conversationId}` : null, ['INSERT', 'UPDATE', 'DELETE'], cb);
  return bus.on('messages', (e) => { if (!conversationId || e.row.conversation_id === conversationId) cb(e); });
}

/** Subscribe to the signed-in user's notification changes. */
export function subscribeNotifications(userId, cb) {
  if (USE_SUPABASE) return realChannel(`notifications:${userId}`, 'notifications', `user_id=eq.${userId}`, ['INSERT', 'UPDATE'], cb);
  return bus.on('notifications', (e) => { if (e.row.user_id === userId) cb(e); });
}
