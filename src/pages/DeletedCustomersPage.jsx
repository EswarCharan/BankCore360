import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '../api/customerService';
import DataTable from '../components/DataTable';
import ConfirmModal from '../components/ConfirmModal';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

export default function DeletedCustomersPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [restoreTarget, setRestoreTarget] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['deleted-customers'],
    queryFn: customerService.getDeleted,
  });

  const rows = data ?? [];

  const restoreMutation = useMutation({
    mutationFn: id => customerService.restore(id),
    onSuccess: () => {
      toast.success(`${restoreTarget?.fullName} has been restored.`);
      queryClient.invalidateQueries({ queryKey: ['deleted-customers'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setRestoreTarget(null);
    },
    onError: () => toast.error('Failed to restore customer.'),
  });

  const columns = [
    { key: 'fullName', label: 'Name', render: v => <span style={{ color: 'var(--c-text-muted)' }}>{v}</span> },
    { key: 'email', label: 'Email', render: v => <span style={{ color: 'var(--c-text-muted)' }}>{v}</span> },
    { key: 'phoneNumber', label: 'Phone', render: v => <span style={{ color: 'var(--c-text-muted)' }}>{v}</span> },
    { key: 'deletedAt', label: 'Deleted At', render: v => <span style={{ color: 'var(--c-text-muted)' }}>{fmt.date(v)}</span> },
    { key: 'deletedBy', label: 'Deleted By', render: v => <span style={{ color: 'var(--c-text-muted)' }}>{v ?? '—'}</span> },
    {
      key: 'customerId', label: 'Action', sortable: false, noClick: true,
      render: (_, row) => (
        <button
          className="btn btn-outline btn-sm"
          style={{ borderColor: 'var(--c-success)', color: 'var(--c-success)' }}
          onClick={e => { e.stopPropagation(); setRestoreTarget(row); }}
        >
          Restore
        </button>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load deleted customers. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Customers', path: '/customers' },
        { label: 'Deleted Customers' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        Deleted Customers
      </h1>

      <DataTable columns={columns} rows={rows} loading={isLoading} emptyText="No deleted customers." />

      <ConfirmModal
        isOpen={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={() => restoreMutation.mutate(restoreTarget.customerId)}
        title="Restore Customer"
        message={`Restore ${restoreTarget?.fullName}? They will reappear in the customer list.`}
        confirmLabel="Restore"
        loading={restoreMutation.isPending}
      />
    </div>
  );
}
