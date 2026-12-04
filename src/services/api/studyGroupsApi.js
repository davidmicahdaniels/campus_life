import { api } from './client';
import { resource } from './resource';
export const studyGroupsApi = {
  ...resource('/study-groups', { mine: true }),
  join: (id) => api.post(`/study-groups/${id}/join`, {}),
  leave: (id) => api.delete(`/study-groups/${id}/leave`),
  members: (id, query) => api.get(`/study-groups/${id}/members`, query),
};
