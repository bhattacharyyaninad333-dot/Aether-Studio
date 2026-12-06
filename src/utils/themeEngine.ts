import {
  AccentIntensity,
  AppearanceMode,
  ResolvedAppearance,
  ThemeSettings,
  ThemeVariantTokens,
} from '@/src/types/theme';
import { DEFAULT_THEME_SETTINGS, getThemeById } from '@/src/data/themes';

export const THEME_STORAGE_KEY = 'aether_studio_theme_v1';

export function loadSavedThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    return {
      themeId: parsed.themeId ?? DEFAULT_THEME_SETTINGS.themeId,
      appearanceMode:
        parsed.appearanceMode ?? DEFAULT_THEME_SETTINGS.appearanceMode,
      accentIntensity:
        parsed.accentIntensity ?? DEFAULT_THEME_SETTINGS.accentIntensity,
    };
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
}

export function getSystemAppearance(): ResolvedAppearance {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'dark';
}

export function resolveAppearance(
  themeId: ThemeSettings['themeId'],
  mode: AppearanceMode
): ResolvedAppearance {
  const def = getThemeById(themeId);
  if (def.isAmoled) return 'dark';
  if (mode === 'system') return getSystemAppearance();
  return mode;
}

export function pickAccentColor(
  variant: ThemeVariantTokens,
  intensity: AccentIntensity
): string {
  if (intensity === 'subtle') return variant.accentSubtle;
  if (intensity === 'vibrant') return variant.accentVibrant;
  return variant.accentBalanced;
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '229, 152, 56';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function applyThemeToDocument(settings: ThemeSettings): ResolvedAppearance {
  const def = getThemeById(settings.themeId);
  const resolved = resolveAppearance(settings.themeId, settings.appearanceMode);
  const tokens = resolved === 'dark' ? def.dark : def.light;
  const accent = pickAccentColor(tokens, settings.accentIntensity);
  const accentRgb = hexToRgb(accent);

  const root = document.documentElement;

  if (resolved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', def.id);
  root.setAttribute('data-appearance', resolved);

  const vars: Record<string, string> = {
    '--th-bg': tokens.bg,
    '--th-bg-secondary': tokens.bgSecondary,
    '--th-surface': tokens.surface,
    '--th-surface-elevated': tokens.surfaceElevated,
    '--th-surface-hover': tokens.surfaceHover,
    '--th-border': tokens.border,
    '--th-border-strong': tokens.borderStrong,
    '--th-text': tokens.text,
    '--th-text-bright': tokens.textBright,
    '--th-text-secondary': tokens.textSecondary,
    '--th-text-muted': tokens.textMuted,
    '--th-accent': accent,
    '--th-accent-rgb': accentRgb,
    '--th-accent-fg': tokens.accentFg,
    '--th-accent-soft': `rgba(${accentRgb}, ${
      resolved === 'dark' ? '0.14' : '0.12'
    })`,
    '--th-accent-border': `rgba(${accentRgb}, ${
      resolved === 'dark' ? '0.52' : '0.45'
    })`,
    '--th-stage-bg': tokens.stageBg,
    '--th-stage-glow-primary': tokens.stageGlowPrimary,
    '--th-stage-glow-rim': tokens.stageGlowRim,
    '--th-stage-spotlight': tokens.stageSpotlight,
    '--th-glass-bg': tokens.glassBg,
    '--th-glass-border': tokens.glassBorder,
    '--th-shadow':
      resolved === 'dark'
        ? def.isAmoled
          ? 'none'
          : '0 10px 30px rgba(0, 0, 0, 0.35)'
        : '0 6px 24px rgba(15, 23, 42, 0.06)',
    '--th-backdrop':
      resolved === 'dark' ? 'rgba(0, 0, 0, 0.72)' : 'rgba(15, 23, 42, 0.36)',
  };

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  return resolved;
}
