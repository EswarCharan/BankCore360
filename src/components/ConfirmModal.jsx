import React from 'react';
import { FiAlertTriangle } from 'react-icons/fi';// warning symbol
import Modal from './Modal';


// A confirmation modal is a type of dialog used to pause and confirm user intent 
// before proceeding with an action. This pattern is especially helpful when the 
// system is about to act on commands that could lead to data loss or irreversible
//  consequences. A well-designed confirmation dialog asks a clear question, 
//  shows impact, and offers specific button choices such as “Delete file” or “Cancel”
export default function ConfirmModal({
  isOpen, onClose, onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,  // Indicates async operation is in progress
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose} disabled={loading}>Cancel</button>
          <button
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <span className="spinner spinner-sm" style={{ width: 14, height: 14, borderWidth: 2 }} />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', gap: 'var(--sp-4)', alignItems: 'flex-start' }}>
        {danger && (
          <div style={{ background: 'var(--c-error-bg)', borderRadius: 'var(--r-md)', padding: 10, flexShrink: 0 }}>
            <FiAlertTriangle size={20} color="var(--c-error)" />
          </div>
        )}
        <p style={{ color: 'var(--c-text-2)', lineHeight: 1.6 }}>{message}</p>
      </div>
    </Modal>
  );
}
