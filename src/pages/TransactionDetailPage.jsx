import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { transactionService } from '../api/transactionService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { fmt } from '../utils/format';

const TYPE_COLORS = {
  TRANSFER:      '#0066CC',
  SELF_TRANSFER: '#2E7D32',
};

export default function TransactionDetailPage() {
  const { ref } = useParams();
  const navigate = useNavigate();

  // Backend returns List<TransactionResponse> for reference lookup
  const { data: txnList, isLoading, isError } = useQuery({
    queryKey: ['txn-ref', ref],
    queryFn: () => transactionService.getByReference(ref),
  });

  if (isLoading) return <LoadingSpinner />;
  if (isError || !txnList) return (
    <div className="alert alert-error">Transaction not found.</div>
  );

  // getByReference returns a list; take the first record
  const txn = Array.isArray(txnList) ? txnList[0] : txnList;
  if (!txn) return <div className="alert alert-error">Transaction not found.</div>;

  const headerColor = TYPE_COLORS[txn.transactionType] || 'var(--c-primary)';

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Transactions', path: '/transactions' },
        { label: ref },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-6)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
          Transaction Detail
        </h1>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="card" style={{ maxWidth: 700, overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ backgroundColor: headerColor, color: '#fff', padding: 'var(--sp-7) var(--sp-8)', textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--text-sm)', opacity: 0.85, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 'var(--sp-2)' }}>
            {txn.transactionType?.replace('_', ' ')}
          </div>
          <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: -1, marginBottom: 'var(--sp-3)' }}>
            {fmt.currency(txn.amount)}
          </div>
          <StatusBadge status={txn.status} />
        </div>

        {/* Details */}
        <div style={{ padding: 'var(--sp-6) var(--sp-8)' }}>
          {[
            ['Reference Number', <span className="mono">{txn.referenceNumber}</span>],
            ['Date & Time', fmt.datetime(txn.createdAt)],
            ['Transaction Type', txn.transactionType?.replace('_', ' ')],
            ['From Account', txn.fromAccountId
              ? <Link to={`/accounts/${txn.fromAccountId}`} style={{ color: 'var(--c-info)' }}>
                  <span className="mono">{txn.fromAccountId}</span>
                </Link>
              : '—'
            ],
            ['To Account', txn.toAccountId
              ? <Link to={`/accounts/${txn.toAccountId}`} style={{ color: 'var(--c-info)' }}>
                  <span className="mono">{txn.toAccountId}</span>
                </Link>
              : '—'
            ],
            ['Description', txn.description || '—'],
            ['From Branch', txn.fromBranchId ?? '—'],
            ['To Branch', txn.toBranchId ?? '—'],
            ...(txn.failureReason ? [['Failure Reason', txn.failureReason]] : []),
          ].map(([label, val]) => (
            <div
              key={label}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: 'var(--sp-3) 0', borderBottom: '1px solid var(--c-border)',
              }}
            >
              <span style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)', fontWeight: 500 }}>{label}</span>
              <span style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--c-text)' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
