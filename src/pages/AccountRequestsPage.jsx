import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService } from '../api/accountService';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

export default function AccountRequestsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const branchId = user?.branchId ?? 1;

  const [activeTab, setActiveTab] = useState('PENDING');
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const pendingQ = useQuery({
    queryKey: ['acc-req-pending', branchId],
    queryFn: () => accountService.getPendingRequests(branchId),
    enabled: activeTab === 'PENDING',
  });
  const allQ = useQuery({
    queryKey: ['acc-req-all', branchId],
    queryFn: () => accountService.getAllBranchRequests(branchId),
    enabled: activeTab === 'ALL',
  });

  const rows = activeTab === 'PENDING' ? (pendingQ.data ?? []) : (allQ.data ?? []);
  const isLoading = activeTab === 'PENDING' ? pendingQ.isLoading : allQ.isLoading;

  const approveMutation = useMutation({
    mutationFn: id => accountService.fulfilRequest(id),
    onSuccess: () => {
      toast.success('Request approved and account created.');
      queryClient.invalidateQueries({ queryKey: ['acc-req-pending', branchId] });
      queryClient.invalidateQueries({ queryKey: ['acc-req-all', branchId] });
      setApproveTarget(null);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to approve request.';
      toast.error(msg);
      setApproveTarget(null);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => accountService.rejectRequest(id, reason),
    onSuccess: () => {
      toast.success('Request rejected.');
      queryClient.invalidateQueries({ queryKey: ['acc-req-pending', branchId] });
      queryClient.invalidateQueries({ queryKey: ['acc-req-all', branchId] });
      setRejectTarget(null);
      setRejectReason('');
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to reject request.';
      toast.error(msg);
    },
  });

  const columns = [
    { key: 'id', label: 'Request ID' },
    { key: 'customerId', label: 'Customer ID' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'requestStatus', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'createdAt', label: 'Submitted At', render: v => fmt.datetime(v) },
    {
      key: '_actions', label: 'Actions', sortable: false, noClick: true,
      render: (v, row) => row.requestStatus === 'PENDING' ? (
        <div style={{ display: 'flex', gap: 'var(--sp-2)' }} onClick={e => e.stopPropagation()}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setApproveTarget(row)}
          >
            Approve
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => { setRejectTarget(row); setRejectReason(''); }}
          >
            Reject
          </button>
        </div>
      ) : <span style={{ color: 'var(--c-text-muted)', fontSize: 'var(--text-sm)' }}>—</span>,
    },
  ];

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Account Requests' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Account Opening Requests
      </h1>

      <div className="tabs" style={{ marginBottom: 'var(--sp-4)' }}>
        <button className={`tab-btn${activeTab === 'PENDING' ? ' active' : ''}`} onClick={() => setActiveTab('PENDING')}>
          Pending
        </button>
        <button className={`tab-btn${activeTab === 'ALL' ? ' active' : ''}`} onClick={() => setActiveTab('ALL')}>
          All
        </button>
      </div>

      <DataTable columns={columns} rows={rows} loading={isLoading} />

      {/* Approve modal */}
      <ConfirmModal
        isOpen={!!approveTarget}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => approveMutation.mutate(approveTarget.id)}
        title="Approve Account Request"
        message={approveTarget ? (
          <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.7 }}>
            <div style={{ marginBottom: 'var(--sp-3)', color: 'var(--c-text)' }}>
              Approve this request and open a new bank account?
            </div>
            {[
              ['Request #',    approveTarget.id],
              ['Customer',     approveTarget.customerName || `ID: ${approveTarget.customerId}`],
              ['Account Type', approveTarget.accountType],
              ['Branch',       approveTarget.branchName   || `ID: ${approveTarget.branchId}`],
              ['Initial Deposit', approveTarget.initialDeposit != null ? fmt.currency(approveTarget.initialDeposit) : '—'],
              ...(approveTarget.accountType === 'SALARY' ? [['Monthly Income', approveTarget.monthlyIncome != null ? fmt.currency(approveTarget.monthlyIncome) : '—']] : []),
              ['Submitted',    fmt.datetime(approveTarget.createdAt)],
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--sp-1) 0', borderBottom: '1px solid var(--c-border)' }}>
                <span style={{ color: 'var(--c-text-2)' }}>{label}</span>
                <span style={{ fontWeight: 600 }}>{val}</span>
              </div>
            ))}
          </div>
        ) : ''}
        confirmLabel="Approve & Open Account"
        loading={approveMutation.isPending}
      />

      {/* Reject modal */}
      <Modal
        isOpen={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject Account Request"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setRejectTarget(null)}>Cancel</button>
            <button
              className="btn btn-danger"
              disabled={rejectMutation.isPending}
              onClick={() => rejectMutation.mutate({ id: rejectTarget.id, reason: rejectReason })}
            >
              {rejectMutation.isPending ? 'Rejecting...' : 'Reject'}
            </button>
          </>
        }
      >
        {rejectTarget && (
          <div>
            <p style={{ marginBottom: 'var(--sp-4)', color: 'var(--c-text-2)' }}>
              Reject request #{rejectTarget.id} for customer {rejectTarget.customerId}?
            </p>
            <div className="form-group">
              <label className="form-label">Reason</label>
              <textarea
                className="form-textarea"
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Enter reason for rejection..."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
