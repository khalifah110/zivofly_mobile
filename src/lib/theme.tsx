// Website ThemeContext, for phones: light or high-contrast dark, saved like the website.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { Uniwind } from 'uniwind';

type Theme = 'light' | 'dark';
type ThemeCtx = { theme: Theme; isDark: boolean; setTheme: (t: Theme) => void; toggleTheme: () => void };
const Ctx = createContext<ThemeCtx | undefined>(undefined);
const KEY = 'zivofly_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
  });
  useEffect(() => {
    Uniwind.setTheme(theme);
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return (
    <Ctx.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme: setThemeState,
        toggleTheme: () => setThemeState((p) => (p === 'dark' ? 'light' : 'dark')),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useTheme() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTheme must be used within ThemeProvider');
  return c;
}
