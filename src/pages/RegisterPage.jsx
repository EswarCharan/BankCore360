import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import FormInput from '../components/FormInput';
import { customerService } from '../api/customerService';
import { branchService } from '../api/branchService';
import { useQuery } from '@tanstack/react-query';

function useField(init = '') {
  const [v, set] = useState(init);
  return [v, (e) => set(typeof e === 'string' ? e : e.target.value)];
}

const Row = ({ children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-3)' }}>{children}</div>
);

// Maps backend field names → frontend error keys
const BACKEND_FIELD_MAP = {
  phoneNumber: 'phone',
  'addresses[0].street': 'street',
  'addresses[0].city': 'city',
  'addresses[0].state': 'addrState',
  'addresses[0].pinCode': 'pincode',
  'addresses[0].country': null,
  'addresses[0].addressType': null,
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast    = useToast();

  const [firstName,    setFirstName]    = useField();
  const [lastName,     setLastName]     = useField();
  const [email,        setEmail]        = useField();
  const [phone,        setPhone]        = useField();
  const [dob,          setDob]          = useField();
  const [gender,       setGender]       = useField('MALE');
  const [nationality,  setNationality]  = useField('Indian');
  const [aadhar,       setAadhar]       = useField();
  const [pan,          setPan]          = useField();
  const [street,       setStreet]       = useField();
  const [city,         setCity]         = useField();
  const [addrState,    setAddrState]    = useField();
  const [pincode,      setPincode]      = useField();
  const [branchId,     setBranchId]     = useField('');
  const [password,     setPassword]     = useField();
  const [confirm,      setConfirm]      = useField();
  const [errors,       setErrors]       = useState({});
  const [loading,      setLoading]      = useState(false);

  // Only active branches — deactivated ones must not appear in the selector.
  const { data: branches = [] } = useQuery({
    queryKey: ['branches-active'],
    queryFn: () => branchService.getActive(),
    staleTime: 60000,
    retry: false,
  });

  // Per-field rules — one validator each. Used both on blur (inline feedback
  // before submit) and on submit (validate everything in one shot).
  const rules = {
    firstName:   v => !v.trim() ? 'First name required' : '',
    lastName:    v => !v.trim() ? 'Last name required' : '',
    email:       v => !v.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) ? 'Valid email required' : '',
    phone:       v => !v.match(/^[6-9]\d{9}$/) ? 'Valid 10-digit Indian mobile number required' : '',
    dob:         v => !v ? 'Date of birth required' : '',
    nationality: v => !v.trim() ? 'Nationality required' : '',
    aadhar:      v => !v.match(/^[2-9][0-9]{11}$/) ? 'Valid 12-digit Aadhaar number required' : '',
    pan:         v => !v.match(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/) ? 'Valid PAN (e.g. ABCDE1234F) required' : '',
    street:      v => !v.trim() ? 'Street address required' : '',
    city:        v => !v.trim() ? 'City required' : '',
    addrState:   v => !v.trim() ? 'State required' : '',
    pincode:     v => !v.match(/^[1-9][0-9]{5}$/) ? 'Valid 6-digit pincode required' : '',
    branchId:    v => !v ? 'Please select a branch' : '',
    password:    v => v.length < 8 ? 'Minimum 8 characters' : '',
    confirm:     (v, all) => v !== all.password ? 'Passwords do not match' : '',
  };

  const values = { firstName, lastName, email, phone, dob, nationality, aadhar, pan, street, city, addrState, pincode, branchId, password, confirm };

  // Validate just one field on blur and update only that field's error.
  function handleBlur(name) {
    const rule = rules[name];
    if (!rule) return;
    const msg = rule(values[name], values);
    setErrors(prev => ({ ...prev, [name]: msg }));
  }

  function validate() {
    const e = {};
    for (const [name, rule] of Object.entries(rules)) {
      const msg = rule(values[name], values);
      if (msg) e[name] = msg;
    }
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await customerService.register({
        firstName,
        lastName,
        email,
        phoneNumber: phone,
        dob,
        gender,
        nationality,
        aadhar,
        pan,
        branchId: Number(branchId),
        password,
        addresses: [{
          addressType: 'CURRENT',
          street,
          city,
          state: addrState,
          country: 'India',
          pinCode: pincode,
        }],
      });
      toast.success('Registration successful! Please log in.');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      const fieldErrors = err.response?.data?.fieldErrors;
      if (fieldErrors && typeof fieldErrors === 'object' && Object.keys(fieldErrors).length > 0) {
        const mapped = {};
        Object.entries(fieldErrors).forEach(([key, msg]) => {
          const frontendKey = key in BACKEND_FIELD_MAP ? BACKEND_FIELD_MAP[key] : key;
          if (frontendKey) mapped[frontendKey] = msg;
        });
        setErrors(mapped);
        // Show the exact backend messages as a popup so the user can see them
        // immediately even if the inline field is below the fold.
        Object.values(fieldErrors).forEach(msg => toast.error(String(msg)));
      } else {
        const msg = err.response?.data?.message || 'Registration failed. Please check your details.';
        toast.error(typeof msg === 'string' ? msg : 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--c-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-6)' }}>
      <div style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--sp-6)' }}>
          <div style={{ display: 'inline-flex', background: 'var(--c-primary)', borderRadius: 'var(--r-lg)', padding: '10px 20px', marginBottom: 'var(--sp-3)' }}>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>BankCore<span style={{ color: '#93c5fd', fontWeight: 300 }}>360</span></span>
          </div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--c-text)' }}>Register as Customer</h1>
          <p style={{ color: 'var(--c-text-3)' }}>Fill in your details to create your account</p>
        </div>

        <div className="card" style={{ padding: 'var(--sp-8)' }}>
          <form onSubmit={handleSubmit}>
            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--c-text)', marginBottom: 'var(--sp-4)', paddingBottom: 'var(--sp-2)', borderBottom: '1px solid var(--c-border)' }}>Personal Information</h3>
            <Row>
              <FormInput label="First Name" name="firstName" value={firstName} onChange={setFirstName} onBlur={() => handleBlur('firstName')} error={errors.firstName} required placeholder="First name" />
              <FormInput label="Last Name"  name="lastName"  value={lastName}  onChange={setLastName}  onBlur={() => handleBlur('lastName')}  error={errors.lastName}  required placeholder="Last name" />
            </Row>
            <Row>
              <FormInput label="Date of Birth" name="dob" type="date" value={dob} onChange={setDob} onBlur={() => handleBlur('dob')} error={errors.dob} required />
              <FormInput label="Gender" name="gender" type="select" value={gender} onChange={setGender} options={[
                { value: 'MALE', label: 'Male' },
                { value: 'FEMALE', label: 'Female' },
                { value: 'OTHER', label: 'Other' },
              ]} />
            </Row>
            <Row>
              <FormInput label="Email Address" name="email" type="email" value={email} onChange={setEmail} onBlur={() => handleBlur('email')} error={errors.email} required placeholder="Email address" />
              <FormInput label="Nationality" name="nationality" value={nationality} onChange={setNationality} onBlur={() => handleBlur('nationality')} error={errors.nationality} required placeholder="Nationality" />
            </Row>
            <FormInput label="Mobile Number" name="phone" type="tel" value={phone} onChange={setPhone} onBlur={() => handleBlur('phone')} error={errors.phone} required placeholder="10-digit mobile number" hint="10-digit Indian mobile number" />

            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--c-text)', margin: 'var(--sp-5) 0 var(--sp-4)', paddingBottom: 'var(--sp-2)', borderBottom: '1px solid var(--c-border)' }}>Identity Documents</h3>
            <Row>
              <FormInput label="Aadhaar Number" name="aadhar" value={aadhar} onChange={setAadhar} onBlur={() => handleBlur('aadhar')} error={errors.aadhar} required placeholder="12-digit Aadhaar" hint="12-digit Aadhaar number" />
              <FormInput label="PAN Number"     name="pan"    value={pan}    onChange={setPan}    onBlur={() => handleBlur('pan')}    error={errors.pan}    required placeholder="e.g. ABCDE1234F" />
            </Row>

            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--c-text)', margin: 'var(--sp-5) 0 var(--sp-4)', paddingBottom: 'var(--sp-2)', borderBottom: '1px solid var(--c-border)' }}>Address</h3>
            <FormInput label="Street Address" name="street" value={street} onChange={setStreet} onBlur={() => handleBlur('street')} error={errors.street} required placeholder="Street address" />
            <Row>
              <FormInput label="City"  name="city"      value={city}      onChange={setCity}      onBlur={() => handleBlur('city')}      error={errors.city}      required placeholder="City" />
              <FormInput label="State" name="addrState" value={addrState} onChange={setAddrState} onBlur={() => handleBlur('addrState')} error={errors.addrState} required placeholder="State" />
            </Row>
            <Row>
              <FormInput label="Pincode" name="pincode" value={pincode} onChange={setPincode} onBlur={() => handleBlur('pincode')} error={errors.pincode} required placeholder="6-digit pincode" hint="6-digit pincode" />
              <div className="form-group">
                <label className="form-label">Branch <span className="req">*</span></label>
                {branches.length > 0 ? (
                  <select
                    className={`form-select${errors.branchId ? ' err' : ''}`}
                    value={branchId}
                    onChange={e => setBranchId(e.target.value)}
                    onBlur={() => handleBlur('branchId')}
                  >
                    <option value="">— Select Branch —</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} — {b.city}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    className={`form-input${errors.branchId ? ' err' : ''}`}
                    placeholder="Enter branch ID"
                    value={branchId}
                    onChange={e => setBranchId(e.target.value)}
                    onBlur={() => handleBlur('branchId')}
                    min="1"
                  />
                )}
                {errors.branchId && <span className="form-error">{errors.branchId}</span>}
                {branches.length === 0 && (
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)' }}>
                    Ask your branch manager for the Branch ID
                  </span>
                )}
              </div>
            </Row>

            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--c-text)', margin: 'var(--sp-5) 0 var(--sp-4)', paddingBottom: 'var(--sp-2)', borderBottom: '1px solid var(--c-border)' }}>Set Password</h3>
            <Row>
              <FormInput label="Password"         name="password" type="password" value={password} onChange={setPassword} onBlur={() => handleBlur('password')} error={errors.password} required placeholder="Min 8 characters" />
              <FormInput label="Confirm Password" name="confirm"  type="password" value={confirm}  onChange={setConfirm}  onBlur={() => handleBlur('confirm')}  error={errors.confirm}  required placeholder="Repeat password" />
            </Row>

            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading} style={{ marginTop: 'var(--sp-2)' }}>
              {loading && <span className="spinner spinner-sm" style={{ width: 16, height: 16, borderWidth: 2 }} />}
              {loading ? 'Registering…' : 'Register as Customer'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--c-text-3)', marginTop: 'var(--sp-5)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--c-accent)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
