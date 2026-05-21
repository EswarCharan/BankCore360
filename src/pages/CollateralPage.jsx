import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

const COLLATERAL_TYPES = ['FIXED_DEPOSIT', 'GOLD', 'PROPERTY', 'SECURITIES'];

export default function CollateralPage() {
  const { loanId } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    collateralType: 'PROPERTY',
    collateralValue: '',
  });
  const [verifyModal, setVerifyModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const loanQ = useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => loanService.getById(loanId),
  });
  const isSalaryUnsecured = loanQ.data?.loanType === 'SALARY_UNSECURED';
  const collateralQ = useQuery({
    queryKey: ['collateral-csr', loanId],
    queryFn: () => loanService.getCollateralForCsr(loanId),
    enabled: !!loanQ.data && !isSalaryUnsecured,
    retry: false,
  });

  const attachMutation = useMutation({
    mutationFn: data => loanService.addCollateral(loanId, data),
    onSuccess: () => {
      toast.success('Collateral attached successfully!');
      queryClient.invalidateQueries({ queryKey: ['collateral-csr', loanId] });
      setForm({ collateralType: 'PROPERTY', collateralValue: '' });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to attach collateral.';
      toast.error(msg);
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () => loanService.verifyCollateral(loanId),
    onSuccess: () => {
      toast.success('Collateral verified. Loan is now being evaluated.');
      queryClient.invalidateQueries({ queryKey: ['collateral-csr', loanId] });
      queryClient.invalidateQueries({ queryKey: ['loan', loanId] });
      setVerifyModal(false);
    },
    onError: () => toast.error('Verification failed.'),
  });

  const rejectMutation = useMutation({
    mutationFn: () => loanService.rejectCollateral(loanId, rejectReason),
    onSuccess: () => {
      toast.success('Collateral ownership rejected. Loan marked as rejected.');
      queryClient.invalidateQueries({ queryKey: ['collateral-csr', loanId] });
      queryClient.invalidateQueries({ queryKey: ['loan', loanId] });
      setRejectModal(false);
      setRejectReason('');
    },
    onError: () => toast.error('Failed to reject collateral.'),
  });

  const handleAttach = () => {
    if (!form.collateralValue || parseFloat(form.collateralValue) <= 0) {
      toast.warning('Collateral value is required.');
      return;
    }
    attachMutation.mutate({
      collateralType: form.collateralType,
      collateralValue: parseFloat(form.collateralValue),
    });
  };

  if (loanQ.isLoading) return <LoadingSpinner />;
  if (loanQ.isError) return (
    <div className="alert alert-error">Loan not found or failed to load.</div>
  );

  const loan = loanQ.data;
  const collateral = collateralQ.data; // single CollateralResponse or null

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Loans', path: '/admin/loans' },
        { label: 'Collateral' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Collateral Management
      </h1>

      {/* Loan summary */}
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--sp-4)' }}>
            {[
              ['Loan ID', loan.loanId],
              ['Amount', fmt.currency(loan.loanAmount)],
              ['Type', loan.loanType?.replace('_', ' ') ?? '—'],
              ['Tenure', loan.loanTenureMonths ? `${loan.loanTenureMonths} mo` : '—'],
            ].map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>{label}</div>
                <div style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{val}</div>
              </div>
            ))}
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>Status</div>
              <StatusBadge status={loan.loanState} />
            </div>
          </div>
        </div>
      </div>

      {/* Salary unsecured loans have no collateral — show a clear empty state and bail out */}
      {isSalaryUnsecured ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--sp-7) var(--sp-4)' }}>
            <div style={{ fontSize: 36, marginBottom: 'var(--sp-3)' }}>💼</div>
            <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', marginBottom: 'var(--sp-2)' }}>
              No collateral for this loan
            </h3>
            <p style={{ color: 'var(--c-text-2)', maxWidth: 460, margin: '0 auto' }}>
              Salary Unsecured loans are not backed by collateral. There is nothing for the CSR to manage on this page.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Attach Collateral — only if none attached yet */}
          {!collateral && (
            <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
              <div className="card-header">
                <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
                  Attach Collateral
                </h2>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 'var(--sp-3)', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Type</label>
                    <select
                      className="form-select"
                      value={form.collateralType}
                      onChange={e => setForm(f => ({ ...f, collateralType: e.target.value }))}
                    >
                      {COLLATERAL_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Value <span className="req">*</span></label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.collateralValue}
                      min="0"
                      step="0.01"
                      onChange={e => setForm(f => ({ ...f, collateralValue: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  <button
                    className="btn btn-primary"
                    disabled={attachMutation.isPending}
                    onClick={handleAttach}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {attachMutation.isPending ? 'Attaching...' : 'Attach'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Existing collateral */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
                Attached Collateral
              </h2>
              {collateral && !collateral.ownershipVerified && ['SUBMITTED', 'NEEDS_REVIEW'].includes(loan.loanState) && (
                <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => setVerifyModal(true)}>
                    Verify
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => { setRejectModal(true); setRejectReason(''); }}>
                    Reject
                  </button>
                </div>
              )}
            </div>
            <div className="card-body">
              {collateralQ.isLoading ? <LoadingSpinner /> : !collateral ? (
                <p style={{ color: 'var(--c-text-muted)', textAlign: 'center', padding: 'var(--sp-4)' }}>
                  No collateral attached yet.
                </p>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--sp-3)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>
                      {collateral.collateralType?.replace('_', ' ')}
                    </div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                      Value: {fmt.currency(collateral.collateralValue)}
                    </div>
                  </div>
                  <StatusBadge status={collateral.ownershipVerified ? 'VERIFIED' : 'PENDING'} />
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={verifyModal}
        onClose={() => setVerifyModal(false)}
        onConfirm={() => verifyMutation.mutate()}
        title="Verify Collateral Ownership"
        message="Confirm that you have physically verified the collateral ownership documents for this loan. This will trigger the automated loan evaluation."
        confirmLabel="Confirm Verification"
        loading={verifyMutation.isPending}
      />

      <Modal
        isOpen={rejectModal}
        onClose={() => setRejectModal(false)}
        title="Reject Collateral Ownership"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setRejectModal(false)}>Cancel</button>
            <button
              className="btn btn-danger"
              disabled={rejectMutation.isPending}
              onClick={() => rejectMutation.mutate()}
            >
              {rejectMutation.isPending ? 'Rejecting...' : 'Reject Ownership'}
            </button>
          </>
        }
      >
        <p style={{ marginBottom: 'var(--sp-4)', color: 'var(--c-text-2)' }}>
          Reject the collateral ownership claim for loan #{loanId}? The loan will be marked as <strong>Collateral Rejected</strong>.
        </p>
        <div className="form-group">
          <label className="form-label">Reason</label>
          <textarea
            className="form-textarea"
            rows={3}
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            placeholder="e.g. Documents do not match, ownership not confirmed..."
          />
        </div>
      </Modal>
    </div>
  );
}
