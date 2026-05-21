import React from 'react';
import { FiLogOut, FiMenu, FiMoon, FiSun } from 'react-icons/fi';
import { ROLE_LABELS } from '../utils/roles';
import { fmt } from '../utils/format';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

const ROLE_COLORS = {
  ADMIN:              '#f0fdf4',
  BRANCH_MANAGER:     '#eff6ff',
  CSR:                '#faf5ff',
  LOAN_MANAGER:       '#fff7ed',
  COMPLIANCE_OFFICER: '#fef3c7',
  CUSTOMER:           '#f0f9ff',
};

export default function Navbar({ user, onLogout, onMenuToggle }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: 'var(--navbar-h)', zIndex: 100,
      background: 'var(--c-nav-bg)',
      borderBottom: '1px solid var(--c-nav-border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 var(--sp-5)',
      boxShadow: '0 1px 4px rgba(0,0,0,.25)',
      transition: 'background .2s, border-color .2s',
    }}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
        <button onClick={onMenuToggle} style={{ border: 'none', background: 'none', color: 'var(--c-nav-fg-muted)', fontSize: 20, cursor: 'pointer', display: 'none', padding: 4 }} className="mobile-burger">
          <FiMenu />
        </button>
        <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-.3px', color: 'var(--c-nav-fg)', userSelect: 'none' }}>
          BankCore<span style={{ color: '#60a5fa', fontWeight: 300 }}>360</span>
        </span>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)' }}>
        <NotificationBell userId={user?.role === 'CUSTOMER' ? user?.id : null} />

        <button
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="theme-toggle"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 38, height: 38,
            border: '1px solid var(--c-nav-border-2)', borderRadius: '9999px',
            background: isDark ? 'rgba(251,191,36,.10)' : 'transparent',
            color: isDark ? '#fcd34d' : 'var(--c-nav-fg-soft)',
            cursor: 'pointer',
            transition: 'background .2s ease, border-color .2s ease, color .2s ease, box-shadow .2s ease, transform .2s ease',
            boxShadow: isDark ? '0 0 12px rgba(251,191,36,.20)' : 'none',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = isDark ? 'rgba(251,191,36,.16)' : 'var(--c-nav-hover)';
            e.currentTarget.style.color = isDark ? '#fde68a' : 'var(--c-nav-fg)';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = isDark ? 'rgba(251,191,36,.10)' : 'transparent';
            e.currentTarget.style.color = isDark ? '#fcd34d' : 'var(--c-nav-fg-soft)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <span
            key={isDark ? 'sun' : 'moon'}
            style={{ display: 'flex', animation: 'themeIconIn .35s cubic-bezier(.34,1.56,.64,1)' }}
          >
            {isDark ? <FiSun size={17} /> : <FiMoon size={17} />}
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <div
            className="avatar avatar-sm"
            style={{ background: ROLE_COLORS[user?.role] || '#e3eaef', color: 'var(--c-primary)', fontWeight: 700 }}
          >
            {fmt.initials(user?.name || user?.email)}
          </div>
          <div style={{ lineHeight: 1.3 }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--c-nav-fg)' }}>
              {user?.name || user?.email}
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-nav-fg-muted)' }}>
              {ROLE_LABELS[user?.role] || user?.role}
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            border: '1px solid var(--c-nav-border-2)', borderRadius: 'var(--r-md)',
            padding: '6px 12px', background: 'transparent', color: 'var(--c-nav-fg-soft)',
            cursor: 'pointer', fontSize: 'var(--text-sm)', fontWeight: 500,
            transition: 'background .15s, border-color .15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--c-nav-hover)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <FiLogOut size={14} /> Sign Out
        </button>
      </div>

      <style>{`
        @media (max-width: 768px) { .mobile-burger { display: flex !important; } }
        @keyframes themeIconIn {
          0%   { opacity: 0; transform: rotate(-90deg) scale(.5); }
          100% { opacity: 1; transform: rotate(0) scale(1); }
        }
      `}</style>
    </nav>
  );
}
