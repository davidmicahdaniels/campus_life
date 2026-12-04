import { api } from './client';
import { resource } from './resource';
export const eventsApi = {
  ...resource('/events'),
  register: (id) => api.post(`/events/${id}/register`, {}),
  cancelRegistration: (id) => api.delete(`/events/${id}/register`),
  registrations: (id, query) => api.get(`/events/${id}/registrations`, query),
  myRegistrations: (query) => api.get('/events/my-registrations', query),
};
