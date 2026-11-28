import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { formatDisplayDate } from '../db/taskRepo';
import { formatTimeAmPm } from '../components/NotchedTaskCard';

const CARD_SWATCH_HEX = Object.freeze({
  charcoal: '#282828',
  lime: '#CAD77F',
  lavender: '#A29CCC',
});

const PLUS_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;

const CHECK_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1C1C1C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export default function MyWorkWidget({
  displayName = 'Pengguna',
  todayDate = '',
  tasks = [],
}) {
  const activeTodayTasks = (tasks || []).filter(
    (item) => item.status !== 'completed'
  );
  const visibleTasks = activeTodayTasks.slice(0, 3);
  const activeCount = activeTodayTasks.length;
  const formattedDate = formatDisplayDate(todayDate) || todayDate;

  return (
    <FlexWidget
      accessibilityLabel={`Widget MyWork untuk ${displayName}, ${activeCount} tugas aktif hari ini`}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#EDEDED',
        padding: 12,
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
          marginBottom: 8,
        }}
      >
        <FlexWidget
          clickAction="OPEN_APP"
          accessibilityLabel={`Buka aplikasi MyWork, ${displayName}`}
          style={{
            flex: 1,
            flexDirection: 'column',
            paddingRight: 8,
          }}
        >
          <TextWidget
            text={`Halo, ${displayName || 'Pengguna'}`}
            maxLines={1}
            truncate="END"
            style={{
              color: '#1C1C1C',
              fontSize: 14,
              fontWeight: '700',
            }}
          />
          <TextWidget
            text={`Hari ini • ${formattedDate}`}
            maxLines={1}
            style={{
              color: '#525252',
              fontSize: 11,
              fontWeight: '500',
              marginTop: 1,
            }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <FlexWidget
            clickAction="OPEN_APP"
            accessibilityLabel={`${activeCount} tugas aktif hari ini`}
            style={{
              backgroundColor: '#CAD77F',
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 6,
              marginRight: 8,
            }}
          >
            <TextWidget
              text={`${activeCount} aktif`}
              style={{
                color: '#1C1C1C',
                fontSize: 11,
                fontWeight: '700',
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
            <SvgWidget
              svg={PLUS_ICON_SVG}
              style={{ width: 18, height: 18 }}
            />
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>

      {visibleTasks.length === 0 ? (
        <FlexWidget
          style={{
            width: 'match_parent',
            flex: 1,
            backgroundColor: '#F5F5F5',
            borderRadius: 16,
            padding: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <FlexWidget
            clickAction="OPEN_APP"
            style={{
              flex: 1,
              paddingRight: 8,
            }}
          >
            <TextWidget
              text="Semua tugas hari ini selesai"
              style={{
                color: '#1C1C1C',
                fontSize: 13,
                fontWeight: '600',
              }}
            />
            <TextWidget
              text="Tambahkan jadwal baru kapan saja"
              style={{
                color: '#525252',
                fontSize: 11,
                marginTop: 2,
              }}
            />
          </FlexWidget>

          <FlexWidget
            clickAction="OPEN_URI"
            clickActionData={{ uri: 'mywork://task/new' }}
            accessibilityLabel="Tambah Tugas"
            style={{
              backgroundColor: '#282828',
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 10,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TextWidget
              text="Tambah Tugas"
              style={{
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: '600',
              }}
            />
          </FlexWidget>
        </FlexWidget>
      ) : (
        <FlexWidget
          style={{
            width: 'match_parent',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'flex-start',
          }}
        >
          {visibleTasks.map((task, idx) => {
            const swatch = CARD_SWATCH_HEX[task.cardColor] || '#282828';
            const timeLabel = `${formatTimeAmPm(task.startTime)} - ${formatTimeAmPm(task.endTime)}`;
            const isLast = idx === visibleTasks.length - 1;

            return (
              <FlexWidget
                key={String(task.id)}
                style={{
                  width: 'match_parent',
                  backgroundColor: '#F5F5F5',
                  borderRadius: 16,
                  paddingLeft: 10,
                  paddingRight: 4,
                  paddingVertical: 4,
                  marginBottom: isLast ? 0 : 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <FlexWidget
                  style={{
                    width: 6,
                    height: 28,
                    borderRadius: 3,
                    backgroundColor: swatch,
                  }}
                />

                <FlexWidget
                  clickAction="OPEN_URI"
                  clickActionData={{ uri: `mywork://task/${task.id}` }}
                  accessibilityLabel={`Buka rincian tugas ${task.title}`}
                  style={{
                    flex: 1,
                    paddingHorizontal: 8,
                    flexDirection: 'column',
                  }}
                >
                  <TextWidget
                    text={task.title}
                    maxLines={1}
                    truncate="END"
                    style={{
                      color: '#1C1C1C',
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  />
                  <TextWidget
                    text={timeLabel}
                    maxLines={1}
                    style={{
                      color: '#525252',
                      fontSize: 11,
                      marginTop: 1,
                    }}
                  />
                </FlexWidget>

                <FlexWidget
                  clickAction="WIDGET_COMPLETE_TASK"
                  clickActionData={{ taskId: task.id }}
                  accessibilityLabel={`Tandai selesai tugas ${task.title}`}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: '#CAD77F',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SvgWidget
                    svg={CHECK_ICON_SVG}
                    style={{ width: 17, height: 17 }}
                  />
                </FlexWidget>
              </FlexWidget>
            );
          })}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
