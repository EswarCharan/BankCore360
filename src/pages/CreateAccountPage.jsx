import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { customerService } from '../api/customerService';
import { accountService } from '../api/accountService';
import { branchService } from '../api/branchService';
import FormInput from '../components/FormInput';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../utils/format';

export default function CreateAccountPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [accountType, setAccountType] = useState('SAVINGS');
  const [branchId, setBranchId] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('5000');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [errors, setErrors] = useState({});

  const customersQ = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.getAll,
  });

  const existingAccountsQ = useQuery({
    queryKey: ['customer-accounts', selectedCustomer?.customerId],
    queryFn: () => accountService.getByCustomer(selectedCustomer.customerId),
    enabled: !!selectedCustomer?.customerId,
  });

  const existingTypes = new Set(
    (existingAccountsQ.data ?? []).map(a => a.accountType)
  );
  const branchesQ = useQuery({
    queryKey: ['branches-active'],
    queryFn: branchService.getActive,
  });

  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return [];
    const q = customerSearch.toLowerCase();
    return (customersQ.data ?? []).filter(c =>
      c.fullName?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [customersQ.data, customerSearch]);

  const createMutation = useMutation({
    mutationFn: data => accountService.create(data),
    onSuccess: () => {
      toast.success('Account opened successfully!');
      navigate('/accounts');
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to open account.';
      toast.error(msg);
    },
  });

  const validate = () => {
    const e = {};
    if (!selectedCustomer) e.customer = 'Please select a customer.';
    if (!branchId) e.branchId = 'Please select a branch.';
    if (!isAdmin && parseFloat(initialDeposit) < 0) e.deposit = 'Deposit must be 0 or more.';
    if (existingTypes.has(accountType)) e.accountType = `This customer already has a ${accountType} account.`;
    if (accountType === 'SALARY' && (!monthlyIncome || parseFloat(monthlyIncome) <= 0))
      e.monthlyIncome = 'Monthly income is required for Salary accounts.';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    createMutation.mutate({
      customerId: selectedCustomer.customerId,
      accountType,
      branchId: parseInt(branchId),
      initialDeposit: isAdmin ? 0 : (parseFloat(initialDeposit) || 0),
      ...(accountType === 'SALARY' && monthlyIncome ? { monthlyIncome: parseFloat(monthlyIncome) } : {}),
    });
  };

  const selectCustomer = (c) => {
    setSelectedCustomer(c);
    setCustomerSearch(c.fullName ?? '');
    setShowDropdown(false);
    setErrors(er => ({ ...er, customer: '' }));
  };

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Accounts', path: '/accounts' },
        { label: 'Create Account' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        Create Account
      </h1>

      <div className="card" style={{ maxWidth: 620 }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {/* Customer search */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Customer <span className="req">*</span></label>
              <input
                type="text"
                className={`form-input${errors.customer ? ' err' : ''}`}
                placeholder="Type customer name or email..."
                value={customerSearch}
                onChange={e => {
                  setCustomerSearch(e.target.value);
                  setSelectedCustomer(null);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              />
              {errors.customer && <span className="form-error">{errors.customer}</span>}
              {showDropdown && filteredCustomers.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0,
                  backgroundColor: 'var(--c-surface)', border: '1px solid var(--c-border)',
                  borderRadius: 'var(--r-md)', zIndex: 20,
                  boxShadow: 'var(--shadow-md)', maxHeight: 220, overflowY: 'auto',
                }}>
                  {filteredCustomers.map(c => (
                    <div
                      key={c.customerId}
                      onMouseDown={() => selectCustomer(c)}
                      style={{ padding: 'var(--sp-3) var(--sp-4)', cursor: 'pointer', borderBottom: '1px solid var(--c-border)', fontSize: 'var(--text-base)' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--c-surface-2)'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = ''}
                    >
                      <div style={{ fontWeight: 600 }}>{c.fullName}</div>
                      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)' }}>{c.email}</div>
                    </div>
                  ))}
                </div>
              )}
              {selectedCustomer && (
                <div className="alert alert-success" style={{ marginTop: 'var(--sp-2)', padding: 'var(--sp-2) var(--sp-3)' }}>
                  Selected: {selectedCustomer.fullName} ({selectedCustomer.email})
                </div>
              )}
            </div>

            {/* Account Type */}
            <div className="form-group">
              <label className="form-label">Account Type</label>
              <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                {['SAVINGS', 'CURRENT', 'SALARY'].map(t => {
                  const alreadyHas = existingTypes.has(t);
                  return (
                    <label
                      key={t}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexDirection: 'column', gap: 'var(--sp-1)', padding: 'var(--sp-4)',
                        border: `2px solid ${accountType === t ? 'var(--c-primary)' : alreadyHas ? 'var(--c-danger)' : 'var(--c-border)'}`,
                        borderRadius: 'var(--r-md)',
                        backgroundColor: alreadyHas ? 'var(--c-danger-bg, #fff5f5)' : accountType === t ? 'var(--c-info-bg)' : 'var(--c-surface)',
                        cursor: alreadyHas ? 'not-allowed' : 'pointer',
                        fontWeight: 600, fontSize: 'var(--text-base)',
                        color: alreadyHas ? 'var(--c-danger)' : accountType === t ? 'var(--c-primary)' : 'var(--c-text)',
                        opacity: alreadyHas ? 0.7 : 1,
                      }}
                    >
                      <input
                        type="radio"
                        name="accountType"
                        value={t}
                        checked={accountType === t}
                        onChange={() => !alreadyHas && setAccountType(t)}
                        disabled={alreadyHas}
                        style={{ display: 'none' }}
                      />
                      {t}
                      {alreadyHas && <span style={{ fontSize: 'var(--text-xs)', fontWeight: 400 }}>Already exists</span>}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Branch */}
            <div className="form-group">
              <label className="form-label">Branch <span className="req">*</span></label>
              <select
                className={`form-select${errors.branchId ? ' err' : ''}`}
                value={branchId}
                onChange={e => { setBranchId(e.target.value); setErrors(er => ({ ...er, branchId: '' })); }}
              >
                <option value="">— Select Branch —</option>
                {(branchesQ.data ?? []).map(b => (
                  <option key={b.id} value={b.id}>{b.name} — {b.city}</option>
                ))}
              </select>
              {errors.branchId && <span className="form-error">{errors.branchId}</span>}
            </div>

            {accountType === 'SALARY' && (
              <FormInput
                label="Monthly Income"
                name="monthlyIncome"
                type="number"
                value={monthlyIncome}
                onChange={e => { setMonthlyIncome(e.target.value); setErrors(er => ({ ...er, monthlyIncome: '' })); }}
                error={errors.monthlyIncome}
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            )}

            {!isAdmin && (
              <FormInput
                label="Initial Deposit"
                name="initialDeposit"
                type="number"
                value={initialDeposit}
                onChange={e => setInitialDeposit(e.target.value)}
                error={errors.deposit}
                placeholder="5000.00"
                min="0"
                step="0.01"
              />
            )}

            <div style={{ display: 'flex', gap: 'var(--sp-3)', marginTop: 'var(--sp-2)' }}>
              <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Account'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => navigate('/accounts')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
