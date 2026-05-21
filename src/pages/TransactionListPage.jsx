import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { transactionService } from '../api/transactionService';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

const TYPE_OPTIONS = ['ALL', 'TRANSFER', 'SELF_TRANSFER'];

export default function TransactionListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const useDateRange = !!(fromDate && toDate);

  // All staff (ADMIN, BRANCH_MANAGER, CSR, COMPLIANCE_OFFICER) view the full
  // transactions list — the underlying /transactions/all endpoint already permits
  // each of those roles, and Branch Manager workflows here don't depend on a
  // branch-scoped view (which was unreliable when the JWT lacked branchId).
  const allQ = useQuery({
    queryKey: ['txns-all'],
    queryFn: transactionService.getAll,
    enabled: !useDateRange,
  });

  const rangeQ = useQuery({
    queryKey: ['txns-range', fromDate, toDate],
    queryFn: () => transactionService.getAllByDateRange(fromDate + 'T00:00:00', toDate + 'T23:59:59'),
    enabled: useDateRange,
  });

  const baseRows = useDateRange ? (rangeQ.data ?? []) : (allQ.data ?? []);
  const isLoading = useDateRange ? rangeQ.isLoading : allQ.isLoading;
  const isError   = useDateRange ? rangeQ.isError   : allQ.isError;

  const rows = useMemo(() => {
    if (typeFilter === 'ALL') return baseRows;
    return baseRows.filter(t => t.transactionType === typeFilter);
  }, [baseRows, typeFilter]);

  const columns = [
    { key: 'referenceNumber', label: 'Ref #' },
    { key: 'createdAt', label: 'Date & Time', render: v => fmt.datetime(v) },
    { key: 'transactionType', label: 'Type' },
    { key: 'amount', label: 'Amount', render: v => <span style={{ fontWeight: 700 }}>{fmt.currency(v)}</span> },
    { key: 'fromAccountId', label: 'From Account', render: v => v ? <span className="mono">{v}</span> : '—' },
    { key: 'toAccountId', label: 'To Account', render: v => v ? <span className="mono">{v}</span> : '—' },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load transactions. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Transactions' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        All Transactions
      </h1>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">From Date</label>
          <input type="date" className="form-input" value={fromDate} onChange={e => setFromDate(e.target.value)} />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">To Date</label>
          <input type="date" className="form-input" value={toDate} onChange={e => setToDate(e.target.value)} />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Type</label>
          <select className="form-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            {TYPE_OPTIONS.map(t => (
              <option key={t} value={t}>{t === 'ALL' ? 'All Types' : t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        {(fromDate || toDate || typeFilter !== 'ALL') && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { setFromDate(''); setToDate(''); setTypeFilter('ALL'); }}
            style={{ alignSelf: 'flex-end' }}
          >
            Clear Filters
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        onRowClick={row => navigate(`/transactions/${row.referenceNumber}`)}
      />
    </div>
  );
}
