export type ThemeId =
  | 'forest-green'
  | 'burgundy'
  | 'beige'
  | 'peach'
  | 'pear'
  | 'ruby-red'
  | 'lavender'
  | 'sunflower'
  | 'rose'
  | 'amoled-black';

export type AppearanceMode = 'light' | 'dark' | 'system';
export type ResolvedAppearance = 'light' | 'dark';
export type AccentIntensity = 'subtle' | 'balanced' | 'vibrant';

export interface ThemeVariantTokens {
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  border: string;
  borderStrong: string;
  text: string;
  textBright: string;
  textSecondary: string;
  textMuted: string;
  accentSubtle: string;
  accentBalanced: string;
  accentVibrant: string;
  accentFg: string;
  stageBg: string;
  stageGlowPrimary: string;
  stageGlowRim: string;
  stageSpotlight: string;
  glassBg: string;
  glassBorder: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  isAmoled?: boolean;
  swatchHex: string;
  light: ThemeVariantTokens;
  dark: ThemeVariantTokens;
}

export interface ThemeSettings {
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  accentIntensity: AccentIntensity;
}
