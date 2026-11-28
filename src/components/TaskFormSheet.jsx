import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  createTask,
  deleteTask,
  formatDisplayDate,
  toIsoDateString,
  updateTask,
} from '../db/taskRepo';
import {
  cancelTaskReminder,
  scheduleTaskReminder,
} from '../services/notificationService';
import { syncHomeWidget } from '../services/widgetSyncService';
import {
  CARD_THEMES,
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  STATUS_META,
  TABULAR_NUMS,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

const PRIORITY_OPTIONS = Object.freeze([
  { key: 'high', label: 'High' },
  { key: 'medium', label: 'Medium' },
  { key: 'low', label: 'Low' },
]);

const TIME_SLOTS = Object.freeze([
  { label: '09:00 - 10:30', start: '09:00', end: '10:30' },
  { label: '10:00 - 17:30', start: '10:00', end: '17:30' },
  { label: '13:00 - 15:00', start: '13:00', end: '15:00' },
  { label: '19:00 - 20:30', start: '19:00', end: '20:30' },
]);

const PROGRESS_PRESETS = Object.freeze([0, 25, 50, 75, 100]);
const REMINDER_MINUTES = Object.freeze([0, 5, 15, 30, 60]);

function shiftIsoDate(isoStr, deltaDays) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  base.setDate(base.getDate() + deltaDays);
  return toIsoDateString(base);
}

