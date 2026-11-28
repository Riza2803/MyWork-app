import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import CircularCalendar from '../components/CircularCalendar';
import HeaderBar from '../components/HeaderBar';
import NotchedTaskCard from '../components/NotchedTaskCard';
import StateFeedbackCard from '../components/StateFeedbackCard';
import {
  formatDisplayDate,
  getMonthCalendarSummary,
  toIsoDateString,
} from '../db/taskRepo';
import AnimatedNumber from '../motion/AnimatedNumber';
import {
  MotionStaggerItem,
  MotionToastPresence,
} from '../motion/MotionPrimitives';
import SmoothScrollView from '../motion/SmoothScrollView';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

export default function ScheduleScreen({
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
  onOpenEditTask,
  onQuickCycleStatus,
  onStepProgress,
  onOpenNotifications,
}) {
  const layout = useResponsiveLayout();
  const todayIso = toIsoDateString(new Date());

  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [activeYearMonth, setActiveYearMonth] = useState(todayIso.slice(0, 7));
  const [monthSummary, setMonthSummary] = useState([]);
  const [summaryError, setSummaryError] = useState('');

  const refreshMonthSummary = useCallback(async () => {
    try {
      setSummaryError('');
      const summary = await getMonthCalendarSummary(activeYearMonth);
      setMonthSummary(summary);
    } catch (err) {
      setSummaryError(
        err?.message || 'Gagal memuat ringkasan kalender bulanan.'
      );
    }
  }, [activeYearMonth, tasks]);

  useEffect(() => {
    if (dbStatus === 'ready') {
      refreshMonthSummary();
    }
  }, [dbStatus, refreshMonthSummary]);

  const handleChangeYearMonth = (nextYm) => {
    setActiveYearMonth(nextYm);
    if (!selectedDate.startsWith(nextYm)) {
      setSelectedDate(`${nextYm}-01`);
    }
  };

  const selectedDayTasks = useMemo(
    () => tasks.filter((item) => item.taskDate === selectedDate),
    [tasks, selectedDate]
  );

  const selectedDisplay = formatDisplayDate(selectedDate);

  const calendarSection = (
    <View style={[styles.calendarPane, layout.isTablet && styles.paneHalf]}>
      <CircularCalendar
        activeYearMonth={activeYearMonth}
        selectedDate={selectedDate}
        monthSummary={monthSummary}
        reduceMotion={reduceMotion}
        onSelectDate={(iso) => {
          setSelectedDate(iso);
          const ym = iso.slice(0, 7);
          if (ym !== activeYearMonth) {
            setActiveYearMonth(ym);
          }
        }}
        onChangeYearMonth={handleChangeYearMonth}
        onPressCreateForDate={(iso) => onOpenCreateTask(iso)}
      />

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.surfaceCharcoal }]} />
          <Text style={styles.legendLabel}>Charcoal / Urgent</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.accentLime }]} />
          <Text style={styles.legendLabel}>Matcha</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.surfaceLavender }]} />
          <Text style={styles.legendLabel}>Lavender</Text>
        </View>
      </View>
    </View>
  );

  const agendaSection = (
    <View style={[styles.agendaPane, layout.isTablet && styles.paneHalf]}>
      <View style={styles.agendaHeaderRow}>
        <Text style={TYPOGRAPHY.sectionTitle}>Agenda {selectedDisplay}</Text>
        <View style={styles.agendaCountBadge}>
          <AnimatedNumber
            value={selectedDayTasks.length}
            reduceMotion={reduceMotion}
            style={styles.agendaCountText}
          />
        </View>
      </View>

      {selectedDayTasks.length === 0 ? (
        <StateFeedbackCard
          variant="empty"
          iconName="calendar"
          title={`Tidak ada pekerjaan tercatat pada ${selectedDisplay}`}
          message="Pilih tanggal bertanda pada kalender di atas atau tambahkan jadwal tugas baru di tanggal ini."
          actionLabel="Jadwalkan Tugas di Tanggal Ini"
          onAction={() => onOpenCreateTask(selectedDate)}
        />
      ) : (
        <View style={styles.agendaList}>
          {selectedDayTasks.map((task, idx) => (
            <MotionStaggerItem
              key={task.id}
              index={idx}
              itemKey={`sched-${selectedDate}-${task.id}`}
              reduceMotion={reduceMotion}
            >
              <NotchedTaskCard
                task={task}
                reduceMotion={reduceMotion}
                cardTitleSize={layout.cardTitleSize}
                onPressCard={onOpenEditTask}
                onPressDetail={onOpenEditTask}
                onQuickToggleStatus={onQuickCycleStatus}
                onStepProgress={onStepProgress}
              />
            </MotionStaggerItem>
          ))}
        </View>
      )}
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
        showAddButton={false}
        onPressAvatar={onOpenRename}
        onPressBell={onOpenNotifications}
        subtitle={`Tanggal dipilih • ${selectedDisplay}`}
      />

      <Text
        accessibilityRole="header"
        style={[
          TYPOGRAPHY.screenTitle,
          styles.pageHeading,
          { fontSize: layout.screenTitleSize },
        ]}
      >
        Task schedule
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
          message="Memuat kalender dan jadwal dari SQLite..."
        />
      ) : dbStatus === 'error' || summaryError ? (
        <StateFeedbackCard
          variant="error"
          title="Gagal memuat jadwal kalender"
          message={errorMessage || summaryError}
          actionLabel="Coba Muat Ulang"
          onAction={() => {
            onReload?.();
            refreshMonthSummary();
          }}
        />
      ) : (
        <View style={[styles.bodySplit, layout.isTablet && styles.bodySplitRow]}>
          {calendarSection}
          {agendaSection}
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
  bodySplit: {
    gap: SPACING.lg,
  },
  bodySplitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  paneHalf: {
    flex: 1,
  },
  calendarPane: {
    gap: SPACING.sm,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.md,
    paddingTop: SPACING.xxs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.pill,
  },
  legendLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
  },
  agendaPane: {
    gap: SPACING.sm,
  },
  agendaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  agendaCountBadge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaCountText: {
    ...TYPOGRAPHY.badgeNumber,
    fontSize: 12,
    ...TABULAR_NUMS,
  },
  agendaList: {
    gap: SPACING.sm,
  },
});
