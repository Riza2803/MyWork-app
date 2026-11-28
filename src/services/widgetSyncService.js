import React from 'react';
import { Platform } from 'react-native';
import MyWorkWidget from '../widgets/MyWorkWidget';
import MyWorkWidget2x2 from '../widgets/MyWorkWidget2x2';
import {
  loadTodayWidgetSnapshot,
  WIDGET_NAME_2X2,
  WIDGET_NAME_4X2,
} from '../widgets/widgetTaskHandler';

export async function syncHomeWidget() {
  if (Platform.OS !== 'android') {
    return { synced: false, reason: 'platform_not_android' };
  }

  try {
    const { requestWidgetUpdate } = await import('react-native-android-widget');
    const snapshot = await loadTodayWidgetSnapshot();

    await Promise.allSettled([
      requestWidgetUpdate({
        widgetName: WIDGET_NAME_4X2,
        renderWidget: () => (
          <MyWorkWidget
            displayName={snapshot.displayName}
            todayDate={snapshot.todayDate}
            tasks={snapshot.tasks}
          />
        ),
      }),
      requestWidgetUpdate({
        widgetName: WIDGET_NAME_2X2,
        renderWidget: () => (
          <MyWorkWidget2x2
            displayName={snapshot.displayName}
            tasks={snapshot.tasks}
          />
        ),
      }),
    ]);

    return { synced: true };
  } catch (_) {
    // Aman diabaikan apabila widget belum dipasang ke layar utama pengguna.
    return { synced: false, reason: 'widget_not_pinned_or_unavailable' };
  }
}
