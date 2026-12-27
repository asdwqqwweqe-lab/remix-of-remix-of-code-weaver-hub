import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSettingsStore } from '@/store/settingsStore';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** Old key kept by an earlier version of the app; migrated once, then dropped. */
const LEGACY_THEME_KEY = 'blogTheme';

function migrateLegacyTheme(): Theme {
  const stored = useSettingsStore.getState().settings.theme as Theme | undefined;
  try {
    const legacy = localStorage.getItem(LEGACY_THEME_KEY) as Theme | null;
    if (legacy && legacy !== stored) {
      // The single source of truth is now settings.theme; carry the old choice over.
      useSettingsStore.getState().setTheme(legacy);
      localStorage.removeItem(LEGACY_THEME_KEY);
      return legacy;
    }
    if (legacy) localStorage.removeItem(LEGACY_THEME_KEY);
  } catch {
    /* storage unavailable — keep whatever settings holds */
  }
  return stored ?? 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const storeTheme = useSettingsStore((s) => s.settings.theme) as Theme | undefined;
  const setStoreTheme = useSettingsStore((s) => s.setTheme);
  const [migrated, setMigrated] = useState(false);

  useEffect(() => {
    migrateLegacyTheme();
    setMigrated(true);
  }, []);

  const theme: Theme = migrated ? (storeTheme ?? 'system') : (storeTheme ?? 'system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const root = window.document.documentElement;

    const updateTheme = () => {
      const effectiveTheme: 'light' | 'dark' =
        theme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : theme;

      root.classList.remove('light', 'dark');
      root.classList.add(effectiveTheme);
      setResolvedTheme(effectiveTheme);
    };

    updateTheme();

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', updateTheme);
      return () => mediaQuery.removeEventListener('change', updateTheme);
    }
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    setStoreTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
