import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  FiHome, FiUsers, FiCreditCard, FiGitBranch, FiRepeat,
  FiFileText, FiUserPlus, FiCheckSquare, FiPlusCircle,
  FiList, FiClipboard, FiDollarSign, FiShield, FiInbox, FiTrash2,
} from 'react-icons/fi';

const NAV = {
  ADMIN: [
    { label: 'Dashboard',          path: '/dashboard',              icon: FiHome },
    { label: 'Customers',          path: '/customers',              icon: FiUsers },
    { label: 'KYC Status',         path: '/customers/kyc-status',   icon: FiShield },
    { label: 'Deleted Customers',  path: '/customers/deleted',      icon: FiTrash2 },
    { label: 'Accounts',           path: '/accounts',               icon: FiCreditCard },
    { label: 'Account Requests',   path: '/account-requests',       icon: FiInbox },
    { label: 'Branches',           path: '/branches',               icon: FiGitBranch },
    { label: 'Transactions',       path: '/transactions',           icon: FiRepeat },
    { label: 'Loans',              path: '/admin/loans',            icon: FiFileText },
    { label: 'Register Staff',     path: '/admin/register-user',    icon: FiUserPlus },
  ],
  BRANCH_MANAGER: [
    { label: 'Dashboard',       path: '/dashboard',              icon: FiHome },
    { label: 'Customers',       path: '/customers',              icon: FiUsers },
    { label: 'Accounts',        path: '/accounts',               icon: FiCreditCard },
    { label: 'Account Requests',path: '/account-requests',       icon: FiInbox },
    { label: 'Transactions',    path: '/transactions',           icon: FiRepeat },
    { label: 'Loans',           path: '/admin/loans',            icon: FiFileText },
  ],
  CSR: [
    { label: 'Dashboard',       path: '/dashboard',              icon: FiHome },
    { label: 'Customers',       path: '/customers',              icon: FiUsers },
    { label: 'Accounts',        path: '/accounts',               icon: FiCreditCard },
    { label: 'Account Requests',path: '/account-requests',       icon: FiInbox },
    { label: 'Transactions',    path: '/transactions',           icon: FiRepeat },
    { label: 'Loans',           path: '/admin/loans',            icon: FiFileText },
  ],
  LOAN_MANAGER: [
    { label: 'Dashboard',       path: '/dashboard',              icon: FiHome },
    { label: 'Review Queue',    path: '/officer/loans/review-queue', icon: FiClipboard },
    { label: 'All Loans',       path: '/admin/loans',            icon: FiFileText },
  ],
  COMPLIANCE_OFFICER: [
    { label: 'Dashboard',       path: '/dashboard',              icon: FiHome },
    { label: 'KYC Status',      path: '/customers/kyc-status',   icon: FiShield },
    { label: 'Customers',       path: '/customers',              icon: FiUsers },
    { label: 'All Loans',       path: '/admin/loans',            icon: FiFileText },
  ],
  CUSTOMER: [
    { label: 'Dashboard',           path: '/dashboard',          icon: FiHome },
    { label: 'My Accounts',         path: '/accounts/me',        icon: FiCreditCard },
    { label: 'My Transactions',     path: '/transactions/me',    icon: FiList },
    { label: 'New Transaction',     path: '/transactions/new',   icon: FiPlusCircle },
    { label: 'Account Requests',    path: '/account-requests/my',icon: FiInbox },
    { label: 'Apply for Loan',      path: '/loans/apply',        icon: FiDollarSign },
    { label: 'My Loans',            path: '/loans/my',           icon: FiFileText },
  ],
};

export default function Sidebar({ user, isOpen, onClose }) {
  const items = NAV[user?.role] || [];

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 98 }}
        />
      )}
      <aside style={{
        width: 'var(--sidebar-w)',
        background: 'var(--c-surface)',
        borderRight: '1px solid var(--c-border)',
        position: 'fixed',
        top: 'var(--navbar-h)',
        bottom: 0,
        left: 0,
        zIndex: 99,
        overflowY: 'auto',
        boxShadow: '1px 0 4px rgba(0,0,0,.04)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform .25s ease',
      }} className="sidebar-aside">
        <nav style={{ padding: 'var(--sp-3) 0', flex: 1 }}>
          {items.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={onClose}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--sp-3)',
                padding: '10px var(--sp-5)',
                color: isActive ? 'var(--c-primary)' : 'var(--c-text-3)',
                textDecoration: 'none',
                fontSize: 'var(--text-base)',
                fontWeight: isActive ? 600 : 400,
                borderLeft: `3px solid ${isActive ? 'var(--c-primary)' : 'transparent'}`,
                background: isActive ? 'var(--c-info-bg)' : 'transparent',
                transition: 'all .12s',
              })}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: 'var(--sp-4)', borderTop: '1px solid var(--c-border)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', textAlign: 'center' }}>
            BankCore360 · v2.0
          </div>
        </div>
      </aside>

      <style>{`
        @media (max-width: 768px) {
          .sidebar-aside { transform: ${isOpen ? 'translateX(0)' : 'translateX(-100%)'}; }
        }
      `}</style>
    </>
  );
}
