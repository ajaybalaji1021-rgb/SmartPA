import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocalStorage } from '../hooks/useLocalStorage';

/**
 * CustomSelect - A select dropdown with inline option management (add/remove).
 * Uses a portal to render the dropdown so it is never clipped by modal overflow.
 */
export default function CustomSelect({
  storageKey,
  defaults,
  value,
  onChange,
  className = 'form-select',
  style,
  excludeFromSelect = [],
  includeAll = false,
}) {
  const [options, setOptions] = useLocalStorage(storageKey, defaults);
  const [showManager, setShowManager] = useState(false);
  const [newOption, setNewOption] = useState('');
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 280 });
  const managerRef = useRef(null);
  const btnRef = useRef(null);
  const containerRef = useRef(null);

  // Calculate dropdown position when opening
  useEffect(() => {
    if (!showManager || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dropdownWidth = 280;
    let left = rect.right - dropdownWidth;
    // Keep within viewport
    if (left < 8) left = 8;
    if (left + dropdownWidth > window.innerWidth - 8) left = window.innerWidth - dropdownWidth - 8;
    setDropdownPos({
      top: rect.bottom + 6,
      left,
      width: dropdownWidth,
    });
  }, [showManager]);

  // Close manager on outside click
  useEffect(() => {
    if (!showManager) return;
    const handleClick = (e) => {
      if (
        managerRef.current && !managerRef.current.contains(e.target) &&
        btnRef.current && !btnRef.current.contains(e.target)
      ) {
        setShowManager(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showManager]);

  // Close dropdown on scroll (prevent stale position)
  useEffect(() => {
    if (!showManager) return;
    const handleScroll = () => setShowManager(false);
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [showManager]);

  const displayOptions = options.filter(o => !excludeFromSelect.includes(o));

  const addOption = () => {
    const trimmed = newOption.trim();
    if (trimmed && !options.includes(trimmed)) {
      setOptions(prev => [...prev, trimmed]);
      setNewOption('');
    }
  };

  const removeOption = (opt) => {
    setOptions(prev => prev.filter(o => o !== opt));
    if (value === opt) {
      const remaining = options.filter(o => o !== opt && !excludeFromSelect.includes(o));
      if (remaining.length > 0 && onChange) {
        onChange({ target: { value: remaining[0] } });
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addOption();
    }
  };

  const dropdown = showManager ? createPortal(
    <div
      ref={managerRef}
      style={{
        position: 'fixed',
        top: dropdownPos.top,
        left: dropdownPos.left,
        width: dropdownPos.width,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        maxHeight: '320px',
        zIndex: 9999,
        overflow: 'hidden',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      {/* Header */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid var(--border-color)',
        fontSize: '13px',
        fontWeight: 600,
        color: 'var(--text-secondary)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span>Manage Options</span>
        <button
          type="button"
          onClick={() => setShowManager(false)}
          style={{
            background: 'none', border: 'none', color: 'var(--text-muted)',
            cursor: 'pointer', fontSize: '14px', padding: '2px',
          }}
        >✕</button>
      </div>

      {/* Add New */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        gap: '6px',
      }}>
        <input
          type="text"
          className="form-input"
          placeholder="New option..."
          value={newOption}
          onChange={e => setNewOption(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{ flex: 1, padding: '6px 10px', fontSize: '13px' }}
        />
        <button
          type="button"
          onClick={addOption}
          disabled={!newOption.trim()}
          style={{
            background: 'var(--accent-primary)',
            color: 'white',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 12px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: newOption.trim() ? 'pointer' : 'not-allowed',
            opacity: newOption.trim() ? 1 : 0.5,
            whiteSpace: 'nowrap',
          }}
        >+ Add</button>
      </div>

      {/* Options List */}
      <div style={{
        maxHeight: '200px',
        overflowY: 'auto',
        padding: '6px',
      }}>
        {options.map(opt => (
          <div
            key={opt}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              color: 'var(--text-primary)',
              background: value === opt ? 'rgba(0,163,255,0.1)' : 'transparent',
              transition: 'background 0.15s',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{opt}</span>
            <button
              type="button"
              onClick={() => removeOption(opt)}
              title={`Remove "${opt}"`}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-danger)',
                cursor: 'pointer',
                fontSize: '13px',
                padding: '2px 4px',
                flexShrink: 0,
                opacity: 0.6,
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={e => e.target.style.opacity = '1'}
              onMouseLeave={e => e.target.style.opacity = '0.6'}
            >✕</button>
          </div>
        ))}
        {options.length === 0 && (
          <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No options. Add one above.
          </div>
        )}
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'flex', gap: '6px', alignItems: 'center' }}>
      <select className={className} value={value} onChange={onChange} style={{ ...style, flex: 1 }}>
        {includeAll && <option value="All">All</option>}
        {displayOptions.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setShowManager(!showManager)}
        title="Manage options"
        style={{
          background: showManager ? 'var(--accent-primary)' : 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-sm)',
          color: showManager ? 'white' : 'var(--text-secondary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32,
          height: 32,
          fontSize: '14px',
          flexShrink: 0,
          transition: 'all 0.2s',
        }}
      >
        ⚙️
      </button>
      {dropdown}
    </div>
  );
}

/**
 * Hook to use the same custom options stored in localStorage.
 */
export function useCustomOptions(storageKey, defaults) {
  const [options] = useLocalStorage(storageKey, defaults);
  return options;
}
