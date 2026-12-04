import { api } from './client';
import { resource } from './resource';
export const organizationsApi = {
  ...resource('/organizations', { mine: true }),
  join: (id) => api.post(`/organizations/${id}/join`, {}),
  leave: (id) => api.delete(`/organizations/${id}/leave`),
  members: (id, query) => api.get(`/organizations/${id}/members`, query),
};
