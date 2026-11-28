import React from 'react';
import MyWorkWidget from './MyWorkWidget';
import MyWorkWidget2x2 from './MyWorkWidget2x2';
import { getProfile } from '../db/profileRepo';
import {
  getTaskById,
  listTasks,
  toIsoDateString,
  toggleTaskStatus,
} from '../db/taskRepo';
import { cancelTaskReminder } from '../services/notificationService';

export const WIDGET_COMPLETE_TASK_ACTION = 'WIDGET_COMPLETE_TASK';
export const WIDGET_NAME_4X2 = 'MyWorkWidget';
export const WIDGET_NAME_2X2 = 'MyWorkWidget2x2';

export async function loadTodayWidgetSnapshot() {
  const todayIso = toIsoDateString(new Date());
  const [profile, todayTasks] = await Promise.all([
    getProfile(),
    listTasks({ date: todayIso }),
  ]);

  return {
    displayName: profile?.displayName || 'Pengguna',
    todayDate: todayIso,
    tasks: todayTasks || [],
  };
}

function selectWidgetElement(widgetInfo, snapshot) {
  const isCompactVariant =
    widgetInfo?.widgetName === WIDGET_NAME_2X2 ||
    (Number(widgetInfo?.width) > 0 && Number(widgetInfo?.width) < 200);

  if (isCompactVariant) {
    return (
      <MyWorkWidget2x2
        displayName={snapshot.displayName}
        tasks={snapshot.tasks}
      />
    );
  }

  return (
    <MyWorkWidget
      displayName={snapshot.displayName}
      todayDate={snapshot.todayDate}
      tasks={snapshot.tasks}
    />
  );
}

export async function widgetTaskHandler(props) {
  const {
    widgetInfo,
    widgetAction,
    clickAction,
    clickActionData,
    renderWidget,
  } = props;

  if (widgetAction === 'WIDGET_DELETED') {
    return;
  }

  try {
    if (
      widgetAction === 'WIDGET_CLICK' &&
      clickAction === WIDGET_COMPLETE_TASK_ACTION
    ) {
      const taskId = Number(clickActionData?.taskId);
      if (taskId > 0) {
        const existing = await getTaskById(taskId);
        if (existing?.scheduledNotificationId) {
          await cancelTaskReminder(existing.scheduledNotificationId);
        }
        await toggleTaskStatus(taskId, 'completed');
      }
    }

    const snapshot = await loadTodayWidgetSnapshot();
    renderWidget(selectWidgetElement(widgetInfo, snapshot));
  } catch (_) {
    const fallbackSnapshot = {
      displayName: 'Pengguna',
      todayDate: toIsoDateString(new Date()),
      tasks: [],
    };
    renderWidget(selectWidgetElement(widgetInfo, fallbackSnapshot));
  }
}
