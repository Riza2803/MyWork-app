import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING } from './tokens';

export const BREAKPOINTS = Object.freeze({
  tabletMin: 640,
  desktopMin: 1024,
  maxContentWidth: 1280,
});

// Menyetarakan perilaku CSS clamp() pada ukuran huruf dari lebar 375px hingga 1280px.
export function clampFluidSize(width, minSize, maxSize) {
  if (width <= 375) return minSize;
  if (width >= BREAKPOINTS.maxContentWidth) return maxSize;
  const ratio = (width - 375) / (BREAKPOINTS.maxContentWidth - 375);
  return Math.round(minSize + ratio * (maxSize - minSize));
}

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isPhone = width < BREAKPOINTS.tabletMin;
  const isTablet = width >= BREAKPOINTS.tabletMin && width < BREAKPOINTS.desktopMin;
  const isDesktop = width >= BREAKPOINTS.desktopMin;

  const mode = isDesktop ? 'desktop' : isTablet ? 'tablet' : 'phone';
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;

  const horizontalPadding = isDesktop
    ? SPACING.xxl
    : isTablet
      ? SPACING.xl
      : SPACING.md;

  const navPlacement = isPhone
    ? 'bottom-floating'
    : isTablet
      ? 'left-rail-compact'
      : 'left-rail-expanded';

  const leftRailWidth = isDesktop ? 220 : isTablet ? 72 : 0;

  // Menjamin konten paling bawah pada ponsel tidak tertutup kapsul navigasi bawah.
  const safeTopPadding = Math.max(SPACING.sm, insets.top);
  const safeBottomScrollPadding = isPhone
    ? 96 + insets.bottom
    : Math.max(SPACING.xl, insets.bottom);

  return {
    width,
    height,
    insets,
    mode,
    isPhone,
    isTablet,
    isDesktop,
    columns,
    horizontalPadding,
    navPlacement,
    leftRailWidth,
    maxContentWidth: BREAKPOINTS.maxContentWidth,
    safeTopPadding,
    safeBottomScrollPadding,
    screenTitleSize: clampFluidSize(width, 22, 28),
    cardTitleSize: clampFluidSize(width, 16, 18),
  };
}
