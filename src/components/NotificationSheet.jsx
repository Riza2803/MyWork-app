import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import StateFeedbackCard from './StateFeedbackCard';
import { formatTimeAmPm } from './NotchedTaskCard';
import { formatDisplayDate } from '../db/taskRepo';
import SmoothScrollView from '../motion/SmoothScrollView';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

function formatTriggerTimestamp(isoStr) {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return String(isoStr || '');
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const y = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${d}.${m}.${y} • ${hh}:${mm}`;
}

// Hanya menampilkan jadwal pengingat aktif yang akan datang dari tabel tasks (tanpa menyimpan riwayat).
export default function NotificationSheet({
  visible = false,
  upcomingReminders = [],
  reduceMotion = false,
  onClose,
  onSelectTask,
  onCreateTask,
}) {
  const layout = useResponsiveLayout();

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          !layout.isPhone && styles.backdropCentered,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup latar belakang jadwal pengingat"
        />

        <View
          style={[
            styles.sheetCard,
            layout.isPhone
              ? {
                  borderTopLeftRadius: RADIUS.sheetTop,
                  borderTopRightRadius: RADIUS.sheetTop,
                  paddingBottom: Math.max(
                    SPACING.lg,
                    layout.insets.bottom + SPACING.sm
                  ),
                }
              : styles.dialogCard,
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text accessibilityRole="header" style={TYPOGRAPHY.sectionTitle}>
                Pengingat aktif
              </Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {upcomingReminders.length} terjadwal
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={TOUCH.hitSlopSmall}
              accessibilityRole="button"
              accessibilityLabel="Tutup jendela pengingat aktif"
              style={({ pressed }) => [
                styles.closeCircle,
                pressed && styles.pressed,
              ]}
            >
              <Feather name="x" size={18} color={COLORS.inkPrimary} />
            </Pressable>
          </View>

          <SmoothScrollView
            reduceMotion={reduceMotion}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollList}
          >
            {upcomingReminders.length === 0 ? (
              <StateFeedbackCard
                variant="empty"
                iconName="bell"
                title="Tidak ada pengingat mendatang"
                message="Jadwalkan tugas di waktu mendatang dengan sakelar Pengingat aktif untuk menerima notifikasi tepat waktu."
                actionLabel="Tambah Tugas Baru"
                onAction={() => {
                  onClose?.();
                  onCreateTask?.();
                }}
              />
            ) : (
              upcomingReminders.map((entry) => {
                const { task } = entry;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => {
                      triggerHaptic();
                      onClose?.();
                      onSelectTask?.(task);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Pengingat tugas ${task.title}, akan berbunyi pada ${formatTriggerTimestamp(entry.triggerIso)}`}
                    style={({ pressed }) => [
                      styles.itemCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.upcomingIconCircle}>
                      <Feather
                        name="clock"
                        size={16}
                        color={COLORS.inkPrimary}
                      />
                    </View>

                    <View style={styles.itemBodyCol}>
                      <Text numberOfLines={1} style={styles.itemTitle}>
                        {task.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.itemBody}>
                        Mulai {formatTimeAmPm(task.startTime)} (
                        {formatDisplayDate(task.taskDate)})
                      </Text>
                      <Text style={styles.itemMeta}>
                        Bunyi pengingat: {formatTriggerTimestamp(entry.triggerIso)}
                      </Text>
                    </View>

                    <Feather
                      name="chevron-right"
                      size={18}
                      color={COLORS.inkSecondary}
                    />
                  </Pressable>
                );
              })
            )}
          </SmoothScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  sheetCard: {
    width: '100%',
    maxHeight: '84%',
    backgroundColor: COLORS.surfacePage,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  dialogCard: {
    maxWidth: 480,
    borderRadius: RADIUS.card,
    paddingBottom: SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  countBadge: {
    backgroundColor: COLORS.accentLime,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countBadgeText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
  closeCircle: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollList: {
    paddingVertical: SPACING.xs,
    gap: SPACING.xs,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.subcard,
    padding: SPACING.md,
  },
  upcomingIconCircle: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBodyCol: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  itemBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  itemMeta: {
    ...TYPOGRAPHY.captionTabular,
    color: COLORS.inkSecondary,
  },
  pressed: {
    opacity: 0.84,
  },
});
