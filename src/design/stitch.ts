export type PupThemeName = 'light' | 'dark';

export type PupTheme = {
  name: PupThemeName;
  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  primary: string;
  primaryMuted: string;
  primaryText: string;
  blue: string;
  blueMuted: string;
  orange: string;
  orangeMuted: string;
  red: string;
  redMuted: string;
  disabledSurface: string;
  disabledText: string;
  navBackground: string;
  reminderBackground: string;
  reminderText: string;
};

export const stitchProject = {
  project: 'projects/15104905428768912062',
  lightDesignSystem: 'assets/17649941618229542165',
  darkDesignSystem: 'assets/11783473993523668224',
  lightScreen: 'projects/15104905428768912062/screens/041a3457ce2e424e9703c7af96e14f9c',
  darkScreen: 'projects/15104905428768912062/screens/ab07397f2cac41c1b56190224c2f0c9a',
} as const;

export const stitchThemes: Record<PupThemeName, PupTheme> = {
  light: {
    name: 'light',
    background: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F5',
    surfaceStrong: '#171717',
    text: '#171717',
    textMuted: '#737373',
    textSubtle: '#A3A3A3',
    border: '#E5E5E5',
    primary: '#15803D',
    primaryMuted: '#F0FDF4',
    primaryText: '#166534',
    blue: '#1D4ED8',
    blueMuted: '#EFF6FF',
    orange: '#B45309',
    orangeMuted: '#FFFBEB',
    red: '#B91C1C',
    redMuted: '#FEF2F2',
    disabledSurface: '#F5F5F5',
    disabledText: '#737373',
    navBackground: '#FFFFFF',
    reminderBackground: '#171717',
    reminderText: '#FFFFFF',
  },
  dark: {
    name: 'dark',
    background: '#171717',
    surface: '#262626',
    surfaceMuted: '#171717',
    surfaceStrong: '#262626',
    text: '#F5F5F5',
    textMuted: '#A3A3A3',
    textSubtle: '#737373',
    border: '#404040',
    primary: '#4ADE80',
    primaryMuted: 'rgba(20, 83, 45, 0.5)',
    primaryText: '#4ADE80',
    blue: '#60A5FA',
    blueMuted: 'rgba(30, 58, 138, 0.3)',
    orange: '#FB923C',
    orangeMuted: 'rgba(124, 45, 18, 0.3)',
    red: '#F87171',
    redMuted: 'rgba(127, 29, 29, 0.35)',
    disabledSurface: 'rgba(38, 38, 38, 0.5)',
    disabledText: '#737373',
    navBackground: '#171717',
    reminderBackground: '#262626',
    reminderText: '#F5F5F5',
  },
};

export const stitchSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const stitchRadius = {
  sm: 4,
  md: 8,
  full: 999,
} as const;
