import { useTheme } from '../hooks/useTheme';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <button 
      className="btn-icon" 
      onClick={toggleTheme}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      style={{ fontSize: '18px' }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
