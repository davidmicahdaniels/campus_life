import { api } from './client';

/** Standard REST resource: GET / , GET /:id, POST /, PATCH /:id, DELETE /:id (+ optional /mine). */
export const resource = (base, { mine = false } = {}) => ({
  list: (query) => api.get(base, query),
  get: (id) => api.get(`${base}/${id}`),
  create: (body) => api.post(base, body),
  update: (id, body) => api.patch(`${base}/${id}`, body),
  remove: (id) => api.delete(`${base}/${id}`),
  ...(mine ? { mine: (query) => api.get(`${base}/mine`, query) } : {}),
});
