import { createContext, useContext, useEffect, useCallback } from 'react';
import { useUserStorage } from './useUserStorage';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useUserStorage('smartpa_theme', 'dark');
  const [wallpaper, setWallpaperState] = useUserStorage('smartpa_wallpaper', 'default');
  const [customWallpaperBase64, setCustomWallpaperBase64] = useUserStorage('smartpa_custom_wallpaper', null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Apply wallpaper class or custom background to body
  useEffect(() => {
    // Clear old classes and styles
    document.body.className = '';
    document.body.style.backgroundImage = '';
    document.body.style.backgroundSize = '';
    document.body.style.backgroundAttachment = '';
    document.body.style.backgroundPosition = '';

    if (wallpaper === 'custom' && customWallpaperBase64) {
      document.body.style.backgroundImage = `url(${customWallpaperBase64})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.style.backgroundPosition = 'center';
    } else if (wallpaper !== 'default') {
      document.body.classList.add(`wallpaper-${wallpaper}`);
    }
  }, [wallpaper, customWallpaperBase64]);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => prev === 'dark' ? 'light' : 'dark');
  }, [setThemeState]);

  const setTheme = useCallback((t) => {
    setThemeState(t);
  }, [setThemeState]);

  const setWallpaper = useCallback((w) => {
    setWallpaperState(w);
  }, [setWallpaperState]);

  const uploadCustomWallpaper = useCallback((base64String) => {
    setCustomWallpaperBase64(base64String);
    setWallpaperState('custom');
  }, [setCustomWallpaperBase64, setWallpaperState]);

  return (
    <ThemeContext.Provider value={{ theme, wallpaper, toggleTheme, setTheme, setWallpaper, customWallpaperBase64, uploadCustomWallpaper }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
