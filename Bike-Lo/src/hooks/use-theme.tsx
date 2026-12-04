import { createContext, useContext, useEffect } from 'react';
import type { ReactNode } from 'react';

// Brand is light-only (docs/brand/brand.md). Hook kept so existing callers still compile.
type Theme = 'light';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'dark' | 'light';
}

const value: ThemeContextType = { theme: 'light', resolvedTheme: 'light' };
const ThemeContext = createContext<ThemeContextType>(value);

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('theme');
  }, []);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
