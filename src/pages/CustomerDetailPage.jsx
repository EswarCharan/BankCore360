import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '../api/customerService';
import { accountService } from '../api/accountService';
import { loanService } from '../api/loanService';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../utils/format';

const TABS = ['Profile', 'KYC', 'Accounts', 'Loans'];

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [tab, setTab] = useState('Profile');
  const [kycStatus, setKycStatus] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [deleteModal, setDeleteModal] = useState(false);

  const canDelete  = user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER';
  const canKYC     = user?.role === 'ADMIN' || user?.role === 'CSR' || user?.role === 'COMPLIANCE_OFFICER';

  const customerQ = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerService.getById(id),
  });
  const accountsQ = useQuery({
    queryKey: ['customer-accounts', id],
    queryFn: () => accountService.getByCustomer(id),
  });
  const loansQ = useQuery({
    queryKey: ['customer-loans', id],
    queryFn: () => loanService.getAll(),
    select: data => data.filter(loan => String(loan.customerId) === String(id)),
  });

  const kycMutation = useMutation({
    mutationFn: ({ status, reason }) => customerService.updateKyc(id, status, reason),
    onSuccess: () => {
      toast.success('KYC status updated.');
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
    },
    onError: () => toast.error('KYC update failed.'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => customerService.softDelete(id),
    onSuccess: () => {
      toast.success('Customer deleted.');
      navigate('/customers');
    },
    onError: () => toast.error('Delete failed.'),
  });

  if (customerQ.isLoading) return <LoadingSpinner />;
  if (customerQ.isError) return (
    <div className="alert alert-error">Customer not found or failed to load.</div>
  );

  const customer = customerQ.data;
  const fullName = customer.fullName ?? '';
  const initials = fmt.initials(fullName);
  const avatarColor = fmt.avatarColor(fullName);

  const openKycTab = () => {
    setKycStatus(customer.kycStatus ?? 'PENDING');
    setRejectionReason('');
    setTab('KYC');
  };

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Customers', path: '/customers' },
        { label: fullName },
      ]} />

      {/* Profile header card */}
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)' }}>
            <div
              className="avatar avatar-xl"
              style={{ backgroundColor: avatarColor, color: '#fff', fontSize: 'var(--text-2xl)', fontWeight: 800 }}
            >
              {initials}
            </div>
            <div>
              <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-1)' }}>
                {fullName}
              </h1>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-2)' }}>
                {customer.email} · {customer.phoneNumber}
              </div>
              <StatusBadge status={customer.kycStatus} />
            </div>
          </div>
          {canDelete && (
            <button className="btn btn-danger btn-sm" onClick={() => setDeleteModal(true)}>
              Delete Customer
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 'var(--sp-4)' }}>
        {TABS.map(t => (
          <button
            key={t}
            className={`tab-btn${tab === t ? ' active' : ''}`}
            onClick={() => { setTab(t); if (t === 'KYC') openKycTab(); }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          {/* Profile tab */}
          {tab === 'Profile' && (
            <div>
              <div className="grid-2">
                {[
                  ['Full Name', customer.fullName],
                  ['Email', customer.email],
                  ['Phone', customer.phoneNumber],
                  ['Date of Birth', fmt.date(customer.dob)],
                  ['Gender', customer.gender ?? '—'],
                  ['PAN', customer.pan ?? '—'],
                  ['Aadhar', customer.aadhar ?? '—'],
                  ['Nationality', customer.nationality ?? '—'],
                  ['Branch', customer.branchName ?? customer.branchId ?? '—'],
                  ['Member Since', fmt.date(customer.createdAt)],
                  ['Last Updated', fmt.datetime(customer.updatedAt)],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>{label}</div>
                    <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--c-text)' }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KYC tab */}
          {tab === 'KYC' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-6)', marginBottom: 'var(--sp-5)', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>Current KYC Status</div>
                  <StatusBadge status={customer.kycStatus} />
                </div>
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>Last Updated</div>
                  <div style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>
                    {fmt.date(customer.updatedAt || customer.createdAt)}
                  </div>
                </div>
              </div>
              {canKYC && (
                <div style={{ maxWidth: 360 }}>
                  <div className="form-group">
                    <label className="form-label">Update KYC Status</label>
                    <select
                      className="form-select"
                      value={kycStatus}
                      onChange={e => setKycStatus(e.target.value)}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                  {kycStatus === 'REJECTED' && (
                    <div className="form-group">
                      <label className="form-label">Rejection Reason</label>
                      <textarea
                        className="form-textarea"
                        rows={3}
                        value={rejectionReason}
                        onChange={e => setRejectionReason(e.target.value)}
                        placeholder="Enter rejection reason..."
                      />
                    </div>
                  )}
                  <button
                    className="btn btn-primary"
                    disabled={kycMutation.isPending}
                    onClick={() => kycMutation.mutate({ status: kycStatus, reason: rejectionReason })}
                  >
                    {kycMutation.isPending ? 'Updating...' : 'Update Status'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Accounts tab */}
          {tab === 'Accounts' && (
            <div>
              {accountsQ.isLoading ? <LoadingSpinner /> :
                !accountsQ.data?.length ? (
                  <p style={{ color: 'var(--c-text-muted)' }}>No accounts found for this customer.</p>
                ) : (
                  accountsQ.data.map(acc => (
                    <div key={acc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--sp-4)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)', marginBottom: 'var(--sp-3)' }}>
                      <div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>{acc.accountType} Account</div>
                        <div className="mono" style={{ fontWeight: 700, color: 'var(--c-text)', fontSize: 'var(--text-base)' }}>
                          {fmt.maskAccount(acc.accountNumber)}
                        </div>
                        <div style={{ fontSize: 'var(--text-base)', color: 'var(--c-primary)', fontWeight: 700 }}>
                          {fmt.currency(acc.balance)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                        <StatusBadge status={acc.status} />
                        <Link to={`/accounts/${acc.id}`} className="btn btn-outline btn-sm">View</Link>
                      </div>
                    </div>
                  ))
                )
              }
            </div>
          )}

          {/* Loans tab */}
          {tab === 'Loans' && (
            <div>
              {loansQ.isLoading ? <LoadingSpinner /> :
                !loansQ.data?.length ? (
                  <p style={{ color: 'var(--c-text-muted)' }}>No loan applications found.</p>
                ) : (
                  loansQ.data.map(loan => (
                    <div key={loan.loanId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--sp-4)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)', marginBottom: 'var(--sp-3)' }}>
                      <div>
                        <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>
                          {loan.loanId}
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--c-text)', fontSize: 'var(--text-base)' }}>
                          {fmt.currency(loan.loanAmount)}
                        </div>
                        <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                          {loan.loanTenureMonths ? `${loan.loanTenureMonths} months` : '—'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                        <StatusBadge status={loan.loanState} />
                        <Link to={`/admin/loans/${loan.loanId}/audit`} className="btn btn-outline btn-sm">View</Link>
                      </div>
                    </div>
                  ))
                )
              }
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete Customer"
        message={`Are you sure you want to delete ${fullName}? This can be undone from the Deleted Customers page.`}
        confirmLabel="Delete Customer"
        danger
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
