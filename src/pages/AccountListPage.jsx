import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch } from 'react-icons/fi';
import { accountService } from '../api/accountService';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../utils/format';

// Backend: GET /accounts requires ADMIN or BRANCH_MANAGER.
// CSR can fetch by customer ID or account number.
function CsrAccountLookup() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('customer'); // 'customer' | 'number'
  const [idInput, setIdInput] = useState('');
  const [numberInput, setNumberInput] = useState('');
  const [searchCustomerId, setSearchCustomerId] = useState(null);
  const [searchNumber, setSearchNumber] = useState(null);

  const customerQ = useQuery({
    queryKey: ['accounts-by-customer', searchCustomerId],
    queryFn: () => accountService.getByCustomer(searchCustomerId),
    enabled: !!searchCustomerId,
    retry: false,
  });

  const numberQ = useQuery({
    queryKey: ['account-by-number', searchNumber],
    queryFn: () => accountService.getByNumber(searchNumber),
    enabled: !!searchNumber,
    retry: false,
  });

  const handleCustomerSearch = (e) => {
    e.preventDefault();
    const id = parseInt(idInput.trim(), 10);
    if (id > 0) { setSearchCustomerId(id); setSearchNumber(null); }
  };

  const handleNumberSearch = (e) => {
    e.preventDefault();
    const num = numberInput.trim();
    if (num) { setSearchNumber(num); setSearchCustomerId(null); }
  };

  const accounts = mode === 'customer'
    ? (Array.isArray(customerQ.data) ? customerQ.data : customerQ.data ? [customerQ.data] : [])
    : (numberQ.data ? [numberQ.data] : []);

  const isLoading = mode === 'customer' ? customerQ.isLoading : numberQ.isLoading;
  const isError = mode === 'customer' ? customerQ.isError : numberQ.isError;

  const columns = [
    { key: 'accountNumber', label: 'Account Number', render: v => <span className="mono">{fmt.maskAccount(v)}</span> },
    { key: 'accountType', label: 'Type' },
    { key: 'balance', label: 'Balance', render: v => <span style={{ fontWeight: 700, color: 'var(--c-primary)' }}>{fmt.currency(v)}</span> },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    {
      key: '_action', label: 'Action', sortable: false, noClick: true,
      render: (_, row) => (
        <button
          className="btn btn-outline btn-sm"
          onClick={e => { e.stopPropagation(); navigate(`/accounts/${row.id}`); }}
        >
          View
        </button>
      ),
    },
  ];

  return (
    <div>
      <Breadcrumb items={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Accounts' }]} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>Account Lookup</h1>
        <button className="btn btn-primary" onClick={() => navigate('/accounts/create')}>
          <FiPlus /> Create Account
        </button>
      </div>

      <div className="card" style={{ maxWidth: 520, marginBottom: 'var(--sp-5)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--sp-2)', marginBottom: 'var(--sp-4)' }}>
            <button
              className={`btn btn-sm ${mode === 'customer' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => { setMode('customer'); setSearchNumber(null); }}
            >
              By Customer ID
            </button>
            <button
              className={`btn btn-sm ${mode === 'number' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => { setMode('number'); setSearchCustomerId(null); }}
            >
              By Account Number
            </button>
          </div>

          {mode === 'customer' ? (
            <form onSubmit={handleCustomerSearch} style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              <input
                type="number"
                className="form-input"
                placeholder="Customer ID"
                value={idInput}
                onChange={e => setIdInput(e.target.value)}
                min="1"
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary" disabled={!idInput.trim()}>
                <FiSearch size={14} /> Search
              </button>
            </form>
          ) : (
            <form onSubmit={handleNumberSearch} style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Account Number"
                value={numberInput}
                onChange={e => setNumberInput(e.target.value)}
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary" disabled={!numberInput.trim()}>
                <FiSearch size={14} /> Search
              </button>
            </form>
          )}
        </div>
      </div>

      {isLoading && <LoadingSpinner />}
      {isError && <div className="alert alert-error">Account not found or you do not have access.</div>}
      {accounts.length > 0 && (
        <DataTable
          columns={columns}
          rows={accounts}
          onRowClick={row => navigate(`/accounts/${row.id}`)}
        />
      )}
    </div>
  );
}

export default function AccountListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canCreate = user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER' || user?.role === 'CSR';

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountService.getAll,
  });

  const rows = useMemo(() => {
    let r = data ?? [];
    if (typeFilter !== 'ALL') r = r.filter(a => a.accountType === typeFilter);
    if (statusFilter !== 'ALL') r = r.filter(a => a.status === statusFilter);
    return r;
  }, [data, typeFilter, statusFilter]);

  const columns = [
    {
      key: 'accountNumber', label: 'Account Number',
      render: v => <span className="mono">{fmt.maskAccount(v)}</span>,
    },
    { key: 'customerName', label: 'Customer Name' },
    { key: 'accountType', label: 'Type' },
    {
      key: 'balance', label: 'Balance',
      render: v => <span style={{ fontWeight: 700, color: 'var(--c-primary)' }}>{fmt.currency(v)}</span>,
    },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    {
      key: '_action', label: 'Action', sortable: false, noClick: true,
      render: (_, row) => (
        <button
          className="btn btn-outline btn-sm"
          onClick={e => { e.stopPropagation(); navigate(`/accounts/${row.id}`); }}
        >
          View
        </button>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load accounts. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Accounts' },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>Accounts</h1>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => navigate('/accounts/create')}>
            <FiPlus /> Create Account
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
        <select className="form-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ minWidth: 160 }}>
          <option value="ALL">All Types</option>
          <option value="SAVINGS">Savings</option>
          <option value="CURRENT">Current</option>
          <option value="SALARY">Salary</option>
        </select>
        <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ minWidth: 160 }}>
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="BLOCKED">Blocked</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        onRowClick={row => navigate(`/accounts/${row.id}`)}
      />
    </div>
  );
}
