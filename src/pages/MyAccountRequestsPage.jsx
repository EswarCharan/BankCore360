import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService } from '../api/accountService';
import { branchService } from '../api/branchService';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

export default function MyAccountRequestsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [cancelTarget, setCancelTarget] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({ accountType: 'SAVINGS', branchId: '', monthlyIncome: '' });

  const requestsQ = useQuery({
    queryKey: ['my-acc-req'],
    queryFn: accountService.getMyRequests,
  });
  const branchesQ = useQuery({
    queryKey: ['branches-active'],
    queryFn: branchService.getActive,
  });

  const cancelMutation = useMutation({
    mutationFn: id => accountService.cancelRequest(id),
    onSuccess: () => {
      toast.success('Request cancelled.');
      queryClient.invalidateQueries({ queryKey: ['my-acc-req'] });
      setCancelTarget(null);
    },
    onError: () => toast.error('Failed to cancel request.'),
  });

  const submitMutation = useMutation({
    mutationFn: data => accountService.submitRequest(data),
    onSuccess: () => {
      toast.success('Account request submitted!');
      queryClient.invalidateQueries({ queryKey: ['my-acc-req'] });
      setShowNewModal(false);
      setNewForm({ accountType: 'SAVINGS', branchId: '', monthlyIncome: '' });
    },
    onError: () => toast.error('Failed to submit request.'),
  });

  const requests = requestsQ.data ?? [];

  if (requestsQ.isLoading) return <LoadingSpinner />;
  if (requestsQ.isError) return (
    <div className="alert alert-error">Failed to load requests. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Account Requests' },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
          My Account Requests
        </h1>
        <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>
          Submit New Request
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <p>No account requests found.</p>
          <button className="btn btn-primary btn-sm" style={{ marginTop: 'var(--sp-3)' }} onClick={() => setShowNewModal(true)}>
            Submit a Request
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
          {requests.map(req => (
            <div key={req.id} className="card">
              <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>
                    Request #{req.id}
                  </div>
                  <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', marginBottom: 'var(--sp-2)' }}>
                    {req.accountType} Account
                  </div>
                  <StatusBadge status={req.status} />
                  <div style={{ marginTop: 'var(--sp-2)', fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                    Submitted: {fmt.datetime(req.createdAt)}
                  </div>
                  {req.processedAt && (
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                      Processed: {fmt.datetime(req.processedAt)}
                    </div>
                  )}
                </div>
                {req.status === 'PENDING' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => setCancelTarget(req)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel modal */}
      <ConfirmModal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelMutation.mutate(cancelTarget.id)}
        title="Cancel Request"
        message={`Cancel your ${cancelTarget?.accountType} account request? This action cannot be undone.`}
        confirmLabel="Cancel Request"
        danger
        loading={cancelMutation.isPending}
      />

      {/* Submit new request modal */}
      <Modal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        title="Submit New Account Request"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setShowNewModal(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              disabled={submitMutation.isPending || !newForm.branchId || (newForm.accountType === 'SALARY' && !newForm.monthlyIncome)}
              onClick={() => submitMutation.mutate({
                accountType: newForm.accountType,
                branchId: parseInt(newForm.branchId),
                ...(newForm.accountType === 'SALARY' && newForm.monthlyIncome ? { monthlyIncome: parseFloat(newForm.monthlyIncome) } : {}),
              })}
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Account Type</label>
          <select
            className="form-select"
            value={newForm.accountType}
            onChange={e => setNewForm(f => ({ ...f, accountType: e.target.value, monthlyIncome: '' }))}
          >
            <option value="SAVINGS">Savings</option>
            <option value="CURRENT">Current</option>
            <option value="SALARY">Salary</option>
          </select>
        </div>
        {newForm.accountType === 'SALARY' && (
          <div className="form-group">
            <label className="form-label">Monthly Income <span className="req">*</span></label>
            <input
              type="number"
              className="form-input"
              value={newForm.monthlyIncome}
              min="0"
              step="0.01"
              onChange={e => setNewForm(f => ({ ...f, monthlyIncome: e.target.value }))}
              placeholder="Enter monthly income..."
            />
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Branch <span className="req">*</span></label>
          <select
            className="form-select"
            value={newForm.branchId}
            onChange={e => setNewForm(f => ({ ...f, branchId: e.target.value }))}
          >
            <option value="">— Select Branch —</option>
            {(branchesQ.data ?? []).map(b => (
              <option key={b.id} value={b.id}>{b.name} — {b.city}</option>
            ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}
