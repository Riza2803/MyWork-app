import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatDisplayDate, toIsoDateString } from '../db/taskRepo';
import { GsapHoverLift, MotionScreenTransition } from '../motion/MotionPrimitives';
import {
  CARD_THEMES,
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';

const WEEKDAY_HEADERS = Object.freeze(['S', 'M', 'T', 'W', 'T', 'F', 'S']);

const INDONESIAN_MONTHS = Object.freeze([
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]);

export function shiftYearMonth(yearMonth, deltaMonths) {
  const [y, m] = String(yearMonth).split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  const nextY = dt.getFullYear();
  const nextM = String(dt.getMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

export function buildMonthGridMatrix(yearMonth) {
  const [year, month] = String(yearMonth).split('-').map(Number);
  const firstDayWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ day, iso });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function resolveDayVisual(summary) {
  if (!summary || summary.totalCount === 0) {
    return {
      hasTasks: false,
      circleBg: COLORS.surfaceMuted,
      textColor: COLORS.inkPrimary,
      dotColor: 'transparent',
      showSoftHalo: false,
    };
  }

  const theme = CARD_THEMES[summary.dominantColor] || CARD_THEMES.charcoal;
  return {
    hasTasks: true,
    circleBg: theme.background,
    textColor: theme.foreground,
    dotColor:
      theme.key === 'charcoal' ? COLORS.accentLime : COLORS.inkPrimary,
    showSoftHalo: Boolean(summary.allCompleted),
  };
}

export default function CircularCalendar({
  activeYearMonth,
  selectedDate,
  monthSummary = [],
  reduceMotion = false,
  onSelectDate,
  onChangeYearMonth,
  onPressCreateForDate,
}) {
  const [monthJumpOpen, setMonthJumpOpen] = useState(false);
  const todayIso = toIsoDateString(new Date());

  const summaryByDate = useMemo(() => {
    const map = new Map();
    for (const item of monthSummary) {
      map.set(item.date, item);
    }
    return map;
  }, [monthSummary]);

  const weeks = useMemo(
    () => buildMonthGridMatrix(activeYearMonth),
    [activeYearMonth]
  );

  const [yearNum, monthNum] = String(activeYearMonth).split('-').map(Number);
  const monthLabel = `${INDONESIAN_MONTHS[(monthNum - 1 + 12) % 12]} ${yearNum}`;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleStepMonth = (delta) => {
    triggerHaptic();
    const nextYm = shiftYearMonth(activeYearMonth, delta);
    if (typeof onChangeYearMonth === 'function') {
      onChangeYearMonth(nextYm);
    }
  };

  const handleJumpToday = () => {
    triggerHaptic();
    const ym = todayIso.slice(0, 7);
    if (ym !== activeYearMonth && typeof onChangeYearMonth === 'function') {
      onChangeYearMonth(ym);
    }
    if (typeof onSelectDate === 'function') {
      onSelectDate(todayIso);
    }
    setMonthJumpOpen(false);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => {
            triggerHaptic();
            setMonthJumpOpen((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityState={{ expanded: monthJumpOpen }}
          accessibilityLabel={`Pemilih tanggal aktif ${formatDisplayDate(selectedDate)}, bulan ${monthLabel}. Ketuk untuk navigasi bulan`}
          style={({ pressed }) => [
            styles.datePill,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.datePillIconCircle}>
            <Feather name="calendar" size={16} color={COLORS.inkPrimary} />
          </View>

          <View style={styles.datePillTextGroup}>
            <Text numberOfLines={1} style={styles.datePillPrimary}>
              {formatDisplayDate(selectedDate)}
            </Text>
            <Text numberOfLines={1} style={styles.datePillSecondary}>
              {monthLabel}
            </Text>
          </View>

          <View style={styles.datePillChevronCircle}>
            <Feather
              name={monthJumpOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={COLORS.inkPrimary}
            />
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            if (typeof onPressCreateForDate === 'function') {
              onPressCreateForDate(selectedDate);
            }
          }}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel={`Jadwalkan tugas baru pada ${formatDisplayDate(selectedDate)}`}
          style={({ pressed }) => [
            styles.composeCircleBtn,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="edit-2" size={18} color={COLORS.inkOnCharcoal} />
        </Pressable>
      </View>

      {monthJumpOpen ? (
        <View style={styles.monthNavBar}>
          <Pressable
            onPress={() => handleStepMonth(-1)}
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            style={({ pressed }) => [
              styles.monthStepBtn,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="chevron-left" size={18} color={COLORS.inkPrimary} />
            <Text style={styles.monthStepText}>Sebelumnya</Text>
          </Pressable>

          <Pressable
            onPress={handleJumpToday}
            accessibilityRole="button"
            accessibilityLabel="Lompat ke tanggal hari ini"
            style={({ pressed }) => [
              styles.todayJumpChip,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.todayJumpText}>Hari Ini</Text>
          </Pressable>

          <Pressable
            onPress={() => handleStepMonth(1)}
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            style={({ pressed }) => [
              styles.monthStepBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.monthStepText}>Berikutnya</Text>
            <Feather name="chevron-right" size={18} color={COLORS.inkPrimary} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.compactMonthStepper}>
          <Pressable
            onPress={() => handleStepMonth(-1)}
            hitSlop={TOUCH.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            style={({ pressed }) => [
              styles.compactArrowBtn,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="chevron-left" size={18} color={COLORS.inkPrimary} />
          </Pressable>

          <Text style={styles.compactMonthTitle}>{monthLabel}</Text>

          <Pressable
            onPress={() => handleStepMonth(1)}
            hitSlop={TOUCH.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            style={({ pressed }) => [
              styles.compactArrowBtn,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="chevron-right" size={18} color={COLORS.inkPrimary} />
          </Pressable>
        </View>
      )}

      <View style={styles.weekdayHeaderRow}>
        {WEEKDAY_HEADERS.map((dayChar, idx) => (
          <View key={`wd-${idx}`} style={styles.weekdayCell}>
            <Text style={styles.weekdayText}>{dayChar}</Text>
          </View>
        ))}
      </View>

      <MotionScreenTransition
        screenKey={activeYearMonth}
        reduceMotion={reduceMotion}
      >
        <View style={styles.weeksGrid}>
          {weeks.map((week, wIdx) => (
            <View key={`week-${wIdx}`} style={styles.weekRow}>
              {week.map((cell, cIdx) => {
                if (!cell) {
                  return <View key={`empty-${wIdx}-${cIdx}`} style={styles.dayTouchSlot} />;
                }

                const summary = summaryByDate.get(cell.iso);
                const visual = resolveDayVisual(summary);
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === todayIso;
                const isDarkFill = visual.circleBg === COLORS.surfaceCharcoal;

                return (
                  <View key={cell.iso} style={styles.dayTouchSlot}>
                    <GsapHoverLift
                      liftPx={-2}
                      scale={1.06}
                      reduceMotion={reduceMotion}
                    >
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          if (typeof onSelectDate === 'function') {
                            onSelectDate(cell.iso);
                          }
                        }}
                        hitSlop={{ top: 3, bottom: 3, left: 2, right: 2 }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityCurrent={isToday ? 'date' : undefined}
                        accessibilityLabel={`Tanggal ${cell.day} ${monthLabel}, ${
                          summary
                            ? `${summary.totalCount} tugas tercatat`
                            : 'tidak ada tugas'
                        }${isToday ? ', hari ini' : ''}`}
                        style={({ pressed }) => [
                          styles.dayInnerBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.dayOuterHalo,
                            visual.showSoftHalo && styles.daySoftLimeHalo,
                            isSelected &&
                              (isDarkFill
                                ? styles.daySelectedOnDarkHalo
                                : styles.daySelectedRing),
                          ]}
                        >
                          <View
                            style={[
                              styles.dayCircle,
                              { backgroundColor: visual.circleBg },
                              isToday && !isSelected && styles.todaySubtleBorder,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayNumberText,
                                { color: visual.textColor },
                                visual.hasTasks && styles.dayNumberWithTasks,
                              ]}
                            >
                              {cell.day}
                            </Text>

                            {visual.hasTasks ? (
                              <View
                                style={[
                                  styles.nonColorTaskDot,
                                  { backgroundColor: visual.dotColor },
                                ]}
                              />
                            ) : null}
                          </View>
                        </View>
                      </Pressable>
                    </GsapHoverLift>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </MotionScreenTransition>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.sm,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  datePill: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 7,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  datePillIconCircle: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePillTextGroup: {
    flex: 1,
  },
  datePillPrimary: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
  datePillSecondary: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    lineHeight: 14,
    color: COLORS.inkSecondary,
  },
  datePillChevronCircle: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeCircleBtn: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.subcard,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 6,
    gap: SPACING.xs,
  },
  monthStepBtn: {
    minHeight: TOUCH.minTarget,
    paddingHorizontal: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  monthStepText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  todayJumpChip: {
    minHeight: 36,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayJumpText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
  },
  compactMonthStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  compactArrowBtn: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactMonthTitle: {
    ...TYPOGRAPHY.pillLabel,
    fontFamily: FONTS.semiBold,
  },
  weekdayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  weekdayText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  weeksGrid: {
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayTouchSlot: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayInnerBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOuterHalo: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  daySoftLimeHalo: {
    backgroundColor: COLORS.accentLimeSoft,
  },
  daySelectedRing: {
    borderColor: COLORS.inkPrimary,
  },
  daySelectedOnDarkHalo: {
    borderColor: COLORS.accentLime,
    backgroundColor: COLORS.surfacePage,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todaySubtleBorder: {
    borderWidth: 1.5,
    borderColor: COLORS.inkSecondary,
  },
  dayNumberText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 16,
    ...TABULAR_NUMS,
  },
  dayNumberWithTasks: {
    fontFamily: FONTS.bold,
  },
  nonColorTaskDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: RADIUS.pill,
  },
  pressed: {
    opacity: 0.82,
  },
});
