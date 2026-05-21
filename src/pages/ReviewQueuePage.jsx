import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

export default function ReviewQueuePage() {
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['review-queue'],
    queryFn: loanService.getReviewQueue,
  });

  const rows = (data ?? []).map(loan => ({
    ...loan,
    daysWaiting: loan.applicationDate
      ? Math.floor((Date.now() - new Date(loan.applicationDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0,
  }));

  const columns = [
    { key: 'loanId', label: 'Loan ID' },
    { key: 'loanType', label: 'Type', render: v => v?.replace('_', ' ') ?? '—' },
    {
      key: 'loanAmount', label: 'Amount',
      render: v => <span style={{ fontWeight: 700 }}>{fmt.currency(v)}</span>,
    },
    { key: 'loanTenureMonths', label: 'Tenure', render: v => v ? `${v} mo` : '—' },
    { key: 'applicationDate', label: 'Applied Date', render: v => fmt.date(v) },
    { key: 'loanState', label: 'Status', render: v => <StatusBadge status={v} /> },
    {
      key: 'daysWaiting', label: 'Days Waiting',
      render: v => (
        <span style={{ fontWeight: 700, color: v > 7 ? 'var(--c-error)' : 'var(--c-text)' }}>
          {v}d
        </span>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load review queue. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Review Queue' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Loan Review Queue
      </h1>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        onRowClick={row => navigate(`/officer/loans/${row.loanId}/decision`)}
      />
    </div>
  );
}
