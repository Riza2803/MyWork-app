import React, { useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import gsap from 'gsap';
import Svg, { Path } from 'react-native-svg';
import AnimatedNumber from '../motion/AnimatedNumber';
import { GsapHoverLift } from '../motion/MotionPrimitives';
import {
  CARD_THEMES,
  FONTS,
  MOTION,
  MOTIF,
  RADIUS,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';

const PRIORITY_LABELS = Object.freeze({
  high: 'High Priority',
  medium: 'Medium Priority',
  low: 'Low Priority',
});

export function buildNotchedCardPath(width, height) {
  const r = Math.min(RADIUS.card, height / 2, width / 2);
  const nw = MOTIF.notchWidth;
  const nd = MOTIF.notchDepth;
  const cx = width / 2;
  const leftNotch = cx - nw / 2;
  const rightNotch = cx + nw / 2;

  return [
    `M ${r} 0`,
    `L ${width - r} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${rightNotch} ${height}`,
    `C ${rightNotch - 6} ${height} ${cx + 8} ${height - nd} ${cx} ${height - nd}`,
    `C ${cx - 8} ${height - nd} ${leftNotch + 6} ${height} ${leftNotch} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    'Z',
  ].join(' ');
}

export function formatTimeAmPm(hhmm) {
  const raw = String(hhmm || '').trim();
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw);
  if (!match) return raw;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}.${minute} ${suffix}`;
}

export default function NotchedTaskCard({
  task,
  onPressCard,
  onPressDetail,
  onQuickToggleStatus,
  onStepProgress,
  reduceMotion = false,
  cardTitleSize = 16,
}) {
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pillPulseAnim = useRef(new Animated.Value(1)).current;
  const pillProxyRef = useRef({ s: 1 });

  const theme = CARD_THEMES[task?.cardColor] || CARD_THEMES.charcoal;
  const isCompleted = task?.status === 'completed';
  const priorityText = PRIORITY_LABELS[task?.priority] || PRIORITY_LABELS.medium;
  const reviewCount = Number(task?.reviewCount ?? 0);
  const progressPct = Number(task?.progressPct ?? 0);
  const timeRange = `${formatTimeAmPm(task?.startTime || '09:00')} - ${formatTimeAmPm(task?.endTime || '10:00')}`;

  const animatePress = (toValue) => {
    if (reduceMotion) return;
    Animated.timing(scaleAnim, {
      toValue,
      duration: 100,
      useNativeDriver: true,
    }).start();
  };

  const triggerGsapBadgePop = () => {
    if (reduceMotion) return;
    pillProxyRef.current.s = 0.92;
    gsap.to(pillProxyRef.current, {
      s: 1,
      duration: 0.34,
      ease: 'back.out(2.4)',
      onUpdate: () => {
        pillPulseAnim.setValue(pillProxyRef.current.s);
      },
    });
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleCardPress = () => {
    triggerHaptic();
    if (typeof onPressCard === 'function') {
      onPressCard(task);
    } else if (typeof onPressDetail === 'function') {
      onPressDetail(task);
    }
  };

  const handleDetailPress = () => {
    triggerHaptic();
    if (typeof onPressDetail === 'function') {
      onPressDetail(task);
    } else if (typeof onPressCard === 'function') {
      onPressCard(task);
    }
  };

  return (
    <GsapHoverLift liftPx={-3} scale={1.008} reduceMotion={reduceMotion}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPress={handleCardPress}
          onPressIn={() => animatePress(MOTION.pressScale)}
          onPressOut={() => animatePress(1)}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            if (width !== dims.width || height !== dims.height) {
              setDims({ width, height });
            }
          }}
          accessibilityRole="button"
          accessibilityState={{ checked: isCompleted }}
          accessibilityLabel={`Tugas ${task?.title || ''}, jadwal ${timeRange}, progres ${progressPct} persen, ${priorityText}${isCompleted ? ', selesai' : ''}`}
          style={styles.cardContainer}
        >
          {dims.width > 0 && dims.height > 0 ? (
            <Svg
              width={dims.width}
              height={dims.height}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Path
                d={buildNotchedCardPath(dims.width, dims.height)}
                fill={theme.background}
              />
            </Svg>
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: theme.background,
                  borderRadius: RADIUS.card,
                },
              ]}
            />
          )}

          <View style={styles.topRow}>
            <Text
              numberOfLines={2}
              style={[
                TYPOGRAPHY.cardTitle,
                styles.titleText,
                {
                  color: theme.foreground,
                  fontSize: cardTitleSize,
                },
                isCompleted && styles.completedTitle,
              ]}
            >
              {task?.title || 'Tugas tanpa judul'}
            </Text>

            <View style={styles.topRightGroup}>
              <Text style={[styles.reviewLabel, { color: theme.reviewInk }]}>
                <AnimatedNumber
                  value={reviewCount}
                  suffix=" Review"
                  reduceMotion={reduceMotion}
                  style={[styles.reviewLabel, { color: theme.reviewInk }]}
                />
              </Text>

              <Pressable
                onPress={(e) => {
                  e?.stopPropagation?.();
                  handleDetailPress();
                }}
                hitSlop={TOUCH.hitSlopSmall}
                accessibilityRole="button"
                accessibilityLabel={`Buka detail tugas ${task?.title || ''}`}
                style={({ pressed }) => [
                  styles.detailHitBox,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.detailCircle,
                    { backgroundColor: theme.actionCircleBg },
                  ]}
                >
                  <Feather
                    name="arrow-up-right"
                    size={18}
                    color={theme.actionIconInk}
                  />
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.bottomRow}>
            <View style={styles.timeCluster}>
              <Feather
                name={isCompleted ? 'check-circle' : 'clock'}
                size={14}
                color={theme.mutedForeground}
              />
              <Text
                numberOfLines={1}
                style={[
                  TYPOGRAPHY.captionTabular,
                  { color: theme.mutedForeground },
                ]}
              >
                {timeRange}
              </Text>

              {typeof onStepProgress === 'function' ? (
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    triggerHaptic();
                    triggerGsapBadgePop();
                    onStepProgress(task);
                  }}
                  hitSlop={TOUCH.hitSlopSmall}
                  accessibilityRole="button"
                  accessibilityLabel={`Progres ${progressPct} persen, ketuk untuk menaikkan 25 persen`}
                  style={({ pressed }) => [
                    styles.progressStepChip,
                    { borderColor: theme.priorityBorder },
                    pressed && styles.pressed,
                  ]}
                >
                  <AnimatedNumber
                    value={progressPct}
                    suffix="%"
                    reduceMotion={reduceMotion}
                    style={[styles.progressStepText, { color: theme.foreground }]}
                  />
                </Pressable>
              ) : null}
            </View>

            {typeof onQuickToggleStatus === 'function' ? (
              <Animated.View style={{ transform: [{ scale: pillPulseAnim }] }}>
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    triggerHaptic();
                    triggerGsapBadgePop();
                    onQuickToggleStatus(task);
                  }}
                  hitSlop={TOUCH.hitSlopSmall}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isCompleted
                      ? `Aktifkan kembali tugas ${task?.title || ''}`
                      : `Ubah status tugas ${task?.title || ''}`
                  }
                  style={({ pressed }) => [
                    styles.priorityPill,
                    { borderColor: theme.priorityBorder },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.priorityText, { color: theme.foreground }]}
                  >
                    {isCompleted ? 'Completed' : priorityText}
                  </Text>
                </Pressable>
              </Animated.View>
            ) : (
              <View
                style={[
                  styles.priorityPill,
                  { borderColor: theme.priorityBorder },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.priorityText, { color: theme.foreground }]}
                >
                  {isCompleted ? 'Completed' : priorityText}
                </Text>
              </View>
            )}
          </View>
        </Pressable>
      </Animated.View>
    </GsapHoverLift>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    minHeight: 140,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 22,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  titleText: {
    flex: 1,
    paddingTop: 2,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    opacity: 0.85,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  reviewLabel: {
    ...TYPOGRAPHY.captionTabular,
    fontFamily: FONTS.semiBold,
  },
  detailHitBox: {
    minWidth: TOUCH.minTarget,
    minHeight: TOUCH.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -4,
    marginTop: -4,
  },
  detailCircle: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
    marginTop: SPACING.md,
  },
  timeCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  progressStepChip: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 2,
  },
  progressStepText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    lineHeight: 15,
  },
  priorityPill: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
  },
  priorityText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.82,
  },
});
