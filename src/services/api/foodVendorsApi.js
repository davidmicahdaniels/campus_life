import { api } from './client';
import { resource } from './resource';
export const foodVendorsApi = {
  ...resource('/food-vendors'),
  search: (query) => api.get('/food-vendors/search', query),
};
