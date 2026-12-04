import { api } from './client';
export const verificationApi = {
  submit: (body) => api.post('/verification', body), // { document_path }
  mine: () => api.get('/verification/me'),
};
