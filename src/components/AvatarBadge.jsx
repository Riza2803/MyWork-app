import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { deriveInitials } from '../db/profileRepo';
import { COLORS, FONTS, RADIUS, TOUCH } from '../theme/tokens';

export default function AvatarBadge({
  displayName = 'Pengguna',
  initials,
  backgroundColor = COLORS.surfaceContainer,
  textColor = COLORS.inkPrimary,
  size = TOUCH.minTarget,
  onPress,
  accessibilityLabel,
}) {
  const resolvedInitials = initials || deriveInitials(displayName);
  const dimension = Math.max(size, 28);
  const fontSize = Math.max(12, Math.round(dimension * 0.34));

  const badgeVisual = (
    <View
      style={[
        styles.circle,
        {
          width: dimension,
          height: dimension,
          backgroundColor,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.initialsText,
          {
            color: textColor,
            fontSize,
          },
        ]}
      >
        {resolvedInitials}
      </Text>
    </View>
  );

  if (typeof onPress === 'function') {
    return (
      <Pressable
        onPress={() => {
          if (Platform.OS !== 'web') {
            Haptics.selectionAsync().catch(() => {});
          }
          onPress();
        }}
        hitSlop={TOUCH.hitSlopSmall}
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ||
          `Profil ${displayName || 'Pengguna'}, ketuk untuk mengubah nama`
        }
        style={({ pressed }) => [
          styles.touchWrapper,
          pressed && styles.pressed,
        ]}
      >
        {badgeVisual}
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        accessibilityLabel || `Inisial pengguna ${resolvedInitials}`
      }
    >
      {badgeVisual}
    </View>
  );
}

const styles = StyleSheet.create({
  touchWrapper: {
    minWidth: TOUCH.minTarget,
    minHeight: TOUCH.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontFamily: FONTS.semiBold,
    letterSpacing: 0.3,
  },
  pressed: {
    opacity: 0.82,
  },
});
