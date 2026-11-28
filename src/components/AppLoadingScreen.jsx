import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import gsap from 'gsap';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';
import {
  prefersReducedMotionSync,
  useGsapCountUp,
  useGsapTweenNumber,
} from '../motion/useGsapTween';
import {
  COLORS,
  FONTS,
  MOTIF,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
} from '../theme/tokens';

const BAR_WIDTH = 224;
const BAR_HEIGHT = 14;

export function MyWorkLogoMark({ size = 88 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="28"
        ry="28"
        fill={COLORS.surfaceCharcoal}
      />
      <Path
        d="M 87.6 66.9 A 28 28 0 1 1 49.1 36.2"
        fill="none"
        stroke={COLORS.surfaceLavender}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <Circle cx="60" cy="34" r="4.5" fill={COLORS.surfacePage} />
      <Path
        d="M 47 61.5 L 57 71.5 L 85 41.5"
        fill="none"
        stroke={COLORS.surfaceCharcoal}
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M 47 61.5 L 57 71.5 L 85 41.5"
        fill="none"
        stroke={COLORS.accentLime}
        strokeWidth="11.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function AppLoadingScreen({
  progress = 0,
  stepMessage = 'Menyiapkan ruang kerja MyWork...',
  fontsReady = false,
  reduceMotion = false,
}) {
  const emblemScale = useRef(
    new Animated.Value(prefersReducedMotionSync(reduceMotion) ? 1 : 0.9)
  ).current;
  const emblemOpacity = useRef(
    new Animated.Value(prefersReducedMotionSync(reduceMotion) ? 1 : 0)
  ).current;
  const emblemProxyRef = useRef({
    scale: prefersReducedMotionSync(reduceMotion) ? 1 : 0.9,
    opacity: prefersReducedMotionSync(reduceMotion) ? 1 : 0,
  });

  useEffect(() => {
    if (prefersReducedMotionSync(reduceMotion)) {
      emblemScale.setValue(1);
      emblemOpacity.setValue(1);
      return undefined;
    }

    const tween = gsap.to(emblemProxyRef.current, {
      scale: 1,
      opacity: 1,
      duration: 0.45,
      ease: 'back.out(1.6)',
      onUpdate: () => {
        emblemScale.setValue(emblemProxyRef.current.scale);
        emblemOpacity.setValue(emblemProxyRef.current.opacity);
      },
    });

    return () => {
      tween.kill();
    };
  }, [reduceMotion, emblemScale, emblemOpacity]);

  const smoothPct = useGsapTweenNumber(progress, {
    duration: 0.36,
    ease: 'power2.out',
    reduceMotion,
  });
  const displayPct = useGsapCountUp(progress, {
    duration: 0.36,
    ease: 'power2.out',
    reduceMotion,
  });

  const fillWidth = Math.max(
    0,
    Math.min(BAR_WIDTH, Math.round((BAR_WIDTH * smoothPct) / 100))
  );

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}
      accessibilityLabel={`${stepMessage}, ${Math.round(progress)} persen`}
      style={styles.screen}
    >
      <Animated.View
        style={[
          styles.centerStack,
          {
            opacity: emblemOpacity,
            transform: [{ scale: emblemScale }],
          },
        ]}
      >
        <View style={styles.emblemWrap}>
          <MyWorkLogoMark size={92} />
        </View>

        <Text
          style={[
            styles.brandTitle,
            fontsReady && { fontFamily: FONTS.bold },
          ]}
        >
          MyWork
        </Text>

        <Text
          style={[
            styles.stepCaption,
            fontsReady && { fontFamily: FONTS.medium },
          ]}
        >
          {stepMessage}
        </Text>

        <View style={styles.progressSection}>
          <View style={styles.barTrack}>
            <Svg
              width={BAR_WIDTH}
              height={BAR_HEIGHT}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Defs>
                <Pattern
                  id="bootHatch45"
                  width={MOTIF.hatchSpacing}
                  height={MOTIF.hatchSpacing}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`rotate(${MOTIF.hatchAngleDeg})`}
                >
                  <Line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2={MOTIF.hatchSpacing}
                    stroke="rgba(28, 28, 28, 0.09)"
                    strokeWidth="1.2"
                  />
                </Pattern>
              </Defs>
              <Rect
                x="0"
                y="0"
                width={BAR_WIDTH}
                height={BAR_HEIGHT}
                rx={BAR_HEIGHT / 2}
                ry={BAR_HEIGHT / 2}
                fill="#E2E2E4"
              />
              <Rect
                x="0"
                y="0"
                width={BAR_WIDTH}
                height={BAR_HEIGHT}
                rx={BAR_HEIGHT / 2}
                ry={BAR_HEIGHT / 2}
                fill="url(#bootHatch45)"
              />
            </Svg>

            {fillWidth > 0 ? (
              <View
                style={[
                  styles.barFill,
                  { width: Math.max(BAR_HEIGHT, fillWidth) },
                ]}
              />
            ) : null}
          </View>

          <Text
            style={[
              styles.pctText,
              fontsReady && { fontFamily: FONTS.semiBold },
            ]}
          >
            {displayPct}%
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  centerStack: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emblemWrap: {
    width: 92,
    height: 92,
    marginBottom: SPACING.xs,
  },
  brandTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: COLORS.inkPrimary,
    letterSpacing: -0.3,
  },
  stepCaption: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSecondary,
    textAlign: 'center',
  },
  progressSection: {
    alignItems: 'center',
    gap: 8,
    marginTop: SPACING.sm,
  },
  barTrack: {
    width: BAR_WIDTH,
    height: BAR_HEIGHT,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E2E2E4',
    overflow: 'hidden',
  },
  barFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
  },
  pctText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
});
