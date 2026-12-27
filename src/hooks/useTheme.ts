import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

export type PaletteId = 'sage' | 'terracotta' | 'indigo' | 'ocean' | 'plum' | 'mono';

export interface PaletteOption {
  id: PaletteId;
  name: string;
  vibe: string;
  swatches: [string, string, string]; // [light surface, primary accent, dark surface]
}

export const PALETTES: PaletteOption[] = [
  {
    id: 'sage',
    name: 'Salvia cálida',
    vibe: 'Orgánica, papel piedra y verde salvia',
    swatches: ['#f7f5f0', '#2f6f55', '#1f1d1a'],
  },
  {
    id: 'terracotta',
    name: 'Terracota y Lino',
    vibe: 'Acogedora, crema cálido y arcilla',
    swatches: ['#faf5ef', '#b24f31', '#221b17'],
  },
  {
    id: 'indigo',
    name: 'Índigo nórdico',
    vibe: 'Limpia y técnica, estilo Linear/Notion',
    swatches: ['#f6f7fb', '#4f46e5', '#191c26'],
  },
  {
    id: 'ocean',
    name: 'Océano y Arena',
    vibe: 'Fresca, luminosa y azul cerceta',
    swatches: ['#f5f7f6', '#0f766e', '#162226'],
  },
  {
    id: 'plum',
    name: 'Ciruela editorial',
    vibe: 'Creativa, marfil suave y borgoña',
    swatches: ['#faf6f8', '#863b69', '#211a20'],
  },
  {
    id: 'mono',
    name: 'Monocromo tinta',
    vibe: 'Ultra minimalista, alto contraste',
    swatches: ['#f8f8f8', '#27272a', '#1a1a1c'],
  },
];

const VALID_PALETTES = new Set<string>(PALETTES.map((p) => p.id));

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('planner-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialPalette(): PaletteId {
  if (typeof window === 'undefined') return 'sage';
  try {
    const saved = localStorage.getItem('planner-palette');
    if (saved && VALID_PALETTES.has(saved)) return saved as PaletteId;
  } catch {
    // ignore
  }
  return 'sage';
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [palette, setPalette] = useState<PaletteId>(getInitialPalette);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('planner-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (palette === 'sage') {
      delete root.dataset.palette;
    } else {
      root.dataset.palette = palette;
    }
    try {
      localStorage.setItem('planner-palette', palette);
    } catch {
      // ignore
    }
  }, [palette]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, setTheme, toggleTheme, palette, setPalette };
}
