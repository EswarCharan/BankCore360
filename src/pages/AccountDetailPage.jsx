import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService } from '../api/accountService';
import { transactionService } from '../api/transactionService';
import StatusBadge from '../components/StatusBadge';
import DataTable from '../components/DataTable';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../utils/format';

export default function AccountDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [tab, setTab] = useState('Overview');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [statusModal, setStatusModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDesc, setDepositDesc] = useState('');
  const [depositModal, setDepositModal] = useState(false);

  const isCustomer = user?.role === 'CUSTOMER';
  const canManage = ['ADMIN', 'BRANCH_MANAGER', 'CSR'].includes(user?.role);
  const canDeposit = user?.role === 'CSR';
  const visibleTabs = isCustomer
    ? ['Overview']
    : canManage
    ? ['Overview', 'Transactions', 'Manage']
    : ['Overview', 'Transactions'];

  const accountQ = useQuery({
    queryKey: ['account', id],
    queryFn: () => accountService.getById(id),
    onSuccess: (data) => { if (!newStatus) setNewStatus(data.status); },
  });

  const txnsQ = useQuery({
    queryKey: ['account-txns', id],
    queryFn: () => user?.role === 'CUSTOMER'
      ? transactionService.getMyHistory()
      : transactionService.getByAccount(id),
    enabled: tab === 'Transactions',
  });

  const statusMutation = useMutation({
    mutationFn: status => accountService.updateStatus(id, status),
    onSuccess: () => {
      toast.success(`Account status updated to ${newStatus}.`);
      queryClient.invalidateQueries({ queryKey: ['account', id] });
      setStatusModal(false);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to update account status.';
      toast.error(msg);
      setStatusModal(false);
    },
  });

  const depositMutation = useMutation({
    mutationFn: ({ amount, description }) =>
      transactionService.deposit({ accountId: parseInt(id, 10), amount, description }),
    onSuccess: (data) => {
      if (data?.status === 'FAILED') {
        toast.error(data?.failureReason || 'Deposit failed.');
      } else {
        toast.success(`Deposited ${fmt.currency(data?.amount ?? depositAmount)}.`);
        setDepositAmount('');
        setDepositDesc('');
      }
      queryClient.invalidateQueries({ queryKey: ['account', id] });
      queryClient.invalidateQueries({ queryKey: ['account-txns', id] });
      setDepositModal(false);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Deposit failed.';
      toast.error(msg);
      setDepositModal(false);
    },
  });

  if (accountQ.isLoading) return <LoadingSpinner />;
  if (accountQ.isError) return (
    <div className="alert alert-error">Account not found or failed to load.</div>
  );

  const account = accountQ.data;
  if (!newStatus && account.status) setNewStatus(account.status);

  const filteredTxns = (() => {
    let t = txnsQ.data ?? [];
    if (fromDate) t = t.filter(tx => tx.createdAt >= fromDate);
    if (toDate)   t = t.filter(tx => tx.createdAt <= toDate + 'T23:59:59');
    return t;
  })();

  const txnColumns = [
    { key: 'referenceNumber', label: 'Ref #' },
    { key: 'createdAt', label: 'Date', render: v => fmt.datetime(v) },
    { key: 'transactionType', label: 'Type' },
    {
      key: 'amount', label: 'Amount',
      render: (v, row) => {
        const isCredit = row.toAccountId === account.id
          || row.transactionType === 'DEPOSIT';
        return (
          <span className={isCredit ? 'amount-credit' : 'amount-debit'} style={{ fontWeight: 700 }}>
            {fmt.currency(v)}
          </span>
        );
      },
    },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Accounts', path: isCustomer ? '/accounts/me' : '/accounts' },
        { label: account.accountNumber },
      ]} />

      {/* Hero card */}
      <div style={{
        backgroundColor: 'var(--c-primary)',
        color: '#fff',
        borderRadius: 'var(--r-lg)',
        padding: 'var(--sp-7)',
        marginBottom: 'var(--sp-5)',
        boxShadow: 'var(--shadow-md)',
      }}>
        <div style={{ fontSize: 'var(--text-xs)', opacity: 0.75, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 'var(--sp-1)' }}>
          {account.accountType} Account
        </div>
        <div className="mono" style={{ fontSize: 'var(--text-xl)', fontWeight: 700, letterSpacing: 2, marginBottom: 'var(--sp-2)' }}>
          {account.accountNumber}
        </div>
        <div style={{ fontSize: 42, fontWeight: 900, marginBottom: 'var(--sp-3)', letterSpacing: -1 }}>
          {fmt.currency(account.balance)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
          <StatusBadge status={account.status} />
          {account.customerName && (
            <span style={{ fontSize: 'var(--text-sm)', opacity: 0.85 }}>
              Owner: <span style={{ fontWeight: 600 }}>{account.customerName}</span>
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 'var(--sp-4)' }}>
        {visibleTabs.map(t => (
          <button key={t} className={`tab-btn${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          {tab === 'Overview' && (
            <div className="grid-2">
              {[
                ['Account Number', account.accountNumber],
                ['Account Type', account.accountType],
                ['Balance', fmt.currency(account.balance)],
                ['Status', account.status],
                ['Branch', account.branchName ?? account.branchId ?? '—'],
                ['Customer', account.customerName ?? '—'],
                ['Opened Date', fmt.date(account.openedDate)],
                ['Opened By', account.openedBy ?? '—'],
                ...(account.accountType === 'SALARY'
                  ? [['Monthly Income', account.monthlyIncome != null ? fmt.currency(account.monthlyIncome) : '—']]
                  : []),
              ].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>{label}</div>
                  <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--c-text)' }}>{val}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'Transactions' && (
            <div>
              <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">From Date</label>
                  <input type="date" className="form-input" value={fromDate} onChange={e => setFromDate(e.target.value)} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">To Date</label>
                  <input type="date" className="form-input" value={toDate} onChange={e => setToDate(e.target.value)} />
                </div>
                {(fromDate || toDate) && (
                  <button className="btn btn-ghost btn-sm" onClick={() => { setFromDate(''); setToDate(''); }}>
                    Clear
                  </button>
                )}
              </div>
              <DataTable columns={txnColumns} rows={filteredTxns} loading={txnsQ.isLoading} />
            </div>
          )}

          {tab === 'Manage' && canManage && (
            <div style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 320px', maxWidth: 360 }}>
                <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, marginBottom: 'var(--sp-4)', color: 'var(--c-text)' }}>
                  Account Status Management
                </h3>
                <div className="form-group">
                  <label className="form-label">Account Status</label>
                  <select className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                    <option value="ACTIVE">Active</option>
                    <option value="BLOCKED">Blocked</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
                <button className="btn btn-primary" onClick={() => setStatusModal(true)}>
                  Update Status
                </button>
              </div>

              {canDeposit && (
                <div style={{ flex: '1 1 320px', maxWidth: 360 }}>
                  <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, marginBottom: 'var(--sp-4)', color: 'var(--c-text)' }}>
                    Deposit Cash
                  </h3>
                  <div className="form-group">
                    <label className="form-label">Amount</label>
                    <input
                      type="number"
                      className="form-input"
                      value={depositAmount}
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      onChange={e => setDepositAmount(e.target.value)}
                      disabled={account.status !== 'ACTIVE'}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <input
                      type="text"
                      className="form-input"
                      value={depositDesc}
                      placeholder="Cash deposit"
                      onChange={e => setDepositDesc(e.target.value)}
                      disabled={account.status !== 'ACTIVE'}
                    />
                  </div>
                  <button
                    className="btn btn-primary"
                    disabled={account.status !== 'ACTIVE' || !depositAmount || parseFloat(depositAmount) <= 0 || depositMutation.isPending}
                    onClick={() => setDepositModal(true)}
                  >
                    {depositMutation.isPending ? 'Processing...' : 'Deposit'}
                  </button>
                  {account.status !== 'ACTIVE' && (
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)', marginTop: 'var(--sp-2)' }}>
                      Deposits are only allowed on active accounts.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={statusModal}
        onClose={() => setStatusModal(false)}
        onConfirm={() => statusMutation.mutate(newStatus)}
        title="Update Account Status"
        message={`Change account status to "${newStatus}"? This will affect all transactions on this account.`}
        confirmLabel="Confirm"
        loading={statusMutation.isPending}
      />

      <ConfirmModal
        isOpen={depositModal}
        onClose={() => setDepositModal(false)}
        onConfirm={() => depositMutation.mutate({
          amount: parseFloat(depositAmount),
          description: depositDesc || 'Cash deposit',
        })}
        title="Confirm Deposit"
        message={`Deposit ${fmt.currency(parseFloat(depositAmount) || 0)} into account ${account.accountNumber}?`}
        confirmLabel="Confirm Deposit"
        loading={depositMutation.isPending}
      />
    </div>
  );
}
