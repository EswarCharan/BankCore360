import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../api/authService';
import { useToast } from '../components/Toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const toast      = useToast();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) { setError('Email and password are required.'); return; }
    setLoading(true);
    try {
      const res = await authService.login(email.trim(), password);
      login(res);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Invalid credentials. Please try again.';
      setError(typeof msg === 'string' ? msg : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--c-bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-6)',
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--sp-8)' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-2)',
            background: 'var(--c-primary)', borderRadius: 'var(--r-lg)',
            padding: '12px 24px', marginBottom: 'var(--sp-4)',
          }}>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#fff', letterSpacing: '-.3px' }}>
              BankCore<span style={{ color: '#93c5fd', fontWeight: 300 }}>360</span>
            </span>
          </div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--c-text)', marginBottom: 4 }}>
            Welcome back
          </h1>
          <p style={{ color: 'var(--c-text-3)', fontSize: 'var(--text-md)' }}>Sign in to your account</p>
        </div>

        <div className="card" style={{ padding: 'var(--sp-8)' }}>
          <form onSubmit={handleSubmit}>
            <div className="form-group" style={{ marginBottom: 'var(--sp-4)' }}>
              <label className="form-label" htmlFor="email">Email address<span className="req">*</span></label>
              <input
                id="email" type="email" className="form-input"
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" autoComplete="email" autoFocus
              />
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--sp-5)' }}>
              <label className="form-label" htmlFor="password">Password<span className="req">*</span></label>
              <input
                id="password" type="password" className="form-input"
                value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: 'var(--sp-4)' }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}>
              {loading && <span className="spinner spinner-sm" style={{ width: 16, height: 16, borderWidth: 2 }} />}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', margin: 'var(--sp-6) 0' }}>
            <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', fontWeight: 600, letterSpacing: '.05em' }}>NEW CUSTOMER?</span>
            <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
          </div>

          <Link to="/register" className="btn btn-outline btn-full" style={{backgroundColor:'lightblue', color:'darkblue'}}>
           Register
          </Link>
        </div>

        <p style={{ textAlign: 'center', marginTop: 'var(--sp-5)', fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)' }}>
          © 2026 BankCore360. All rights reserved.
        </p>
      </div>
    </div>
  );
}
