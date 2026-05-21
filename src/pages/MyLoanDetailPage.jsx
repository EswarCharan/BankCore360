import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import Timeline from '../components/Timeline';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

export default function MyLoanDetailPage() {
  const { loanId } = useParams();

  const loanQ = useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => loanService.getById(loanId),
  });
  const auditQ = useQuery({
    queryKey: ['my-loan-audit', loanId],
    queryFn: () => loanService.getMyLoanAudit(loanId),
  });
  const collateralQ = useQuery({
    queryKey: ['collateral', loanId],
    queryFn: () => loanService.getCollateral(loanId),
  });

  if (loanQ.isLoading) return <LoadingSpinner />;
  if (loanQ.isError) return (
    <div className="alert alert-error">Loan not found or failed to load.</div>
  );

  const loan = loanQ.data;
  const collateral = collateralQ.data; // single CollateralResponse or null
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
        { label: 'My Loans', path: '/loans/my' },
        { label: loanId },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Loan #{loan.loanId ?? loanId}
      </h1>

      {/* Summary card */}
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
            <div>
              <div style={{ fontSize: 36, fontWeight: 900, color: 'var(--c-primary)' }}>
                {fmt.currency(loan.loanAmount)}
              </div>
              <div style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)' }}>
                {loan.loanType?.replace('_', ' ')} · {loan.loanTenureMonths} months
              </div>
            </div>
            <StatusBadge status={loan.loanState} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--sp-4)' }}>
            {[
              ['Interest Rate', loan.interestRate ? `${loan.interestRate}%` : '—'],
              ['EMI Amount', loan.emiAmount ? fmt.currency(loan.emiAmount) : '—'],
              ['Applied Date', fmt.date(loan.applicationDate)],
              ...(loan.riskScore != null ? [['Risk Score', loan.riskScore]] : []),
            ].map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>{label}</div>
                <div style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collateral */}
      {collateral && (
        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <div className="card-header">
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>Collateral</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--sp-3)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>{collateral.collateralType?.replace('_', ' ')}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                  Value: {fmt.currency(collateral.collateralValue)}
                  {collateral.collateralThreshold ? ` · Threshold: ${fmt.currency(collateral.collateralThreshold)}` : ''}
                </div>
              </div>
              <StatusBadge status={collateral.ownershipVerified ? 'VERIFIED' : 'PENDING'} />
            </div>
          </div>
        </div>
      )}

      {/* Application Timeline */}
      <div>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--sp-4)', color: 'var(--c-text)' }}>
          Application Timeline
        </h2>
        {auditQ.isLoading ? (
          <LoadingSpinner />
        ) : auditQ.isError ? (
          <div className="alert alert-error">Failed to load audit trail.</div>
        ) : events.length === 0 ? (
          <p style={{ color: 'var(--c-text-muted)' }}>No events recorded yet.</p>
        ) : (
          <Timeline events={events} />
        )}
      </div>
    </div>
  );
}
