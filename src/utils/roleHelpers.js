export const ROLES = {
  ADMIN: 'ADMIN',
  BRANCH_MANAGER: 'BRANCH_MANAGER',
  CSR: 'CSR',
  LOAN_MANAGER: 'LOAN_MANAGER',
  COMPLIANCE_OFFICER: 'COMPLIANCE_OFFICER',
  CUSTOMER: 'CUSTOMER',
};

export function hasRole(user, roles) {
  if (!user || !roles) return false;
  return roles.includes(user.role);
}

export function getRoleLabel(role) {
  const labels = {
    ADMIN: 'Admin',
    BRANCH_MANAGER: 'Branch Manager',
    CSR: 'CSR',
    LOAN_MANAGER: 'Loan Manager',
    COMPLIANCE_OFFICER: 'Compliance Officer',
    CUSTOMER: 'Customer',
  };
  return labels[role] || role;
}
