import { useState, useEffect } from 'react';

export function useLocalStorage(key, defaultValue, oldKey = null) {
  const [value, setValue] = useState(() => {
    try {
      let stored = localStorage.getItem(key);
      if (!stored && oldKey) {
        const oldStored = localStorage.getItem(oldKey);
        if (oldStored) {
          localStorage.setItem(key, oldStored);
          stored = oldStored;
        }
      }
      return stored ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }, [key, value]);

  return [value, setValue];
}
