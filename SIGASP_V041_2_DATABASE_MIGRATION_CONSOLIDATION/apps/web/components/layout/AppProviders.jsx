"use client";

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

const defaultSettings = {
  mode: 'light',
  accent: '#663399',
  density: 'comfortable',
};

const CustomizerContext = createContext(null);

export function AppProviders({ children }) {
  const [settings, setSettings] = useState(defaultSettings);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const saved = window.localStorage.getItem('template-customizer');
      if (saved) {
        setSettings((current) => ({ ...current, ...JSON.parse(saved) }));
      }
    } catch {
      // Ignore invalid persisted settings and keep the server-safe defaults.
    } finally {
      setHasHydrated(true);
      document.documentElement.dataset.appHydrated = 'true';
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated || typeof window === 'undefined') return;
    window.localStorage.setItem('template-customizer', JSON.stringify(settings));
  }, [hasHydrated, settings]);

  const theme = useMemo(() => createTheme({
    palette: {
      primary: { main: settings.accent, dark: settings.accent, light: settings.accent },
      mode: settings.mode,
      secondary: { main: '#6b7280' },
      background: { default: settings.mode === 'dark' ? '#111827' : '#f8f9fb', paper: settings.mode === 'dark' ? '#0f172a' : '#ffffff' },
      text: { primary: settings.mode === 'dark' ? '#f8fafc' : '#1f2937', secondary: settings.mode === 'dark' ? '#cbd5e1' : '#6b7280' },
    },
    shape: { borderRadius: 10 },
    typography: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    },
    spacing: 8,
  }), [settings.accent, settings.mode]);

  return (
    <CustomizerContext.Provider value={{ settings, setSettings }}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </CustomizerContext.Provider>
  );
}

export function useCustomizer() {
  const context = useContext(CustomizerContext);
  if (!context) throw new Error('useCustomizer must be used within AppProviders');
  return context;
}
