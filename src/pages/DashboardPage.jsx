import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiUsers, FiCreditCard, FiFileText, FiInbox, FiShield, FiDollarSign } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { customerService } from '../api/customerService';
import { accountService } from '../api/accountService';
import { transactionService } from '../api/transactionService';
import { loanService } from '../api/loanService';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const branchId = user?.branchId ?? 1;

  // ADMIN / BRANCH_MANAGER queries
  const customersQ = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.getAll,
    enabled: user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER',
  });
  const accountsAllQ = useQuery({
    queryKey: ['accounts'],
    queryFn: accountService.getAll,
    enabled: user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER',
  });
  const loansAllQ = useQuery({
    queryKey: ['loans-all'],
    queryFn: () => loanService.getAll(),
    enabled: user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER',
  });
  const pendingRequestsQ = useQuery({
    queryKey: ['account-requests', branchId],
    queryFn: () => accountService.getPendingRequests(branchId),
    enabled: user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER',
  });
  const txnsAllQ = useQuery({
    queryKey: ['txns-all'],
    queryFn: transactionService.getAll,
    enabled: user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER',
  });

  // CSR queries
  // Note: CSR is NOT authorized for /customers/kyc-status (requires ADMIN/COMPLIANCE_OFFICER)
  const csrAccReqQ = useQuery({
    queryKey: ['acc-req', branchId],
    queryFn: () => accountService.getPendingRequests(branchId),
    enabled: user?.role === 'CSR',
  });

  // LOAN_MANAGER queries
  const reviewQueueQ = useQuery({
    queryKey: ['review-queue'],
    queryFn: loanService.getReviewQueue,
    enabled: user?.role === 'LOAN_MANAGER',
  });
  const loansManagerQ = useQuery({
    queryKey: ['loans-all'],
    queryFn: () => loanService.getAll(),
    enabled: user?.role === 'LOAN_MANAGER',
  });

  // COMPLIANCE_OFFICER queries
  const compPendingQ = useQuery({
    queryKey: ['kyc-pending'],
    queryFn: () => customerService.getByKycStatus('PENDING'),
    enabled: user?.role === 'COMPLIANCE_OFFICER',
  });
  const compApprovedQ = useQuery({
    queryKey: ['kyc-approved'],
    queryFn: () => customerService.getByKycStatus('APPROVED'),
    enabled: user?.role === 'COMPLIANCE_OFFICER',
  });
  const compRejectedQ = useQuery({
    queryKey: ['kyc-rejected'],
    queryFn: () => customerService.getByKycStatus('REJECTED'),
    enabled: user?.role === 'COMPLIANCE_OFFICER',
  });

  // CUSTOMER queries
  const myAccountsQ = useQuery({
    queryKey: ['my-accounts'],
    queryFn: accountService.getMe,
    enabled: user?.role === 'CUSTOMER',
  });
  const myTxnsQ = useQuery({
    queryKey: ['my-txns'],
    queryFn: () => transactionService.getMyHistory(),
    enabled: user?.role === 'CUSTOMER',
  });

  // ── ADMIN / BRANCH_MANAGER ──────────────────────────────────────────────────
  if (user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER') {
    const totalCustomers  = customersQ.data?.length ?? 0;
    const activeAccounts  = (accountsAllQ.data ?? []).filter(a => a.status === 'ACTIVE').length;
    const pendingLoans    = (loansAllQ.data ?? []).filter(l =>
      l.loanState === 'SUBMITTED' || l.loanState === 'NEEDS_REVIEW'
    ).length;
    const pendingRequests = pendingRequestsQ.data?.length ?? 0;
    const recentTxns      = (txnsAllQ.data ?? []).slice(0, 10);

    const txnColumns = [
      { key: 'referenceNumber', label: 'Reference #' },
      { key: 'createdAt', label: 'Date', render: v => fmt.datetime(v) },
      { key: 'transactionType', label: 'Type' },
      { key: 'amount', label: 'Amount', render: v => fmt.currency(v) },
      { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    ];

    return (
      <div>
        <Breadcrumb items={[{ label: 'Home' }]} />
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
          Dashboard
        </h1>

        <div className="grid-4" style={{ marginBottom: 'var(--sp-6)' }}>
          <StatCard icon={<FiUsers />} label="Total Customers" value={totalCustomers.toLocaleString()} />
          <StatCard icon={<FiCreditCard />} label="Active Accounts" value={activeAccounts.toLocaleString()} />
          <StatCard icon={<FiFileText />} label="Pending Loans" value={pendingLoans.toLocaleString()} />
          <StatCard icon={<FiInbox />} label="Pending Requests" value={pendingRequests.toLocaleString()} />
        </div>

        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Recent Transactions
            </h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <DataTable
              columns={txnColumns}
              rows={recentTxns}
              loading={txnsAllQ.isLoading}
              onRowClick={row => navigate(`/transactions/${row.referenceNumber}`)}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Quick Actions
            </h2>
          </div>
          <div className="card-body" style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('/customers')}>View Customers</button>
            <button className="btn btn-outline" onClick={() => navigate('/accounts')}>View Accounts</button>
            <button className="btn btn-outline" onClick={() => navigate('/transactions')}>View Transactions</button>
          </div>
        </div>
      </div>
    );
  }

  // ── CSR ─────────────────────────────────────────────────────────────────────
  if (user?.role === 'CSR') {
    const accRequests = csrAccReqQ.data ?? [];

    const accReqCols = [
      { key: 'id', label: 'Request #' },
      { key: 'customerName', label: 'Customer', render: (v, row) => v || `ID: ${row.customerId}` },
      { key: 'accountType', label: 'Account Type' },
      { key: 'createdAt', label: 'Requested', render: v => fmt.datetime(v) },
      { key: 'requestStatus', label: 'Status', render: v => <StatusBadge status={v} /> },
      {
        key: '_action', label: 'Action', sortable: false, noClick: true,
        render: () => (
          <Link to={`/account-requests`} className="btn btn-outline btn-sm">
            Process
          </Link>
        ),
      },
    ];

    return (
      <div>
        <Breadcrumb items={[{ label: 'Home' }]} />
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
          CSR Dashboard
        </h1>

        <div className="grid-2" style={{ marginBottom: 'var(--sp-6)' }}>
          <StatCard icon={<FiInbox />} label="Pending Account Requests" value={accRequests.length} />
          <StatCard icon={<FiCreditCard />} label="Branch ID" value={branchId} />
        </div>

        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Pending Account Requests
            </h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <DataTable
              columns={accReqCols}
              rows={accRequests}
              loading={csrAccReqQ.isLoading}
              onRowClick={() => navigate('/account-requests')}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Quick Actions
            </h2>
          </div>
          <div className="card-body" style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('/customers')}>View Customers</button>
            <button className="btn btn-outline" onClick={() => navigate('/account-requests')}>Account Requests</button>
            <button className="btn btn-outline" onClick={() => navigate('/transactions')}>Transactions</button>
          </div>
        </div>
      </div>
    );
  }

  // ── LOAN_MANAGER ─────────────────────────────────────────────────────────────
  if (user?.role === 'LOAN_MANAGER') {
    const queue          = reviewQueueQ.data ?? [];
    const submittedCount = (loansManagerQ.data ?? []).filter(l => l.loanState === 'SUBMITTED').length;

    const queueCols = [
      { key: 'loanId', label: 'Loan ID' },
      { key: 'loanAmount', label: 'Amount', render: v => fmt.currency(v) },
      { key: 'loanState', label: 'Status', render: v => <StatusBadge status={v} /> },
      {
        key: '_action', label: 'Action', sortable: false, noClick: true,
        render: (v, row) => (
          <Link to={`/officer/loans/${row.loanId}/decision`} className="btn btn-outline btn-sm">
            Review
          </Link>
        ),
      },
    ];

    return (
      <div>
        <Breadcrumb items={[{ label: 'Home' }]} />
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
          Loan Manager Dashboard
        </h1>

        <div className="grid-3" style={{ marginBottom: 'var(--sp-6)' }}>
          <StatCard icon={<FiFileText />} label="Review Queue" value={queue.length} />
          <StatCard icon={<FiInbox />} label="Submitted Loans" value={submittedCount} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Review Queue
            </h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <DataTable
              columns={queueCols}
              rows={queue}
              loading={reviewQueueQ.isLoading}
              onRowClick={row => navigate(`/officer/loans/${row.loanId}/decision`)}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── COMPLIANCE_OFFICER ───────────────────────────────────────────────────────
  if (user?.role === 'COMPLIANCE_OFFICER') {
    const pendingList  = compPendingQ.data ?? [];
    const approvedCount = compApprovedQ.data?.length ?? 0;
    const rejectedCount = compRejectedQ.data?.length ?? 0;

    const kycCols = [
      { key: 'fullName', label: 'Full Name' },
      { key: 'email', label: 'Email' },
      { key: 'kycStatus', label: 'KYC Status', render: v => <StatusBadge status={v} /> },
      { key: 'createdAt', label: 'Submitted', render: v => fmt.date(v) },
    ];

    return (
      <div>
        <Breadcrumb items={[{ label: 'Home' }]} />
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
          Compliance Dashboard
        </h1>

        <div className="grid-3" style={{ marginBottom: 'var(--sp-6)' }}>
          <StatCard icon={<FiShield />} label="KYC Pending" value={pendingList.length}
            accentBg="var(--c-warning-bg)" accent="var(--c-warning)" />
          <StatCard icon={<FiShield />} label="KYC Approved" value={approvedCount}
            accentBg="var(--c-success-bg)" accent="var(--c-success)" />
          <StatCard icon={<FiShield />} label="KYC Rejected" value={rejectedCount}
            accentBg="var(--c-error-bg)" accent="var(--c-error)" />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Pending KYC Reviews
            </h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <DataTable
              columns={kycCols}
              rows={pendingList}
              loading={compPendingQ.isLoading}
              onRowClick={row => navigate(`/customers/${row.customerId}`)}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── CUSTOMER ────────────────────────────────────────────────────────────────
  if (user?.role === 'CUSTOMER') {
    const myAccounts = myAccountsQ.data ?? [];
    const recentTxns = (myTxnsQ.data ?? []).slice(0, 5);

    const txnCols = [
      { key: 'createdAt', label: 'Date', render: v => fmt.datetime(v) },
      { key: 'description', label: 'Description', render: v => v || '—' },
      { key: 'transactionType', label: 'Type' },
      {
        key: 'amount', label: 'Amount',
        render: (v, row) => (
          <span style={{ fontWeight: 700, color: 'var(--c-primary)' }}>
            {fmt.currency(v)}
          </span>
        ),
      },
    ];

    if (myAccountsQ.isLoading) return <LoadingSpinner />;

    return (
      <div>
        <Breadcrumb items={[{ label: 'Home' }]} />
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
          Welcome back, {user?.name?.split(' ')[0] ?? 'Customer'}!
        </h1>

        {myAccounts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><FiCreditCard size={40} /></div>
            <p>No accounts found. <Link to="/account-requests/my">Submit an account request.</Link></p>
          </div>
        ) : (
          <div className="grid-3" style={{ marginBottom: 'var(--sp-6)' }}>
            {myAccounts.map(acc => (
              <div key={acc.id} className="card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/accounts/${acc.id}`)}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--sp-2)' }}>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-3)', textTransform: 'uppercase', letterSpacing: 1 }}>
                      {acc.accountType}
                    </span>
                    <StatusBadge status={acc.status} />
                  </div>
                  <div className="mono" style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-2)' }}>
                    {fmt.maskAccount(acc.accountNumber)}
                  </div>
                  <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 900, color: 'var(--c-primary)', marginBottom: 'var(--sp-3)' }}>
                    {fmt.currency(acc.balance)}
                  </div>
                  <button
                    className="btn btn-outline btn-sm btn-full"
                    onClick={e => { e.stopPropagation(); navigate(`/accounts/${acc.id}`); }}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Recent Transactions
            </h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <DataTable columns={txnCols} rows={recentTxns} loading={myTxnsQ.isLoading} />
          </div>
        </div>
      </div>
    );
  }

  return <div>Dashboard</div>;
}
