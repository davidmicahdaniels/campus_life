import { api } from './client';
export const directoryApi = {
  list: (query) => api.get('/directory', query),
  get: (id) => api.get(`/directory/${id}`),
  search: (query) => api.get('/directory/search', query),
};
