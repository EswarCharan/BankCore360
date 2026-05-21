import client from './client';

export const loanService = {
  // Customer
  apply: (data) =>
    client.post('/loans/apply', data).then((r) => r.data),

  getMy: () =>
    client.get('/loans/my').then((r) => r.data),

  getById: (loanId) =>
    client.get(`/loans/${loanId}`).then((r) => r.data),

  // Admin / staff
  getAll: (status) =>
    client.get('/admin/loans', { params: status ? { status } : {} }).then((r) => r.data),

  // Staff audit view (ADMIN, BRANCH_MANAGER, LOAN_MANAGER, COMPLIANCE_OFFICER, CSR)
  getAudit: (loanId) =>
    client.get(`/admin/loans/${loanId}/audit`).then((r) => r.data),

  // Customer-accessible audit for their own loan
  getMyLoanAudit: (loanId) =>
    client.get(`/loans/${loanId}/audit`).then((r) => r.data),

  // Collateral — read via admin endpoint (accessible to all staff roles).
  // Includes collateralThreshold for Loan Officer / Admin views.
  getCollateral: (loanId) =>
    client.get(`/admin/loans/${loanId}/collateral`).then((r) => r.data),

  // CSR-only read — same data but with collateralThreshold stripped out.
  getCollateralForCsr: (loanId) =>
    client.get(`/csr/loans/${loanId}/collateral`).then((r) => r.data),

  addCollateral: (loanId, data) =>
    client.post(`/csr/loans/${loanId}/collateral`, data).then((r) => r.data),

  verifyCollateral: (loanId) =>
    client.post(`/csr/loans/${loanId}/collateral/verify`).then((r) => r.data),

  rejectCollateral: (loanId, reason) =>
    client.post(`/csr/loans/${loanId}/collateral/reject`, null, { params: { reason } }).then((r) => r.data),

  // Loan Officer
  getReviewQueue: () =>
    client.get('/officer/loans/review-queue').then((r) => r.data),

  submitDecision: (loanId, data) =>
    client.post(`/officer/loans/${loanId}/decision`, data).then((r) => r.data),
};
