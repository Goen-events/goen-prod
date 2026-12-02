/**
 * Goen design tokens. Values come from the Claude Design canvas ("Goen MVP designs")
 * and the build brief §3. Screens must use these, never raw hex values.
 */
export const colors = {
  cream: '#fbf8f4',
  white: '#ffffff',
  red: '#8c2a28',
  deep: '#4a1715',
  bright: '#a83230',
  blush: '#f6e7e5',
  blushSoft: '#fcf5f3',
  tan: '#c7b5aa',
  tanSoft: '#e4d8cc',
  ink: '#1f1e1b',
  muted: '#69616b',
  green: '#2f6b4f',
  greenSoft: '#e3efe8',
  orange: '#e8834f',
  overlay: 'rgba(31,30,27,0.45)',
} as const;

export const radius = {
  sm: 12,
  md: 16,
  card: 22,
  pill: 999,
} as const;

export const space = {
  gutter: 24,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** White card shadow: 0 1px 2px rgba(31,30,27,.04), 0 8px 24px rgba(31,30,27,.06). */
export const cardShadow = {
  boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)',
} as const;

/** Soft red shadow under primary buttons. */
export const redShadow = {
  boxShadow: '0px 8px 20px rgba(140,42,40,0.28)',
} as const;

export const fonts = {
  400: 'Manrope_400Regular',
  500: 'Manrope_500Medium',
  600: 'Manrope_600SemiBold',
  700: 'Manrope_700Bold',
  800: 'Manrope_800ExtraBold',
} as const;

export type Weight = keyof typeof fonts;

/** Max content width so the app reads as a phone column on web/desktop. */
export const MAX_WIDTH = 480;