function isValidCalendarDate(isoStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function parseHhMm(str) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(str || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export default function TaskFormSheet({
  visible = false,
  initialTask = null,
  defaultDate,
  profile,
  onClose,
  onSaved,
  onDeleted,
}) {
  const layout = useResponsiveLayout();
  const isEditing = Boolean(initialTask?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskDate, setTaskDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('17:30');
  const [status, setStatus] = useState('in_progress');
  const [priority, setPriority] = useState('high');
  const [cardColor, setCardColor] = useState('charcoal');
  const [progressPct, setProgressPct] = useState(25);
  const [teamCount, setTeamCount] = useState(1);
  const [teamInitials, setTeamInitials] = useState('');
  const [reviewCount, setReviewCount] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(15);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const todayIso = toIsoDateString(new Date());

    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setTaskDate(initialTask.taskDate || todayIso);
      setStartTime(initialTask.startTime || '09:00');
      setEndTime(initialTask.endTime || '10:30');
      setStatus(initialTask.status || 'in_progress');
      setPriority(initialTask.priority || 'medium');
      setCardColor(initialTask.cardColor || 'charcoal');
      setProgressPct(Number(initialTask.progressPct ?? 0));
      setTeamCount(Number(initialTask.teamCount ?? 1));
      setTeamInitials(initialTask.teamInitials || '');
      setReviewCount(Number(initialTask.reviewCount ?? 0));
      setReminderEnabled(Boolean(initialTask.reminderEnabled));
      setReminderMinutesBefore(Number(initialTask.reminderMinutesBefore ?? 15));
    } else {
      setTitle('');
      setDescription('');
      setTaskDate(defaultDate || todayIso);
      setStartTime('10:00');
      setEndTime('17:30');
      setStatus('in_progress');
      setPriority('high');
      setCardColor('charcoal');
      setProgressPct(25);
      setTeamCount(1);
      setTeamInitials('');
      setReviewCount(0);
      setReminderEnabled(profile?.notificationsEnabled ?? true);
      setReminderMinutesBefore(profile?.defaultReminderMinutes ?? 15);
    }

    setErrors({});
    setSaving(false);
    setConfirmingDelete(false);
  }, [visible, initialTask, defaultDate, profile]);

  const clearFieldError = (field) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const validateForm = () => {
    const next = {};
    const cleanTitle = String(title).trim();
    if (!cleanTitle || cleanTitle.length > 140) {
      next.title = 'Judul tugas wajib diisi (1 sampai 140 karakter).';
    }

    if (!isValidCalendarDate(taskDate)) {
      next.taskDate = 'Gunakan tanggal valid format YYYY-MM-DD (misal 2026-11-28).';
    }

    const startMin = parseHhMm(startTime);
    const endMin = parseHhMm(endTime);
    if (startMin === null) {
      next.startTime = 'Jam mulai wajib format HH:MM (misal 09:00).';
    }
    if (endMin === null) {
      next.endTime = 'Jam selesai wajib format HH:MM (misal 17:30).';
    }
    if (startMin !== null && endMin !== null && endMin < startMin) {
      next.endTime = 'Jam selesai tidak boleh lebih awal dari jam mulai.';
    }

    if (!Number.isInteger(progressPct) || progressPct < 0 || progressPct > 100) {
      next.progressPct = 'Progres wajib bilangan bulat 0 sampai 100.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        taskDate,
        startTime,
        endTime,
        status,
        priority,
        cardColor,
        progressPct: status === 'completed' ? 100 : progressPct,
        teamCount,
        teamInitials,
        reviewCount,
        reminderEnabled,
        reminderMinutesBefore,
      };

      const savedTask = isEditing
        ? await updateTask(initialTask.id, payload)
        : await createTask(payload);

      const reminderSync = await scheduleTaskReminder(savedTask);
      await syncHomeWidget();

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }

      if (typeof onSaved === 'function') {
        onSaved(savedTask, isEditing ? 'updated' : 'created', reminderSync);
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err?.message || 'Gagal menyimpan tugas ke SQLite.',
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isEditing) return;
    setSaving(true);
    try {
      if (initialTask.scheduledNotificationId) {
        await cancelTaskReminder(initialTask.scheduledNotificationId);
      }
      await deleteTask(initialTask.id);
      await syncHomeWidget();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
      }
      if (typeof onDeleted === 'function') {
        onDeleted(initialTask);
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err?.message || 'Gagal menghapus tugas.',
      }));
    } finally {
      setSaving(false);
    }
  };

  const todayIso = toIsoDateString(new Date());
  const tomorrowIso = shiftIsoDate(todayIso, 1);
  const nextWeekIso = shiftIsoDate(todayIso, 7);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          !layout.isPhone && styles.backdropCentered,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup latar belakang form tugas"
        />

        <View
          style={[
            styles.sheetContainer,
            layout.isPhone
              ? {
                  borderTopLeftRadius: RADIUS.sheetTop,
                  borderTopRightRadius: RADIUS.sheetTop,
                  paddingBottom: Math.max(SPACING.lg, layout.insets.bottom + SPACING.sm),
                }
              : styles.dialogSheet,
          ]}
        >
          <View style={styles.sheetHeader}>
            <View style={styles.headerTextWrap}>
              <Text accessibilityRole="header" style={TYPOGRAPHY.sectionTitle}>
                {isEditing ? 'Sunting tugas' : 'Tambah tugas baru'}
              </Text>
              <Text style={TYPOGRAPHY.captionTabular}>
                {isValidCalendarDate(taskDate)
                  ? `Jadwal: ${formatDisplayDate(taskDate)}`
                  : 'Lengkapi rincian tugas'}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={TOUCH.hitSlopSmall}
              accessibilityRole="button"
              accessibilityLabel="Tutup form tugas"
              style={({ pressed }) => [
                styles.closeCircle,
                pressed && styles.pressed,
              ]}
            >
              <Feather name="x" size={18} color={COLORS.inkPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.formScrollContent}
          >
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Judul tugas</Text>
              <TextInput
                value={title}
                onChangeText={(val) => {
                  setTitle(val);
                  clearFieldError('title');
                }}
                maxLength={140}
                placeholder="Contoh: Desain alur registrasi pengguna"
                placeholderTextColor={COLORS.inkSecondary}
                accessibilityLabel="Judul tugas"
                style={[
                  styles.input,
                  Boolean(errors.title) && styles.inputError,
                ]}
              />
              {errors.title ? (
                <Text style={styles.errorText}>{errors.title}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Deskripsi singkat</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={2}
                placeholder="Contoh: Susun validasi input dan penyimpanan SQLite"
                placeholderTextColor={COLORS.inkSecondary}
                accessibilityLabel="Deskripsi singkat"
                style={[styles.input, styles.multilineInput]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Tanggal tugas</Text>
              <View style={styles.datePickerRow}>
                <Pressable
                  onPress={() => {
                    setTaskDate((prev) => shiftIsoDate(prev, -1));
                    clearFieldError('taskDate');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Mundurkan tanggal 1 hari"
                  style={({ pressed }) => [
                    styles.stepCircleBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="chevron-left" size={18} color={COLORS.inkPrimary} />
                </Pressable>

                <TextInput
                  value={taskDate}
                  onChangeText={(val) => {
                    setTaskDate(val);
                    clearFieldError('taskDate');
                  }}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={COLORS.inkSecondary}
                  accessibilityLabel="Tanggal tugas format YYYY-MM-DD"
                  style={[
                    styles.input,
                    styles.dateInputFlex,
                    Boolean(errors.taskDate) && styles.inputError,
                  ]}
                />

                <Pressable
                  onPress={() => {
                    setTaskDate((prev) => shiftIsoDate(prev, 1));
                    clearFieldError('taskDate');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Majukan tanggal 1 hari"
                  style={({ pressed }) => [
                    styles.stepCircleBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="chevron-right" size={18} color={COLORS.inkPrimary} />
                </Pressable>
              </View>

              <View style={styles.chipRow}>
                {[
                  { label: 'Hari ini', iso: todayIso },
                  { label: 'Besok', iso: tomorrowIso },
                  { label: '+7 hari', iso: nextWeekIso },
                ].map((opt) => {
                  const active = taskDate === opt.iso;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => {
                        setTaskDate(opt.iso);
                        clearFieldError('taskDate');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`Pilih tanggal ${opt.label}`}
                      style={({ pressed }) => [
                        styles.quickChip,
                        active && styles.quickChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          active && styles.quickChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.taskDate ? (
                <Text style={styles.errorText}>{errors.taskDate}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Jam mulai & jam selesai</Text>
              <View style={styles.twoColRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.subLabel}>Jam mulai</Text>
                  <TextInput
                    value={startTime}
                    onChangeText={(val) => {
                      setStartTime(val);
                      clearFieldError('startTime');
                      clearFieldError('endTime');
                    }}
                    placeholder="09:00"
                    placeholderTextColor={COLORS.inkSecondary}
                    accessibilityLabel="Jam mulai format HH:MM"
                    style={[
                      styles.input,
                      styles.tabularInput,
                      Boolean(errors.startTime) && styles.inputError,
                    ]}
                  />
                </View>

                <View style={styles.halfCol}>
                  <Text style={styles.subLabel}>Jam selesai</Text>
                  <TextInput
                    value={endTime}
                    onChangeText={(val) => {
                      setEndTime(val);
                      clearFieldError('endTime');
                    }}
                    placeholder="17:30"
                    placeholderTextColor={COLORS.inkSecondary}
                    accessibilityLabel="Jam selesai format HH:MM"
                    style={[
                      styles.input,
                      styles.tabularInput,
                      Boolean(errors.endTime) && styles.inputError,
                    ]}
                  />
                </View>
              </View>

              <View style={styles.chipRow}>
                {TIME_SLOTS.map((slot) => {
                  const selected =
                    startTime === slot.start && endTime === slot.end;
                  return (
                    <Pressable
                      key={slot.label}
                      onPress={() => {
                        setStartTime(slot.start);
                        setEndTime(slot.end);
                        clearFieldError('startTime');
                        clearFieldError('endTime');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Slot jam ${slot.label}`}
                      style={({ pressed }) => [
                        styles.quickChip,
                        selected && styles.quickChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          selected && styles.quickChipTextActive,
                        ]}
                      >
                        {slot.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.startTime ? (
                <Text style={styles.errorText}>{errors.startTime}</Text>
              ) : null}
              {errors.endTime ? (
                <Text style={styles.errorText}>{errors.endTime}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Status tugas</Text>
              <View style={styles.chipRow}>
                {Object.values(STATUS_META).map((meta) => {
                  const selected = status === meta.key;
                  return (
                    <Pressable
                      key={meta.key}
                      onPress={() => {
                        setStatus(meta.key);
                        if (meta.key === 'completed') setProgressPct(100);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Status ${meta.label}`}
                      style={({ pressed }) => [
                        styles.choicePill,
                        { backgroundColor: meta.pillBg },
                        selected && styles.choicePillSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          { color: meta.pillText },
                          selected && styles.choicePillTextSelected,
                        ]}
                      >
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Prioritas</Text>
              <View style={styles.chipRow}>
                {PRIORITY_OPTIONS.map((opt) => {
                  const selected = priority === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setPriority(opt.key)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Prioritas ${opt.label}`}
                      style={({ pressed }) => [
                        styles.quickChip,
                        selected && styles.quickChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          selected && styles.quickChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Tema warna kartu</Text>
              <View style={styles.chipRow}>
                {Object.values(CARD_THEMES).map((theme) => {
                  const selected = cardColor === theme.key;
                  return (
                    <Pressable
                      key={theme.key}
                      onPress={() => setCardColor(theme.key)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Warna kartu ${theme.label}`}
                      style={({ pressed }) => [
                        styles.choicePill,
                        { backgroundColor: theme.background },
                        selected && styles.choicePillSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          { color: theme.foreground },
                          selected && styles.choicePillTextSelected,
                        ]}
                      >
                        {theme.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Progres pengerjaan ({progressPct}%)</Text>
              <View style={styles.chipRow}>
                <Pressable
                  onPress={() => setProgressPct((p) => Math.max(0, p - 10))}
                  accessibilityRole="button"
                  accessibilityLabel="Kurangi progres 10 persen"
                  style={({ pressed }) => [
                    styles.stepCircleBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="minus" size={16} color={COLORS.inkPrimary} />
                </Pressable>

                {PROGRESS_PRESETS.map((pct) => {
                  const selected = progressPct === pct;
                  return (
                    <Pressable
                      key={pct}
                      onPress={() => setProgressPct(pct)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Atur progres ${pct} persen`}
                      style={({ pressed }) => [
                        styles.quickChip,
                        selected && styles.quickChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          selected && styles.quickChipTextActive,
                        ]}
                      >
                        {pct}%
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  onPress={() => setProgressPct((p) => Math.min(100, p + 10))}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah progres 10 persen"
                  style={({ pressed }) => [
                    styles.stepCircleBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="plus" size={16} color={COLORS.inkPrimary} />
                </Pressable>
              </View>
              {errors.progressPct ? (
                <Text style={styles.errorText}>{errors.progressPct}</Text>
              ) : null}
            </View>

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>Jumlah tim</Text>
                <View style={styles.stepperBox}>
                  <Pressable
                    onPress={() => setTeamCount((c) => Math.max(1, c - 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Kurangi jumlah tim"
                    style={styles.stepSmallBtn}
                  >
                    <Feather name="minus" size={16} color={COLORS.inkPrimary} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{teamCount}</Text>
                  <Pressable
                    onPress={() => setTeamCount((c) => Math.min(50, c + 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah jumlah tim"
                    style={styles.stepSmallBtn}
                  >
                    <Feather name="plus" size={16} color={COLORS.inkPrimary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.halfCol}>
                <Text style={styles.label}>Jumlah ulasan</Text>
                <View style={styles.stepperBox}>
                  <Pressable
                    onPress={() => setReviewCount((c) => Math.max(0, c - 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Kurangi jumlah ulasan"
                    style={styles.stepSmallBtn}
                  >
                    <Feather name="minus" size={16} color={COLORS.inkPrimary} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{reviewCount}</Text>
                  <Pressable
                    onPress={() => setReviewCount((c) => Math.min(99, c + 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah jumlah ulasan"
                    style={styles.stepSmallBtn}
                  >
                    <Feather name="plus" size={16} color={COLORS.inkPrimary} />
                  </Pressable>
                </View>
              </View>
            </View>

            {teamCount > 1 ? (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Inisial rekan tim (opsional)</Text>
                <TextInput
                  value={teamInitials}
                  onChangeText={setTeamInitials}
                  maxLength={24}
                  placeholder="Contoh: DN, AK"
                  placeholderTextColor={COLORS.inkSecondary}
                  accessibilityLabel="Inisial rekan tim"
                  style={styles.input}
                />
              </View>
            ) : null}

            <View style={styles.reminderCard}>
              <View style={styles.reminderToggleRow}>
                <View style={styles.reminderTextWrap}>
                  <Text style={styles.label}>Pengingat tugas</Text>
                  <Text style={TYPOGRAPHY.caption}>
                    Jadwalkan notifikasi lokal sebelum jam mulai
                  </Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
                  trackColor={{
                    false: COLORS.borderSubtle,
                    true: COLORS.accentLime,
                  }}
                  thumbColor={COLORS.surfaceCharcoal}
                  accessibilityLabel="Sakelar pengingat tugas"
                />
              </View>

              {reminderEnabled ? (
                <View style={styles.chipRow}>
                  {REMINDER_MINUTES.map((mins) => {
                    const selected = reminderMinutesBefore === mins;
                    const text = mins === 0 ? 'Tepat waktu' : `${mins} mnt`;
                    return (
                      <Pressable
                        key={mins}
                        onPress={() => setReminderMinutesBefore(mins)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        accessibilityLabel={`Ingatkan ${text} sebelum mulai`}
                        style={({ pressed }) => [
                          styles.quickChip,
                          selected && styles.quickChipActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.quickChipText,
                            selected && styles.quickChipTextActive,
                          ]}
                        >
                          {text}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {errors.submit ? (
              <Text style={styles.errorText}>{errors.submit}</Text>
            ) : null}

            {isEditing ? (
              confirmingDelete ? (
                <View style={styles.deleteConfirmBox}>
                  <Text style={styles.deleteConfirmText}>
                    Hapus tugas "{initialTask?.title}" secara permanen?
                  </Text>
                  <View style={styles.deleteConfirmActions}>
                    <Pressable
                      onPress={() => setConfirmingDelete(false)}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityLabel="Batal menghapus tugas"
                      style={styles.cancelDeleteBtn}
                    >
                      <Text style={styles.secondaryBtnText}>Batal</Text>
                    </Pressable>
                    <Pressable
                      onPress={handleConfirmDelete}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityLabel="Ya, Hapus Tugas"
                      style={styles.confirmDeleteBtn}
                    >
                      <Text style={styles.confirmDeleteBtnText}>
                        Ya, Hapus Tugas
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => setConfirmingDelete(true)}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus Tugas"
                  style={({ pressed }) => [
                    styles.deleteTriggerBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="trash-2" size={16} color={COLORS.destructive} />
                  <Text style={styles.deleteTriggerText}>Hapus Tugas</Text>
                </Pressable>
              )
            ) : null}
          </ScrollView>

          <View style={styles.footerActions}>
            <Pressable
              onPress={onClose}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Batal"
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryBtnText}>Batal</Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel={
                isEditing ? 'Simpan Perubahan' : 'Tambah Tugas'
              }
              style={({ pressed }) => [
                styles.primaryBtn,
                saving && styles.disabledBtn,
                pressed && !saving && styles.pressed,
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {saving
                  ? 'Menyimpan...'
                  : isEditing
                    ? 'Simpan Perubahan'
                    : 'Tambah Tugas'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  sheetContainer: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: COLORS.surfacePage,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  dialogSheet: {
    maxWidth: 540,
    borderRadius: RADIUS.card,
    paddingBottom: SPACING.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  closeCircle: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScrollContent: {
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    ...TYPOGRAPHY.pillLabel,
    color: COLORS.inkPrimary,
  },
  subLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  input: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.inkPrimary,
  },
  tabularInput: {
    ...TABULAR_NUMS,
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: COLORS.destructive,
    backgroundColor: COLORS.destructiveSoft,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.destructive,
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  dateInputFlex: {
    flex: 1,
    ...TABULAR_NUMS,
  },
  stepCircleBtn: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    alignItems: 'center',
  },
  quickChip: {
    minHeight: TOUCH.minTarget,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipActive: {
    backgroundColor: COLORS.accentLime,
    borderColor: COLORS.inkPrimary,
  },
  quickChipText: {
    ...TYPOGRAPHY.captionTabular,
    fontSize: 13,
    color: COLORS.inkPrimary,
  },
  quickChipTextActive: {
    fontFamily: FONTS.semiBold,
  },
  choicePill: {
    minHeight: TOUCH.minTarget,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  choicePillSelected: {
    borderColor: COLORS.inkPrimary,
  },
  choicePillText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  choicePillTextSelected: {
    fontFamily: FONTS.semiBold,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfCol: {
    flex: 1,
    gap: 6,
  },
  stepperBox: {
    minHeight: TOUCH.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 4,
  },
  stepSmallBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    ...TYPOGRAPHY.badgeNumber,
    fontSize: 15,
  },
  reminderCard: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.subcard,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  reminderToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  reminderTextWrap: {
    flex: 1,
    gap: 2,
  },
  deleteTriggerBtn: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.destructive,
    backgroundColor: COLORS.destructiveSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  deleteTriggerText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.destructive,
  },
  deleteConfirmBox: {
    backgroundColor: COLORS.destructiveSoft,
    borderRadius: RADIUS.subcard,
    borderWidth: 1,
    borderColor: COLORS.destructive,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  deleteConfirmText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkPrimary,
  },
  deleteConfirmActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  cancelDeleteBtn: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtn: {
    flex: 1.3,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.destructive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.inkOnCharcoal,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  primaryBtn: {
    flex: 1.5,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.inkOnCharcoal,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.84,
  },
});
