import React from 'react';
import { fmt } from '../utils/format';
import { ROLE_LABELS } from '../utils/roles';
import { FiCheckCircle, FiClock, FiFileText, FiPaperclip, FiDollarSign, FiSlash } from 'react-icons/fi';

const ICONS = {
  APPLIED:    <FiFileText />,
  SUBMITTED:  <FiFileText />,
  ATTACHED:   <FiPaperclip />,
  VERIFIED:   <FiCheckCircle />,
  APPROVED:   <FiCheckCircle />,
  REJECTED:   <FiSlash />,
  DISBURSED:  <FiDollarSign />,
  default:    <FiClock />,
};

const DOT_VARIANT = {
  APPROVED:  'done',
  DISBURSED: 'done',
  VERIFIED:  'done',
  REJECTED:  'pending',
};

export default function Timeline({ events = [] }) {
  if (!events.length) {
    return <p style={{ color: 'var(--c-text-3)', fontSize: 'var(--text-base)' }}>No audit events recorded.</p>;
  }

  return (
    <div className="timeline">
      {events.map((ev, i) => {
        const action = (ev.action || '').toUpperCase().replace(/\s+/g, '_');
        const variant = DOT_VARIANT[action] || '';
        return (
          <div key={i} className="timeline-item">
            <div className={`timeline-dot ${variant}`}>
              {ICONS[action] || ICONS.default}
            </div>
            <div className="card" style={{ padding: 'var(--sp-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--c-text)', marginBottom: 4 }}>
                    {ev.action}
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--c-text-2)' }}>
                    <strong>{ev.actor}</strong>
                    {ev.role && (
                      <span className="badge badge-info" style={{ marginLeft: 8 }}>
                        {ROLE_LABELS[ev.role] || ev.role}
                      </span>
                    )}
                  </div>
                  {ev.remarks && (
                    <div style={{ marginTop: 8, fontSize: 'var(--text-sm)', color: 'var(--c-text-3)', fontStyle: 'italic' }}>
                      "{ev.remarks}"
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', whiteSpace: 'nowrap' }}>
                  {fmt.datetime(ev.timestamp || ev.date)}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
