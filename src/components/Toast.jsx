import React, { createContext, useContext, useState, useCallback } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiAlertTriangle, FiX } from 'react-icons/fi';

const ToastContext = createContext(null);
let _id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((message, type = 'info') => {
    const id = ++_id;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);

  const remove = useCallback((id) => setToasts((p) => p.filter((t) => t.id !== id)), []);

  const toast = {
    success: (m) => add(m, 'success'),
    error:   (m) => add(m, 'error'),
    info:    (m) => add(m, 'info'),
    warning: (m) => add(m, 'warning'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => <ToastItem key={t.id} t={t} onRemove={remove} />)}
      </div>
    </ToastContext.Provider>
  );
}

const ICONS = {
  success: <FiCheckCircle />,
  error:   <FiAlertCircle />,
  info:    <FiInfo />,
  warning: <FiAlertTriangle />,
};

function ToastItem({ t, onRemove }) {
  return (
    <div className={`toast toast-${t.type}`}>
      <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{ICONS[t.type]}</span>
      <span style={{ flex: 1, fontSize: 'var(--text-base)', fontWeight: 500 }}>{t.message}</span>
      <button onClick={() => onRemove(t.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: .6, display: 'flex', alignItems: 'center' }}>
        <FiX />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
}
