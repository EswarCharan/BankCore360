import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiCreditCard, FiDollarSign } from 'react-icons/fi';
import { accountService } from '../api/accountService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

const TYPE_ICON = {
  SAVINGS: <FiDollarSign size={28} />,
  CURRENT: <FiCreditCard size={28} />,
};

const TYPE_COLOR = {
  SAVINGS: 'var(--c-primary)',
  CURRENT: '#2E7D32',
};

export default function MyAccountsPage() {
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-accounts'],
    queryFn: accountService.getMe,
  });

  const accounts = data ?? [];

  if (isLoading) return <LoadingSpinner />;
  if (isError) return (
    <div className="alert alert-error">Failed to load accounts. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'My Accounts' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        My Accounts
      </h1>

      {accounts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><FiCreditCard size={48} /></div>
          <p>No accounts found.</p>
          <Link to="/account-requests/my" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--sp-3)' }}>
            Submit an Account Request
          </Link>
        </div>
      ) : (
        <div className="grid-3">
          {accounts.map(acc => {
            const color = TYPE_COLOR[acc.accountType] || 'var(--c-primary)';
            return (
              <div
                key={acc.id}
                className="card"
                style={{ overflow: 'hidden', cursor: 'pointer' }}
                onClick={() => navigate(`/accounts/${acc.id}`)}
              >
                {/* Colored header */}
                <div style={{ backgroundColor: color, padding: 'var(--sp-5)', color: '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: 'var(--text-xs)', opacity: 0.8, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 'var(--sp-2)' }}>
                        {acc.accountType}
                      </div>
                      <div className="mono" style={{ fontSize: 'var(--text-base)', letterSpacing: 3 }}>
                        {fmt.maskAccount(acc.accountNumber)}
                      </div>
                    </div>
                    <div style={{ opacity: 0.9 }}>{TYPE_ICON[acc.accountType] || <FiCreditCard size={28} />}</div>
                  </div>
                </div>

                {/* Body */}
                <div className="card-body">
                  <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--c-text)', marginBottom: 'var(--sp-3)' }}>
                    {fmt.currency(acc.balance)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)' }}>{acc.accountType} Account</span>
                    <StatusBadge status={acc.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ flex: 1 }}
                      onClick={e => { e.stopPropagation(); navigate(`/accounts/${acc.id}`); }}
                    >
                      View Details
                    </button>
                    {/* 
                    e.stopPropgation() is for handling bubbling. Bubbling is a behaviour 
                    where event starts from child element and also fires the parent element.
                    */ }
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={e => { e.stopPropagation(); navigate('/transactions/new'); }}
                    >
                      New Transaction
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
