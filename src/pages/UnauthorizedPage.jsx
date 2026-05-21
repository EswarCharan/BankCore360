import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--c-surface-2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 'var(--sp-4)',
      padding: 'var(--sp-6)',
    }}>
      <div style={{
        backgroundColor: 'var(--c-error-bg)',
        borderRadius: '50%',
        width: 80,
        height: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <FiLock size={36} color="var(--c-error)" />
      </div>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--c-text)', margin: 0 }}>
        403 — Access Denied
      </h1>
      <p style={{ color: 'var(--c-text-2)', fontSize: 'var(--text-base)', textAlign: 'center', margin: 0 }}>
        You don't have permission to view this page.
      </p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
        Go to Dashboard
      </button>
    </div>
  );
}
