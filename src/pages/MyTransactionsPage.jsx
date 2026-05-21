import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { accountService } from '../api/accountService';
import { transactionService } from '../api/transactionService';
import DataTable from '../components/DataTable';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import StatusBadge from '../components/StatusBadge';
import { fmt } from '../utils/format';

// TransactionType enum: TRANSFER, SELF_TRANSFER
const TYPE_OPTIONS = ['ALL', 'TRANSFER', 'SELF_TRANSFER'];

export default function MyTransactionsPage() {
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const accountsQ = useQuery({
    queryKey: ['my-accounts'],
    queryFn: accountService.getMe,
  });

  const accounts = accountsQ.data ?? [];
  const activeAccountId = selectedAccountId || accounts[0]?.id;

  const useDateRange = !!(fromDate && toDate);

  // Backend returns all transactions for the authenticated customer (all accounts combined)
  const baseQ = useQuery({
    queryKey: ['my-txns'],
    queryFn: () => transactionService.getMyHistory(),
    enabled: !useDateRange,
  });

  const rangeQ = useQuery({
    queryKey: ['my-txns-range', fromDate, toDate],
    queryFn: () => transactionService.getMyHistoryByDateRange(
      fromDate + 'T00:00:00',
      toDate + 'T23:59:59'
    ),
    enabled: useDateRange,
  });

  const allRows = useDateRange ? (rangeQ.data ?? []) : (baseQ.data ?? []);
  const isLoading = useDateRange ? rangeQ.isLoading : baseQ.isLoading;

  // Filter client-side by the selected account
  const accountFilteredRows = useMemo(() => {
    if (!activeAccountId) return allRows;
    return allRows.filter(t =>
      String(t.fromAccountId) === String(activeAccountId) ||
      String(t.toAccountId) === String(activeAccountId)
    );
  }, [allRows, activeAccountId]);

  const rows = useMemo(() => {
    if (typeFilter === 'ALL') return accountFilteredRows;
    return accountFilteredRows.filter(t => t.transactionType === typeFilter);
  }, [accountFilteredRows, typeFilter]);

  const displayRows = useMemo(() =>
    [...rows].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [rows]
  );

  // Only SUCCESS transactions move money — BOUNCED / FAILED debits never debited the
  // account, and a FAILED credit never landed, so they must not appear in the totals.
  const successRows = rows.filter(t => t.status === 'SUCCESS');
  const totalCredits = successRows
    .filter(t => String(t.toAccountId) === String(activeAccountId))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalDebits = successRows
    .filter(t => t.transactionType === 'TRANSFER' || t.transactionType === 'SELF_TRANSFER'
      && String(t.fromAccountId) === String(activeAccountId))
    .reduce((s, t) => s + Number(t.amount || 0), 0);


  const columns = [
    { key: 'createdAt', label: 'Date', render: v => fmt.datetime(v) },
    { key: 'description', label: 'Description', render: v => v || '—' },
    { key: 'transactionType', label: 'Type', render: v => v?.replace('_', ' ') },
    {
      key: 'amount', label: 'Amount',
      render: (v, row) => {
        const isCredit = String(row.toAccountId) === String(activeAccountId);
        return (
          <span className={isCredit ? 'amount-credit' : 'amount-debit'} style={{ fontWeight: 700 }}>
            {isCredit ? '+' : '-'}{fmt.currency(v)}
          </span>
        );
      },
    },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  if (accountsQ.isLoading) return <LoadingSpinner />;

  if (accounts.length === 0) return (
    <div>
      <Breadcrumb items={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'My Transactions' }]} />
      <div className="empty-state">No accounts found.</div>
    </div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'My Transactions' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        My Transactions
      </h1>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Account</label>
          <select className="form-select" value={activeAccountId} onChange={e => setSelectedAccountId(e.target.value)}>
            {accounts.map(a => (
              <option key={a.id} value={a.id}>
                {a.accountType} · {fmt.maskAccount(a.accountNumber)}
              </option>
            ))}
          </select>
        </div>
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
            Clear
          </button>
        )}
      </div>

      <DataTable columns={columns} rows={displayRows} loading={isLoading} />

      {displayRows.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--sp-4)', marginTop: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <div style={{ backgroundColor: 'var(--c-success-bg)', border: '1px solid var(--c-success)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3) var(--sp-5)', flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-success)', fontWeight: 600, marginBottom: 'var(--sp-1)' }}>Total Credits</div>
            <div style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--c-success)' }}>{fmt.currency(totalCredits)}</div>
          </div>
          <div style={{ backgroundColor: 'var(--c-error-bg)', border: '1px solid var(--c-error)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3) var(--sp-5)', flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-error)', fontWeight: 600, marginBottom: 'var(--sp-1)' }}>Total Debits</div>
            <div style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--c-error)' }}>{fmt.currency(totalDebits)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
