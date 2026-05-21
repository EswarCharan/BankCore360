import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AccountSuspendedPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--c-bg)',
      padding: 'var(--sp-6)',
    }}>
      <div style={{
        maxWidth: 480,
        width: '100%',
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 'var(--r-xl)',
        boxShadow: 'var(--shadow-lg)',
        padding: 'var(--sp-10)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 64, marginBottom: 'var(--sp-4)' }}>🔒</div>

        <h1 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 800,
          color: 'var(--c-danger)',
          marginBottom: 'var(--sp-3)',
        }}>
          Account Suspended
        </h1>

        <p style={{
          fontSize: 'var(--text-base)',
          color: 'var(--c-text-2)',
          marginBottom: 'var(--sp-5)',
          lineHeight: 1.6,
        }}>
          Your account has been deactivated by the bank. You no longer have access
          to BankCore360 services through this portal.
        </p>

        <div style={{
          background: 'var(--c-warning-bg, #fef3c7)',
          border: '1px solid var(--c-warning, #f59e0b)',
          borderRadius: 'var(--r-md)',
          padding: 'var(--sp-4)',
          marginBottom: 'var(--sp-6)',
          textAlign: 'left',
        }}>
          <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)', color: 'var(--c-warning, #92400e)', marginBottom: 'var(--sp-2)' }}>
            What this means:
          </div>
          <ul style={{ margin: 0, paddingLeft: 'var(--sp-5)', fontSize: 'var(--text-sm)', color: 'var(--c-text-2)', lineHeight: 1.8 }}>
            <li>Your account data is retained as per regulatory requirements.</li>
            <li>Existing balances and loans are not affected by this action.</li>
            <li>Please visit your nearest branch for assistance.</li>
          </ul>
        </div>

        <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-muted)', marginBottom: 'var(--sp-6)' }}>
          If you believe this is an error, please contact your branch or call our helpline.
        </div>

        <button
          className="btn btn-outline"
          onClick={handleSignOut}
          style={{ width: '100%' }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
