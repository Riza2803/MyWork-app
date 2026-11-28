import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import HeaderBar from '../components/HeaderBar';
import NotchedTaskCard from '../components/NotchedTaskCard';
import StateFeedbackCard from '../components/StateFeedbackCard';
import TeamProgressCard from '../components/TeamProgressCard';
import { formatDisplayDate, toIsoDateString } from '../db/taskRepo';
import AnimatedNumber from '../motion/AnimatedNumber';
import {
  MotionListGroup,
  MotionStaggerItem,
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

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FILTER_ITEMS = Object.freeze([
  { key: 'all', label: 'Semua' },
  { key: 'in_review', label: 'In review' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'urgent', label: 'Urgent' },
  { key: 'completed', label: 'Completed' },
]);

export default function TasksScreen({
  profile,
  tasks = [],
  counts = { in_progress: 0, in_review: 0, urgent: 0, completed: 0, total: 0 },
  activeReminderCount = 0,
  dbStatus = 'ready',
  errorMessage = '',
  reduceMotion = false,
  toastMessage = '',
  presetFilter = 'all',
  onReload,
  onOpenRename,
  onOpenCreateTask,
  onQuickCreateTask,
  onOpenEditTask,
  onQuickCycleStatus,
  onStepProgress,
  onOpenNotifications,
}) {
  const layout = useResponsiveLayout();
  const [selectedStatus, setSelectedStatus] = useState(presetFilter || 'all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  useEffect(() => {
    if (presetFilter) {
      setSelectedStatus(presetFilter);
    }
  }, [presetFilter]);

  const todayIso = toIsoDateString(new Date());
  const todayTasks = useMemo(() => {
    const exactToday = tasks.filter((t) => t.taskDate === todayIso);
    return exactToday.length > 0 ? exactToday : tasks;
  }, [tasks, todayIso]);

  const filteredTasks = useMemo(() => {
    const q = String(searchQuery).trim().toLowerCase();
    return tasks.filter((item) => {
      if (selectedStatus !== 'all' && item.status !== selectedStatus) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, selectedStatus, searchQuery]);

  const animateLayoutIfAllowed = useCallback(() => {
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
  }, [reduceMotion]);

  const handleSelectFilter = (key) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    animateLayoutIfAllowed();
    setSelectedStatus(key);
  };

  const handleResetFilters = () => {
    animateLayoutIfAllowed();
    setSelectedStatus('all');
    setSearchQuery('');
    setSearchOpen(false);
  };

  const handleSubmitQuickTask = async () => {
    const cleaned = String(quickTitle).trim();
    if (!cleaned || quickSaving || typeof onQuickCreateTask !== 'function') {
      return;
    }
    setQuickSaving(true);
    try {
      await onQuickCreateTask(cleaned);
      setQuickTitle('');
    } finally {
      setQuickSaving(false);
    }
  };

  useEffect(() => {
    if (!searchOpen && searchQuery) {
      setSearchQuery('');
    }
  }, [searchOpen, searchQuery]);

  const getCountForFilter = (key) => {
    if (key === 'all') return counts.total ?? tasks.length;
    return counts[key] ?? 0;
  };

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <HeaderBar
        profile={profile}
        activeReminderCount={activeReminderCount}
        onPressAvatar={onOpenRename}
        onPressAdd={onOpenCreateTask}
        onPressBell={onOpenNotifications}
        subtitle={`Hari ini • ${formatDisplayDate(todayIso)}`}
      />

      <MotionToastPresence visible={Boolean(toastMessage)} message={toastMessage}>
        <View accessibilityLiveRegion="polite" style={styles.toastBanner}>
          <Feather name="check" size={15} color={COLORS.inkPrimary} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      </MotionToastPresence>

      <View style={styles.filterStripRow}>
        <Pressable
          onPress={() => {
            animateLayoutIfAllowed();
            setSearchOpen((prev) => !prev);
          }}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityState={{ expanded: searchOpen }}
          accessibilityLabel={
            searchOpen ? 'Tutup kolom pencarian tugas' : 'Cari tugas'
          }
          style={({ pressed }) => [
            styles.searchToggleCircle,
            searchOpen && styles.searchToggleCircleActive,
            pressed && styles.pressed,
          ]}
        >
          <Feather
            name={searchOpen ? 'x' : 'sliders'}
            size={18}
            color={searchOpen ? COLORS.inkOnCharcoal : COLORS.inkPrimary}
          />
        </Pressable>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          {FILTER_ITEMS.map((item) => {
            const isSelected = selectedStatus === item.key;
            const countVal = getCountForFilter(item.key);
            return (
              <Pressable
                key={item.key}
                onPress={() => handleSelectFilter(item.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Filter ${item.label}, ${countVal} tugas`}
                style={({ pressed }) => [
                  styles.filterPill,
                  isSelected && styles.filterPillActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    isSelected && styles.filterPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
                <View
                  style={[
                    styles.filterCountBadge,
                    isSelected ? styles.filterCountBadgeActive : null,
                  ]}
                >
                  <AnimatedNumber
                    value={countVal}
                    reduceMotion={reduceMotion}
                    style={styles.filterCountText}
                  />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {searchOpen ? (
        <View style={styles.searchBarWrap}>
          <Feather name="search" size={16} color={COLORS.inkSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari judul atau deskripsi tugas..."
            placeholderTextColor={COLORS.inkSecondary}
            accessibilityLabel="Cari judul atau deskripsi tugas"
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={TOUCH.hitSlopSmall}
              accessibilityRole="button"
              accessibilityLabel="Bersihkan kata pencarian"
            >
              <Feather name="x-circle" size={16} color={COLORS.inkSecondary} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.quickAddWrap}>
        <Text style={styles.quickAddLabel}>Tambah tugas cepat hari ini</Text>
        <View style={styles.quickAddRow}>
          <TextInput
            value={quickTitle}
            onChangeText={setQuickTitle}
            onSubmitEditing={handleSubmitQuickTask}
            returnKeyType="done"
            maxLength={140}
            placeholder="Contoh: Tinjau komponen autentikasi"
            placeholderTextColor={COLORS.inkSecondary}
            accessibilityLabel="Judul tugas cepat hari ini"
            style={styles.quickAddInput}
          />
          <Pressable
            onPress={handleSubmitQuickTask}
            disabled={!String(quickTitle).trim() || quickSaving}
            accessibilityRole="button"
            accessibilityLabel="Simpan Tugas Cepat"
            style={({ pressed }) => [
              styles.quickAddBtn,
              (!String(quickTitle).trim() || quickSaving) && styles.quickAddBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="plus" size={18} color={COLORS.inkOnCharcoal} />
          </Pressable>
        </View>
      </View>

      {!layout.isPhone && tasks.length > 0 ? (
        <View style={styles.wideTeamProgressWrap}>
          <TeamProgressCard
            tasks={todayTasks}
            profileDisplayName={profile?.displayName}
            reduceMotion={reduceMotion}
          />
        </View>
      ) : null}
    </View>
  );

  const renderTaskItem = ({ item, index }) => (
    <View
      style={[
        styles.itemWrapper,
        !layout.isPhone && styles.itemWrapperMultiCol,
      ]}
    >
      <MotionStaggerItem
        index={index}
        itemKey={`task-${item.id}`}
        reduceMotion={reduceMotion}
      >
        <NotchedTaskCard
          task={item}
          reduceMotion={reduceMotion}
          cardTitleSize={layout.cardTitleSize}
          onPressCard={onOpenEditTask}
          onPressDetail={onOpenEditTask}
          onQuickToggleStatus={onQuickCycleStatus}
          onStepProgress={onStepProgress}
        />
      </MotionStaggerItem>

      {layout.isPhone && index === 0 ? (
        <View style={styles.nestedTeamProgressWrap}>
          <TeamProgressCard
            tasks={todayTasks}
            profileDisplayName={profile?.displayName}
            reduceMotion={reduceMotion}
          />
        </View>
      ) : null}
    </View>
  );

  const renderEmptyComponent = () => {
    if (dbStatus === 'loading') {
      return (
        <StateFeedbackCard
          variant="loading"
          skeletonCount={3}
          message="Memuat daftar tugas dari SQLite..."
        />
      );
    }

    if (dbStatus === 'error') {
      return (
        <StateFeedbackCard
          variant="error"
          title="Gagal memuat daftar tugas"
          message={errorMessage}
          actionLabel="Coba Muat Ulang"
          onAction={onReload}
        />
      );
    }

    if (tasks.length === 0) {
      return (
        <View style={styles.emptyWithTeamWrap}>
          <TeamProgressCard
            tasks={[]}
            profileDisplayName={profile?.displayName}
            reduceMotion={reduceMotion}
          />
          <StateFeedbackCard
            variant="empty"
            iconName="plus-circle"
            title="Belum ada tugas tercatat"
            message="Ketik pada kolom Tambah Tugas Cepat di atas atau buka form lengkap untuk mencatat pekerjaan pertama Anda."
            actionLabel="Tambah Tugas Lengkap"
            onAction={onOpenCreateTask}
          />
        </View>
      );
    }

    return (
      <StateFeedbackCard
        variant="empty"
        iconName="filter"
        title={`Tidak ada tugas pada filter "${STATUS_META[selectedStatus]?.label || selectedStatus}"`}
        message="Ubah kata pencarian atau kembalikan filter ke Semua untuk melihat seluruh tugas."
        actionLabel="Reset Filter"
        onAction={handleResetFilters}
      />
    );
  };

  const numColumns = layout.isPhone ? 1 : 2;

  return (
    <MotionListGroup id="tasks-screen-list">
      <FlatList
        key={`tasks-grid-${numColumns}`}
        data={dbStatus === 'ready' ? filteredTasks : []}
        numColumns={numColumns}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderTaskItem}
        renderScrollComponent={(scrollProps) => (
          <SmoothScrollView reduceMotion={reduceMotion} {...scrollProps} />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyComponent}
        columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContainer,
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
      />
    </MotionListGroup>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  headerSection: {
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.accentLime,
    borderRadius: RADIUS.subcard,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  toastText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkPrimary,
  },
  filterStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  searchToggleCircle: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchToggleCircleActive: {
    backgroundColor: COLORS.surfaceCharcoal,
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingRight: SPACING.sm,
  },
  filterPill: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    paddingLeft: SPACING.md,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  filterPillActive: {
    backgroundColor: COLORS.accentLimeSoft,
  },
  filterPillText: {
    ...TYPOGRAPHY.pillLabel,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  filterPillTextActive: {
    fontFamily: FONTS.semiBold,
  },
  filterCountBadge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountBadgeActive: {
    backgroundColor: COLORS.accentLime,
  },
  filterCountText: {
    ...TYPOGRAPHY.badgeNumber,
    fontSize: 12,
  },
  searchBarWrap: {
    minHeight: TOUCH.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: SPACING.md,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.inkPrimary,
    paddingVertical: 8,
  },
  quickAddWrap: {
    gap: 4,
  },
  quickAddLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkPrimary,
    fontFamily: FONTS.medium,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  quickAddInput: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: SPACING.md,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  quickAddBtn: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddBtnDisabled: {
    opacity: 0.45,
  },
  wideTeamProgressWrap: {
    marginTop: SPACING.xxs,
  },
  columnWrapper: {
    gap: SPACING.sm,
  },
  itemWrapper: {
    marginBottom: SPACING.sm,
  },
  itemWrapperMultiCol: {
    flex: 1,
  },
  nestedTeamProgressWrap: {
    marginTop: SPACING.sm,
  },
  emptyWithTeamWrap: {
    gap: SPACING.sm,
  },
  pressed: {
    opacity: 0.84,
  },
});
