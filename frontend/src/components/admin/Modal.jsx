import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="adm-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className={`adm-modal ${size === 'lg' ? 'adm-modal-lg' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="adm-modal-header">
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>{title}</h3>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
