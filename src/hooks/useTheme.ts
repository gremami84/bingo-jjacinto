/** Hook para gestión del tema: Sala de Bingo (oscuro) por defecto, claro opcional. */
import { useEffect, useState, useCallback } from 'react';

type Theme = 'light' | 'dark';

const THEME_KEY = 'bingo-jacinto-theme';
const DARK_CLASS = 'dark';
const TEMA_POR_DEFECTO: Theme = 'dark';

function leerTemaGuardado(): Theme | null {
  if (typeof window === 'undefined') return null;
  try {
    const guardado = localStorage.getItem(THEME_KEY);
    return guardado === 'light' || guardado === 'dark' ? guardado : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  // El tema oscuro es el default de la plataforma; el claro es una preferencia.
  const [theme, setTheme] = useState<Theme>(() => leerTemaGuardado() ?? TEMA_POR_DEFECTO);

  const [resolvedTheme, setResolvedTheme] = useState<Theme>(theme);

  // Aplicar tema al documento
  const applyTheme = useCallback((newTheme: Theme) => {
    const root = document.documentElement;
    if (newTheme === 'dark') {
      root.classList.add(DARK_CLASS);
    } else {
      root.classList.remove(DARK_CLASS);
    }
    root.style.colorScheme = newTheme;
    setResolvedTheme(newTheme);
  }, []);

  // Efecto para aplicar tema al montar y cuando cambia
  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // localStorage puede fallar en modo privado; el tema igual se aplica.
    }
  }, [theme, applyTheme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setLight = useCallback(() => setTheme('light'), []);
  const setDark = useCallback(() => setTheme('dark'), []);

  return {
    theme,
    resolvedTheme,
    isDark: resolvedTheme === 'dark',
    toggleTheme,
    setLight,
    setDark,
  };
}
