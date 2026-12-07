import { api } from './client';
import { normalizeAdminDashboard, contentTypeToApi } from './adapters';
export const adminApi = {
  /** Documented dashboard is just counts; recent verifications/reports are composed from the list endpoints. */
  dashboard: async () => {
    const r = await api.get('/admin/dashboard');
    if (r.data?.totals) return r; // mock shape
    const [v, rep] = await Promise.all([
      api.get('/admin/verifications', { status: 'pending', limit: 5 }).catch(() => ({ data: [] })),
      api.get('/admin/reports', { status: 'open', limit: 5 }).catch(() => ({ data: [] })),
    ]);
    return { ...r, data: normalizeAdminDashboard(r.data, { pending: v.data, reports: rep.data }) };
  },
  /** One call for how much content each feature holds. */
  contentCounts: () => api.get('/admin/content-counts'),
  users: (query) => api.get('/admin/users', query),
  user: (id) => api.get(`/admin/users/${id}`),
  setUserStatus: (id, body) => api.patch(`/admin/users/${id}/status`, body), // { status, reason }
  verifications: (query) => api.get('/admin/verifications', query),
  verification: (id) => api.get(`/admin/verifications/${id}`),
  reviewVerification: (id, body) => api.patch(`/admin/verifications/${id}`, body), // { status, review_note }
  reports: (query) => api.get('/admin/reports', query && query.content_type ? { ...query, content_type: contentTypeToApi(query.content_type) } : query),
  report: (id) => api.get(`/admin/reports/${id}`),
  submitReport: (body) => api.post('/admin/reports', body),
  updateReport: (id, body) => api.patch(`/admin/reports/${id}`, body),
  moderation: (query) => api.get('/admin/moderation', query),
  recordAction: (body) => api.post('/admin/moderation/actions', body),
  announcements: {
    list: (query) => api.get('/admin/announcements', query),
    create: (body) => api.post('/admin/announcements', body),
    update: (id, body) => api.patch(`/admin/announcements/${id}`, body),
    remove: (id) => api.delete(`/admin/announcements/${id}`),
  },
  directory: {
    create: (body) => api.post('/admin/directory', body),
    update: (id, body) => api.patch(`/admin/directory/${id}`, body),
    remove: (id) => api.delete(`/admin/directory/${id}`),
  },
};
