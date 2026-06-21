import { useState, useRef, useEffect } from 'react';

export default function PageActions({ onClearAll, moreActions = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div style={{ display: 'flex', gap: '8px', position: 'relative', alignItems: 'center' }} ref={dropdownRef}>
      {moreActions.length > 0 && (
        <div style={{ position: 'relative' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setIsOpen(!isOpen)}>
            ⋮ More Actions
          </button>
          {isOpen && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, marginTop: '4px',
              background: 'var(--bg-card)', border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)',
              minWidth: '180px', zIndex: 100, overflow: 'hidden'
            }}>
              {moreActions.map((action, i) => (
                <button
                  key={i}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '10px 16px',
                    fontSize: '13px', color: action.danger ? 'var(--accent-danger)' : 'var(--text-primary)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    borderBottom: i < moreActions.length - 1 ? '1px solid var(--border-color)' : 'none'
                  }}
                  onClick={() => {
                    action.onClick();
                    setIsOpen(false);
                  }}
                  onMouseEnter={e => e.target.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.target.style.background = 'none'}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {onClearAll && (
        <>
          <button className="btn btn-danger btn-sm" onClick={() => setShowConfirm(true)}>
            🗑️ Clear All
          </button>

          {showConfirm && (
            <div className="modal-overlay" onClick={() => setShowConfirm(false)}>
              <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
                <div className="modal-header">
                  <h2 style={{ color: 'var(--accent-danger)' }}>Clear All Data?</h2>
                  <button className="btn-icon" onClick={() => setShowConfirm(false)}>✕</button>
                </div>
                <div className="modal-body">
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    Are you sure you want to delete all data on this page? This action cannot be undone. Other pages will not be affected.
                  </p>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" onClick={() => setShowConfirm(false)}>Cancel</button>
                  <button className="btn btn-danger" onClick={() => {
                    onClearAll();
                    setShowConfirm(false);
                  }}>Yes, Clear All</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
