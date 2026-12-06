import { Check, Monitor, Moon, RotateCcw, Sliders, Sparkles, Sun } from 'lucide-react';
import { DEFAULT_THEME_SETTINGS, THEMES, getThemeById } from '@/src/data/themes';
import {
  AccentIntensity,
  AppearanceMode,
  ResolvedAppearance,
  ThemeDefinition,
  ThemeSettings,
} from '@/src/types/theme';
import { pickAccentColor } from '@/src/utils/themeEngine';

interface SettingsViewProps {
  themeSettings: ThemeSettings;
  resolvedAppearance: ResolvedAppearance;
  onChangeTheme: (updater: (prev: ThemeSettings) => ThemeSettings) => void;
  onResetDsp: () => void;
  onOpenFxOutput: () => void;
}

const APPEARANCE_OPTIONS: Array<{
  id: AppearanceMode;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'light', label: 'Light (Day)', icon: Sun },
  { id: 'dark', label: 'Dark (Night)', icon: Moon },
  { id: 'system', label: 'System Default', icon: Monitor },
];

const INTENSITY_OPTIONS: Array<{
  id: AccentIntensity;
  label: string;
  hint: string;
}> = [
  { id: 'subtle', label: 'Subtle', hint: 'Restrained studio tone' },
  { id: 'balanced', label: 'Balanced', hint: 'Calibrated contrast' },
  { id: 'vibrant', label: 'Vibrant', hint: 'High-chroma highlight' },
];

