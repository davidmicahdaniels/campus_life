import { api } from './client';
export const messagesApi = {
  conversations: (query) => api.get('/conversations', query),
  /** Create or find a one-to-one conversation: { user_id } (the other person's profile id) */
  openConversation: (body) => api.post('/conversations', body),
  conversation: (id) => api.get(`/conversations/${id}`),
  messages: (id, query) => api.get(`/conversations/${id}/messages`, query),
  send: (id, content) => api.post(`/conversations/${id}/messages`, { content }),
  edit: (messageId, content) => api.patch(`/messages/${messageId}`, { content }),
  remove: (messageId) => api.delete(`/messages/${messageId}`),
};
