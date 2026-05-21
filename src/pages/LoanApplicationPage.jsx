import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { loanService } from '../api/loanService';
import { accountService } from '../api/accountService';
import StepForm from '../components/StepForm';
import LoadingSpinner from '../components/LoadingSpinner';
import Breadcrumb from '../components/Breadcrumb';
import { useToast } from '../components/Toast';
import { fmt } from '../utils/format';

const STEPS = [
  { label: 'Loan Type' },
  { label: 'Loan Details' },
  { label: 'Review & Submit' },
];

const LOAN_TYPE_CONFIG = {
  CAR_LOAN: {
    label: 'Car Loan',
    icon: '🚗',
    desc: 'Finance a new or used vehicle',
    requiresCollateral: true,
    allowedCollateral: ['VEHICLE'],
    baseRate: 9.5,
    maxTenureMonths: 84,
  },
  HOME_LOAN: {
    label: 'Home Loan',
    icon: '🏠',
    desc: 'Purchase or construct a home',
    requiresCollateral: true,
    allowedCollateral: ['PROPERTY'],
    baseRate: 8.5,
    maxTenureMonths: 240,
  },
  STUDY_LOAN: {
    label: 'Study Loan',
    icon: '🎓',
    desc: 'Fund your education',
    requiresCollateral: false,
    allowedCollateral: [],
    baseRate: 11.5,
    maxTenureMonths: 84,
  },
  SALARY_UNSECURED: {
    label: 'Personal Loan (Salary)',
    icon: '💼',
    desc: 'Unsecured loan for salary account holders',
    requiresCollateral: false,
    allowedCollateral: [],
    baseRate: 12.0,
    maxTenureMonths: 60,
  },
  SECURED_COLLATERAL: {
    label: 'Secured Loan',
    icon: '🏦',
    desc: 'Collateral-backed loan with lower rates',
    requiresCollateral: true,
    allowedCollateral: ['GOLD', 'PROPERTY', 'FIXED_DEPOSIT', 'SECURITIES'],
    baseRate: 9.75,
    maxTenureMonths: 84,
  },
};

// Collateral options per type with min value
const COLLATERAL_CONFIG = {
  GOLD:          { label: 'Gold',          minValue: 50000,  rate: 9.5 },
  PROPERTY:      { label: 'Property',      minValue: 200000, rate: 10.0 },
  FIXED_DEPOSIT: { label: 'Fixed Deposit', minValue: 25000,  rate: 9.0 },
  SECURITIES:    { label: 'Securities',    minValue: 75000,  rate: 11.0 },
  VEHICLE:       { label: 'Vehicle',       minValue: 100000, rate: 9.5 },
};

function deriveRate(loanType, collateralType) {
  const cfg = LOAN_TYPE_CONFIG[loanType];
  if (cfg) return cfg.baseRate;
  if (collateralType && COLLATERAL_CONFIG[collateralType]) return COLLATERAL_CONFIG[collateralType].rate;
  return 12.0;
}

