import React from 'react';

const MAP = {
  // success
  ACTIVE:    'success',   Active:    'success',
  SUCCESS:   'success',   Success:   'success',
  APPROVED:  'success',   Approved:  'success',
  APPROVED_BY_OFFICER: 'success',
  VERIFIED:  'success',   Verified:  'success',
  COMPLETED: 'success',   Completed: 'success',
  DISBURSED: 'success',   Disbursed: 'success',
  FULFILLED: 'success',   Fulfilled: 'success',
  CLOSED:    'success',   Closed:    'success',  // loan closed = paid off
  // warning
  PENDING:       'warning',  Pending:       'warning',
  PROCESSING:    'warning',  Processing:    'warning',
  NEEDS_REVIEW:  'warning',  'Under Review':'warning',
  SUBMITTED:     'warning',  Submitted:     'warning',
  'UNDER REVIEW':'warning',
  BOUNCED:       'warning',  Bounced:       'warning',
  // error
  REJECTED:              'error',   Rejected:  'error',
  COLLATERAL_REJECTED:   'error',
  AUTO_REJECTED:         'error',
  OFFICER_REJECTED:      'error',
  FROZEN:    'error',    Frozen:    'error',
  BLOCKED:   'error',    Blocked:   'error',
  FAILED:    'error',    Failed:    'error',
  WRITTEN_OFF:'error',  'Written Off': 'error',
  // success
  AUTO_APPROVED:    'success',
  OFFICER_APPROVED: 'success',
  // neutral
  INACTIVE:  'neutral',  Inactive:  'neutral',
  DELETED:   'neutral',  Deleted:   'neutral',
  CANCELLED: 'neutral',  Cancelled: 'neutral',
};

const LABEL = {
  NEEDS_REVIEW:        'Needs Review',
  WRITTEN_OFF:         'Written Off',
  BRANCH_MANAGER:      'Branch Manager',
  COMPLIANCE_OFFICER:  'Compliance Officer',
  LOAN_MANAGER:        'Loan Manager',
  COLLATERAL_REJECTED: 'Collateral Rejected',
  AUTO_APPROVED:       'Auto Approved',
  AUTO_REJECTED:       'Auto Rejected',
  OFFICER_APPROVED:    'Officer Approved',
  OFFICER_REJECTED:    'Officer Rejected',
};

export default function StatusBadge({ status }) {
  if (!status) return null;
  const variant = MAP[status] ?? 'neutral';
  const label   = LABEL[status] ?? (String(status).charAt(0).toUpperCase() + String(status).slice(1).toLowerCase().replace(/_/g, ' '));
  return <span className={`badge badge-${variant}`}>{label}</span>;
}
