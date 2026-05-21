import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

const TYPE_ICONS = {
  SALARY_UNSECURED:  '💼',
  SECURED_COLLATERAL: '🏦',
};

export default function MyLoansPage() {
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-loans'],
    queryFn: loanService.getMy,
  });

  const loans = data ?? [];

  if (isLoading) return <LoadingSpinner />;
  if (isError) return (
    <div className="alert alert-error">Failed to load loans. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'My Loans' },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
          My Loans
        </h1>
        <button className="btn btn-primary" onClick={() => navigate('/loans/apply')}>
          Apply for New Loan
        </button>
      </div>

      {loans.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💳</div>
          <p>No loan applications found. Apply for a loan.</p>
          <button className="btn btn-primary btn-sm" style={{ marginTop: 'var(--sp-3)' }} onClick={() => navigate('/loans/apply')}>
            Apply for a Loan
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--sp-4)' }}>
          {loans.map(loan => (
            <div key={loan.loanId} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--sp-3)' }}>
                  <div>
                    <div style={{ fontSize: 28, marginBottom: 'var(--sp-1)' }}>
                      {TYPE_ICONS[loan.loanType] ?? '💳'}
                    </div>
                    <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>
                      #{loan.loanId}
                    </div>
                  </div>
                  <StatusBadge status={loan.loanState} />
                </div>

                <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--c-primary)', marginBottom: 'var(--sp-2)' }}>
                  {fmt.currency(loan.loanAmount)}
                </div>
                <div style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-1)' }}>
                  {loan.loanTenureMonths ? `${loan.loanTenureMonths} months` : '—'}
                </div>
                {loan.emiAmount && (
                  <div style={{ backgroundColor: 'var(--c-info-bg)', padding: 'var(--sp-2) var(--sp-3)', borderRadius: 'var(--r-md)', marginBottom: 'var(--sp-4)', fontSize: 'var(--text-sm)' }}>
                    EMI: <strong>{fmt.currency(loan.emiAmount)}/month</strong>
                  </div>
                )}
                <button
                  className="btn btn-outline btn-full"
                  onClick={() => navigate(`/loans/my/${loan.loanId}`)}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