export default function LoanApplicationPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [selectedLoanType, setSelectedLoanType] = useState('');
  const [form, setForm] = useState({
    accountId: '',
    loanAmount: 50000,
    loanTenureMonths: 36,
    collateralType: '',
    declaredCollateralValue: '',
  });
  const [errors, setErrors] = useState({});
  const [successLoan, setSuccessLoan] = useState(null);

  const accountsQ = useQuery({
    queryKey: ['my-accounts'],
    queryFn: accountService.getMe,
  });

  const activeAccounts = (accountsQ.data ?? []).filter(a => a.status === 'ACTIVE');
  // Salary Unsecured Loan can only be applied for using a SALARY account.
  const accounts = selectedLoanType === 'SALARY_UNSECURED'
    ? activeAccounts.filter(a => a.accountType === 'SALARY')
    : activeAccounts;
  const selectedAccount = accounts.find(a => String(a.id) === String(form.accountId));
  const loanTypeCfg = LOAN_TYPE_CONFIG[selectedLoanType] || null;
  const needsCollateral = loanTypeCfg?.requiresCollateral ?? false;
  // Always show all collateral types — customer should not be restricted by loan type selection
  const allowedCollateral = Object.keys(COLLATERAL_CONFIG);

  const interestRate = useMemo(
    () => deriveRate(selectedLoanType, form.collateralType || null),
    [selectedLoanType, form.collateralType]
  );

  const emiAmount = fmt.emi(form.loanAmount, interestRate, form.loanTenureMonths);

  const applyMutation = useMutation({
    mutationFn: data => loanService.apply(data),
    onSuccess: (data) => setSuccessLoan(data),
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to submit application. Please try again.';
      toast.error(msg);
    },
  });

  const validate = () => {
    const e = {};
    if (!form.accountId) e.accountId = 'Select an account.';
    if (!form.loanAmount || form.loanAmount < 1000) e.loanAmount = 'Minimum loan amount is ₹1,000.';
    if (!form.loanTenureMonths || form.loanTenureMonths < 1) e.loanTenureMonths = 'Enter a valid tenure.';
    if (needsCollateral) {
      if (!form.collateralType) e.collateralType = 'Select a collateral type.';
      if (!form.declaredCollateralValue || parseFloat(form.declaredCollateralValue) <= 0) {
        e.declaredCollateralValue = 'Enter the collateral value.';
      } else if (form.collateralType && COLLATERAL_CONFIG[form.collateralType]) {
        const min = COLLATERAL_CONFIG[form.collateralType].minValue;
        if (parseFloat(form.declaredCollateralValue) < min) {
          e.declaredCollateralValue = `Minimum collateral value for ${COLLATERAL_CONFIG[form.collateralType].label} is ${fmt.currency(min)}.`;
        }
      }
    }
    return e;
  };

  const handleSubmit = () => {
    const payload = {
      accountId: String(form.accountId),
      loanAmount: form.loanAmount,
      loanTenureMonths: form.loanTenureMonths,
      loanType: selectedLoanType,
    };
    if (needsCollateral && form.collateralType) {
      payload.collateralType = form.collateralType;
      payload.declaredCollateralValue = parseFloat(form.declaredCollateralValue);
    }
    applyMutation.mutate(payload);
  };

  if (successLoan) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--sp-12) var(--sp-6)' }}>
        <div style={{ fontSize: 56, marginBottom: 'var(--sp-4)' }}>🎉</div>
        <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-success)', marginBottom: 'var(--sp-2)' }}>
          Application Submitted!
        </h2>
        <p style={{ color: 'var(--c-text-2)', marginBottom: 'var(--sp-4)' }}>
          Your loan application has been received. A CSR will verify your collateral and process it shortly.
        </p>
        <div style={{ display: 'inline-block', backgroundColor: 'var(--c-success-bg)', border: '1px solid var(--c-success)', padding: 'var(--sp-3) var(--sp-6)', borderRadius: 'var(--r-lg)', marginBottom: 'var(--sp-6)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-success)', fontWeight: 600, marginBottom: 'var(--sp-1)', letterSpacing: 1, textTransform: 'uppercase' }}>
            Loan Application ID
          </div>
          <div className="mono" style={{ fontSize: 'var(--text-xl)', fontWeight: 900, color: 'var(--c-success)' }}>
            #{successLoan.loanId}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'center' }}>
          <button className="btn btn-outline" onClick={() => { setSuccessLoan(null); setStep(0); setSelectedLoanType(''); setForm({ accountId: '', loanAmount: 50000, loanTenureMonths: 36, collateralType: '', declaredCollateralValue: '' }); }}>
            Apply Another
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/loans/my')}>
            View My Loans
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb items={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Apply for Loan' },
      ]} />
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', marginBottom: 'var(--sp-6)' }}>
        Apply for Loan
      </h1>

      <div className="card" style={{ maxWidth: 640 }}>
        <div className="card-body">
          <StepForm steps={STEPS} currentStep={step}>

            {/* Step 0: Loan Type Selection */}
            {step === 0 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                <p style={{ color: 'var(--c-text-2)', marginBottom: 'var(--sp-4)', fontSize: 'var(--text-sm)' }}>
                  Select the type of loan you want to apply for.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
                  {Object.entries(LOAN_TYPE_CONFIG).map(([key, cfg]) => (
                    <button
                      key={key}
                      style={{
                        padding: 'var(--sp-5) var(--sp-4)',
                        border: `2px solid ${selectedLoanType === key ? 'var(--c-primary)' : 'var(--c-border)'}`,
                        borderRadius: 'var(--r-lg)',
                        backgroundColor: selectedLoanType === key ? 'var(--c-info-bg)' : 'var(--c-surface)',
                        cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center',
                        gap: 'var(--sp-2)', transition: 'all 0.15s', textAlign: 'center',
                      }}
                      onClick={() => {
                        setSelectedLoanType(key);
                        // Reset account if it isn't valid for the new loan type
                        // (specifically: salary-unsecured needs a SALARY account).
                        setForm(f => ({ ...f, accountId: '', collateralType: '', declaredCollateralValue: '' }));
                      }}
                    >
                      <span style={{ fontSize: 32 }}>{cfg.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--c-text)' }}>{cfg.label}</span>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>{cfg.desc}</span>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--c-primary)', fontWeight: 600 }}>
                        From {cfg.baseRate}% p.a.
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  className="btn btn-primary"
                  disabled={!selectedLoanType}
                  onClick={() => setStep(1)}
                >
                  Continue →
                </button>
              </div>
            )}

            {/* Step 1: Loan Details */}
            {step === 1 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                {accountsQ.isLoading ? <LoadingSpinner /> : (
                  <>
                    <div style={{ backgroundColor: 'var(--c-info-bg)', padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-md)', marginBottom: 'var(--sp-4)', display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                      <span style={{ fontSize: 24 }}>{loanTypeCfg?.icon}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--c-text)' }}>{loanTypeCfg?.label}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>{loanTypeCfg?.desc}</div>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Account <span className="req">*</span></label>
                      <select
                        className={`form-select${errors.accountId ? ' err' : ''}`}
                        value={form.accountId}
                        onChange={e => {
                          setForm(f => ({ ...f, accountId: e.target.value, collateralType: '', declaredCollateralValue: '' }));
                          setErrors(er => ({ ...er, accountId: '' }));
                        }}
                        disabled={accounts.length === 0}
                      >
                        <option value="">— Select Account —</option>
                        {accounts.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.accountType} · {fmt.maskAccount(a.accountNumber)} · {fmt.currency(a.balance)}
                          </option>
                        ))}
                      </select>
                      {selectedLoanType === 'SALARY_UNSECURED' && accounts.length === 0 && (
                        <span className="form-error">
                          You need an active SALARY account to apply for a Salary Unsecured loan.
                        </span>
                      )}
                      {errors.accountId && <span className="form-error">{errors.accountId}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        Loan Amount: <strong style={{ color: 'var(--c-primary)' }}>{fmt.currency(form.loanAmount)}</strong>
                      </label>
                      <input
                        type="range" min={1000} max={500000} step={1000} value={form.loanAmount}
                        onChange={e => setForm(f => ({ ...f, loanAmount: parseInt(e.target.value) }))}
                        style={{ width: '100%', marginBottom: 'var(--sp-2)' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-2)' }}>
                        <span>{fmt.currency(1000)}</span><span>{fmt.currency(500000)}</span>
                      </div>
                      <input
                        type="number" value={form.loanAmount} min={1000} max={500000}
                        className={`form-input${errors.loanAmount ? ' err' : ''}`}
                        style={{ width: 180 }}
                        onChange={e => { setForm(f => ({ ...f, loanAmount: Math.min(500000, Math.max(1000, parseInt(e.target.value) || 1000)) })); setErrors(er => ({ ...er, loanAmount: '' })); }}
                      />
                      {errors.loanAmount && <span className="form-error">{errors.loanAmount}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Tenure (months) <span className="req">*</span></label>
                      <select
                        className={`form-select${errors.loanTenureMonths ? ' err' : ''}`}
                        value={form.loanTenureMonths}
                        onChange={e => { setForm(f => ({ ...f, loanTenureMonths: parseInt(e.target.value) })); setErrors(er => ({ ...er, loanTenureMonths: '' })); }}
                      >
                        <option value={12}>12 months (1 year)</option>
                        <option value={24}>24 months (2 years)</option>
                        <option value={36}>36 months (3 years)</option>
                        <option value={48}>48 months (4 years)</option>
                        <option value={60}>60 months (5 years)</option>
                        {loanTypeCfg?.maxTenureMonths > 60 && <option value={84}>84 months (7 years)</option>}
                        {loanTypeCfg?.maxTenureMonths > 84 && <option value={120}>120 months (10 years)</option>}
                        {loanTypeCfg?.maxTenureMonths > 120 && <option value={180}>180 months (15 years)</option>}
                        {loanTypeCfg?.maxTenureMonths > 180 && <option value={240}>240 months (20 years)</option>}
                      </select>
                    </div>

                    {/* Collateral — required for collateral-backed loan types */}
                    {needsCollateral && (
                      <div style={{ border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)', padding: 'var(--sp-4)', marginBottom: 'var(--sp-4)', backgroundColor: 'var(--c-surface-2)' }}>
                        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--c-text)', marginBottom: 'var(--sp-3)' }}>
                          Collateral Details <span className="req">*</span>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Collateral Type <span className="req">*</span></label>
                          <select
                            className={`form-select${errors.collateralType ? ' err' : ''}`}
                            value={form.collateralType}
                            onChange={e => { setForm(f => ({ ...f, collateralType: e.target.value, declaredCollateralValue: '' })); setErrors(er => ({ ...er, collateralType: '' })); }}
                          >
                            <option value="">— Select Type —</option>
                            {allowedCollateral.map(key => (
                              <option key={key} value={key}>
                                {COLLATERAL_CONFIG[key]?.label ?? key} (min. {fmt.currency(COLLATERAL_CONFIG[key]?.minValue ?? 0)})
                              </option>
                            ))}
                          </select>
                          {errors.collateralType && <span className="form-error">{errors.collateralType}</span>}
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Declared Collateral Value (₹) <span className="req">*</span></label>
                          <input
                            type="number"
                            className={`form-input${errors.declaredCollateralValue ? ' err' : ''}`}
                            value={form.declaredCollateralValue}
                            min="0"
                            step="1000"
                            style={{ width: 220 }}
                            placeholder="Enter market value"
                            onChange={e => { setForm(f => ({ ...f, declaredCollateralValue: e.target.value })); setErrors(er => ({ ...er, declaredCollateralValue: '' })); }}
                          />
                          {errors.declaredCollateralValue && <span className="form-error">{errors.declaredCollateralValue}</span>}
                        </div>
                      </div>
                    )}

                    {/* Interest rate — auto-calculated, read-only */}
                    <div style={{ backgroundColor: 'var(--c-info-bg)', padding: 'var(--sp-4)', borderRadius: 'var(--r-md)', marginBottom: 'var(--sp-4)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--sp-2)' }}>
                        <div>
                          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-1)' }}>
                            Interest Rate (auto-calculated)
                          </div>
                          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 900, color: 'var(--c-primary)' }}>
                            {interestRate}% p.a.
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)', marginBottom: 'var(--sp-1)' }}>
                            Estimated Monthly EMI
                          </div>
                          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 900, color: 'var(--c-primary)' }}>
                            {fmt.currency(emiAmount)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                      <button className="btn btn-outline" onClick={() => setStep(0)}>← Back</button>
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          const errs = validate();
                          setErrors(errs);
                          if (!Object.keys(errs).length) setStep(2);
                        }}
                      >
                        Review →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 2: Review */}
            {step === 2 && (
              <div style={{ marginTop: 'var(--sp-6)' }}>
                <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, marginBottom: 'var(--sp-4)', color: 'var(--c-text)' }}>
                  Application Summary
                </h3>
                <div style={{ border: '1px solid var(--c-border)', borderRadius: 'var(--r-md)', overflow: 'hidden', marginBottom: 'var(--sp-5)' }}>
                  {[
                    ['Loan Type', `${loanTypeCfg?.icon} ${loanTypeCfg?.label}`],
                    ['Account', selectedAccount ? `${selectedAccount.accountType} · ${fmt.maskAccount(selectedAccount.accountNumber)}` : '—'],
                    ['Loan Amount', fmt.currency(form.loanAmount)],
                    ['Tenure', `${form.loanTenureMonths} months`],
                    ['Interest Rate', `${interestRate}% p.a. (system calculated)`],
                    ['Estimated Monthly EMI', fmt.currency(emiAmount)],
                    ...(needsCollateral && form.collateralType ? [
                      ['Collateral Type', COLLATERAL_CONFIG[form.collateralType]?.label ?? form.collateralType],
                      ['Declared Collateral Value', fmt.currency(parseFloat(form.declaredCollateralValue))],
                    ] : []),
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

                <div className="alert alert-warning" style={{ marginBottom: 'var(--sp-5)' }}>
                  {needsCollateral
                    ? 'A CSR will verify your collateral ownership before the loan is processed.'
                    : 'Your application will be reviewed by our team.'}
                </div>

                <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                  <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
                  <button
                    className="btn btn-primary"
                    disabled={applyMutation.isPending}
                    onClick={handleSubmit}
                    style={{ flex: 1 }}
                  >
                    {applyMutation.isPending ? 'Submitting…' : 'Submit Application'}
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
