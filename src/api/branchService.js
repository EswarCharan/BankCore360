import client from './client';

export const branchService = {
  getAll: () =>
    client.get('/branches').then((r) => r.data),

  getActive: () =>
    client.get('/branches/active').then((r) => r.data),

  getById: (id) =>
    client.get(`/branches/${id}`).then((r) => r.data),

  create: (data) =>
    client.post('/branches', data).then((r) => r.data),

  update: (id, data) =>
    client.put(`/branches/${id}`, data).then((r) => r.data),

  deactivate: (id) =>
    client.delete(`/branches/${id}`).then((r) => r.data),
};
