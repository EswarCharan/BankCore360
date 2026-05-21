import React from 'react';

export default function StatCard({ icon, label, value, trend, accent = 'var(--c-primary)', accentBg = 'var(--c-info-bg)' }) {
  return (
    <div className="stat-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {icon && (
          <div className="stat-icon-wrap" style={{ background: accentBg, color: accent }}>
            {icon}
          </div>
        )}
      </div>
      <div className="stat-value">{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
      {trend && <div className="stat-trend">{trend}</div>}
    </div>
  );
}
