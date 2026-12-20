import { api } from './client.js';

export const applicationsApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data),
  get: (id) => api.get(`/applications/${id}`).then((r) => r.data.application),
  create: (data) => api.post('/applications', data).then((r) => r.data.application),
  update: (id, data) => api.patch(`/applications/${id}`, data).then((r) => r.data.application),
  updateStatus: (id, status) => api.patch(`/applications/${id}/status`, { status }).then((r) => r.data.application),
  remove: (id) => api.delete(`/applications/${id}`),
  stats: () => api.get('/applications/stats').then((r) => r.data),
};
