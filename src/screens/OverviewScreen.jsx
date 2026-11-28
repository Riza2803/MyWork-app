import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import HeaderBar from '../components/HeaderBar';
import StateFeedbackCard from '../components/StateFeedbackCard';
import WeeklyStackedChart from '../components/WeeklyStackedChart';
import {
  formatDisplayDate,
  getStatusCounts,
  getWeeklyWorkload,
  toIsoDateString,
} from '../db/taskRepo';
import AnimatedNumber from '../motion/AnimatedNumber';
import {
  GsapHoverLift,
  MotionToastPresence,
} from '../motion/MotionPrimitives';
import SmoothScrollView from '../motion/SmoothScrollView';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  STATUS_META,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

const RANGE_TABS = Object.freeze([
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
]);

const METRIC_ORDER = Object.freeze([
  'in_progress',
  'in_review',
  'urgent',
  'completed',
]);

function getSundayStartIso(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - dt.getDay());
  return toIsoDateString(dt);
}

function addDaysIso(isoDate, delta) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return toIsoDateString(dt);
}

function resolveRangeBounds(rangeKey, anchorDateIso) {
  if (rangeKey === 'day') {
    return {
      startDate: anchorDateIso,
      endDate: anchorDateIso,
      caption: `Hari ${formatDisplayDate(anchorDateIso)}`,
    };
  }
  if (rangeKey === 'month') {
    const ym = anchorDateIso.slice(0, 7);
    const [y, m] = ym.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    return {
      startDate: `${ym}-01`,
      endDate: `${ym}-${String(lastDay).padStart(2, '0')}`,
      caption: `Bulan ${String(m).padStart(2, '0')}.${y}`,
    };
  }
  const sun = getSundayStartIso(anchorDateIso);
  const sat = addDaysIso(sun, 6);
  return {
    startDate: sun,
    endDate: sat,
    caption: `Minggu ${formatDisplayDate(sun)} - ${formatDisplayDate(sat)}`,
  };
}

