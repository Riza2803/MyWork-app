import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { ClipPath, Defs, G, Line, Pattern, Rect } from 'react-native-svg';
import { formatDisplayDate } from '../db/taskRepo';
import AnimatedNumber from '../motion/AnimatedNumber';
import { GsapHoverLift } from '../motion/MotionPrimitives';
import { useGsapStaggerArray } from '../motion/useGsapTween';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';

const BAR_HEIGHT = 184;
const SEPARATOR_PX = 2;

function formatDurationMinutes(totalMinutes) {
  const mins = Math.max(0, Number(totalMinutes) || 0);
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem} mnt`;
  if (rem === 0) return `${hours} jam`;
  return `${hours}j ${rem}m`;
}

export default function WeeklyStackedChart({
  days = [],
  selectedDate,
  onSelectDay,
  onPressScheduleDay,
  compact = false,
  reduceMotion = false,
}) {
  const [barWidths, setBarWidths] = useState({});
  const chartHeight = compact ? 148 : BAR_HEIGHT;

  const maxTasksInDay = useMemo(() => {
    const peak = days.reduce(
      (maxVal, d) => Math.max(maxVal, Number(d.totalTasks || 0)),
      0
    );
    return Math.max(4, peak);
  }, [days]);

  const totalWeekTasks = useMemo(
    () => days.reduce((sum, d) => sum + Number(d.totalTasks || 0), 0),
    [days]
  );

  // Menganimasikan pertumbuhan 7 batang hari secara berurutan memakai GSAP timeline.
  const barProgressFactors = useGsapStaggerArray(
    days.map((d) => (Number(d.totalTasks || 0) > 0 ? 1 : 0)),
    {
      duration: 0.58,
      stagger: 0.042,
      ease: 'power3.out',
      reduceMotion,
    }
  );

  const selectedDayObj = useMemo(() => {
    if (!days.length) return null;
    return days.find((d) => d.date === selectedDate) || days[0];
  }, [days, selectedDate]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text accessibilityRole="header" style={TYPOGRAPHY.sectionTitle}>
            Distribusi tugas per hari
          </Text>
          <Text style={TYPOGRAPHY.caption}>
            Ketuk batang hari untuk rincian status aktual
          </Text>
        </View>
      </View>

      <View style={styles.legendStrip}>
        <View style={styles.legendChip}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.surfaceCharcoal }]} />
          <Text style={styles.legendText}>Urgent (45deg rapat)</Text>
        </View>
        <View style={styles.legendChip}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.surfaceLavender }]} />
          <Text style={styles.legendText}>In progress (-45deg)</Text>
        </View>
        <View style={styles.legendChip}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.accentLime }]} />
          <Text style={styles.legendText}>Review & selesai</Text>
        </View>
      </View>

      <View style={styles.barsRow}>
        {days.map((day, idx) => {
          const isSelected = selectedDayObj?.date === day.date;
          const colW = barWidths[day.date] || 36;
          const capRadius = Math.min(20, Math.floor(colW / 2));
          const growth = Math.max(0, Math.min(1, barProgressFactors[idx] ?? 1));

          const cCount = Number(day.segments?.charcoal || 0);
          const pCount = Number(day.segments?.lavender || 0);
          const lCount = Number(day.segments?.lime || 0);

          const unitPx = (chartHeight - 16) / maxTasksInDay;
          const cTarget = cCount > 0 ? Math.max(16, Math.round(cCount * unitPx)) : 0;
          const pTarget = pCount > 0 ? Math.max(16, Math.round(pCount * unitPx)) : 0;
          const lTarget = lCount > 0 ? Math.max(16, Math.round(lCount * unitPx)) : 0;

          const cHeight = Math.round(cTarget * growth);
          const pHeight = Math.round(pTarget * growth);
          const lHeight = Math.round(lTarget * growth);

          const yCharcoal = chartHeight - cHeight;
          const yLavender =
            yCharcoal - (cHeight > 0 && pHeight > 0 ? SEPARATOR_PX : 0) - pHeight;
          const yLime =
            yLavender -
            ((cHeight > 0 || pHeight > 0) && lHeight > 0 ? SEPARATOR_PX : 0) -
            lHeight;

          const clipId = `capsuleClip-${idx}`;
          const patCharcoal = `patCharcoal-${idx}`;
          const patLavender = `patLavender-${idx}`;
          const patLime = `patLime-${idx}`;

          return (
            <View key={day.date} style={styles.dayColOuter}>
              <GsapHoverLift
                liftPx={-4}
                scale={1.03}
                reduceMotion={reduceMotion}
              >
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    if (typeof onSelectDay === 'function') {
                      onSelectDay(day.date);
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Hari ${day.dayLabel} tanggal ${day.dayOfMonth}, total ${day.totalTasks} tugas`}
                  style={({ pressed }) => [
                    styles.dayColumnPressable,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    onLayout={(e) => {
                      const w = Math.round(e.nativeEvent.layout.width);
                      if (w > 0 && barWidths[day.date] !== w) {
                        setBarWidths((prev) => ({ ...prev, [day.date]: w }));
                      }
                    }}
                    style={[
                      styles.capsuleTrackWrap,
                      { height: chartHeight },
                      isSelected && styles.capsuleSelectedOutline,
                    ]}
                  >
                    <Svg width={colW} height={chartHeight}>
                      <Defs>
                        <ClipPath id={clipId}>
                          <Rect
                            x="0"
                            y="0"
                            width={colW}
                            height={chartHeight}
                            rx={capRadius}
                            ry={capRadius}
                          />
                        </ClipPath>

                        <Pattern
                          id={patCharcoal}
                          width="5"
                          height="5"
                          patternUnits="userSpaceOnUse"
                          patternTransform="rotate(45)"
                        >
                          <Line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="5"
                            stroke="rgba(255, 255, 255, 0.16)"
                            strokeWidth="1.2"
                          />
                        </Pattern>

                        <Pattern
                          id={patLavender}
                          width="6"
                          height="6"
                          patternUnits="userSpaceOnUse"
                          patternTransform="rotate(-45)"
                        >
                          <Line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="6"
                            stroke="rgba(28, 28, 28, 0.14)"
                            strokeWidth="1.2"
                          />
                        </Pattern>

                        <Pattern
                          id={patLime}
                          width="8"
                          height="8"
                          patternUnits="userSpaceOnUse"
                          patternTransform="rotate(45)"
                        >
                          <Line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="8"
                            stroke="rgba(28, 28, 28, 0.14)"
                            strokeWidth="1.2"
                          />
                        </Pattern>
                      </Defs>

                      <Rect
                        x="0"
                        y="0"
                        width={colW}
                        height={chartHeight}
                        rx={capRadius}
                        ry={capRadius}
                        fill={COLORS.surfaceBarTrack}
                      />

                      <G clipPath={`url(#${clipId})`}>
                        {cHeight > 0 ? (
                          <>
                            <Rect
                              x="0"
                              y={Math.max(0, yCharcoal)}
                              width={colW}
                              height={cHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={COLORS.surfaceCharcoal}
                            />
                            <Rect
                              x="0"
                              y={Math.max(0, yCharcoal)}
                              width={colW}
                              height={cHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={`url(#${patCharcoal})`}
                            />
                          </>
                        ) : null}

                        {pHeight > 0 ? (
                          <>
                            <Rect
                              x="0"
                              y={Math.max(0, yLavender)}
                              width={colW}
                              height={pHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={COLORS.surfaceLavender}
                            />
                            <Rect
                              x="0"
                              y={Math.max(0, yLavender)}
                              width={colW}
                              height={pHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={`url(#${patLavender})`}
                            />
                          </>
                        ) : null}

                        {lHeight > 0 ? (
                          <>
                            <Rect
                              x="0"
                              y={Math.max(0, yLime)}
                              width={colW}
                              height={lHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={COLORS.accentLime}
                            />
                            <Rect
                              x="0"
                              y={Math.max(0, yLime)}
                              width={colW}
                              height={lHeight}
                              rx={RADIUS.bar}
                              ry={RADIUS.bar}
                              fill={`url(#${patLime})`}
                            />
                          </>
                        ) : null}
                      </G>
                    </Svg>
                  </View>

                  <Text style={styles.axisDayChar}>{day.dayLabel}</Text>

                  <View
                    style={[
                      styles.axisDateCircle,
                      isSelected && styles.axisDateCircleSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.axisDateNum,
                        isSelected && styles.axisDateNumSelected,
                      ]}
                    >
                      {day.dayOfMonth}
                    </Text>
                  </View>
                </Pressable>
              </GsapHoverLift>
            </View>
          );
        })}
      </View>

      {selectedDayObj ? (
        <View
          accessibilityLiveRegion="polite"
          style={styles.detailSummaryCard}
        >
          <View style={styles.detailHeaderRow}>
            <View style={styles.detailTitleCol}>
              <Text style={styles.detailTitle}>
                Rincian {formatDisplayDate(selectedDayObj.date)}
              </Text>
              <Text style={TYPOGRAPHY.captionTabular}>
                Total{' '}
                <AnimatedNumber
                  value={selectedDayObj.totalTasks}
                  reduceMotion={reduceMotion}
                  style={TYPOGRAPHY.captionTabular}
                />{' '}
                tugas • Durasi{' '}
                {formatDurationMinutes(selectedDayObj.totalMinutes)}
              </Text>
            </View>

            {typeof onPressScheduleDay === 'function' && !compact ? (
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  onPressScheduleDay(selectedDayObj.date);
                }}
                hitSlop={TOUCH.hitSlopSmall}
                accessibilityRole="button"
                accessibilityLabel={`Tambah tugas pada ${formatDisplayDate(selectedDayObj.date)}`}
                style={({ pressed }) => [
                  styles.detailActionPill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.detailActionText}>+ Jadwalkan</Text>
              </Pressable>
            ) : null}
          </View>

          {totalWeekTasks === 0 ? (
            <Text style={styles.emptyWeekHint}>
              Belum ada aktivitas tercatat pada minggu ini. Selesaikan atau
              tambah tugas untuk melihat perbandingan beban harian.
            </Text>
          ) : (
            <View style={styles.breakdownRow}>
              <View style={styles.breakdownBadge}>
                <AnimatedNumber
                  prefix="Urgent: "
                  value={selectedDayObj.byStatus.urgent}
                  reduceMotion={reduceMotion}
                  style={styles.breakdownBadgeText}
                />
              </View>
              <View style={styles.breakdownBadge}>
                <AnimatedNumber
                  prefix="In progress: "
                  value={selectedDayObj.byStatus.in_progress}
                  reduceMotion={reduceMotion}
                  style={styles.breakdownBadgeText}
                />
              </View>
              <View style={styles.breakdownBadge}>
                <AnimatedNumber
                  prefix="In review: "
                  value={selectedDayObj.byStatus.in_review}
                  reduceMotion={reduceMotion}
                  style={styles.breakdownBadgeText}
                />
              </View>
              <View style={styles.breakdownBadge}>
                <AnimatedNumber
                  prefix="Completed: "
                  value={selectedDayObj.byStatus.completed}
                  reduceMotion={reduceMotion}
                  style={styles.breakdownBadgeText}
                />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  legendStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.pill,
  },
  legendText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  dayColOuter: {
    flex: 1,
    minWidth: 38,
  },
  dayColumnPressable: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  capsuleTrackWrap: {
    width: '100%',
    maxWidth: 44,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  capsuleSelectedOutline: {
    borderColor: COLORS.inkPrimary,
  },
  axisDayChar: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  axisDateCircle: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  axisDateCircleSelected: {
    backgroundColor: COLORS.surfaceCharcoal,
  },
  axisDateNum: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
  axisDateNumSelected: {
    color: COLORS.inkOnCharcoal,
  },
  detailSummaryCard: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.subcard,
    padding: SPACING.md,
    gap: SPACING.xs,
    marginTop: 4,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  detailTitleCol: {
    flex: 1,
    gap: 2,
  },
  detailTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
  detailActionPill: {
    minHeight: 38,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailActionText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
  },
  emptyWeekHint: {
    ...TYPOGRAPHY.caption,
    lineHeight: 18,
  },
  breakdownRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  breakdownBadge: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  breakdownBadgeText: {
    ...TYPOGRAPHY.captionTabular,
    color: COLORS.inkPrimary,
  },
  pressed: {
    opacity: 0.84,
  },
});
