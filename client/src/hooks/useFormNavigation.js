import { useEffect } from 'react';

/**
 * Hook to enable Enter key navigation through form fields.
 * When a user presses Enter on an input or select, it shifts focus to the next input in the form.
 * If they are on the last input, it lets the browser handle it (usually form submission).
 * 
 * @param {boolean} isActive - Whether the form navigation should be active (e.g. true when a modal is open)
 */
export function useFormNavigation(isActive) {
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        // If the user is typing in a textarea, let Enter create a newline,
        // unless they hold a modifier or we strictly want to prevent it. (Standard behavior is newline).
        if (e.target.tagName === 'TEXTAREA') {
          return; 
        }

        const form = e.target.closest('form');
        if (!form) return;

        // Get all interactive inputs in this form
        const inputs = Array.from(
          form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')
        ).filter(el => el.offsetParent !== null); // Ensure they are visible

        const currentIndex = inputs.indexOf(e.target);

        // If currently focused on an input and it's not the last one
        if (currentIndex > -1 && currentIndex < inputs.length - 1) {
          e.preventDefault(); // Prevent default form submission
          inputs[currentIndex + 1].focus(); // Focus the next field
        }
        // If it's the last field, do nothing, allowing the default Enter form submission to occur
      }
    };

    // Use capturing phase to intercept before React synthetic events
    document.addEventListener('keydown', handleKeyDown, true);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isActive]);
}
