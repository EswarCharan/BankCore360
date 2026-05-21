import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiSearch, FiEye, FiTrash2 } from 'react-icons/fi';
import { customerService } from '../api/customerService';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../utils/format';


export default function CustomerListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const canDelete = user?.role === 'ADMIN' || user?.role === 'BRANCH_MANAGER';
  // GET /customers/kyc-status is only allowed for ADMIN and COMPLIANCE_OFFICER
  const canFilterKyc = user?.role === 'ADMIN' || user?.role === 'COMPLIANCE_OFFICER';

  const [search, setSearch] = useState('');
  const [kycFilter, setKycFilter] = useState('ALL');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const allQ = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.getAll,
    enabled: kycFilter === 'ALL',
  });

  const kycQ = useQuery({
    queryKey: ['customers-kyc', kycFilter],
    queryFn: () => customerService.getByKycStatus(kycFilter),
    enabled: kycFilter !== 'ALL' && canFilterKyc,
  });

  const rawRows = kycFilter === 'ALL' ? (allQ.data ?? []) : (kycQ.data ?? []);
  const isLoading = kycFilter === 'ALL' ? allQ.isLoading : kycQ.isLoading;
  const isError   = kycFilter === 'ALL' ? allQ.isError   : kycQ.isError;

  const rows = useMemo(() => {
    if (!search.trim()) return rawRows;
    const q = search.toLowerCase();
    return rawRows.filter(c =>
      c.fullName?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  }, [rawRows, search]);

  const deleteMutation = useMutation({
    mutationFn: id => customerService.softDelete(id),
    onSuccess: () => {
      toast.success('Customer deleted successfully.');
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete customer.'),
  });

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phoneNumber', label: 'Phone' },
    { key: 'kycStatus', label: 'KYC Status', render: v => <StatusBadge status={v} /> },
    { key: 'createdAt', label: 'Created', render: v => fmt.date(v) },
    {
      key: 'customerId', label: 'Actions', sortable: false, noClick: true,
      render: (v, row) => (
        <div style={{ display: 'flex', gap: 'var(--sp-2)' }} onClick={e => e.stopPropagation()}>
          <button className="btn btn-outline btn-sm" onClick={() => navigate(`/customers/${v}`)}>
            <FiEye size={12} /> View
          </button>
          {canDelete && (
            <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(row)}>
              <FiTrash2 size={12} /> Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load customers. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Customers' },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
          Customers
        </h1>
      </div>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <FiSearch style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-text-muted)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>
        {canFilterKyc && (
          <select
            className="form-select"
            value={kycFilter}
            onChange={e => setKycFilter(e.target.value)}
            style={{ minWidth: 170 }}
          >
            <option value="ALL">All KYC Status</option>
            <option value="PENDING">Pending</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        onRowClick={row => navigate(`/customers/${row.customerId}`)}
      />

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.customerId)}
        title="Delete Customer"
        message={`Are you sure you want to delete ${deleteTarget?.fullName}? This can be undone from the Deleted Customers page.`}
        confirmLabel="Delete"
        danger
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
