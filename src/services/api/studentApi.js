import { api } from './client';
export const studentApi = {
  createProfile: (body) => api.post('/students/profile', body),
  me: () => api.get('/students/me'),
  updateMe: (body) => api.patch('/students/me', body),
  get: (id) => api.get(`/students/${id}`),
  requestDeletion: () => api.delete('/students/me'),
};
