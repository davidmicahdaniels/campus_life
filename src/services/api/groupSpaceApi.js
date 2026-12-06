import { api } from './client';

/** Chat and shared links inside a study group or a club. `base` is '/study-groups' or '/organizations'. */
export const groupSpaceApi = (base) => ({
  messages: (id, query) => api.get(`${base}/${id}/messages`, query),
  send: (id, content) => api.post(`${base}/${id}/messages`, { content }),
  removeMessage: (id, messageId) => api.delete(`${base}/${id}/messages/${messageId}`),
  resources: (id, query) => api.get(`${base}/${id}/resources`, query),
  addResource: (id, body) => api.post(`${base}/${id}/resources`, body),
  removeResource: (id, resourceId) => api.delete(`${base}/${id}/resources/${resourceId}`),
});
