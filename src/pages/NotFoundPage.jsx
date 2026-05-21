import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--c-surface-2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 'var(--sp-3)',
      padding: 'var(--sp-6)',
    }}>
      <div style={{ fontSize: 96, fontWeight: 900, color: 'var(--c-primary)', lineHeight: 1 }}>404</div>
      <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--c-text)', margin: 0 }}>
        Page Not Found
      </h2>
      <p style={{ color: 'var(--c-text-2)', fontSize: 'var(--text-base)', textAlign: 'center', margin: 0 }}>
        The page you're looking for doesn't exist or has been moved.
      </p>
      <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: 'var(--sp-2)' }}>
        Go Home
      </button>
    </div>
  );
}
