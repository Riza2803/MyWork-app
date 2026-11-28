import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  formatDisplayDate,
  getTaskById,
  listTasks,
  updateTask,
} from '../db/taskRepo';
import { formatTimeAmPm } from '../components/NotchedTaskCard';

export const REMINDER_CHANNEL_ID = 'mywork-task-reminders';
export const REMINDER_CATEGORY_ID = 'MYWORK_TASK_ACTIONS';
export const ACTION_COMPLETE_NOW = 'COMPLETE_NOW';
export const ACTION_SNOOZE_10M = 'SNOOZE_10M';

let infrastructureConfigured = false;

export function isNativeNotificationsSupported() {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

// Menghitung waktu picu lokal dari tanggal YYYY-MM-DD, jam HH:MM, dan offset menit sebelum mulai.
export function computeTaskTriggerDate(task, now = new Date()) {
  if (!task || !task.reminderEnabled || task.status === 'completed') {
    return null;
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(task.taskDate || '').trim()
  );
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(
    String(task.startTime || '').trim()
  );
  if (!dateMatch || !timeMatch) return null;

  const startLocal = new Date(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    Number(timeMatch[1]),
    Number(timeMatch[2]),
    0,
    0
  );

  const nowMs = now.getTime();
  const startMs = startLocal.getTime();
  if (startMs <= nowMs) {
    return null;
  }

  const offsetMs = Math.max(0, Number(task.reminderMinutesBefore ?? 0)) * 60_000;
  const candidateMs = startMs - offsetMs;

  if (candidateMs <= nowMs) {
    return new Date(nowMs + 5000);
  }

  return new Date(candidateMs);
}

// Menyusun daftar pengingat aktif mendatang langsung dari tabel tasks tanpa menyimpan riwayat pengingat.
export function getUpcomingRemindersFromTasks(tasks = [], now = new Date()) {
  const upcoming = [];

  for (const task of tasks) {
    const triggerDate = computeTaskTriggerDate(task, now);
    if (!triggerDate) continue;
    upcoming.push({
      task,
      taskId: task.id,
      title: task.title,
      triggerDate,
      triggerIso: triggerDate.toISOString(),
    });
  }

  upcoming.sort((a, b) => a.triggerDate.getTime() - b.triggerDate.getTime());
  return upcoming;
}

export async function configureNotificationsInfrastructure() {
  if (!isNativeNotificationsSupported() || infrastructureConfigured) {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Pengingat Tugas MyWork',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 140, 220],
      lightColor: '#CAD77F',
      sound: 'default',
      enableVibrate: true,
    });
  }

  await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY_ID, [
    {
      identifier: ACTION_COMPLETE_NOW,
      buttonTitle: 'Tandai Selesai',
      options: { opensAppToForeground: true },
    },
    {
      identifier: ACTION_SNOOZE_10M,
      buttonTitle: 'Tunda 10 Menit',
      options: { opensAppToForeground: true },
    },
  ]);

  infrastructureConfigured = true;
}

export async function getNotificationPermissionStatus() {
  if (!isNativeNotificationsSupported()) {
    return {
      supported: false,
      granted: false,
      canAskAgain: false,
      status: 'web_unsupported',
    };
  }

  const current = await Notifications.getPermissionsAsync();
  return {
    supported: true,
    granted: Boolean(current.granted),
    canAskAgain: Boolean(current.canAskAgain),
    status: String(current.status || 'undetermined'),
  };
}

export async function ensureNotificationPermissions() {
  if (!isNativeNotificationsSupported()) {
    return {
      supported: false,
      granted: false,
      status: 'web_unsupported',
      reason:
        'Notifikasi sistem hanya berjalan di perangkat Android atau iOS.',
    };
  }

  await configureNotificationsInfrastructure();

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) {
    return {
      supported: true,
      granted: true,
      status: String(existing.status),
      reason: '',
    };
  }

  if (existing.canAskAgain) {
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    if (requested.granted) {
      return {
        supported: true,
        granted: true,
        status: String(requested.status),
        reason: '',
      };
    }
  }

  return {
    supported: true,
    granted: false,
    status: 'denied',
    reason:
      'Izin notifikasi belum diaktifkan. Tugas tetap tersimpan di SQLite; buka Pengaturan Sistem bila ingin menerima bunyi pengingat.',
  };
}

export async function cancelTaskReminder(notificationId) {
  if (!notificationId || !isNativeNotificationsSupported()) {
    return false;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(String(notificationId));
    return true;
  } catch (_) {
    return false;
  }
}

