import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Linking,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import gsap from 'gsap';
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppLoadingScreen from './src/components/AppLoadingScreen';
import FloatingTabBar from './src/components/FloatingTabBar';
import NotchedTaskCard from './src/components/NotchedTaskCard';
import NotificationSheet from './src/components/NotificationSheet';
import RenameProfileModal from './src/components/RenameProfileModal';
import StateFeedbackCard from './src/components/StateFeedbackCard';
import TaskFormSheet from './src/components/TaskFormSheet';
import TeamProgressCard from './src/components/TeamProgressCard';
import WeeklyStackedChart from './src/components/WeeklyStackedChart';
import OverviewScreen from './src/screens/OverviewScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TasksScreen from './src/screens/TasksScreen';
import { getProfile } from './src/db/profileRepo';
import {
  createTask,
  formatDisplayDate,
  getStatusCounts,
  getTaskById,
  getWeeklyWorkload,
  listTasks,
  toIsoDateString,
  toggleTaskStatus,
  updateTask,
} from './src/db/taskRepo';
import {
  ACTION_COMPLETE_NOW,
  ACTION_SNOOZE_10M,
  cancelTaskReminder,
  configureNotificationsInfrastructure,
  getUpcomingRemindersFromTasks,
  isNativeNotificationsSupported,
  scheduleTaskReminder,
  snoozeTaskReminder,
} from './src/services/notificationService';
import { syncHomeWidget } from './src/services/widgetSyncService';
import { MotionScreenTransition } from './src/motion/MotionPrimitives';
import SmoothScrollView from './src/motion/SmoothScrollView';
import { prefersReducedMotionSync } from './src/motion/useGsapTween';
import {
  COLORS,
  MOTION,
  SPACING,
  STATUS_META,
  TYPOGRAPHY,
} from './src/theme/tokens';
import { useResponsiveLayout } from './src/theme/useResponsiveLayout';

const NEXT_STATUS_CYCLE = Object.freeze({
  in_progress: 'in_review',
  in_review: 'completed',
  urgent: 'in_progress',
  completed: 'in_progress',
});

export function parseMyWorkDeepLink(url) {
  const raw = String(url || '').trim();
  if (!raw) return null;
  if (/mywork:\/\/task\/new/i.test(raw) || /\/task\/new(?:\?|$)/i.test(raw)) {
    return { type: 'new_task' };
  }
  const taskMatch =
    /mywork:\/\/task\/(\d+)/i.exec(raw) ||
    /\/task\/(\d+)(?:\?|$)/i.exec(raw);
  if (taskMatch) {
    return { type: 'open_task', taskId: Number(taskMatch[1]) };
  }
  return null;
}

async function fetchWorkspaceSnapshot() {
  const [profile, tasks, counts, weeklyDays] = await Promise.all([
    getProfile(),
    listTasks(),
    getStatusCounts(),
    getWeeklyWorkload(),
  ]);
  return { profile, tasks, counts, weeklyDays };
}

