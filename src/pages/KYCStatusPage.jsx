import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '../api/customerService';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

export default function KYCStatusPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState('ALL');
  const [modal, setModal] = useState(null);
  const [newStatus, setNewStatus] = useState('PENDING');
  const [rejectionReason, setRejectionReason] = useState('');

  const allQ = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.getAll,
    enabled: filter === 'ALL',
  });
  const kycQ = useQuery({
    queryKey: ['customers-kyc', filter],
    queryFn: () => customerService.getByKycStatus(filter),
    enabled: filter !== 'ALL',
  });

  const rows = filter === 'ALL' ? (allQ.data ?? []) : (kycQ.data ?? []);
  const isLoading = filter === 'ALL' ? allQ.isLoading : kycQ.isLoading;
  const isError   = filter === 'ALL' ? allQ.isError   : kycQ.isError;

  const updateMutation = useMutation({
    mutationFn: ({ id, status, reason }) => customerService.updateKyc(id, status, reason),
    onSuccess: (updated) => {
      toast.success('KYC status updated successfully.');

      // Patch the cached lists synchronously from the response so the row reflects
      // the new status the moment the modal closes — invalidate-only leaves a
      // visible lag until the background refetch returns.
      const patch = (list) =>
        Array.isArray(list)
          ? list.map(c => c.customerId === updated.customerId ? { ...c, ...updated } : c)
          : list;
      queryClient.setQueryData(['customers'], patch);
      queryClient.setQueriesData({ queryKey: ['customers-kyc'] }, patch);

      // Still invalidate so any cached filter that no longer matches gets refetched
      // (e.g. an approved customer should drop out of the PENDING filter view).
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customers-kyc'] });

      setModal(null);
      setRejectionReason('');
    },
    onError: () => toast.error('Failed to update KYC status.'),
  });

  const openModal = (row) => {
    setModal(row);
    setNewStatus(row.kycStatus ?? 'PENDING');
    setRejectionReason('');
  };

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phoneNumber', label: 'Phone' },
    { key: 'kycStatus', label: 'KYC Status', render: v => <StatusBadge status={v} /> },
    { key: 'updatedAt', label: 'Updated At', render: (v, row) => fmt.date(v || row.createdAt) },
    {
      key: 'customerId', label: 'Action', sortable: false, noClick: true,
      render: (_, row) => (
        <button
          className="btn btn-outline btn-sm"
          onClick={e => { e.stopPropagation(); openModal(row); }}
         >
          Update KYC
        </button>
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
        { label: 'KYC Status' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-5)' }}>
        KYC Status Overview
      </h1>

      <div style={{ marginBottom: 'var(--sp-4)' }}>
        <select
          className="form-select"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          style={{ minWidth: 180 }}
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <DataTable columns={columns} rows={rows} loading={isLoading} />

      <Modal
        isOpen={!!modal}
        onClose={() => setModal(null)}
        title="Update KYC Status"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
            <button
              className="btn btn-primary"
              disabled={updateMutation.isPending}
              onClick={() => updateMutation.mutate({
                id: modal.customerId,
                status: newStatus,
                reason: rejectionReason,
              })}
            >
              {updateMutation.isPending ? 'Updating...' : 'Update Status'}
            </button>
          </>
        }
      >
        {modal && (
          <div>
            <p style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-4)' }}>
              Update KYC status for <strong>{modal.fullName}</strong>
            </p>
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select
                className="form-select"
                value={newStatus}
                onChange={e => setNewStatus(e.target.value)}
              >
                <option value="PENDING">Pending</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            {newStatus === 'REJECTED' && (
              <div className="form-group">
                <label className="form-label">Rejection Reason</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Provide a reason for rejection..."
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
