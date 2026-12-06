import { api } from './client';
export const announcementsApi = {
  list: (query) => api.get('/announcements', query),
  mine: (query) => api.get('/announcements/mine', query),
  get: (id) => api.get(`/announcements/${id}`),
  create: (body) => api.post('/announcements', body),
  update: (id, body) => api.patch(`/announcements/${id}`, body),
  remove: (id) => api.delete(`/announcements/${id}`),
};
