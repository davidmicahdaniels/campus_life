import { api } from './client';
export const announcementsApi = {
  list: (query) => api.get('/announcements', query),
  get: (id) => api.get(`/announcements/${id}`),
};
