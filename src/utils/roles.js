export const ROLES = {
  ADMIN:               'ADMIN',
  BRANCH_MANAGER:      'BRANCH_MANAGER',
  CSR:                 'CSR',
  LOAN_MANAGER:        'LOAN_MANAGER',
  COMPLIANCE_OFFICER:  'COMPLIANCE_OFFICER',
  CUSTOMER:            'CUSTOMER',
};

export const ROLE_LABELS = {
  ADMIN:               'Administrator',
  BRANCH_MANAGER:      'Branch Manager',
  CSR:                 'Customer Service Rep',
  LOAN_MANAGER:        'Loan Manager',
  COMPLIANCE_OFFICER:  'Compliance Officer',
  CUSTOMER:            'Customer',
};

export const STAFF_ROLES = [
  ROLES.ADMIN,
  ROLES.BRANCH_MANAGER,
  ROLES.CSR,
  ROLES.LOAN_MANAGER,
  ROLES.COMPLIANCE_OFFICER,
];

export const ALL_ROLES = [...STAFF_ROLES, ROLES.CUSTOMER];

export function hasRole(user, allowedRoles) {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}

export function isStaff(user) {
  return user && STAFF_ROLES.includes(user.role);
}