export async function scheduleTaskReminder(task) {
  if (!task?.id) {
    return { scheduled: false, reason: 'invalid_task' };
  }

  if (task.scheduledNotificationId) {
    await cancelTaskReminder(task.scheduledNotificationId);
  }

  if (!task.reminderEnabled || task.status === 'completed') {
    if (task.scheduledNotificationId) {
      await updateTask(task.id, { scheduledNotificationId: null });
    }
    return { scheduled: false, reason: 'disabled_or_completed' };
  }

  const triggerDate = computeTaskTriggerDate(task);
  if (!triggerDate) {
    if (task.scheduledNotificationId) {
      await updateTask(task.id, { scheduledNotificationId: null });
    }
    return { scheduled: false, reason: 'past_time' };
  }

  const perm = await ensureNotificationPermissions();
  if (!perm.granted) {
    if (task.scheduledNotificationId) {
      await updateTask(task.id, { scheduledNotificationId: null });
    }
    return {
      scheduled: false,
      permissionDenied: perm.supported,
      reason: perm.reason,
      triggerAt: triggerDate.toISOString(),
    };
  }

  const timeInfo = `${formatTimeAmPm(task.startTime)} (${formatDisplayDate(task.taskDate)})`;
  const offsetText =
    Number(task.reminderMinutesBefore) === 0
      ? 'Dimulai sekarang'
      : `Dimulai ${task.reminderMinutesBefore} menit lagi`;
  const notifTitle = `Pengingat: ${task.title}`;
  const notifBody = `${offsetText} • Jadwal ${timeInfo}`;

  const scheduledId = await Notifications.scheduleNotificationAsync({
    content: {
      title: notifTitle,
      body: notifBody,
      sound: 'default',
      color: '#282828',
      categoryIdentifier: REMINDER_CATEGORY_ID,
      data: {
        taskId: task.id,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: REMINDER_CHANNEL_ID,
    },
  });

  await updateTask(task.id, { scheduledNotificationId: scheduledId });

  return {
    scheduled: true,
    notificationId: scheduledId,
    triggerAt: triggerDate.toISOString(),
    reason: '',
  };
}

export async function snoozeTaskReminder(taskId, minutes = 10) {
  const task = await getTaskById(taskId);
  if (!task || task.status === 'completed') {
    return { snoozed: false, reason: 'task_missing_or_completed' };
  }

  if (task.scheduledNotificationId) {
    await cancelTaskReminder(task.scheduledNotificationId);
  }

  const perm = await ensureNotificationPermissions();
  if (!perm.granted) {
    return {
      snoozed: false,
      reason: perm.reason,
    };
  }

  const safeMinutes = Math.max(1, Number(minutes) || 10);
  const triggerDate = new Date(Date.now() + safeMinutes * 60_000);
  const notifTitle = `Tunda ${safeMinutes} mnt: ${task.title}`;
  const notifBody = `Pengingat ulang tugas untuk jadwal ${formatTimeAmPm(task.startTime)}`;

  const scheduledId = await Notifications.scheduleNotificationAsync({
    content: {
      title: notifTitle,
      body: notifBody,
      sound: 'default',
      color: '#282828',
      categoryIdentifier: REMINDER_CATEGORY_ID,
      data: {
        taskId: task.id,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: safeMinutes * 60,
      repeats: false,
      channelId: REMINDER_CHANNEL_ID,
    },
  });

  await updateTask(task.id, { scheduledNotificationId: scheduledId });

  return {
    snoozed: true,
    notificationId: scheduledId,
    triggerAt: triggerDate.toISOString(),
  };
}

export async function rescheduleAllUpcomingTasks() {
  if (isNativeNotificationsSupported()) {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (_) {
      // Abaikan jika belum ada jadwal sebelumnya.
    }
  }

  const allTasks = await listTasks();
  let scheduledCount = 0;

  for (const task of allTasks) {
    if (task.status !== 'completed' && task.reminderEnabled) {
      const res = await scheduleTaskReminder({
        ...task,
        scheduledNotificationId: null,
      });
      if (res.scheduled) {
        scheduledCount += 1;
      }
    }
  }

  return { scheduledCount, totalChecked: allTasks.length };
}

export async function sendInstantTestReminder(displayName = 'Pengguna') {
  const perm = await ensureNotificationPermissions();
  if (!perm.granted) {
    return {
      sent: false,
      reason: perm.reason,
    };
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Uji pengingat MyWork',
      body: `Halo ${displayName}, saluran pengingat tugas aktif dan siap digunakan.`,
      sound: 'default',
      color: '#282828',
      data: {
        taskId: null,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      repeats: false,
      channelId: REMINDER_CHANNEL_ID,
    },
  });

  return { sent: true, reason: '' };
}
