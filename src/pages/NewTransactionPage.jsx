import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { FiSend, FiRepeat, FiCheckCircle } from 'react-icons/fi';
import { accountService } from '../api/accountService';
import { transactionService } from '../api/transactionService';
import { useAuth } from '../context/AuthContext';
import StepForm from '../components/StepForm';
import Breadcrumb from '../components/Breadcrumb';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

const STEPS = [
  { label: 'Select Type' },
  { label: 'Enter Details' },
  { label: 'Confirm' },
];

export default function NewTransactionPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isCustomer = user?.role === 'CUSTOMER';

  const [step, setStep] = useState(0);
  const [txnType, setTxnType] = useState('');
  const [form, setForm] = useState({
    fromAccountId: '',
    toAccountNumber: '',
    toAccountId: '',
    toAccountIdSelf: '',
    amount: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [resolving, setResolving] = useState(false);
  const [result, setResult] = useState(null);

  // Only fetch /accounts/me for CUSTOMER — staff enter account numbers manually
  const accountsQ = useQuery({
    queryKey: ['my-accounts'],
    queryFn: accountService.getMe,
    enabled: isCustomer,
  });

  const accounts = (accountsQ.data ?? []).filter(a => a.status === 'ACTIVE');

  const txnMutation = useMutation({
    mutationFn: data => transactionService.create(data),
    onSuccess: (data) => {
      if (data?.status === 'SUCCESS') {
        setResult(data);
      } else {
        const fallback = data?.status === 'BOUNCED'
          ? 'Transaction bounced due to insufficient balance.'
          : 'Transaction failed. Please try again.';
        toast.error(data?.failureReason || data?.message || fallback);
      }
    },
    onError: (err) => {
      const msg = err?.response?.data?.message
        || err?.response?.data?.error
        || 'Transaction failed. Please try again.';
      toast.error(msg);
    },
  });

  const validate = () => {
    const e = {};
    if (!form.fromAccountId) e.fromAccountId = 'Select a source account.';
    if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Enter a valid amount.';
    if (txnType === 'TRANSFER' && !form.toAccountNumber.trim()) e.toAccountNumber = 'Enter destination account number.';
    if (txnType === 'SELF_TRANSFER') {
      if (!form.toAccountIdSelf) e.toAccountIdSelf = 'Select a destination account.';
      if (form.toAccountIdSelf && form.toAccountIdSelf === form.fromAccountId) {
        e.toAccountIdSelf = 'Source and destination accounts must be different.';
      }
    }
    return e;
  };

  const handleReview = async () => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (txnType === 'TRANSFER') {
      setResolving(true);
      try {
        const destAccount = await accountService.lookupByNumber(form.toAccountNumber.trim());
        if (!destAccount?.id) {
          setErrors({ toAccountNumber: 'Account number not found.' });
          setResolving(false);
          return;
        }
        if (destAccount.status !== 'ACTIVE') {
          setErrors({ toAccountNumber: 'Destination account is not active.' });
          setResolving(false);
          return;
        }
        setForm(f => ({ ...f, toAccountId: String(destAccount.id) }));
      } catch {
        setErrors({ toAccountNumber: 'Account number not found.' });
        setResolving(false);
        return;
      }
      setResolving(false);
    }

    setStep(2);
  };

  const handleConfirm = () => {
    const payload = {
      fromAccountId: parseInt(form.fromAccountId) || null,
      toAccountId: txnType === 'TRANSFER'
        ? parseInt(form.toAccountId) || null
        : parseInt(form.toAccountIdSelf) || null,
      amount: parseFloat(form.amount),
      transactionType: txnType,
      description: form.description || `${txnType.replace('_', ' ')} transaction`,
    };
    txnMutation.mutate(payload);
  };

  const selectedFromAccount = accounts.find(a => String(a.id) === String(form.fromAccountId));
  const selectedToAccount = accounts.find(a => String(a.id) === String(form.toAccountIdSelf));

  if (result) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--sp-12) var(--sp-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--sp-4)' }}>
          <div style={{ backgroundColor: 'var(--c-success-bg)', borderRadius: '50%', width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiCheckCircle size={40} color="var(--c-success)" />
          </div>
        </div>
        <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-success)', marginBottom: 'var(--sp-2)' }}>
          Transaction Successful!
        </h2>
        <p style={{ color: 'var(--c-text-2)', marginBottom: 'var(--sp-4)' }}>
          Your transaction has been processed.
        </p>
        <div style={{ display: 'inline-block', backgroundColor: 'var(--c-success-bg)', border: '1px solid var(--c-success)', padding: 'var(--sp-3) var(--sp-6)', borderRadius: 'var(--r-lg)', marginBottom: 'var(--sp-4)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-success)', fontWeight: 600, marginBottom: 'var(--sp-1)', letterSpacing: 1, textTransform: 'uppercase' }}>
            Reference Number
          </div>
          <div className="mono" style={{ fontSize: 'var(--text-xl)', fontWeight: 900, color: 'var(--c-success)' }}>
            {result.referenceNumber}
          </div>
        </div>
        <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 900, color: 'var(--c-primary)', marginBottom: 'var(--sp-6)' }}>
          {fmt.currency(result.amount)}
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'center' }}>
          <button
            className="btn btn-outline"
            onClick={() => {
              setResult(null);
              setStep(0);
              setTxnType('');
              setForm({ fromAccountId: '', toAccountNumber: '', toAccountId: '', toAccountIdSelf: '', amount: '', description: '' });
            }}
          >
            Make Another
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'New Transaction' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        New Transaction
      </h1>

      <div className="card" style={{ maxWidth: 580 }}>
        <div className="card-body">
          <StepForm steps={STEPS} currentStep={step}>

            {/* Step 0: Select Type */}
            {step === 0 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                <div style={{ display: 'flex', gap: 'var(--sp-4)' }}>
                  {[
                    { type: 'TRANSFER', icon: <FiSend size={36} />, label: 'Transfer', desc: 'Send funds to another account', color: '#0066CC' },
                    { type: 'SELF_TRANSFER', icon: <FiRepeat size={36} />, label: 'Self Transfer', desc: 'Move funds between your own accounts', color: '#2E7D32' },
                  ].map(opt => (
                    <button
                      key={opt.type}
                      style={{
                        flex: 1, padding: 'var(--sp-6) var(--sp-4)',
                        border: `2px solid ${txnType === opt.type ? opt.color : 'var(--c-border)'}`,
                        borderRadius: 'var(--r-lg)',
                        backgroundColor: txnType === opt.type ? `${opt.color}11` : 'var(--c-surface)',
                        cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center',
                        gap: 'var(--sp-2)', transition: 'all 0.15s',
                      }}
                      onClick={() => { setTxnType(opt.type); setStep(1); }}
                    >
                      <span style={{ color: opt.color }}>{opt.icon}</span>
                      <span style={{ fontWeight: 800, fontSize: 'var(--text-lg)', color: 'var(--c-text)' }}>{opt.label}</span>
                      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)', textAlign: 'center' }}>{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 1: Enter Details */}
            {step === 1 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                {isCustomer && accountsQ.isLoading ? <LoadingSpinner /> : (
                  <>
                    <div className="form-group">
                      <label className="form-label">From Account <span className="req">*</span></label>
                      {isCustomer ? (
                        <select
                          className={`form-select${errors.fromAccountId ? ' err' : ''}`}
                          value={form.fromAccountId}
                          onChange={e => { setForm(f => ({ ...f, fromAccountId: e.target.value })); setErrors(er => ({ ...er, fromAccountId: '' })); }}
                        >
                          <option value="">— Select Account —</option>
                          {accounts.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.accountType} · {fmt.maskAccount(a.accountNumber)} · {fmt.currency(a.balance)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="number"
                          className={`form-input${errors.fromAccountId ? ' err' : ''}`}
                          value={form.fromAccountId}
                          onChange={e => { setForm(f => ({ ...f, fromAccountId: e.target.value })); setErrors(er => ({ ...er, fromAccountId: '' })); }}
                          placeholder="Enter source account ID"
                        />
                      )}
                      {errors.fromAccountId && <span className="form-error">{errors.fromAccountId}</span>}
                    </div>

                    {txnType === 'TRANSFER' && (
                      <div className="form-group">
                        <label className="form-label">To Account Number <span className="req">*</span></label>
                        <input
                          type="text"
                          className={`form-input${errors.toAccountNumber ? ' err' : ''}`}
                          value={form.toAccountNumber}
                          onChange={e => { setForm(f => ({ ...f, toAccountNumber: e.target.value })); setErrors(er => ({ ...er, toAccountNumber: '' })); }}
                          placeholder="Destination account number"
                        />
                        {errors.toAccountNumber && <span className="form-error">{errors.toAccountNumber}</span>}
                      </div>
                    )}

                    {txnType === 'SELF_TRANSFER' && (
                      <div className="form-group">
                        <label className="form-label">To Account <span className="req">*</span></label>
                        {isCustomer ? (
                          <select
                            className={`form-select${errors.toAccountIdSelf ? ' err' : ''}`}
                            value={form.toAccountIdSelf}
                            onChange={e => { setForm(f => ({ ...f, toAccountIdSelf: e.target.value })); setErrors(er => ({ ...er, toAccountIdSelf: '' })); }}
                          >
                            <option value="">— Select Account —</option>
                            //
                            {accounts.filter(a => String(a.id) !== String(form.fromAccountId)).map(a => (
                              <option key={a.id} value={a.id}>
                                {a.accountType} · {fmt.maskAccount(a.accountNumber)} · {fmt.currency(a.balance)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="number"
                            className={`form-input${errors.toAccountIdSelf ? ' err' : ''}`}
                            value={form.toAccountIdSelf}
                            onChange={e => { setForm(f => ({ ...f, toAccountIdSelf: e.target.value })); setErrors(er => ({ ...er, toAccountIdSelf: '' })); }}
                            placeholder="Enter destination account ID"
                          />
                        )}
                        {errors.toAccountIdSelf && <span className="form-error">{errors.toAccountIdSelf}</span>}
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label">Amount <span className="req">*</span></label>
                      <input
                        type="number"
                        className={`form-input${errors.amount ? ' err' : ''}`}
                        value={form.amount}
                        min="0.01"
                        step="0.01"
                        onChange={e => { setForm(f => ({ ...f, amount: e.target.value })); setErrors(er => ({ ...er, amount: '' })); }}
                        placeholder="0.00"
                      />
                      {errors.amount && <span className="form-error">{errors.amount}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <input
                        type="text"
                        className="form-input"
                        value={form.description}
                        onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="e.g. Monthly rent, bill payment..."
                      />
                    </div>
                  </>
                )}

                <div style={{ display: 'flex', gap: 'var(--sp-3)', marginTop: 'var(--sp-4)' }}>
                  <button className="btn btn-outline" onClick={() => { setStep(0); setTxnType(''); }}>
                    ← Back
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={resolving}
                    onClick={handleReview}
                  >
                    {resolving ? 'Verifying...' : 'Review →'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Confirm */}
            {step === 2 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                <div style={{ border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)', overflow: 'hidden', marginBottom: 'var(--sp-5)' }}>
                  {[
                    ['Transaction Type', txnType.replace('_', ' ')],
                    ['Amount', fmt.currency(parseFloat(form.amount))],
                    ['From Account', selectedFromAccount ? `${selectedFromAccount.accountType} · ${fmt.maskAccount(selectedFromAccount.accountNumber)}` : '—'],
                    ...(txnType === 'TRANSFER' ? [['To Account', form.toAccountNumber]] : []),
                    ...(txnType === 'SELF_TRANSFER' ? [['To Account', selectedToAccount ? `${selectedToAccount.accountType} · ${fmt.maskAccount(selectedToAccount.accountNumber)}` : '—']] : []),
                    ['Description', form.description || '(none)'],
                  ].map(([label, val], i) => (
                    <div
                      key={label}
                      style={{
                        display: 'flex', justifyContent: 'space-between', padding: 'var(--sp-3) var(--sp-4)',
                        backgroundColor: i % 2 === 0 ? 'var(--c-surface)' : 'var(--c-surface-2)',
                        borderBottom: '1px solid var(--c-border)',
                      }}
                    >
                      <span style={{ fontSize: 'var(--text-base)', color: 'var(--c-text-2)' }}>{label}</span>
                      <span style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{val}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                  <button className="btn btn-outline" onClick={() => setStep(1)}>
                    Edit
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={txnMutation.isPending}
                    onClick={handleConfirm}
                  >
                    {txnMutation.isPending ? 'Processing...' : 'Confirm & Submit'}
                  </button>
                </div>
              </div>
            )}

          </StepForm>
        </div>
      </div>
    </div>
  );
}
