import { useEffect, useState, useCallback } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

// Get initial dark mode based on system preference
function getInitialIsDark(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useTheme() {
  // Read theme from settingsStore
  const appTheme = useSettingsStore((state) => state.appTheme);
  const [isDark, setIsDark] = useState(getInitialIsDark);

  // Apply theme to document
  const applyTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Apply theme when appTheme changes
  useEffect(() => {
    if (appTheme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(mediaQuery.matches);
    } else {
      applyTheme(appTheme === 'dark');
    }
  }, [appTheme, applyTheme]);

  // Handle system theme changes
  useEffect(() => {
    if (appTheme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      applyTheme(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [appTheme, applyTheme]);

  return {
    theme: appTheme,
    isDark,
  };
}
