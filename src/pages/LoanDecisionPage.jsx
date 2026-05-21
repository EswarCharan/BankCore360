import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

export default function LoanDecisionPage() {
  const { loanId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [decision, setDecision] = useState('AUTO_APPROVE');
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');
  const [confirmModal, setConfirmModal] = useState(false);

  const loanQ = useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => loanService.getById(loanId),
  });
  const collateralQ = useQuery({
    queryKey: ['collateral', loanId],
    queryFn: () => loanService.getCollateral(loanId),
  });

  const decisionMutation = useMutation({
    mutationFn: ({ dec, rem }) => loanService.submitDecision(loanId, { decision: dec, remarks: rem }),
    onSuccess: () => {
      const label = decision === 'AUTO_APPROVE' ? 'approved' : 'rejected';
      toast.success(`Loan ${label} successfully!`);
      navigate('/officer/loans/review-queue');
    },
    onError: () => toast.error('Decision submission failed.'),
  });

  const handleSubmitClick = () => {
    if (!remarks.trim()) {
      setRemarksError('Remarks are required for all decisions.');
      return;
    }
    setRemarksError('');
    setConfirmModal(true);
  };

  if (loanQ.isLoading) return <LoadingSpinner />;
  if (loanQ.isError) return (
    <div className="alert alert-error">Loan not found or failed to load.</div>
  );

  const loan = loanQ.data;
  const collateral = collateralQ.data;

  const isSecured = loan.loanType === 'SECURED_COLLATERAL';
  const ownershipPending = isSecured && !collateral?.ownershipVerified;
  const approveBlocked = ownershipPending;

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Review Queue', path: '/officer/loans/review-queue' },
        { label: 'Decision' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        Loan Review — #{loanId}
      </h1>

      {/* Ownership verification warning banner */}
      {ownershipPending && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 'var(--sp-3)',
          padding: 'var(--sp-4)', marginBottom: 'var(--sp-5)',
          background: '#FFF8E1', border: '1px solid #F9A825',
          borderRadius: 'var(--r-md)', borderLeft: '4px solid #F9A825',
        }}>
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>
            <div style={{ fontWeight: 700, color: '#7B5800', fontSize: 'var(--text-base)' }}>
              Ownership Verification Pending
            </div>
            <div style={{ fontSize: 'var(--text-sm)', color: '#7B5800', marginTop: 2 }}>
              This secured loan cannot be approved until the CSR verifies the collateral ownership.
              Please contact the CSR to complete verification before making an approval decision.
            </div>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: 'var(--sp-6)' }}>
        {/* Left: Loan details */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Loan Details
            </h3>
          </div>
          <div className="card-body">
            {[
              ['Loan ID', loan.loanId],
              ['Loan Type', loan.loanType?.replace(/_/g, ' ') ?? '—'],
              ['Amount', fmt.currency(loan.loanAmount)],
              ['Tenure', loan.loanTenureMonths ? `${loan.loanTenureMonths} months` : '—'],
              ['Interest Rate', loan.interestRate ? `${loan.interestRate}%` : '—'],
              ['EMI Amount', loan.emiAmount ? fmt.currency(loan.emiAmount) : '—'],
              ['Applied', fmt.date(loan.applicationDate)],
              ...(loan.riskScore != null ? [['Risk Score', loan.riskScore]] : []),
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--sp-2) 0', borderBottom: '1px solid var(--c-border)', fontSize: 'var(--text-base)' }}>
                <span style={{ color: 'var(--c-text-2)' }}>{label}</span>
                <span style={{ fontWeight: 600 }}>{val}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--sp-2) 0', fontSize: 'var(--text-base)' }}>
              <span style={{ color: 'var(--c-text-2)' }}>Status</span>
              <StatusBadge status={loan.loanState} />
            </div>
          </div>
        </div>

        {/* Right: Collateral */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Collateral
            </h3>
          </div>
          <div className="card-body">
            {collateralQ.isLoading ? <LoadingSpinner /> :
              !collateral ? (
                <p style={{ color: 'var(--c-text-muted)' }}>No collateral attached.</p>
              ) : (
                <div style={{ padding: 'var(--sp-3)', border: `1px solid ${ownershipPending ? '#F9A825' : 'var(--c-border)'}`, borderRadius: 'var(--r-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--sp-1)' }}>
                    <span style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>
                      {collateral.collateralType?.replace(/_/g, ' ')}
                    </span>
                    <StatusBadge status={collateral.ownershipVerified ? 'VERIFIED' : 'PENDING'} />
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                    Value: {fmt.currency(collateral.collateralValue)}
                    {collateral.collateralThreshold ? ` · Threshold: ${fmt.currency(collateral.collateralThreshold)}` : ''}
                  </div>
                  {ownershipPending && (
                    <div style={{ marginTop: 'var(--sp-2)', fontSize: 'var(--text-xs)', color: '#7B5800', fontWeight: 600 }}>
                      Ownership verification pending — CSR action required
                    </div>
                  )}
                </div>
              )
            }
          </div>
        </div>
      </div>

      {/* Decision form */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
            Make Decision
          </h3>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Decision</label>
            <div style={{ display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
              {[
                { val: 'AUTO_APPROVE', label: 'Approve', color: '#2E7D32', bg: '#E8F5E9' },
                { val: 'AUTO_REJECT',  label: 'Reject',  color: '#C62828', bg: '#FFEBEE' },
              ].map(opt => {
                const isApprove = opt.val === 'AUTO_APPROVE';
                const blocked = isApprove && approveBlocked;
                return (
                  <label
                    key={opt.val}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 'var(--sp-2)',
                      cursor: blocked ? 'not-allowed' : 'pointer',
                      padding: 'var(--sp-3) var(--sp-5)',
                      border: `2px solid ${decision === opt.val && !blocked ? opt.color : 'var(--c-border)'}`,
                      borderRadius: 'var(--r-md)',
                      backgroundColor: blocked ? 'var(--c-surface-2)' : decision === opt.val ? opt.bg : 'var(--c-surface)',
                      transition: 'all 0.15s',
                      flex: '0 0 auto',
                      opacity: blocked ? 0.5 : 1,
                    }}
                    title={blocked ? 'Cannot approve — collateral ownership not verified' : ''}
                  >
                    <input
                      type="radio"
                      name="decision"
                      value={opt.val}
                      checked={decision === opt.val}
                      onChange={() => !blocked && setDecision(opt.val)}
                      disabled={blocked}
                    />
                    <span style={{ fontWeight: 700, color: blocked ? 'var(--c-text-muted)' : opt.color, fontSize: 'var(--text-base)' }}>
                      {opt.label}
                      {blocked && ' (blocked)'}
                    </span>
                  </label>
                );
              })}
            </div>
            {approveBlocked && (
              <div style={{ marginTop: 'var(--sp-2)', fontSize: 'var(--text-sm)', color: '#7B5800' }}>
                Approval is blocked until collateral ownership is verified by a CSR.
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Remarks <span className="req">*</span></label>
            <textarea
              className={`form-textarea${remarksError ? ' err' : ''}`}
              rows={4}
              value={remarks}
              onChange={e => { setRemarks(e.target.value); setRemarksError(''); }}
              placeholder="Enter your decision remarks and justification..."
            />
            {remarksError && <span className="form-error">{remarksError}</span>}
          </div>

          <button
            className="btn btn-primary"
            onClick={handleSubmitClick}
            disabled={approveBlocked && decision === 'AUTO_APPROVE'}
          >
            Submit Decision
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal}
        onClose={() => setConfirmModal(false)}
        onConfirm={() => decisionMutation.mutate({ dec: decision, rem: remarks })}
        title={`Confirm ${decision === 'AUTO_APPROVE' ? 'Approval' : 'Rejection'}`}
        message={`Are you sure you want to ${decision === 'AUTO_APPROVE' ? 'approve' : 'reject'} loan #${loanId}? This action will be recorded in the audit trail.`}
        confirmLabel={decision === 'AUTO_APPROVE' ? 'Yes, Approve' : 'Yes, Reject'}
        danger={decision === 'AUTO_REJECT'}
        loading={decisionMutation.isPending}
      />
    </div>
  );
}
