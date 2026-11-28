import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AvatarBadge from './AvatarBadge';
import { COLORS, FONTS, RADIUS, SPACING, TOUCH, TYPOGRAPHY } from '../theme/tokens';

export default function HeaderBar({
  profile,
  activeReminderCount = 0,
  onPressAvatar,
  onPressAdd,
  onPressBell,
  showAddButton = true,
  addIconName = 'plus',
  addAccessibilityLabel = 'Tambah tugas baru',
  subtitle,
}) {
  const displayName = profile?.displayName || 'Pengguna';
  const hasScheduledReminders = Number(activeReminderCount) > 0;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        <AvatarBadge
          displayName={displayName}
          initials={profile?.initials}
          backgroundColor={profile?.avatarBg || COLORS.surfaceContainer}
          onPress={onPressAvatar}
        />
        <Pressable
          onPress={() => {
            if (typeof onPressAvatar === 'function') {
              triggerHaptic();
              onPressAvatar();
            }
          }}
          disabled={typeof onPressAvatar !== 'function'}
          accessibilityRole={typeof onPressAvatar === 'function' ? 'button' : 'text'}
          accessibilityLabel={`Pengguna aktif ${displayName}, ketuk untuk mengubah nama`}
          style={({ pressed }) => [
            styles.greetingWrap,
            pressed && typeof onPressAvatar === 'function' && styles.pressed,
          ]}
        >
          <Text numberOfLines={1} style={styles.greetingLabel}>
            Halo, {displayName}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={TYPOGRAPHY.captionTabular}>
              {subtitle}
            </Text>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.actionsGroup}>
        {showAddButton && typeof onPressAdd === 'function' ? (
          <Pressable
            onPress={() => {
              triggerHaptic();
              onPressAdd();
            }}
            hitSlop={TOUCH.hitSlopSmall}
            accessibilityRole="button"
            accessibilityLabel={addAccessibilityLabel}
            style={({ pressed }) => [
              styles.iconCircle,
              styles.addCircle,
              pressed && styles.pressed,
            ]}
          >
            <Feather
              name={addIconName}
              size={20}
              color={COLORS.inkOnCharcoal}
            />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => {
            triggerHaptic();
            if (typeof onPressBell === 'function') {
              onPressBell();
            }
          }}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel={
            hasScheduledReminders
              ? `Pengingat aktif, ${activeReminderCount} tugas terjadwal`
              : 'Pengingat aktif, tidak ada jadwal mendatang'
          }
          style={({ pressed }) => [
            styles.iconCircle,
            styles.bellCircle,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="bell" size={19} color={COLORS.inkPrimary} />
          {hasScheduledReminders ? <View style={styles.unreadDot} /> : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  leftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  greetingWrap: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    justifyContent: 'center',
  },
  greetingLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.inkPrimary,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOUCH.minGap,
  },
  iconCircle: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCircle: {
    backgroundColor: COLORS.surfaceCharcoal,
  },
  bellCircle: {
    backgroundColor: COLORS.surfaceLavenderSoft,
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 6,
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.inkPrimary,
  },
  pressed: {
    opacity: 0.84,
  },
});
