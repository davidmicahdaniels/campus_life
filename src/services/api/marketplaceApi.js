import { api } from './client';
import { resource } from './resource';
export const marketplaceApi = {
  ...resource('/marketplace', { mine: true }),
  setStatus: (id, status) => api.patch(`/marketplace/${id}/status`, { status }),
};
