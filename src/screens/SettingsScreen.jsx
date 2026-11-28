import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import HeaderBar from '../components/HeaderBar';
import { MotionToastPresence } from '../motion/MotionPrimitives';
import SmoothScrollView from '../motion/SmoothScrollView';
import { updateProfile } from '../db/profileRepo';
import {
  ensureNotificationPermissions,
  getNotificationPermissionStatus,
  rescheduleAllUpcomingTasks,
  sendInstantTestReminder,
} from '../services/notificationService';
import { syncHomeWidget } from '../services/widgetSyncService';
import {
  COLORS,
  FONTS,
  MOTION,
  RADIUS,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

const REMINDER_PRESETS = Object.freeze([
  { minutes: 0, label: 'Tepat waktu' },
  { minutes: 5, label: '5 mnt' },
  { minutes: 15, label: '15 mnt' },
  { minutes: 30, label: '30 mnt' },
  { minutes: 60, label: '60 mnt' },
]);

export default function SettingsScreen({
  profile,
  activeReminderCount = 0,
  reduceMotion = false,
  onProfileUpdated,
  onOpenRenameModal,
  onOpenNotifications,
  onNotificationsChanged,
}) {
  const layout = useResponsiveLayout();
  const [defaultReminderMinutes, setDefaultReminderMinutes] = useState(
    profile?.defaultReminderMinutes ?? 15
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationsEnabled ?? true
  );
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);
  const [permState, setPermState] = useState({
    supported: true,
    granted: false,
    status: 'undetermined',
  });
  const [toastText, setToastText] = useState('');

  useEffect(() => {
    getNotificationPermissionStatus()
      .then((res) => setPermState(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!profile) return;
    setDefaultReminderMinutes(profile.defaultReminderMinutes ?? 15);
    setNotificationsEnabled(Boolean(profile.notificationsEnabled));
  }, [profile]);

  useEffect(() => {
    if (!toastText) return undefined;
    const timer = setTimeout(() => setToastText(''), MOTION.toastAutoDismissMs);
    return () => clearTimeout(timer);
  }, [toastText]);

  const handleSavePreferences = async () => {
    setSubmitError('');
    setSaving(true);
    try {
      const updated = await updateProfile({
        defaultReminderMinutes,
        notificationsEnabled,
      });
      await syncHomeWidget();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
      if (typeof onProfileUpdated === 'function') {
        onProfileUpdated(updated);
      }
      setToastText('Preferensi pengingat berhasil disimpan.');
    } catch (err) {
      setSubmitError(
        err?.message || 'Gagal memperbarui preferensi pengingat di SQLite.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SmoothScrollView
      reduceMotion={reduceMotion}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: layout.safeTopPadding + SPACING.xs,
          paddingBottom: layout.safeBottomScrollPadding,
          paddingHorizontal: layout.horizontalPadding,
          maxWidth: layout.maxContentWidth,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <HeaderBar
        profile={profile}
        activeReminderCount={activeReminderCount}
        showAddButton={false}
        onPressAvatar={onOpenRenameModal}
        onPressBell={onOpenNotifications}
        subtitle="Pengaturan pengingat"
      />

      <Text
        accessibilityRole="header"
        style={[
          TYPOGRAPHY.screenTitle,
          styles.pageHeading,
          { fontSize: layout.screenTitleSize },
        ]}
      >
        Pengaturan
      </Text>

      <MotionToastPresence visible={Boolean(toastText)} message={toastText}>
        <View accessibilityLiveRegion="polite" style={styles.toastBanner}>
          <Text style={styles.toastBannerText}>{toastText}</Text>
        </View>
      </MotionToastPresence>

      <View style={styles.cardSection}>
        <Text style={TYPOGRAPHY.sectionTitle}>Preferensi pengingat</Text>
        <Text style={TYPOGRAPHY.caption}>
          Nilai bawaan saat Anda membuat tugas baru
        </Text>

        <View style={styles.switchRow}>
          <View style={styles.switchTextWrap}>
            <Text style={styles.label}>Aktifkan pengingat tugas</Text>
            <Text style={styles.helperText}>
              Menyalakan sakelar pengingat secara bawaan di form tugas
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{
              false: COLORS.borderSubtle,
              true: COLORS.accentLime,
            }}
            thumbColor={COLORS.surfaceCharcoal}
            accessibilityLabel="Aktifkan pengingat tugas secara bawaan"
          />
        </View>

        <View style={styles.fieldBlock}>
          <Text style={styles.label}>Waktu pengingat sebelum mulai</Text>
          <View style={styles.presetRow}>
            {REMINDER_PRESETS.map((item) => {
              const selected = defaultReminderMinutes === item.minutes;
              return (
                <Pressable
                  key={item.minutes}
                  onPress={() => setDefaultReminderMinutes(item.minutes)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Pengingat ${item.label} sebelum tugas dimulai`}
                  style={({ pressed }) => [
                    styles.presetChip,
                    selected && styles.presetChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      selected && styles.presetChipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

        <View style={styles.testNotifBox}>
          <View style={styles.permStatusRow}>
            <Text style={styles.label}>Status izin sistem</Text>
            <View
              style={[
                styles.permStatusPill,
                permState.granted && styles.permStatusPillGranted,
              ]}
            >
              <Text style={styles.permStatusText}>
                {!permState.supported
                  ? 'Mode Web (Nonaktif)'
                  : permState.granted
                    ? 'Diizinkan'
                    : permState.status === 'denied'
                      ? 'Ditolak'
                      : 'Belum Diminta'}
              </Text>
            </View>
          </View>

          <View style={styles.testActionsRow}>
            <Pressable
              onPress={async () => {
                setTestingNotif(true);
                try {
                  const res = await sendInstantTestReminder(
                    profile?.displayName
                  );
                  const latestPerm = await getNotificationPermissionStatus();
                  setPermState(latestPerm);
                  onNotificationsChanged?.();
                  setToastText(
                    res.sent
                      ? 'Pengingat uji dikirim (muncul dalam 2 detik).'
                      : res.reason ||
                          'Notifikasi sistem tidak didukung di platform ini.'
                  );
                } catch (err) {
                  setToastText(err?.message || 'Gagal mengirim pengingat uji.');
                } finally {
                  setTestingNotif(false);
                }
              }}
              disabled={testingNotif}
              accessibilityRole="button"
              accessibilityLabel="Uji Pengingat Instan"
              style={({ pressed }) => [
                styles.testBtn,
                testingNotif && styles.disabledBtn,
                pressed && !testingNotif && styles.pressed,
              ]}
            >
              <Text style={styles.testBtnText}>
                {testingNotif ? 'Menjadwalkan...' : 'Uji Pengingat Instan'}
              </Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                setTestingNotif(true);
                try {
                  const perm = await ensureNotificationPermissions();
                  setPermState(await getNotificationPermissionStatus());
                  const sync = await rescheduleAllUpcomingTasks();
                  onNotificationsChanged?.();
                  setToastText(
                    perm.granted
                      ? `${sync.scheduledCount} jadwal mendatang berhasil disinkronkan.`
                      : perm.reason
                  );
                } catch (err) {
                  setToastText(err?.message || 'Gagal menyinkronkan pengingat.');
                } finally {
                  setTestingNotif(false);
                }
              }}
              disabled={testingNotif}
              accessibilityRole="button"
              accessibilityLabel="Sinkronkan Ulang Jadwal"
              style={({ pressed }) => [
                styles.resyncBtn,
                testingNotif && styles.disabledBtn,
                pressed && !testingNotif && styles.pressed,
              ]}
            >
              <Text style={styles.resyncBtnText}>Sinkronkan Jadwal</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={handleSavePreferences}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Simpan Pengaturan"
          style={({ pressed }) => [
            styles.saveBtn,
            saving && styles.disabledBtn,
            pressed && !saving && styles.pressed,
          ]}
        >
          <Text style={styles.saveBtnText}>
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </Text>
        </Pressable>
      </View>
    </SmoothScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
  },
  pageHeading: {
    marginBottom: SPACING.md,
  },
  toastBanner: {
    backgroundColor: COLORS.accentLime,
    borderRadius: RADIUS.subcard,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  toastBannerText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  cardSection: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.subcard,
    padding: SPACING.lg,
    gap: SPACING.md,
    maxWidth: 620,
    width: '100%',
  },
  fieldBlock: {
    gap: 6,
  },
  label: {
    ...TYPOGRAPHY.pillLabel,
    color: COLORS.inkPrimary,
  },
  helperText: {
    ...TYPOGRAPHY.captionTabular,
    color: COLORS.inkSecondary,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.destructive,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    backgroundColor: COLORS.surfacePage,
    borderRadius: RADIUS.input,
    padding: SPACING.md,
  },
  switchTextWrap: {
    flex: 1,
    gap: 2,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  presetChip: {
    minHeight: TOUCH.minTarget,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: COLORS.accentLime,
    borderColor: COLORS.inkPrimary,
  },
  presetChipText: {
    ...TYPOGRAPHY.captionTabular,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  presetChipTextActive: {
    fontFamily: FONTS.semiBold,
  },
  testNotifBox: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: RADIUS.input,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  permStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  permStatusPill: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  permStatusPillGranted: {
    backgroundColor: COLORS.accentLime,
  },
  permStatusText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
  },
  testActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  testBtn: {
    flex: 1,
    minWidth: 148,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  testBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  resyncBtn: {
    flex: 1,
    minWidth: 140,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  resyncBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  saveBtn: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xs,
  },
  saveBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    color: COLORS.inkOnCharcoal,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.84,
  },
});