function DesktopRightInspector({
  activeTab,
  profile,
  tasks = [],
  weeklyDays = [],
  reduceMotion = false,
  onOpenCreateTask,
  onOpenEditTask,
  onQuickCycleStatus,
  onStepProgress,
}) {
  const layout = useResponsiveLayout();
  const todayIso = toIsoDateString(new Date());
  const [inspectorDate, setInspectorDate] = useState(todayIso);

  const todayTasks = tasks.filter((t) => t.taskDate === todayIso);
  const priorityPreview = (todayTasks.length > 0 ? todayTasks : tasks).slice(
    0,
    2
  );

  return (
    <View
      style={[
        styles.desktopInspector,
        {
          paddingTop: layout.safeTopPadding + SPACING.md,
          paddingBottom: Math.max(SPACING.lg, layout.insets.bottom),
        },
      ]}
    >
      <SmoothScrollView
        reduceMotion={reduceMotion}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.inspectorScroll}
      >
        <Text accessibilityRole="header" style={TYPOGRAPHY.sectionTitle}>
          Progres tim hari ini
        </Text>
        <TeamProgressCard
          tasks={todayTasks.length > 0 ? todayTasks : tasks}
          profileDisplayName={profile?.displayName}
          reduceMotion={reduceMotion}
        />

        {activeTab === 'overview' ? (
          <View style={styles.inspectorBlock}>
            <Text accessibilityRole="header" style={TYPOGRAPHY.sectionTitle}>
              Fokus utama ({formatDisplayDate(todayIso)})
            </Text>
            {priorityPreview.length === 0 ? (
              <StateFeedbackCard
                variant="empty"
                iconName="plus-circle"
                title="Agenda hari ini kosong"
                message="Tambahkan tugas untuk mengisi panel fokus harian."
                actionLabel="Tambah Tugas"
                onAction={() => onOpenCreateTask(todayIso)}
              />
            ) : (
              priorityPreview.map((task) => (
                <NotchedTaskCard
                  key={`insp-${task.id}`}
                  task={task}
                  reduceMotion={reduceMotion}
                  cardTitleSize={15}
                  onPressCard={onOpenEditTask}
                  onPressDetail={onOpenEditTask}
                  onQuickToggleStatus={onQuickCycleStatus}
                  onStepProgress={onStepProgress}
                />
              ))
            )}
          </View>
        ) : (
          <WeeklyStackedChart
            compact
            days={weeklyDays}
            selectedDate={inspectorDate}
            reduceMotion={reduceMotion}
            onSelectDay={setInspectorDate}
            onPressScheduleDay={onOpenCreateTask}
          />
        )}
      </SmoothScrollView>
    </View>
  );
}

