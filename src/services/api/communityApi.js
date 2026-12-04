import { api } from './client';
import { resource } from './resource';
export const communityApi = {
  posts: resource('/posts'),
  /** Toggle semantics: POST flips the like and returns { liked, likes_count }. */
  toggleLike: (id) => api.post(`/posts/${id}/like`, {}),
  comments: (id, query) => api.get(`/posts/${id}/comments`, query),
  addComment: (id, content) => api.post(`/posts/${id}/comments`, { content }),
  updateComment: (id, content) => api.patch(`/comments/${id}`, { content }),
  removeComment: (id) => api.delete(`/comments/${id}`),
};
