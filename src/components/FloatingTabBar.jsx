import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { MyWorkLogoMark } from './AppLoadingScreen';
import {
  COLORS,
  ELEVATION,
  FONTS,
  RADIUS,
  SPACING,
  TOUCH,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

export const APP_TABS = Object.freeze([
  { key: 'overview', label: 'Ringkasan', icon: 'home' },
  { key: 'tasks', label: 'Tugas', icon: 'check-square' },
  { key: 'schedule', label: 'Jadwal', icon: 'calendar' },
  { key: 'settings', label: 'Pengaturan', icon: 'settings' },
]);

export default function FloatingTabBar({
  activeTab = 'overview',
  onSelectTab,
  reduceMotion = false,
}) {
  const layout = useResponsiveLayout();
  const [pillInnerWidth, setPillInnerWidth] = useState(0);

  const activeIndex = Math.max(
    0,
    APP_TABS.findIndex((t) => t.key === activeTab)
  );
  const translateX = useRef(new Animated.Value(0)).current;

  const slotWidth = pillInnerWidth > 0 ? pillInnerWidth / APP_TABS.length : 0;

  useEffect(() => {
    if (!layout.isPhone || slotWidth <= 0) return;
    const targetX = activeIndex * slotWidth;
    if (reduceMotion) {
      translateX.setValue(targetX);
      return;
    }
    Animated.spring(translateX, {
      toValue: targetX,
      damping: 20,
      stiffness: 210,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, slotWidth, layout.isPhone, reduceMotion, translateX]);

  const handleSelect = (tabKey) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    if (typeof onSelectTab === 'function') {
      onSelectTab(tabKey);
    }
  };

  // Rel navigasi kiri untuk tablet (72px ikon) dan desktop (220px ikon + label).
  if (!layout.isPhone) {
    const isExpanded = layout.isDesktop;
    return (
      <View
        accessibilityRole="tablist"
        style={[
          styles.leftRail,
          {
            width: layout.leftRailWidth,
            paddingTop: layout.safeTopPadding + SPACING.md,
            paddingBottom: Math.max(SPACING.lg, layout.insets.bottom),
          },
        ]}
      >
        <View style={[styles.railBrand, !isExpanded && styles.railBrandCompact]}>
          <MyWorkLogoMark size={30} />
          {isExpanded ? <Text style={styles.railBrandTitle}>MyWork</Text> : null}
        </View>

        <View style={styles.railItems}>
          {APP_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => handleSelect(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.label}
                style={({ pressed }) => [
                  styles.railTabButton,
                  !isExpanded && styles.railTabCompact,
                  isActive && styles.railTabActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.railIconWrap}>
                  <Feather
                    name={tab.icon}
                    size={20}
                    color={isActive ? COLORS.inkOnCharcoal : COLORS.inkPrimary}
                  />
                  {isActive ? <View style={styles.railLimeDot} /> : null}
                </View>
                {isExpanded ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.railTabLabel,
                      isActive && styles.railTabLabelActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  // Kapsul navigasi bawah mengambang (#282828) khusus ponsel (< 640px).
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingOuter,
        { bottom: Math.max(12, layout.insets.bottom + 6) },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[styles.floatingCapsule, ELEVATION.floatingNav]}
      >
        <View
          style={styles.slotsTrack}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w !== pillInnerWidth) setPillInnerWidth(w);
          }}
        >
          {slotWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingIndicatorWrap,
                {
                  width: slotWidth,
                  transform: [{ translateX }],
                },
              ]}
            >
              <View style={styles.activeWhiteCircle} />
              <View style={styles.activeLimeDot} />
            </Animated.View>
          ) : null}

          {APP_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => handleSelect(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.label}
                style={({ pressed }) => [
                  styles.phoneTabSlot,
                  pressed && styles.pressed,
                ]}
              >
                <Feather
                  name={tab.icon}
                  size={20}
                  color={isActive ? COLORS.inkPrimary : COLORS.inkOnCharcoal}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingOuter: {
    position: 'absolute',
    left: SPACING.xl,
    right: SPACING.xl,
    alignItems: 'center',
  },
  floatingCapsule: {
    width: '100%',
    maxWidth: 304,
    backgroundColor: COLORS.surfaceCharcoal,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  slotsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  slidingIndicatorWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeWhiteCircle: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfacePage,
  },
  activeLimeDot: {
    position: 'absolute',
    top: 2,
    left: '50%',
    marginLeft: -24,
    width: 7,
    height: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
  },
  phoneTabSlot: {
    flex: 1,
    minHeight: 48,
    minWidth: TOUCH.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftRail: {
    backgroundColor: COLORS.surfaceMuted,
    borderRightWidth: 1,
    borderRightColor: COLORS.borderSubtle,
    paddingHorizontal: SPACING.sm,
    justifyContent: 'flex-start',
    gap: SPACING.lg,
  },
  railBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    minHeight: 36,
  },
  railBrandCompact: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  railBrandTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.inkPrimary,
  },
  railItems: {
    gap: SPACING.xs,
  },
  railTabButton: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  railTabCompact: {
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  railTabActive: {
    backgroundColor: COLORS.surfaceCharcoal,
  },
  railIconWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLimeDot: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 6,
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentLime,
  },
  railTabLabel: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  railTabLabelActive: {
    color: COLORS.inkOnCharcoal,
    fontFamily: FONTS.semiBold,
  },
  pressed: {
    opacity: 0.82,
  },
});