function AppShell({ initialSnapshot, initialBootError = '', reduceMotion }) {
  const layout = useResponsiveLayout();
  const [activeTab, setActiveTab] = useState('overview');
  const [presetTaskFilter, setPresetTaskFilter] = useState('all');
  const [renameModalOpen, setRenameModalOpen] = useState(() =>
    Boolean(initialSnapshot?.profile && !initialSnapshot.profile.isOnboarded)
  );
  const onboardingPromptedRef = useRef(
    Boolean(initialSnapshot?.profile && !initialSnapshot.profile.isOnboarded)
  );
  const [notificationSheetOpen, setNotificationSheetOpen] = useState(false);
  const [taskSheetState, setTaskSheetState] = useState({
    visible: false,
    task: null,
    defaultDate: null,
  });
  const [toastMessage, setToastMessage] = useState('');
  const handledResponseIdsRef = useRef(new Set());

  const [dbState, setDbState] = useState(() =>
    initialSnapshot
      ? {
          status: 'ready',
          profile: initialSnapshot.profile,
          tasks: initialSnapshot.tasks,
          counts: initialSnapshot.counts,
          weeklyDays: initialSnapshot.weeklyDays,
          errorMessage: '',
        }
      : {
          status: initialBootError ? 'error' : 'loading',
          profile: null,
          tasks: [],
          counts: {
            in_progress: 0,
            in_review: 0,
            urgent: 0,
            completed: 0,
            total: 0,
          },
          weeklyDays: [],
          errorMessage: initialBootError,
        }
  );

  const upcomingReminders = useMemo(
    () => getUpcomingRemindersFromTasks(dbState.tasks),
    [dbState.tasks]
  );

  const loadWorkspaceData = useCallback(async () => {
    setDbState((prev) => ({
      ...prev,
      status: prev.profile ? prev.status : 'loading',
      errorMessage: '',
    }));

    try {
      const snap = await fetchWorkspaceSnapshot();
      setDbState({
        status: 'ready',
        profile: snap.profile,
        tasks: snap.tasks,
        counts: snap.counts,
        weeklyDays: snap.weeklyDays,
        errorMessage: '',
      });
    } catch (err) {
      setDbState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage:
          err?.message || 'Tidak dapat membaca database mywork.db.',
      }));
    }
  }, []);

  useEffect(() => {
    if (
      dbState.status === 'ready' &&
      dbState.profile &&
      !dbState.profile.isOnboarded &&
      !onboardingPromptedRef.current
    ) {
      onboardingPromptedRef.current = true;
      setRenameModalOpen(true);
    }
  }, [dbState.status, dbState.profile]);

  useEffect(() => {
    syncHomeWidget().catch(() => {});

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        loadWorkspaceData();
      }
    });

    return () => {
      appStateSub?.remove?.();
    };
  }, [loadWorkspaceData]);

  const handleIncomingDeepLink = useCallback(async (url) => {
    const parsed = parseMyWorkDeepLink(url);
    if (!parsed) return;

    if (parsed.type === 'new_task') {
      setActiveTab('tasks');
      setTaskSheetState({
        visible: true,
        task: null,
        defaultDate: toIsoDateString(new Date()),
      });
      return;
    }

    if (parsed.type === 'open_task' && parsed.taskId > 0) {
      const targetTask = await getTaskById(parsed.taskId).catch(() => null);
      if (targetTask) {
        setActiveTab('tasks');
        setTaskSheetState({
          visible: true,
          task: targetTask,
          defaultDate: null,
        });
      }
    }
  }, []);

  useEffect(() => {
    Linking.getInitialURL()
      .then((initialUrl) => {
        if (initialUrl) {
          handleIncomingDeepLink(initialUrl);
        }
      })
      .catch(() => {});

    const linkSub = Linking.addEventListener('url', (event) => {
      if (event?.url) {
        handleIncomingDeepLink(event.url);
      }
    });

    return () => {
      linkSub?.remove?.();
    };
  }, [handleIncomingDeepLink]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(
      () => setToastMessage(''),
      MOTION.toastAutoDismissMs
    );
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const processNotificationResponse = useCallback(
    async (response) => {
      const reqId = response?.notification?.request?.identifier;
      const actionId = response?.actionIdentifier;
      if (!reqId) return;

      const dedupeKey = `${reqId}:${actionId}`;
      if (handledResponseIdsRef.current.has(dedupeKey)) return;
      handledResponseIdsRef.current.add(dedupeKey);

      const data = response?.notification?.request?.content?.data || {};
      const taskId = data.taskId ? Number(data.taskId) : null;

      if (actionId === ACTION_COMPLETE_NOW && taskId) {
        const existing = await getTaskById(taskId);
        if (existing?.scheduledNotificationId) {
          await cancelTaskReminder(existing.scheduledNotificationId);
        }
        const completed = await toggleTaskStatus(taskId, 'completed');
        await syncHomeWidget();
        await loadWorkspaceData();
        setToastMessage(`Tugas "${completed.title}" ditandai selesai.`);
        return;
      }

      if (actionId === ACTION_SNOOZE_10M && taskId) {
        await snoozeTaskReminder(taskId, 10);
        await loadWorkspaceData();
        setToastMessage('Pengingat tugas ditunda 10 menit.');
        return;
      }

      if (taskId) {
        const targetTask = await getTaskById(taskId);
        await loadWorkspaceData();
        if (targetTask) {
          setActiveTab('tasks');
          setTaskSheetState({
            visible: true,
            task: targetTask,
            defaultDate: null,
          });
        }
      } else {
        await loadWorkspaceData();
      }
    },
    [loadWorkspaceData]
  );

  useEffect(() => {
    if (!isNativeNotificationsSupported()) return undefined;

    Notifications.getLastNotificationResponseAsync?.()
      .then((lastResponse) => {
        if (lastResponse) {
          processNotificationResponse(lastResponse).catch(() => {});
        }
      })
      .catch(() => {});

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      loadWorkspaceData();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        processNotificationResponse(response).catch(() => {});
      }
    );

    return () => {
      receivedSub?.remove?.();
      responseSub?.remove?.();
    };
  }, [loadWorkspaceData, processNotificationResponse]);

  const handleOpenCreateTask = useCallback((preferredDate = null) => {
    setTaskSheetState({
      visible: true,
      task: null,
      defaultDate: typeof preferredDate === 'string' ? preferredDate : null,
    });
  }, []);

  const handleQuickCreateTask = useCallback(
    async (titleText) => {
      try {
        const now = new Date();
        const startHour = Math.min(22, now.getHours() + 1);
        const endHour = Math.min(23, startHour + 1);
        const startStr = `${String(startHour).padStart(2, '0')}:00`;
        const endStr = `${String(endHour).padStart(2, '0')}:${endHour === startHour ? '30' : '00'}`;
        const paletteCycle = ['charcoal', 'lime', 'lavender'];
        const nextColor =
          paletteCycle[dbState.tasks.length % paletteCycle.length];

        const created = await createTask({
          title: titleText,
          taskDate: toIsoDateString(now),
          startTime: startStr,
          endTime: endStr,
          status: 'in_progress',
          priority: 'high',
          cardColor: nextColor,
          progressPct: 25,
          reminderEnabled: dbState.profile?.notificationsEnabled ?? true,
          reminderMinutesBefore:
            dbState.profile?.defaultReminderMinutes ?? 15,
        });

        await scheduleTaskReminder(created);
        await syncHomeWidget();
        await loadWorkspaceData();
        setToastMessage(`Tugas "${created.title}" ditambahkan.`);
      } catch (err) {
        setToastMessage(err?.message || 'Gagal menambah tugas cepat.');
      }
    },
    [dbState.profile, dbState.tasks.length, loadWorkspaceData]
  );

  const handleOpenEditTask = useCallback((task) => {
    setTaskSheetState({
      visible: true,
      task,
      defaultDate: null,
    });
  }, []);

  const handleQuickCycleStatus = useCallback(
    async (task) => {
      try {
        const nextStatus = NEXT_STATUS_CYCLE[task.status] || 'completed';
        if (nextStatus === 'completed' && task.scheduledNotificationId) {
          await cancelTaskReminder(task.scheduledNotificationId);
        }
        const updated = await toggleTaskStatus(task.id, nextStatus);
        if (updated.status !== 'completed' && updated.reminderEnabled) {
          await scheduleTaskReminder(updated);
        }
        await syncHomeWidget();
        await loadWorkspaceData();
        const label = STATUS_META[updated.status]?.label || updated.status;
        setToastMessage(`Status "${updated.title}" diubah ke ${label}.`);
      } catch (err) {
        setToastMessage(err?.message || 'Gagal memperbarui status tugas.');
      }
    },
    [loadWorkspaceData]
  );

  const handleStepProgress = useCallback(
    async (task) => {
      try {
        const cur = Number(task.progressPct || 0);
        const nextPct = cur >= 100 ? 0 : Math.min(100, cur + 25);
        const nextStatus =
          nextPct === 100
            ? 'completed'
            : task.status === 'completed'
              ? 'in_progress'
              : task.status;

        if (nextStatus === 'completed' && task.scheduledNotificationId) {
          await cancelTaskReminder(task.scheduledNotificationId);
        }

        const updated = await updateTask(task.id, {
          progressPct: nextPct,
          status: nextStatus,
        });

        if (updated.status !== 'completed' && updated.reminderEnabled) {
          await scheduleTaskReminder(updated);
        }

        await syncHomeWidget();
        await loadWorkspaceData();
        setToastMessage(
          `Progres "${updated.title}" menjadi ${updated.progressPct}%.`
        );
      } catch (err) {
        setToastMessage(err?.message || 'Gagal mengubah progres tugas.');
      }
    },
    [loadWorkspaceData]
  );

  const handleSelectTab = useCallback((nextTab) => {
    if (nextTab !== 'tasks') {
      setPresetTaskFilter('all');
    }
    setActiveTab(nextTab);
  }, []);

  const handleJumpToFilteredTasks = useCallback((statusKey) => {
    setPresetTaskFilter(statusKey || 'all');
    setActiveTab('tasks');
  }, []);

  return (
    <View style={[styles.shellRoot, !layout.isPhone && styles.shellRootRow]}>
      {!layout.isPhone ? (
        <FloatingTabBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          reduceMotion={reduceMotion}
        />
      ) : null}

      <View style={styles.mainPane}>
        <MotionScreenTransition
          screenKey={activeTab}
          reduceMotion={reduceMotion}
        >
          {activeTab === 'overview' ? (
            <OverviewScreen
              profile={dbState.profile}
              tasks={dbState.tasks}
              activeReminderCount={upcomingReminders.length}
              dbStatus={dbState.status}
              errorMessage={dbState.errorMessage}
              reduceMotion={reduceMotion}
              toastMessage={toastMessage}
              onReload={loadWorkspaceData}
              onOpenRename={() => setRenameModalOpen(true)}
              onOpenCreateTask={handleOpenCreateTask}
              onOpenNotifications={() => setNotificationSheetOpen(true)}
              onNavigateTab={handleSelectTab}
              onJumpToFilteredTasks={handleJumpToFilteredTasks}
            />
          ) : activeTab === 'tasks' ? (
            <TasksScreen
              profile={dbState.profile}
              tasks={dbState.tasks}
              counts={dbState.counts}
              activeReminderCount={upcomingReminders.length}
              dbStatus={dbState.status}
              errorMessage={dbState.errorMessage}
              reduceMotion={reduceMotion}
              toastMessage={toastMessage}
              presetFilter={presetTaskFilter}
              onReload={loadWorkspaceData}
              onOpenRename={() => setRenameModalOpen(true)}
              onOpenCreateTask={() => handleOpenCreateTask()}
              onQuickCreateTask={handleQuickCreateTask}
              onOpenEditTask={handleOpenEditTask}
              onQuickCycleStatus={handleQuickCycleStatus}
              onStepProgress={handleStepProgress}
              onOpenNotifications={() => setNotificationSheetOpen(true)}
            />
          ) : activeTab === 'schedule' ? (
            <ScheduleScreen
              profile={dbState.profile}
              tasks={dbState.tasks}
              activeReminderCount={upcomingReminders.length}
              dbStatus={dbState.status}
              errorMessage={dbState.errorMessage}
              reduceMotion={reduceMotion}
              toastMessage={toastMessage}
              onReload={loadWorkspaceData}
              onOpenRename={() => setRenameModalOpen(true)}
              onOpenCreateTask={handleOpenCreateTask}
              onOpenEditTask={handleOpenEditTask}
              onQuickCycleStatus={handleQuickCycleStatus}
              onStepProgress={handleStepProgress}
              onOpenNotifications={() => setNotificationSheetOpen(true)}
            />
          ) : (
            <SettingsScreen
              profile={dbState.profile}
              activeReminderCount={upcomingReminders.length}
              reduceMotion={reduceMotion}
              onProfileUpdated={(updatedProfile) => {
                setDbState((prev) => ({ ...prev, profile: updatedProfile }));
              }}
              onOpenRenameModal={() => setRenameModalOpen(true)}
              onOpenNotifications={() => setNotificationSheetOpen(true)}
              onNotificationsChanged={loadWorkspaceData}
            />
          )}
        </MotionScreenTransition>

        {layout.isPhone ? (
          <FloatingTabBar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            reduceMotion={reduceMotion}
          />
        ) : null}
      </View>

      {layout.isDesktop ? (
        <DesktopRightInspector
          activeTab={activeTab}
          profile={dbState.profile}
          tasks={dbState.tasks}
          weeklyDays={dbState.weeklyDays}
          reduceMotion={reduceMotion}
          onOpenCreateTask={handleOpenCreateTask}
          onOpenEditTask={handleOpenEditTask}
          onQuickCycleStatus={handleQuickCycleStatus}
          onStepProgress={handleStepProgress}
        />
      ) : null}

      <TaskFormSheet
        visible={taskSheetState.visible}
        initialTask={taskSheetState.task}
        defaultDate={taskSheetState.defaultDate}
        profile={dbState.profile}
        onClose={() =>
          setTaskSheetState({ visible: false, task: null, defaultDate: null })
        }
        onSaved={async (savedTask, mode, reminderSync) => {
          await loadWorkspaceData();
          if (reminderSync?.reason && !reminderSync?.scheduled) {
            setToastMessage(reminderSync.reason);
          } else {
            setToastMessage(
              mode === 'updated'
                ? `Tugas "${savedTask.title}" berhasil diperbarui.`
                : `Tugas "${savedTask.title}" ditambahkan ke jadwal.`
            );
          }
        }}
        onDeleted={async (removedTask) => {
          await loadWorkspaceData();
          setToastMessage(`Tugas "${removedTask.title}" telah dihapus.`);
        }}
      />

      <NotificationSheet
        visible={notificationSheetOpen}
        upcomingReminders={upcomingReminders}
        reduceMotion={reduceMotion}
        onClose={() => setNotificationSheetOpen(false)}
        onSelectTask={handleOpenEditTask}
        onCreateTask={() => handleOpenCreateTask()}
      />

      <RenameProfileModal
        visible={renameModalOpen}
        isFirstLaunch={Boolean(dbState.profile && !dbState.profile.isOnboarded)}
        profile={dbState.profile}
        onClose={() => setRenameModalOpen(false)}
        onSaved={(updatedProfile) => {
          setDbState((prev) => ({ ...prev, profile: updatedProfile }));
          setToastMessage(
            `Selamat bekerja, ${updatedProfile.displayName}.`
          );
        }}
      />

      <StatusBar style="dark" />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });
  const [reduceMotion, setReduceMotion] = useState(false);

  const [bootState, setBootState] = useState({
    progress: 12,
    stepMessage: 'Memuat tipografi aplikasi...',
    dbDone: false,
    snapshot: null,
    bootError: '',
    appEntered: false,
  });

  const loaderOpacity = useRef(new Animated.Value(1)).current;
  const loaderProxyRef = useRef({ opacity: 1 });

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (enabled) => setReduceMotion(Boolean(enabled))
    );

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function initializeData() {
      setBootState((prev) => ({
        ...prev,
        progress: Math.max(prev.progress, 42),
        stepMessage: 'Menyiapkan database SQLite...',
      }));

      await configureNotificationsInfrastructure().catch(() => {});

      try {
        const snap = await fetchWorkspaceSnapshot();
        if (!active) return;
        setBootState((prev) => ({
          ...prev,
          progress: Math.max(prev.progress, 82),
          stepMessage: 'Menyinkronkan jadwal tugas...',
          dbDone: true,
          snapshot: snap,
          bootError: '',
        }));
      } catch (err) {
        if (!active) return;
        setBootState((prev) => ({
          ...prev,
          progress: Math.max(prev.progress, 82),
          stepMessage: 'Membuka ruang kerja...',
          dbDone: true,
          snapshot: null,
          bootError:
            err?.message || 'Tidak dapat membaca database mywork.db.',
        }));
      }
    }

    initializeData();

    return () => {
      active = false;
    };
  }, []);

  const fontsDone = Boolean(fontsLoaded || fontError);

  useEffect(() => {
    if (!fontsDone || !bootState.dbDone || bootState.appEntered) {
      return undefined;
    }

    setBootState((prev) => ({
      ...prev,
      progress: 100,
      stepMessage: 'Ruang kerja siap dibuka',
    }));

    if (prefersReducedMotionSync(reduceMotion)) {
      setBootState((prev) => ({ ...prev, appEntered: true }));
      return undefined;
    }

    const holdTimer = setTimeout(() => {
      gsap.to(loaderProxyRef.current, {
        opacity: 0,
        duration: 0.24,
        ease: 'power2.inOut',
        onUpdate: () => {
          loaderOpacity.setValue(loaderProxyRef.current.opacity);
        },
        onComplete: () => {
          setBootState((prev) => ({ ...prev, appEntered: true }));
        },
      });
    }, 340);

    return () => {
      clearTimeout(holdTimer);
    };
  }, [fontsDone, bootState.dbDone, bootState.appEntered, reduceMotion, loaderOpacity]);

  return (
    <SafeAreaProvider>
      {bootState.appEntered ? (
        <AppShell
          initialSnapshot={bootState.snapshot}
          initialBootError={bootState.bootError}
          reduceMotion={reduceMotion}
        />
      ) : (
        <Animated.View style={[styles.bootOverlay, { opacity: loaderOpacity }]}>
          <AppLoadingScreen
            progress={bootState.progress}
            stepMessage={bootState.stepMessage}
            fontsReady={fontsDone}
            reduceMotion={reduceMotion}
          />
          <StatusBar style="dark" />
        </Animated.View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootOverlay: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  shellRoot: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  shellRootRow: {
    flexDirection: 'row',
  },
  mainPane: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  desktopInspector: {
    width: 336,
    backgroundColor: COLORS.surfacePage,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.borderSubtle,
    paddingHorizontal: SPACING.md,
  },
  inspectorScroll: {
    gap: SPACING.md,
  },
  inspectorBlock: {
    gap: SPACING.sm,
  },
});
