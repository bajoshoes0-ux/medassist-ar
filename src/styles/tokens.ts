/**
 * MedAssist AR design tokens — TypeScript mirror of the CSS custom
 * properties declared in src/styles/index.css (@theme).
 *
 * The CSS file is the runtime source of truth for Tailwind utilities;
 * this module exists for places that need token values in code
 * (showcase swatches, canvas/AR overlays later). Keep both in sync.
 * Component code must use Tailwind token utilities (bg-primary, …),
 * never raw hex values.
 */
export const colorTokens = {
  primary: '#2A9D8F',
  primaryDark: '#217C73',
  primaryDarker: '#1B655D',
  background: '#F7FAF9',
  surface: '#FFFFFF',
  surfaceSecondary: '#EDF5F3',
  textPrimary: '#243B3A',
  textSecondary: '#738583',
  textSecondaryStrong: '#526B68',
  border: '#E3ECE9',
  success: '#3A9D75',
  successStrong: '#256B4E',
  successSoft: '#EAF5F0',
  warning: '#E9A23B',
  warningStrong: '#8A5A12',
  warningSoft: '#FCF1DE',
  error: '#D96B6B',
  errorStrong: '#A63D3D',
  errorSoft: '#FAECEC',
  accent: '#A8DCCF',
  infoSoft: '#E6F2F0',
} as const;

export type ColorTokenName = keyof typeof colorTokens;

export const radiusTokens = {
  sm: '0.5rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.25rem',
  full: '9999px',
} as const;

export const shadowTokens = {
  card: '0 1px 2px rgb(36 59 58 / 0.05), 0 4px 16px rgb(36 59 58 / 0.04)',
  raised: '0 2px 4px rgb(36 59 58 / 0.06), 0 12px 32px rgb(36 59 58 / 0.08)',
  overlay: '0 8px 16px rgb(36 59 58 / 0.10), 0 24px 64px rgb(36 59 58 / 0.16)',
} as const;
