import { api } from './client';
import { verificationStatusOf } from './adapters';

/** The documented profile has no verification field: read it from /verification/me and merge it in. */
async function withVerification(r) {
  if (!r?.data || r.data.verification_status !== undefined) return r;
  let status = 'not_submitted';
  try { status = verificationStatusOf((await api.get('/verification/me')).data); } catch { /* non-fatal */ }
  return { ...r, data: { ...r.data, verification_status: status, is_verified: status === 'approved' } };
}

export const studentApi = {
  createProfile: (body) => api.post('/students/profile', body).then(withVerification),
  me: () => api.get('/students/me').then(withVerification),
  updateMe: (body) => api.patch('/students/me', body).then(withVerification),
  get: (id) => api.get(`/students/${id}`),
  requestDeletion: () => api.delete('/students/me'),
};
