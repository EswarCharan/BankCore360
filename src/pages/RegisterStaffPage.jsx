import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { authService } from '../api/authService';
import { branchService } from '../api/branchService';
import { useAuth } from '../context/AuthContext';
import FormInput from '../components/FormInput';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';

// Roles that must be tied to a specific branch — they only see their branch's data.
const BRANCH_BOUND_ROLES = new Set(['CSR', 'BRANCH_MANAGER', 'LOAN_MANAGER', 'COMPLIANCE_OFFICER']);

export default function RegisterStaffPage() {
  const toast = useToast();
  const { user } = useAuth();

  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'CSR', branchId: '' });
  const [errors, setErrors] = useState({});
  const [successName, setSuccessName] = useState('');

  const { data: branches = [] } = useQuery({
    queryKey: ['branches-active'],
    queryFn: () => branchService.getActive(),
    staleTime: 60000,
    retry: false,
  });

  const branchRequired = BRANCH_BOUND_ROLES.has(form.role);

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Required';
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email required';
    if (form.password.length < 8) e.password = 'Minimum 8 characters';
    if (branchRequired && !form.branchId) e.branchId = 'Branch is required for this role';
    return e;
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => {
      const next = { ...f, [name]: value };
      // Clear branch when switching to a non-branch-bound role (e.g. ADMIN).
      if (name === 'role' && !BRANCH_BOUND_ROLES.has(value)) next.branchId = '';
      return next;
    });
  };

  const registerMutation = useMutation({
    mutationFn: data => authService.registerStaff(data),
    onSuccess: () => {
      setSuccessName(form.fullName);
      toast.success(`Staff member ${form.fullName} registered successfully!`);
      setForm({ fullName: '', email: '', password: '', role: 'CSR', branchId: '' });
      setErrors({});
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(msg);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    registerMutation.mutate({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      role: form.role,
      branchId: branchRequired ? Number(form.branchId) : null,
    });
  };

  const roleOptions = user?.role === 'ADMIN'
    ? [
        { value: 'BRANCH_MANAGER', label: 'Branch Manager' },
        { value: 'CSR', label: 'Customer Service Rep' },
        { value: 'LOAN_MANAGER', label: 'Loan Officer' },
        { value: 'COMPLIANCE_OFFICER', label: 'Compliance Officer' },
        { value: 'ADMIN', label: 'Admin' },
      ]
    : [
        { value: 'BRANCH_MANAGER', label: 'Branch Manager' },
        { value: 'CSR', label: 'Customer Service Rep' },
        { value: 'LOAN_MANAGER', label: 'Loan Officer' },
        { value: 'COMPLIANCE_OFFICER', label: 'Compliance Officer' },
      ];

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Register Staff' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        Register Internal Staff
      </h1>

      {successName && (
        <div className="alert alert-success" style={{ marginBottom: 'var(--sp-5)', maxWidth: 500 }}>
          <strong>{successName}</strong> has been registered successfully. They can now log in with their credentials.
        </div>
      )}

      <div className="card" style={{ maxWidth: 500 }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <FormInput
              label="Full Name"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
              required
              placeholder="Jane Smith"
            />
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              required
              placeholder="jane@bank.com"
            />
            <FormInput
              label="Temporary Password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              required
              placeholder="Minimum 8 characters"
            />
            <FormInput
              label="Role"
              name="role"
              type="select"
              value={form.role}
              onChange={handleChange}
              required
              options={roleOptions}
            />

            {branchRequired && (
              <div className="form-group">
                <label className="form-label">Branch <span className="req">*</span></label>
                <select
                  className={`form-select${errors.branchId ? ' err' : ''}`}
                  name="branchId"
                  value={form.branchId}
                  onChange={handleChange}
                >
                  <option value="">— Select Branch —</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} — {b.city}
                    </option>
                  ))}
                </select>
                {errors.branchId && <span className="form-error">{errors.branchId}</span>}
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>
                  {form.role} can only access data of this branch.
                </span>
              </div>
            )}

            <div className="alert alert-warning" style={{ marginBottom: 'var(--sp-5)' }}>
              <strong>Note:</strong> The staff member will use these credentials to log in. Please share the temporary password securely.
            </div>

            <button type="submit" className="btn btn-primary" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? 'Registering...' : 'Register Staff Member'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
