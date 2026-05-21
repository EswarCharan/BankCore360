import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import Timeline from '../components/Timeline';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

export default function LoanAuditPage() {
  const { loanId } = useParams();

  const loanQ = useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => loanService.getById(loanId),
  });
  const auditQ = useQuery({
    queryKey: ['loan-audit', loanId],
    queryFn: () => loanService.getAudit(loanId),
  });
  const collateralQ = useQuery({
    queryKey: ['loan-collateral', loanId],
    queryFn: () => loanService.getCollateral(loanId),
  });

  if (loanQ.isLoading) return <LoadingSpinner />;
  if (loanQ.isError) return (
    <div className="alert alert-error">Loan not found or failed to load.</div>
  );

  const loan = loanQ.data;
  const collateral = collateralQ.data; // single CollateralResponse or null
  const ownershipPending = loan.loanType === 'SECURED_COLLATERAL' && collateral && !collateral.ownershipVerified;
  const events = (auditQ.data ?? []).map(ev => ({
    timestamp: ev.timestamp,
    action:    ev.action,
    actor:     ev.performedBy,
    remarks:   ev.remarks,
  }));

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Loans', path: '/admin/loans' },
        { label: 'Loan Audit' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Loan Audit Trail
      </h1>

      {/* Summary card */}
      <div className="card" style={{ marginBottom: 'var(--sp-6)' }}>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--sp-4)', marginBottom: 'var(--sp-4)' }}>
            {[
              ['Loan ID', loan.loanId],
              ['Loan Type', loan.loanType?.replace('_', ' ') ?? '—'],
              ['Amount', fmt.currency(loan.loanAmount)],
              ['Tenure', loan.loanTenureMonths ? `${loan.loanTenureMonths} mo` : '—'],
              ['Interest Rate', loan.interestRate ? `${loan.interestRate}%` : '—'],
              ['EMI Amount', loan.emiAmount ? fmt.currency(loan.emiAmount) : '—'],
              ['Applied', fmt.date(loan.applicationDate)],
              ...(loan.decisionDate ? [['Decision Date', fmt.date(loan.decisionDate)]] : []),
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
              CSR must verify collateral ownership before this loan can be approved.
            </div>
          </div>
        </div>
      )}

      {/* Collateral */}
      {(collateralQ.isLoading || collateral) && (
        <div className="card" style={{ marginBottom: 'var(--sp-6)' }}>
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              Collateral
            </h2>
          </div>
          <div className="card-body">
            {collateralQ.isLoading ? <LoadingSpinner /> : !collateral ? (
              <p style={{ color: 'var(--c-text-muted)' }}>No collateral attached.</p>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--sp-3)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>
                    {collateral.collateralType?.replace('_', ' ')}
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                    Value: {fmt.currency(collateral.collateralValue)}
                    {collateral.collateralThreshold ? ` · Threshold: ${fmt.currency(collateral.collateralThreshold)}` : ''}
                  </div>
                </div>
                <StatusBadge status={collateral.ownershipVerified ? 'VERIFIED' : 'PENDING'} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audit Timeline */}
      <div>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--sp-4)', color: 'var(--c-text)' }}>
          Audit Timeline
        </h2>
        {auditQ.isLoading ? <LoadingSpinner /> : <Timeline events={events} />}
      </div>
    </div>
  );
}
