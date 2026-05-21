import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

const STATUS_TABS = [
  { value: 'ALL',                 label: 'All' },
  { value: 'SUBMITTED',           label: 'Submitted' },
  { value: 'NEEDS_REVIEW',        label: 'In Review' },
  { value: 'AUTO_APPROVED',       label: 'Auto Approved' },
  { value: 'AUTO_REJECTED',       label: 'Auto Rejected' },
  { value: 'OFFICER_APPROVED',    label: 'Officer Approved' },
  { value: 'OFFICER_REJECTED',    label: 'Officer Rejected' },
  { value: 'COLLATERAL_REJECTED', label: 'Collateral Rejected' },
];

export default function AdminLoanListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['loans', statusFilter],
    queryFn: () => loanService.getAll(statusFilter !== 'ALL' ? statusFilter : undefined),
    refetchOnWindowFocus: false,
  });

  const rows = data ?? [];

  const columns = [
    { key: 'loanId', label: 'Loan ID' },
    {
      key: 'loanAmount', label: 'Amount',
      render: v => <span style={{ fontWeight: 700 }}>{fmt.currency(v)}</span>,
    },
    { key: 'loanTenureMonths', label: 'Tenure', render: v => v ? `${v} mo` : '—' },
    { key: 'emiAmount', label: 'EMI', render: v => v ? fmt.currency(v) : '—' },
    { key: 'loanState', label: 'Status', render: v => <StatusBadge status={v} /> },
    {
      key: '_actions', label: 'Actions', sortable: false, noClick: true,
      render: (v, row) => (
        <div style={{ display: 'flex', gap: 'var(--sp-2)' }} onClick={e => e.stopPropagation()}>
          <Link to={`/admin/loans/${row.loanId}/audit`} className="btn btn-outline btn-sm" onClick={e => e.stopPropagation()}>
            View Audit
          </Link>
          {user?.role === 'CSR' && row.loanType !== 'SALARY_UNSECURED' && (
            <Link to={`/csr/loans/${row.loanId}/collateral`} className="btn btn-ghost btn-sm" onClick={e => e.stopPropagation()}>
              Collateral
            </Link>
          )}
          {user?.role === 'LOAN_MANAGER' && row.loanState === 'NEEDS_REVIEW' && (
            <Link to={`/officer/loans/${row.loanId}/decision`} className="btn btn-primary btn-sm" onClick={e => e.stopPropagation()}>
              Review
            </Link>
          )}
        </div>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load loans. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Loans' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Loan Applications
      </h1>

      <div className="tabs" style={{ marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
        {STATUS_TABS.map(({ value, label }) => (
          <button
            key={value}
            className={`tab-btn${statusFilter === value ? ' active' : ''}`}
            onClick={() => setStatusFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        onRowClick={row => navigate(`/admin/loans/${row.loanId}/audit`)}
      />
    </div>
  );
}
