import client from './client';

export const transactionService = {
  // POST /transactions — TRANSFER or SELF_TRANSFER
  // payload: { fromAccountId, toAccountId, amount, transactionType, description }
  create: (data) =>
    client.post('/transactions', data).then((r) => r.data),

  // POST /transactions/deposit — staff cash deposit into a customer account
  // payload: { accountId, amount, description }
  deposit: (data) =>
    client.post('/transactions/deposit', data).then((r) => r.data),

  // Customer: history (token-based — no accountId in path)
  getMyHistory: () =>
    client.get('/transactions/history').then((r) => r.data),

 

  getMyHistoryByDateRange: (from, to) =>
    client.get('/transactions/history/date-range', { params: { from, to } }).then((r) => r.data),

  getMyHistoryByType: (type) =>
    client.get('/transactions/history/type', { params: { type } }).then((r) => r.data),

  // Staff: by account (any account, ADMIN/BRANCH_MANAGER/CSR)
  getByAccount: (accountId) =>
    client.get(`/transactions/account/${accountId}`).then((r) => r.data),

  // Staff: by reference number
  getByReference: (referenceNumber) =>
    client.get(`/transactions/reference/${referenceNumber}`).then((r) => r.data),

  // Branch Manager / Admin: by branch
  getByBranch: (branchId) =>
    client.get(`/transactions/branch/${branchId}`).then((r) => r.data),

  getByBranchIncoming: (branchId) =>
    client.get(`/transactions/branch/${branchId}/incoming`).then((r) => r.data),

  getByBranchOutgoing: (branchId) =>
    client.get(`/transactions/branch/${branchId}/outgoing`).then((r) => r.data),

  getByBranchDateRange: (branchId, from, to) =>
    client.get(`/transactions/branch/${branchId}/date-range`, { params: { from, to } }).then((r) => r.data),

  // Admin / Compliance Officer: all transactions
  getAll: () =>
    client.get('/transactions/all').then((r) => r.data),

  getAllByDateRange: (from, to) =>
    client.get('/transactions/all/date-range', { params: { from, to } }).then((r) => r.data),
};
