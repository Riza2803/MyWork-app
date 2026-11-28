import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';

export default function StateFeedbackCard({
  variant = 'empty',
  title,
  message,
  actionLabel,
  onAction,
  iconName,
  skeletonCount = 2,
}) {
  if (variant === 'loading') {
    const count = Math.max(1, Math.min(4, Number(skeletonCount) || 2));
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={message || 'Memuat data tugas'}
        style={styles.skeletonList}
      >
        {Array.from({ length: count }).map((_, index) => (
          <View key={`sk-${index}`} style={styles.skeletonCard}>
            <View style={styles.skeletonLineWide} />
            <View style={styles.skeletonLineShort} />
            <View style={styles.skeletonFooterRow}>
              <View style={styles.skeletonMeta} />
              <View style={styles.skeletonPill} />
            </View>
          </View>
        ))}
        {message ? <Text style={styles.loadingCaption}>{message}</Text> : null}
      </View>
    );
  }

  const isError = variant === 'error';
  const resolvedIcon = iconName || (isError ? 'alert-circle' : 'inbox');

  return (
    <View
      style={[
        styles.feedbackBox,
        isError ? styles.errorBox : styles.emptyBox,
      ]}
    >
      <View
        importantForAccessibility="no"
        style={[
          styles.iconCircle,
          isError ? styles.errorIconCircle : styles.emptyIconCircle,
        ]}
      >
        <Feather
          name={resolvedIcon}
          size={20}
          color={isError ? COLORS.destructive : COLORS.inkPrimary}
        />
      </View>

      {title ? (
        <Text
          style={[
            styles.feedbackTitle,
            isError && { color: COLORS.destructive },
          ]}
        >
          {title}
        </Text>
      ) : null}

      {message ? <Text style={styles.feedbackMessage}>{message}</Text> : null}

      {actionLabel && typeof onAction === 'function' ? (
        <Pressable
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.selectionAsync().catch(() => {});
            }
            onAction();
          }}
          hitSlop={TOUCH.hitSlopSmall}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [
            styles.actionButton,
            isError && styles.errorActionButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.actionButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    gap: SPACING.sm,
  },
  skeletonCard: {
    height: 136,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surfaceMuted,
    padding: 18,
    justifyContent: 'space-between',
  },
  skeletonLineWide: {
    width: '74%',
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainer,
  },
  skeletonLineShort: {
    width: '46%',
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceContainer,
    marginTop: 8,
  },
  skeletonFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  skeletonMeta: {
    width: 108,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainer,
  },
  skeletonPill: {
    width: 88,
    height: 26,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceContainer,
  },
  loadingCaption: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    marginTop: SPACING.xxs,
  },
  feedbackBox: {
    borderRadius: RADIUS.subcard,
    padding: SPACING.lg,
    alignItems: 'flex-start',
    gap: SPACING.xs,
  },
  emptyBox: {
    backgroundColor: COLORS.surfaceMuted,
  },
  errorBox: {
    backgroundColor: COLORS.destructiveSoft,
    borderWidth: 1,
    borderColor: COLORS.destructive,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xxs,
  },
  emptyIconCircle: {
    backgroundColor: COLORS.surfacePage,
  },
  errorIconCircle: {
    backgroundColor: COLORS.surfacePage,
  },
  feedbackTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: COLORS.inkPrimary,
  },
  feedbackMessage: {
    ...TYPOGRAPHY.body,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkSecondary,
  },
  actionButton: {
    marginTop: SPACING.xs,
    minHeight: TOUCH.minTarget,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorActionButton: {
    backgroundColor: COLORS.destructive,
  },
  actionButtonText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkOnCharcoal,
  },
  pressed: {
    opacity: 0.85,
  },
});
