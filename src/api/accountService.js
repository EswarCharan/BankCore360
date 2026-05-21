import client from './client';

export const accountService = {
  getAll: () =>
    client.get('/accounts').then((r) => r.data),

// current logged in users account
  getMe: () =>
    client.get('/accounts/me').then((r) => r.data),

  getById: (id) =>
    client.get(`/accounts/${id}`).then((r) => r.data),

  getByNumber: (accountNumber) =>
    client.get(`/accounts/number/${accountNumber}`).then((r) => r.data),

  //minimal info
  lookupByNumber: (accountNumber) =>
    client.get(`/accounts/lookup/${accountNumber}`).then((r) => r.data),

  getByCustomer: (customerId) =>
    client.get(`/accounts/customer/${customerId}`).then((r) => r.data),

  create: (data) =>
    client.post('/accounts', data).then((r) => r.data),

  updateStatus: (id, status) =>
    client.patch(`/accounts/${id}/status`, null, { params: { status } }).then((r) => r.data),

  // Account opening requests (customer flow)
  submitRequest: (data) =>
    client.post('/account-requests', data).then((r) => r.data),

  getMyRequests: () =>
    client.get('/account-requests/my').then((r) => r.data),

  cancelRequest: (requestId) =>
    client.delete(`/account-requests/${requestId}/cancel`).then((r) => r.data),

  getPendingRequests: (branchId) =>
    client.get(`/account-requests/branch/${branchId}/pending`).then((r) => r.data),

  getAllBranchRequests: (branchId) =>
    client.get(`/account-requests/branch/${branchId}`).then((r) => r.data),

  fulfilRequest: (requestId) =>
    client.post(`/account-requests/${requestId}/fulfil`).then((r) => r.data),

  rejectRequest: (requestId, reason) =>
    client.post(`/account-requests/${requestId}/reject`, { rejectionReason: reason }).then((r) => r.data),
};
