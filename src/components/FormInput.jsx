import React from 'react';

export default function FormInput({
  label, name, type = 'text', value, onChange, onBlur, error,
  required, placeholder, options, rows, min, max, step,
  disabled, readOnly, hint,
}) {
  const cls = `form-input${error ? ' err' : ''}`;
  const selCls = `form-select${error ? ' err' : ''}`;
  const txtCls = `form-textarea${error ? ' err' : ''}`;

  return (
    <div className="form-group" style={{ marginBottom: 'var(--sp-4)' }}>
      {label && (
        <label className="form-label" htmlFor={name}>
          {label}{required && <span className="req">*</span>}
        </label>
      )}
      {type === 'select' ? (
        <select id={name} name={name} value={value} onChange={onChange} onBlur={onBlur} disabled={disabled} className={selCls}>
          {options?.map((opt) => (
            <option key={opt.value ?? opt} value={opt.value ?? opt}>
              {opt.label ?? opt}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={name} name={name} value={value} onChange={onChange} onBlur={onBlur}
          placeholder={placeholder} rows={rows || 3}
          disabled={disabled} readOnly={readOnly}
          className={txtCls}
          style={{ minHeight: 80 }}
        />
      ) : (
        <input
          id={name} name={name} type={type} value={value} onChange={onChange} onBlur={onBlur}
          placeholder={placeholder} required={required}
          disabled={disabled} readOnly={readOnly}
          min={min} max={max} step={step}
          className={cls}
          style={disabled || readOnly ? { background: 'var(--c-surface-2)' } : {}}
        />
      )}
      {error && <span className="form-error">{error}</span>}
      {hint  && <span className="form-hint">{hint}</span>}
    </div>
  );
}
