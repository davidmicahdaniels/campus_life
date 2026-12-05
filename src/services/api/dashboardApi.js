import { api } from './client';

const total = (p) => p.then((r) => r.meta?.total ?? (Array.isArray(r.data) ? r.data.length : null)).catch(() => null);

/**
 * The documented GET /dashboard returns previews and the unread count but no counters.
 * The four counters on the home screen are composed from `meta.total` of cheap list calls (limit=1).
 */
export const dashboardApi = {
  get: async () => {
    const r = await api.get('/dashboard');
    if (r.data?.summary) return r; // mock shape
    const [registered_events, my_listings, study_groups, organizations] = await Promise.all([
      total(api.get('/events/my-registrations', { status: 'registered', limit: 1 })),
      total(api.get('/marketplace/mine', { status: 'active', limit: 1 })),
      total(api.get('/study-groups/mine', { limit: 1 })),
      total(api.get('/organizations/mine', { limit: 1 })),
    ]);
    const d = r.data || {};
    return { ...r, data: { announcements: [], upcoming_events: [], marketplace_listings: [], community_posts: [], opportunities: [], ...d, summary: { registered_events, my_listings, study_groups, organizations, unread_notifications: d.notifications?.unread_count ?? 0 } } };
  },
};
