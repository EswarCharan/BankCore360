import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiPlus } from 'react-icons/fi';
import { branchService } from '../api/branchService';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';
import FormInput from '../components/FormInput';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';

const EMPTY_FORM = { code: '', name: '', city: '', state: '', postalCode: '', phone: '', email: '' };

export default function BranchListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['branches'],
    queryFn: branchService.getAll,
  });

  const createMutation = useMutation({
    mutationFn: branchService.create,
    onSuccess: () => {
      toast.success('Branch created successfully!');
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setShowModal(false);
      setForm(EMPTY_FORM);
      setErrors({});
    },
    onError: () => toast.error('Failed to create branch.'),
  });

  const deactivateMutation = useMutation({
    mutationFn: id => branchService.deactivate(id),
    onSuccess: () => {
      toast.success('Branch deactivated.');
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setDeactivateTarget(null);
    },
    onError: () => toast.error('Failed to deactivate branch.'),
  });

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.code.trim()) e.code = 'Required';
    if (!form.name.trim()) e.name = 'Required';
    if (!form.city.trim()) e.city = 'Required';
    if (!form.state.trim()) e.state = 'Required';
    if (!form.postalCode.trim()) e.postalCode = 'Required';
    return e;
  };

  const handleSubmit = () => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    createMutation.mutate(form);
  };

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Branch Name' },
    { key: 'city', label: 'City' },
    { key: 'phone', label: 'Phone', render: v => v || '—' },
    {
      key: 'isActive', label: 'Status',
      render: v => <StatusBadge status={v ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'id', label: 'Actions', sortable: false, noClick: true,
      render: (v, row) => (
        <div style={{ display: 'flex', gap: 'var(--sp-2)' }} onClick={e => e.stopPropagation()}>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate(`/branches/${v}`)}
          >
            View
          </button>
        </div>
      ),
    },
  ];

  if (isError) return (
    <div className="alert alert-error">Failed to load branches. Please refresh.</div>
  );

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Branches' },
      ]} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
          Branch Management
        </h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <FiPlus /> Add Branch
        </button>
      </div>

      <DataTable
        columns={columns}
        rows={data ?? []}
        loading={isLoading}
        onRowClick={row => navigate(`/branches/${row.id}`)}
      />

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setErrors({}); }}
        title="Add New Branch"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={createMutation.isPending} onClick={handleSubmit}>
              {createMutation.isPending ? 'Creating...' : 'Create Branch'}
            </button>
          </>
        }
      >
        <FormInput label="Branch Code" name="code" value={form.code} onChange={handleChange} error={errors.code} required placeholder="BR-HYD-001" />
        <FormInput label="Branch Name" name="name" value={form.name} onChange={handleChange} error={errors.name} required placeholder="Hyderabad Main Branch" />
        <FormInput label="City" name="city" value={form.city} onChange={handleChange} error={errors.city} required placeholder="Hyderabad" />
        <FormInput label="State" name="state" value={form.state} onChange={handleChange} error={errors.state} required placeholder="Telangana" />
        <FormInput label="Postal Code" name="postalCode" value={form.postalCode} onChange={handleChange} error={errors.postalCode} required placeholder="500001" />
        <FormInput label="Phone" name="phone" value={form.phone} onChange={handleChange} placeholder="0402345678" />
        <FormInput label="Email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="branch@bankcore360.com" />
      </Modal>

      <ConfirmModal
        isOpen={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => deactivateMutation.mutate(deactivateTarget.id)}
        title="Deactivate Branch"
        message={`Deactivate branch "${deactivateTarget?.name}"? Staff at this branch will not be able to process new operations.`}
        confirmLabel="Deactivate"
        danger
        loading={deactivateMutation.isPending}
      />
    </div>
  );
}
