import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { deriveInitials } from '../db/profileRepo';
import AnimatedNumber from '../motion/AnimatedNumber';
import { GsapHoverLift } from '../motion/MotionPrimitives';
import { useGsapTweenNumber } from '../motion/useGsapTween';
import {
  COLORS,
  FONTS,
  MOTIF,
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../theme/tokens';

const AVATAR_TINTS = Object.freeze([
  COLORS.surfacePage,
  COLORS.accentLimeSoft,
  COLORS.surfaceLavenderSoft,
]);

export function computeTeamProgressStats(
  tasks = [],
  profileDisplayName = 'Pengguna'
) {
  const activeTasks = tasks.filter((t) => t.status !== 'completed');
  const pool = activeTasks.length > 0 ? activeTasks : tasks;

  const avgProgress =
    pool.length > 0
      ? Math.round(
          pool.reduce((sum, item) => sum + Number(item.progressPct || 0), 0) /
            pool.length
        )
      : 0;

  const maxTeamCount =
    pool.length > 0
      ? Math.max(1, ...pool.map((item) => Number(item.teamCount || 1)))
      : 1;

  const initialsSet = [deriveInitials(profileDisplayName)];
  for (const item of pool) {
    if (!item.teamInitials) continue;
    const tokens = String(item.teamInitials)
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase().slice(0, 2))
      .filter(Boolean);
    for (const tok of tokens) {
      if (!initialsSet.includes(tok) && initialsSet.length < 3) {
        initialsSet.push(tok);
      }
    }
  }

  const targetSlots = Math.min(3, maxTeamCount);
  while (initialsSet.length < targetSlots) {
    initialsSet.push(`T${initialsSet.length + 1}`);
  }

  return {
    avgProgress: Math.max(0, Math.min(100, avgProgress)),
    teamCount: maxTeamCount,
    initialsList: initialsSet.slice(0, 3),
    activeCount: activeTasks.length,
    totalCount: tasks.length,
  };
}

export default function TeamProgressCard({
  tasks = [],
  profileDisplayName = 'Pengguna',
  reduceMotion = false,
}) {
  const [trackWidth, setTrackWidth] = useState(0);

  const stats = useMemo(
    () => computeTeamProgressStats(tasks, profileDisplayName),
    [tasks, profileDisplayName]
  );

  const animatedPct = useGsapTweenNumber(stats.avgProgress, {
    duration: 0.62,
    ease: 'power3.out',
    reduceMotion,
  });

  const fillWidth =
    trackWidth > 0 ? Math.round((trackWidth * animatedPct) / 100) : 0;

  return (
    <GsapHoverLift liftPx={-2} scale={1.005} disabled reduceMotion={reduceMotion}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: stats.avgProgress }}
        accessibilityLabel={`Progres kerja tim hari ini ${stats.avgProgress} persen, ${stats.teamCount} anggota dalam tim`}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <View style={styles.avatarStack}>
            {stats.initialsList.map((initials, idx) => (
              <View
                key={`${initials}-${idx}`}
                style={[
                  styles.stackAvatar,
                  {
                    backgroundColor: AVATAR_TINTS[idx % AVATAR_TINTS.length],
                    marginLeft: idx === 0 ? 0 : -10,
                  },
                ]}
              >
                <Text style={styles.stackAvatarText}>{initials}</Text>
              </View>
            ))}
          </View>

          <View style={styles.teamCountGroup}>
            <View style={styles.teamCountCircle}>
              <AnimatedNumber
                value={stats.teamCount}
                reduceMotion={reduceMotion}
                style={styles.teamCountNumber}
              />
            </View>
            <Text style={styles.inTeamLabel}>In team</Text>
          </View>
        </View>

        <View
          style={styles.progressTrack}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w !== trackWidth) setTrackWidth(w);
          }}
        >
          {trackWidth > 0 ? (
            <Svg
              width={trackWidth}
              height={36}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Defs>
                <Pattern
                  id="teamHatch45"
                  width={MOTIF.hatchSpacing}
                  height={MOTIF.hatchSpacing}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`rotate(${MOTIF.hatchAngleDeg})`}
                >
                  <Line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2={MOTIF.hatchSpacing}
                    stroke="rgba(28, 28, 28, 0.08)"
                    strokeWidth="1.25"
                  />
                </Pattern>
              </Defs>
              <Rect
                x="0"
                y="0"
                width={trackWidth}
                height="36"
                rx="18"
                ry="18"
                fill="#E2E2E4"
              />
              <Rect
                x="0"
                y="0"
                width={trackWidth}
                height="36"
                rx="18"
                ry="18"
                fill="url(#teamHatch45)"
              />
            </Svg>
          ) : null}

          {fillWidth > 2 ? (
            <View
              style={[
                styles.progressFill,
                { width: Math.max(36, fillWidth) },
              ]}
            />
          ) : null}

          <View style={styles.progressTextOverlay} pointerEvents="none">
            <Text numberOfLines={1} style={styles.progressLabelText}>
              Work In Progress •{' '}
              <AnimatedNumber
                value={stats.avgProgress}
                suffix="%"
                reduceMotion={reduceMotion}
                style={styles.progressLabelText}
              />
            </Text>
          </View>
        </View>
      </View>
    </GsapHoverLift>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.subcard,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackAvatarText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.inkPrimary,
  },
  teamCountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  teamCountCircle: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamCountNumber: {
    ...TYPOGRAPHY.badgeNumber,
    fontSize: 13,
  },
  inTeamLabel: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  progressTrack: {
    height: 36,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E2E2E4',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
  },
  progressTextOverlay: {
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
  },
  progressLabelText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.inkPrimary,
    ...TABULAR_NUMS,
  },
});
