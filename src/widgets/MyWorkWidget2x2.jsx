import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { formatTimeAmPm } from '../components/NotchedTaskCard';

const CARD_THEME = Object.freeze({
  charcoal: {
    bg: '#282828',
    ink: '#FFFFFF',
    subInk: '#D4D4D8',
    checkBg: '#CAD77F',
  },
  lime: {
    bg: '#CAD77F',
    ink: '#1C1C1C',
    subInk: '#2E2E2E',
    checkBg: '#FFFFFF',
  },
  lavender: {
    bg: '#A29CCC',
    ink: '#1C1C1C',
    subInk: '#2E2E2E',
    checkBg: '#FFFFFF',
  },
});

const PLUS_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;

const CHECK_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1C1C1C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export default function MyWorkWidget2x2({
  displayName = 'Pengguna',
  tasks = [],
}) {
  const activeTodayTasks = (tasks || []).filter(
    (item) => item.status !== 'completed'
  );
  const activeCount = activeTodayTasks.length;
  const topTask = activeTodayTasks[0] || null;
  const theme = topTask
    ? CARD_THEME[topTask.cardColor] || CARD_THEME.charcoal
    : null;

  return (
    <FlexWidget
      accessibilityLabel={`Widget ringkas MyWork untuk ${displayName}, ${activeCount} tugas aktif hari ini`}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#EDEDED',
        padding: 10,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget
          clickAction="OPEN_APP"
          accessibilityLabel={`Buka aplikasi MyWork, ${displayName}`}
          style={{
            flex: 1,
            flexDirection: 'column',
            paddingRight: 6,
          }}
        >
          <FlexWidget
            style={{
              backgroundColor: '#CAD77F',
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <TextWidget
              text={`${activeCount} aktif`}
              maxLines={1}
              style={{
                color: '#1C1C1C',
                fontSize: 11,
                fontWeight: '700',
              }}
            />
          </FlexWidget>

          <TextWidget
            text={displayName || 'Pengguna'}
            maxLines={1}
            truncate="END"
            style={{
              color: '#525252',
              fontSize: 11,
              fontWeight: '600',
              marginTop: 3,
            }}
          />
        </FlexWidget>

        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'mywork://task/new' }}
          accessibilityLabel="Tambah tugas baru"
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: '#282828',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SvgWidget svg={PLUS_ICON_SVG} style={{ width: 18, height: 18 }} />
        </FlexWidget>
      </FlexWidget>

      {!topTask ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'mywork://task/new' }}
          accessibilityLabel="Semua tugas selesai, ketuk untuk tambah tugas"
          style={{
            width: 'match_parent',
            flex: 1,
            marginTop: 8,
            backgroundColor: '#F5F5F5',
            borderRadius: 16,
            padding: 10,
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <TextWidget
            text="Tugas hari ini selesai"
            maxLines={2}
            style={{
              color: '#1C1C1C',
              fontSize: 12,
              fontWeight: '700',
            }}
          />
          <TextWidget
            text="Ketuk untuk tambah jadwal"
            maxLines={1}
            style={{
              color: '#525252',
              fontSize: 10,
              marginTop: 2,
            }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget
          style={{
            width: 'match_parent',
            flex: 1,
            marginTop: 8,
            backgroundColor: theme.bg,
            borderRadius: 16,
            paddingLeft: 10,
            paddingRight: 6,
            paddingVertical: 8,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <FlexWidget
            clickAction="OPEN_URI"
            clickActionData={{ uri: `mywork://task/${topTask.id}` }}
            accessibilityLabel={`Buka rincian tugas ${topTask.title}`}
            style={{
              flex: 1,
              paddingRight: 6,
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <TextWidget
              text={topTask.title}
              maxLines={2}
              truncate="END"
              style={{
                color: theme.ink,
                fontSize: 12,
                fontWeight: '700',
              }}
            />
            <TextWidget
              text={formatTimeAmPm(topTask.startTime)}
              maxLines={1}
              style={{
                color: theme.subInk,
                fontSize: 10,
                fontWeight: '500',
                marginTop: 2,
              }}
            />
          </FlexWidget>

          <FlexWidget
            clickAction="WIDGET_COMPLETE_TASK"
            clickActionData={{ taskId: topTask.id }}
            accessibilityLabel={`Tandai selesai tugas ${topTask.title}`}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: theme.checkBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SvgWidget svg={CHECK_ICON_SVG} style={{ width: 17, height: 17 }} />
          </FlexWidget>
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
