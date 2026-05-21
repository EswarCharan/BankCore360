import React from 'react';
import { FiCheck } from 'react-icons/fi';

export default function StepForm({ steps = [], currentStep = 0, children }) {
  return (
    <div>
      <div className="step-bar">
        {steps.map((s, i) => (
          <React.Fragment key={i}>
            <div className="step-item">
              <div className={`step-circle ${i < currentStep ? 'done' : i === currentStep ? 'active' : ''}`}>
                {i < currentStep ? <FiCheck size={14} /> : i + 1}
              </div>
              <div className={`step-label ${i === currentStep ? 'active' : ''}`}>{s.label}</div>
            </div>
            {i < steps.length - 1 && (
              <div className={`step-connector ${i < currentStep ? 'done' : ''}`} />
            )}
          </React.Fragment>
        ))}
      </div>
      {children}
    </div>
  );
}
