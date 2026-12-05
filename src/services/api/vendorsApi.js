import { api } from './client';
import { vendorQueryToApi } from './adapters';
export const vendorsApi = {
  list: (query) => api.get('/vendors', vendorQueryToApi(query)),
  me: () => api.get('/vendors/me'),
  create: (body) => api.post('/vendors', body),
  updateMe: (body) => api.patch('/vendors/me', body),
  get: (id) => api.get(`/vendors/${id}`),
  submitVerification: (id, body) => api.post(`/vendors/${id}/verification`, body), // { document_path }
};
