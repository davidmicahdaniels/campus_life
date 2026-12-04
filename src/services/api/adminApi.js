import { api } from './client';
export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (query) => api.get('/admin/users', query),
  user: (id) => api.get(`/admin/users/${id}`),
  setUserStatus: (id, body) => api.patch(`/admin/users/${id}/status`, body), // { status, reason }
  verifications: (query) => api.get('/admin/verifications', query),
  verification: (id) => api.get(`/admin/verifications/${id}`),
  reviewVerification: (id, body) => api.patch(`/admin/verifications/${id}`, body), // { status, review_note }
  reports: (query) => api.get('/admin/reports', query),
  report: (id) => api.get(`/admin/reports/${id}`),
  submitReport: (body) => api.post('/admin/reports', body),
  updateReport: (id, body) => api.patch(`/admin/reports/${id}`, body),
  moderation: (query) => api.get('/admin/moderation', query),
  recordAction: (body) => api.post('/admin/moderation/actions', body),
  announcements: {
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
