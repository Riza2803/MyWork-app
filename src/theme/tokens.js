import { Platform } from 'react-native';

export const DIALS = Object.freeze({
  energy: 2,
  rhythm: 2,
  motion: 2,
});

export const COLORS = Object.freeze({
  surfacePage: '#FFFFFF',
  surfaceCanvas: '#E9E9E9',
  surfaceMuted: '#F5F5F5',
  surfaceContainer: '#EDEDED',
  surfaceBarTrack: '#EBEBED',
  surfaceCharcoal: '#282828',
  inkPrimary: '#1C1C1C',
  inkSecondary: '#525252',
  inkOnCharcoal: '#FFFFFF',
  inkMutedOnCharcoal: '#D4D4D4',
  accentLime: '#CAD77F',
  accentLimeSoft: '#E1EAAB',
  surfaceLavender: '#A29CCC',
  surfaceLavenderSoft: '#E4E3EB',
  borderSubtle: '#D6D6D6',
  borderFocus: '#1C1C1C',
  scrim: 'rgba(15, 23, 42, 0.45)',
  destructive: '#B91C1C',
  destructiveSoft: '#FEE2E2',
});

// Pemetaan kontras terverifikasi terhadap aturan WCAG AA R-25 (>= 4.5:1 teks normal).
export const CARD_THEMES = Object.freeze({
  charcoal: {
    key: 'charcoal',
    label: 'Charcoal',
    background: COLORS.surfaceCharcoal,
    foreground: COLORS.inkOnCharcoal,
    mutedForeground: COLORS.inkMutedOnCharcoal,
    reviewInk: COLORS.accentLime,
    priorityBorder: 'rgba(255, 255, 255, 0.44)',
    actionCircleBg: COLORS.surfacePage,
    actionIconInk: COLORS.inkPrimary,
    contrastRatio: '14.74:1 (AAA)',
  },
  lime: {
    key: 'lime',
    label: 'Matcha Lime',
    background: COLORS.accentLime,
    foreground: COLORS.inkPrimary,
    mutedForeground: COLORS.surfaceCharcoal,
    reviewInk: COLORS.inkPrimary,
    priorityBorder: 'rgba(28, 28, 28, 0.36)',
    actionCircleBg: COLORS.surfacePage,
    actionIconInk: COLORS.inkPrimary,
    contrastRatio: '9.50:1 (AAA)',
  },
  lavender: {
    key: 'lavender',
    label: 'Lavender',
    background: COLORS.surfaceLavender,
    foreground: COLORS.inkPrimary,
    mutedForeground: COLORS.surfaceCharcoal,
    reviewInk: COLORS.inkPrimary,
    priorityBorder: 'rgba(28, 28, 28, 0.36)',
    actionCircleBg: COLORS.surfacePage,
    actionIconInk: COLORS.inkPrimary,
    contrastRatio: '5.73:1 (AA)',
  },
});

export const STATUS_META = Object.freeze({
  in_progress: {
    key: 'in_progress',
    label: 'In progress',
    pillBg: COLORS.surfaceLavender,
    pillText: COLORS.inkPrimary,
    badgeBg: COLORS.surfacePage,
    badgeText: COLORS.inkPrimary,
  },
  in_review: {
    key: 'in_review',
    label: 'In review',
    pillBg: COLORS.surfaceContainer,
    pillText: COLORS.inkPrimary,
    badgeBg: COLORS.surfacePage,
    badgeText: COLORS.inkPrimary,
  },
  urgent: {
    key: 'urgent',
    label: 'Urgent',
    pillBg: COLORS.surfaceCharcoal,
    pillText: COLORS.inkOnCharcoal,
    badgeBg: COLORS.surfacePage,
    badgeText: COLORS.inkPrimary,
  },
  completed: {
    key: 'completed',
    label: 'Completed',
    pillBg: COLORS.accentLime,
    pillText: COLORS.inkPrimary,
    badgeBg: COLORS.surfacePage,
    badgeText: COLORS.inkPrimary,
  },
});

export const FONTS = Object.freeze({
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semiBold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
});

export const TABULAR_NUMS = Platform.select({
  web: { fontVariantNumeric: 'tabular-nums' },
  default: { fontVariant: ['tabular-nums'] },
});

export const TYPOGRAPHY = Object.freeze({
  screenTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.inkPrimary,
  },
  sectionTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 17,
    lineHeight: 22,
    color: COLORS.inkPrimary,
  },
  cardTitle: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 22,
    color: COLORS.inkPrimary,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkPrimary,
  },
  pillLabel: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 18,
    color: COLORS.inkPrimary,
  },
  badgeNumber: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 16,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
  caption: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.inkSecondary,
  },
  captionTabular: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.inkSecondary,
    ...TABULAR_NUMS,
  },
});

// Ritme spasi berbasis kelipatan 4px dan 8px.
export const SPACING = Object.freeze({
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
});

// Lima tingkat border-radius fungsional sesuai aturan R-11 pada design.md.
export const RADIUS = Object.freeze({
  card: 24,
  subcard: 20,
  sheetTop: 28,
  input: 14,
  bar: 12,
  pill: 9999,
});

export const TOUCH = Object.freeze({
  minTargetIOS: 44,
  minTargetAndroid: 48,
  minTarget: Platform.OS === 'android' ? 48 : 44,
  minGap: 8,
  hitSlopSmall: { top: 8, bottom: 8, left: 8, right: 8 },
});

// Elevasi datar untuk seluruh kartu; bayangan hanya untuk kapsul navigasi bawah (R-12).
export const ELEVATION = Object.freeze({
  none: {},
  floatingNav: Platform.select({
    ios: {
      shadowColor: '#1C1C1C',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
    },
    android: {
      elevation: 6,
    },
    default: {
      boxShadow: '0px 8px 24px rgba(28, 28, 28, 0.14)',
    },
  }),
});

export const MOTIF = Object.freeze({
  notchWidth: 28,
  notchDepth: 8,
  hatchAngleDeg: 45,
  hatchSpacing: 6,
});

export const MOTION = Object.freeze({
  pressScale: 0.98,
  pressDurationMs: 110,
  toastAutoDismissMs: 3500,
});
