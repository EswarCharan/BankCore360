import React from 'react';

export default function LoadingSpinner({ size = 'md', overlay = false, label }) {
  const cls = `spinner spinner-${size}`;

  if (overlay) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,.75)', zIndex: 10, borderRadius: 'inherit', gap: 'var(--sp-3)' }}>
        <div className={cls} />
        {label && <span style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-3)' }}>{label}</span>}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-10)', gap: 'var(--sp-3)' }}>
      <div className={cls} />
      {label && <span style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-3)' }}>{label}</span>}
    </div>
  );
}