export default function OverviewScreen({
  profile,
  tasks = [],
  activeReminderCount = 0,
  dbStatus = 'ready',
  errorMessage = '',
  reduceMotion = false,
  toastMessage = '',
  onReload,
  onOpenRename,
  onOpenCreateTask,
  onOpenNotifications,
  onNavigateTab,
  onJumpToFilteredTasks,
}) {
  const layout = useResponsiveLayout();
  const todayIso = toIsoDateString(new Date());

  const [rangeMode, setRangeMode] = useState('week');
  const [selectedChartDate, setSelectedChartDate] = useState(todayIso);
  const [rangeCounts, setRangeCounts] = useState({
    in_progress: 0,
    in_review: 0,
    urgent: 0,
    completed: 0,
    total: 0,
  });
  const [weeklyDays, setWeeklyDays] = useState([]);
  const [analyticsError, setAnalyticsError] = useState('');

  const weekStartIso = useMemo(
    () => getSundayStartIso(selectedChartDate),
    [selectedChartDate]
  );

  const bounds = useMemo(
    () => resolveRangeBounds(rangeMode, selectedChartDate),
    [rangeMode, selectedChartDate]
  );

  const loadAnalytics = useCallback(async () => {
    try {
      setAnalyticsError('');
      const [countsData, workloadData] = await Promise.all([
        getStatusCounts({
          startDate: bounds.startDate,
          endDate: bounds.endDate,
        }),
        getWeeklyWorkload(weekStartIso),
      ]);
      setRangeCounts(countsData);
      setWeeklyDays(workloadData);
    } catch (err) {
      setAnalyticsError(
        err?.message || 'Gagal menghitung metrik beban kerja dari SQLite.'
      );
    }
  }, [bounds.startDate, bounds.endDate, weekStartIso, tasks]);

  useEffect(() => {
    if (dbStatus === 'ready') {
      loadAnalytics();
    }
  }, [dbStatus, loadAnalytics]);

  const handleSelectRange = (nextRange) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setRangeMode(nextRange);
  };

  const stepWeek = (deltaWeeks) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedChartDate((prev) => addDaysIso(prev, deltaWeeks * 7));
  };

  const metricsAndFilterSection = (
    <View style={[styles.leftCol, layout.isTablet && styles.colHalf]}>
      <View style={styles.metricsGrid2x2}>
        {METRIC_ORDER.map((statusKey) => {
          const meta = STATUS_META[statusKey];
          const countVal = rangeCounts[statusKey] ?? 0;
          return (
            <View key={statusKey} style={styles.metricCellOuter}>
              <GsapHoverLift
                liftPx={-3}
                scale={1.015}
                reduceMotion={reduceMotion}
              >
                <Pressable
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.selectionAsync().catch(() => {});
                    }
                    if (typeof onJumpToFilteredTasks === 'function') {
                      onJumpToFilteredTasks(statusKey);
                    } else {
                      onNavigateTab?.('tasks');
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${meta.label}: ${countVal} tugas pada rentang ${bounds.caption}. Ketuk untuk menyaring daftar tugas`}
                  style={({ pressed }) => [
                    styles.metricPill,
                    { backgroundColor: meta.pillBg },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.metricPillLabel, { color: meta.pillText }]}
                  >
                    {meta.label}
                  </Text>
                  <View
                    style={[
                      styles.metricCountCircle,
                      { backgroundColor: meta.badgeBg },
                    ]}
                  >
                    <AnimatedNumber
                      value={countVal}
                      reduceMotion={reduceMotion}
                      style={[
                        TYPOGRAPHY.badgeNumber,
                        { color: meta.badgeText },
                      ]}
                    />
                  </View>
                </Pressable>
              </GsapHoverLift>
            </View>
          );
        })}
      </View>

      <View style={styles.rangeFilterRow}>
        <Pressable
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.selectionAsync().catch(() => {});
            }
            onNavigateTab?.('schedule');
          }}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel="Buka kalender jadwal tugas"
          style={({ pressed }) => [
            styles.calendarShortcutCircle,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="calendar" size={18} color={COLORS.inkPrimary} />
        </Pressable>

        <View style={styles.rangeTabsWrap} accessibilityRole="tablist">
          {RANGE_TABS.map((tab) => {
            const isActive = rangeMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => handleSelectRange(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Rentang metrik ${tab.label}`}
                style={({ pressed }) => [
                  styles.rangePillTab,
                  isActive && styles.rangePillTabActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.rangePillText,
                    isActive && styles.rangePillTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.weekStepperBar}>
        <Pressable
          onPress={() => stepWeek(-1)}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel="Minggu sebelumnya"
          style={styles.weekStepBtn}
        >
          <Feather name="chevron-left" size={17} color={COLORS.inkPrimary} />
        </Pressable>

        <Pressable
          onPress={() => setSelectedChartDate(todayIso)}
          accessibilityRole="button"
          accessibilityLabel={`${bounds.caption}. Ketuk untuk kembali ke hari ini`}
        >
          <Text style={styles.boundsCaptionText}>{bounds.caption}</Text>
        </Pressable>

        <Pressable
          onPress={() => stepWeek(1)}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel="Minggu berikutnya"
          style={styles.weekStepBtn}
        >
          <Feather name="chevron-right" size={17} color={COLORS.inkPrimary} />
        </Pressable>
      </View>
    </View>
  );

  const chartSection = (
    <View style={[styles.rightCol, layout.isTablet && styles.colHalf]}>
      <WeeklyStackedChart
        days={weeklyDays}
        selectedDate={selectedChartDate}
        reduceMotion={reduceMotion}
        onSelectDay={setSelectedChartDate}
        onPressScheduleDay={(iso) => onOpenCreateTask(iso)}
      />
    </View>
  );

  return (
    <SmoothScrollView
      reduceMotion={reduceMotion}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContainer,
        {
          paddingTop: layout.safeTopPadding + SPACING.xs,
          paddingBottom: Math.max(
            layout.safeBottomScrollPadding,
            96 + layout.insets.bottom
          ),
          paddingHorizontal: layout.horizontalPadding,
          maxWidth: layout.maxContentWidth,
        },
      ]}
    >
      <HeaderBar
        profile={profile}
        activeReminderCount={activeReminderCount}
        onPressAvatar={onOpenRename}
        onPressAdd={() => onOpenCreateTask(selectedChartDate)}
        onPressBell={onOpenNotifications}
        subtitle={`Hari ini • ${formatDisplayDate(todayIso)}`}
      />

      <Text
        accessibilityRole="header"
        style={[
          TYPOGRAPHY.screenTitle,
          styles.pageHeading,
          { fontSize: layout.screenTitleSize },
        ]}
      >
        {profile?.workspaceTitle || 'Manage your task'}
      </Text>

      <MotionToastPresence visible={Boolean(toastMessage)} message={toastMessage}>
        <View accessibilityLiveRegion="polite" style={styles.toastBanner}>
          <Feather name="check" size={15} color={COLORS.inkPrimary} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      </MotionToastPresence>

      {dbStatus === 'loading' ? (
        <StateFeedbackCard
          variant="loading"
          skeletonCount={2}
          message="Memuat analitik tugas dari SQLite..."
        />
      ) : dbStatus === 'error' || analyticsError ? (
        <StateFeedbackCard
          variant="error"
          title="Gagal memuat ringkasan beban kerja"
          message={errorMessage || analyticsError}
          actionLabel="Coba Muat Ulang"
          onAction={() => {
            onReload?.();
            loadAnalytics();
          }}
        />
      ) : (
        <View style={[styles.mainSplit, layout.isTablet && styles.mainSplitRow]}>
          {metricsAndFilterSection}
          {chartSection}
        </View>
      )}
    </SmoothScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  pageHeading: {
    marginBottom: SPACING.md,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.accentLime,
    borderRadius: RADIUS.subcard,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.md,
  },
  toastText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkPrimary,
  },
  mainSplit: {
    gap: SPACING.lg,
  },
  mainSplitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  colHalf: {
    flex: 1,
  },
  leftCol: {
    gap: SPACING.md,
  },
  rightCol: {
    gap: SPACING.sm,
  },
  metricsGrid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACING.xs,
  },
  metricCellOuter: {
    width: '48.6%',
  },
  metricPill: {
    width: '100%',
    minHeight: 52,
    borderRadius: RADIUS.pill,
    paddingLeft: SPACING.md,
    paddingRight: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricPillLabel: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 17,
  },
  metricCountCircle: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 6,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  calendarShortcutCircle: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeTabsWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  rangePillTab: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  rangePillTabActive: {
    backgroundColor: COLORS.accentLime,
  },
  rangePillText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  rangePillTextActive: {
    fontFamily: FONTS.semiBold,
  },
  weekStepperBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  weekStepBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boundsCaptionText: {
    ...TYPOGRAPHY.captionTabular,
    color: COLORS.inkPrimary,
    fontFamily: FONTS.medium,
  },
  pressed: {
    opacity: 0.84,
  },
});