function MiniThemePreview({
  theme,
  intensity,
  resolvedAppearance,
}: {
  theme: ThemeDefinition;
  intensity: AccentIntensity;
  resolvedAppearance: ResolvedAppearance;
}) {
  if (theme.isAmoled) {
    const t = theme.dark;
    const accent = pickAccentColor(t, intensity);
    return (
      <div
        className="h-24 rounded-lg overflow-hidden border flex relative"
        style={{
          backgroundColor: '#000000',
          borderColor: 'rgba(255,255,255,0.16)',
        }}
      >
        <div
          className="w-8 h-full border-r p-1.5 flex flex-col gap-1.5"
          style={{
            backgroundColor: '#000000',
            borderColor: 'rgba(255,255,255,0.10)',
          }}
        >
          <div className="w-3 h-1 rounded-full" style={{ backgroundColor: accent }} />
          <div className="w-4 h-1 rounded-full bg-white/25" />
          <div className="w-3.5 h-1 rounded-full bg-white/15" />
        </div>
        <div className="flex-1 p-2 flex flex-col justify-between">
          <div
            className="rounded-md p-2 border flex items-center justify-between"
            style={{
              backgroundColor: t.surface,
              borderColor: 'rgba(255,255,255,0.10)',
            }}
          >
            <div className="space-y-1">
              <div className="w-16 h-1.5 rounded-full" style={{ backgroundColor: t.textBright }} />
              <div className="w-10 h-1 rounded-full" style={{ backgroundColor: t.textMuted }} />
            </div>
            <div
              className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: accent }}
            >
              <div
                className="w-1.5 h-1.5 rounded-[1px]"
                style={{ backgroundColor: t.accentFg }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full w-3/5 rounded-full" style={{ backgroundColor: accent }} />
            </div>
            <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400">
              Pure #000000 OLED
            </span>
          </div>
        </div>
      </div>
    );
  }

  const variants: Array<{ key: 'light' | 'dark'; label: string }> = [
    { key: 'light', label: 'Day' },
    { key: 'dark', label: 'Night' },
  ];

  return (
    <div className="grid grid-cols-2 gap-1.5 h-24">
      {variants.map(({ key, label }) => {
        const v = theme[key];
        const accent = pickAccentColor(v, intensity);
        const isCurrentVariant = resolvedAppearance === key;
        return (
          <div
            key={key}
            className="rounded-lg overflow-hidden border flex flex-col justify-between p-1.5 relative"
            style={{
              backgroundColor: v.bg,
              borderColor: isCurrentVariant ? accent : v.borderStrong,
            }}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className="text-[9px] font-mono uppercase tracking-wider px-1 py-0.5 rounded"
                style={{
                  color: v.textSecondary,
                  backgroundColor: v.bgSecondary,
                }}
              >
                {label}
              </span>
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: accent }}
              />
            </div>

            <div
              className="rounded p-1.5 border space-y-1"
              style={{
                backgroundColor: v.surface,
                borderColor: v.border,
              }}
            >
              <div
                className="w-3/4 h-1.5 rounded-full"
                style={{ backgroundColor: v.textBright }}
              />
              <div
                className="w-1/2 h-1 rounded-full"
                style={{ backgroundColor: v.textMuted }}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: accent }}
              />
              <div
                className="flex-1 h-1 rounded-full overflow-hidden"
                style={{ backgroundColor: v.borderStrong }}
              >
                <div
                  className="h-full w-2/3 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SettingsView({
  themeSettings,
  resolvedAppearance,
  onChangeTheme,
  onResetDsp,
  onOpenFxOutput,
}: SettingsViewProps) {
  const activeTheme = getThemeById(themeSettings.themeId);
  const activeTokens =
    resolvedAppearance === 'dark' ? activeTheme.dark : activeTheme.light;

  return (
    <div className="space-y-6">
      {/* Theme Studio Header Summary */}
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[var(--th-accent)] shrink-0" />
            <h2 className="font-display text-lg font-semibold text-[var(--th-text-bright)]">
              Theme Studio
            </h2>
          </div>
          <p className="text-sm text-[var(--th-text-secondary)]">
            Active palette: <span className="font-medium text-[var(--th-text-bright)]">{activeTheme.name}</span>
            {' · '}
            <span>
              {activeTheme.isAmoled
                ? 'Pure #000000 OLED'
                : themeSettings.appearanceMode === 'system'
                ? `System (${resolvedAppearance === 'dark' ? 'Night' : 'Day'})`
                : resolvedAppearance === 'dark'
                ? 'Dark (Night)'
                : 'Light (Day)'}
            </span>
            {' · '}
            <span className="capitalize">{themeSettings.accentIntensity} accent</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeTheme(() => DEFAULT_THEME_SETTINGS)}
          className="px-3.5 py-2 rounded-lg border border-[var(--th-border)] bg-[var(--th-bg-secondary)] text-xs font-medium text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Theme</span>
        </button>
      </div>

      {/* Appearance Mode & Accent Intensity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Appearance Mode */}
        <section
          className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-2xl p-5 space-y-4"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
              Appearance Mode
            </h3>
            <p className="text-xs text-[var(--th-text-muted)]">
              {activeTheme.isAmoled
                ? 'AMOLED Black uses a dedicated pure #000000 OLED canvas. Pick a color theme below to switch Day or Night variants.'
                : 'Coordinated Day & Night palettes, or automatically follow your device setting.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {APPEARANCE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = themeSettings.appearanceMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangeTheme((prev) => ({ ...prev, appearanceMode: opt.id }))
                  }
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--th-accent)',
                          color: 'var(--th-accent-fg)',
                        }
                      : undefined
                  }
                  className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-transparent font-semibold'
                      : 'border-[var(--th-border)] bg-[var(--th-bg-secondary)] text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Accent Color Intensity */}
        <section
          className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-2xl p-5 space-y-4"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
                Accent Color Intensity
              </h3>
              <p className="text-xs text-[var(--th-text-muted)]">
                Tune chroma across controls, active tabs, sliders, and transport buttons.
              </p>
            </div>
            <span
              className="w-5 h-5 rounded-full border border-[var(--th-border-strong)] shrink-0"
              style={{ backgroundColor: 'var(--th-accent)' }}
              aria-hidden="true"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {INTENSITY_OPTIONS.map((opt) => {
              const selected = themeSettings.accentIntensity === opt.id;
              const previewHex = pickAccentColor(activeTokens, opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangeTheme((prev) => ({ ...prev, accentIntensity: opt.id }))
                  }
                  style={
                    selected
                      ? {
                          borderColor: 'var(--th-accent-border)',
                          backgroundColor: 'var(--th-accent-soft)',
                        }
                      : undefined
                  }
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'text-[var(--th-text-bright)]'
                      : 'border-[var(--th-border)] bg-[var(--th-bg-secondary)] text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: previewHex }}
                    />
                    <span className="text-xs font-semibold whitespace-nowrap">
                      {opt.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--th-text-muted)] mt-0.5 truncate">
                    {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Curated 10-Theme Collection */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
            Theme Collection
          </h3>
          <span className="text-xs text-[var(--th-text-muted)]">
            10 studio palettes · instant live preview
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {THEMES.map((theme) => {
            const isSelected = theme.id === themeSettings.themeId;
            const currentVariant =
              resolvedAppearance === 'dark' ? theme.dark : theme.light;
            const cardAccent = pickAccentColor(
              currentVariant,
              themeSettings.accentIntensity
            );

            return (
              <button
                key={theme.id}
                type="button"
                onClick={() =>
                  onChangeTheme((prev) => ({ ...prev, themeId: theme.id }))
                }
                aria-pressed={isSelected}
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--th-accent)',
                        backgroundColor: 'var(--th-accent-soft)',
                        boxShadow: 'var(--th-shadow)',
                      }
                    : { boxShadow: 'var(--th-shadow)' }
                }
                className={`group text-left rounded-2xl border p-3.5 transition-all space-y-3 bg-[var(--th-surface)] ${
                  isSelected
                    ? ''
                    : 'border-[var(--th-border)] hover:border-[var(--th-border-strong)] hover:bg-[var(--th-surface-elevated)]/40'
                }`}
              >
                <MiniThemePreview
                  theme={theme}
                  intensity={themeSettings.accentIntensity}
                  resolvedAppearance={resolvedAppearance}
                />

                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border"
                        style={{
                          backgroundColor: theme.isAmoled ? '#000000' : theme.swatchHex,
                          borderColor: theme.isAmoled
                            ? 'rgba(255,255,255,0.4)'
                            : 'rgba(128,128,128,0.25)',
                        }}
                      />
                      <span className="text-sm font-semibold text-[var(--th-text-bright)] truncate">
                        {theme.name}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--th-text-muted)] line-clamp-1">
                      {theme.tagline}
                    </p>
                  </div>

                  {isSelected ? (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: cardAccent,
                        color: currentVariant.accentFg,
                      }}
                      aria-label="Selected theme"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-[var(--th-text-muted)] group-hover:text-[var(--th-text-secondary)] shrink-0 pt-0.5">
                      Apply
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio & Studio Preferences */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
            Audio Engine & Studio Defaults
          </h3>
          <p className="text-xs text-[var(--th-text-muted)]">
            Manage output profiles, audiophile master chain, or restore flat studio DSP parameters.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={onOpenFxOutput}
            className="px-3.5 py-2 rounded-lg border border-[var(--th-border)] bg-[var(--th-bg-secondary)] text-xs font-medium text-[var(--th-text-bright)] hover:border-[var(--th-accent-border)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--th-accent)]" />
            <span>Open FX Studio</span>
          </button>

          <button
            type="button"
            onClick={onResetDsp}
            className="px-3.5 py-2 rounded-lg border border-[var(--th-border)] bg-[var(--th-bg-secondary)] text-xs font-medium text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset DSP Defaults</span>
          </button>
        </div>
      </section>
    </div>
  );
}
