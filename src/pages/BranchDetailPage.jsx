import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { branchService } from '../api/branchService';
import StatusBadge from '../components/StatusBadge';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { fmt } from '../utils/format';

const Field = ({ label, value }) => (
  <div>
    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-1)' }}>{label}</div>
    <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--c-text)' }}>{value || '—'}</div>
  </div>
);

export default function BranchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: branch, isLoading, isError } = useQuery({
    queryKey: ['branch', id],
    queryFn: () => branchService.getById(id),
  });

  if (isLoading) return <LoadingSpinner />;
  if (isError) return (
    <div className="alert alert-error">Branch not found or failed to load.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Branches', path: '/branches' },
        { label: branch.name },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        Branch Details
      </h1>

      <div className="card" style={{ maxWidth: 620 }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
              {branch.name}
            </h2>
            <StatusBadge status={branch.isActive ? 'ACTIVE' : 'INACTIVE'} />
          </div>

          <div className="grid-2" style={{ marginBottom: 'var(--sp-5)' }}>
            <Field label="Branch Code" value={branch.code} />
            <Field label="Branch Name" value={branch.name} />
            <Field label="City" value={branch.city} />
            <Field label="State" value={branch.state} />
            <Field label="Postal Code" value={branch.postalCode} />
            <Field label="Phone" value={branch.phone} />
            <Field label="Email" value={branch.email} />
          </div>

          <div style={{ borderTop: '1px solid var(--c-border)', paddingTop: 'var(--sp-4)', fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-4)' }}>
            Created: {fmt.datetime(branch.createdAt)}
          </div>

          <button className="btn btn-outline" onClick={() => navigate('/branches')}>
            ← Back to Branches
          </button>
        </div>
      </div>
    </div>
  );
}
