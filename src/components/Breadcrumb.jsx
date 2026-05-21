import React from 'react';
import { Link } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi'; // for '>' in breadcrumb.

export default function Breadcrumb({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav className="breadcrumb">
      {items.map((item, i) => (
        <React.Fragment key={i}>
        
          {i > 0 && <FiChevronRight size={12} style={{ color: 'var(--c-text-muted)', flexShrink: 0 }} />}
          {i < items.length - 1 && item.path ? (
            <span className="breadcrumb-item"><Link to={item.path}>{item.label}</Link></span>
          ) : (
            <span className="breadcrumb-item breadcrumb-current">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
