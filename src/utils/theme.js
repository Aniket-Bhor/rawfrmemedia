import { hexToRgb } from './dom.js';

export const PRESET_THEMES = [
  {
    id: 'original-gold',
    name: 'Original Gold',
    gold: '#FDB913',
    black: '#0D0B09',
    cream: '#F5F0E8',
    white: '#FFFFFF',
    muted: '#5A554E',
  },
  {
    id: 'crimson-red',
    name: 'Crimson Red',
    gold: '#E63946',
    black: '#0D0A0A',
    cream: '#F7EFEF',
    white: '#FFFFFF',
    muted: '#5E5252',
  },
  {
    id: 'electric-blue',
    name: 'Electric Blue',
    gold: '#2F80ED',
    black: '#080B12',
    cream: '#EEF2F8',
    white: '#FFFFFF',
    muted: '#4F5868',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    gold: '#10B981',
    black: '#07100C',
    cream: '#EDF5F0',
    white: '#FFFFFF',
    muted: '#4C5A52',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    gold: '#8B5CF6',
    black: '#0C0914',
    cream: '#F1EEF8',
    white: '#FFFFFF',
    muted: '#5A5468',
  },
  {
    id: 'sunset-orange',
    name: 'Sunset Orange',
    gold: '#FF6B2C',
    black: '#0F0905',
    cream: '#F8EFE8',
    white: '#FFFFFF',
    muted: '#5E544C',
  },
  {
    id: 'rose-pink',
    name: 'Rose Pink',
    gold: '#EC4899',
    black: '#100810',
    cream: '#F8EEF3',
    white: '#FFFFFF',
    muted: '#5E5258',
  },
  {
    id: 'aqua-teal',
    name: 'Aqua Teal',
    gold: '#14B8A6',
    black: '#060F10',
    cream: '#ECF5F5',
    white: '#FFFFFF',
    muted: '#4C5C5C',
  },
];

export function getOnAccentColor(hex) {
  const rgbStr = hexToRgb(hex, '253, 185, 19');
  const [r, g, b] = rgbStr.split(',').map((n) => Number(n.trim()) / 255);
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return luminance > 0.36 ? '#0D0B09' : '#FFFFFF';
}

export function applyThemeToDocument(theme = {}, persistCache = true) {
  const root = document.documentElement;
  const gold = theme.gold || '#FDB913';
  const black = theme.black || '#0D0B09';
  const cream = theme.cream || '#F5F0E8';
  const white = theme.white || '#FFFFFF';
  const muted = theme.muted || '#5A554E';

  root.style.setProperty('--color-gold', gold);
  root.style.setProperty('--color-gold-rgb', hexToRgb(gold, '253, 185, 19'));
  root.style.setProperty('--color-on-gold', getOnAccentColor(gold));
  root.style.setProperty('--color-black', black);
  root.style.setProperty('--color-cream', cream);
  root.style.setProperty('--color-white', white);
  root.style.setProperty('--color-white-rgb', hexToRgb(white, '255, 255, 255'));
  root.style.setProperty('--color-muted', muted);

  if (theme.headingFont) {
    root.style.setProperty('--font-heading', `"${theme.headingFont}", system-ui, -apple-system, sans-serif`);
  }
  if (theme.bodyFont) {
    root.style.setProperty('--font-body', `"${theme.bodyFont}", system-ui, -apple-system, sans-serif`);
  }

  if (persistCache) {
    try {
      localStorage.setItem(
        'rawfrmemedia_theme_cache',
        JSON.stringify({ gold, black, cream, white, muted, headingFont: theme.headingFont || 'Inter', bodyFont: theme.bodyFont || 'Inter' })
      );
    } catch {
      // ignore storage errors
    }
  }
}
