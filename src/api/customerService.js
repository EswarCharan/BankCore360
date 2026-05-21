import client from './client';

export const customerService = {
  register: (data) =>
    client.post('/customers/register', data).then((r) => r.data),

  getAll: () =>
    client.get('/customers').then((r) => r.data),

  getById: (id) =>
    client.get(`/customers/${id}`).then((r) => r.data),

  getByUserId: (userId) =>
    client.get(`/customers/by-user/${userId}`).then((r) => r.data),

  getByKycStatus: (status) =>
    client.get('/customers/kyc-status', { params: { status } }).then((r) => r.data),

  updateKyc: (id, kycStatus, rejectionReason) =>
    client.patch(`/customers/${id}/kyc`, { kycStatus, rejectionReason }).then((r) => r.data),

  softDelete: (id) =>
    client.delete(`/customers/${id}`).then((r) => r.data),

  restore: (id) =>
    client.patch(`/customers/${id}/restore`).then((r) => r.data),

  getDeleted: () =>
    client.get('/customers/deleted').then((r) => r.data),
};
