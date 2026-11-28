import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AvatarBadge from './AvatarBadge';
import { updateProfile } from '../db/profileRepo';
import { syncHomeWidget } from '../services/widgetSyncService';
import {
  COLORS,
  FONTS,
  RADIUS,
  SPACING,
  TOUCH,
  TYPOGRAPHY,
} from '../theme/tokens';
import { useResponsiveLayout } from '../theme/useResponsiveLayout';

export default function RenameProfileModal({
  visible = false,
  isFirstLaunch = false,
  profile,
  onClose,
  onSaved,
}) {
  const layout = useResponsiveLayout();
  const [displayName, setDisplayName] = useState('');
  const [errors, setErrors] = useState({
    displayName: '',
    submit: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      const existingName = profile?.displayName || '';
      const initialValue =
        isFirstLaunch || existingName === 'Pengguna' ? '' : existingName;
      setDisplayName(initialValue);
      setErrors({ displayName: '', submit: '' });
      setSaving(false);
    }
  }, [visible, isFirstLaunch, profile]);

  const validateFields = () => {
    const cleanName = String(displayName).trim();
    const nextErrors = { displayName: '', submit: '' };

    if (cleanName.length < 2 || cleanName.length > 40) {
      nextErrors.displayName =
        'Nama tampilan wajib berisi 2 sampai 40 karakter.';
    }

    setErrors(nextErrors);
    return !nextErrors.displayName;
  };

  const handleSave = async () => {
    if (!validateFields()) return;
    setSaving(true);
    try {
      const updated = await updateProfile({
        displayName,
        isOnboarded: true,
      });
      await syncHomeWidget();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
      if (typeof onSaved === 'function') {
        onSaved(updated);
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err?.message || 'Gagal menyimpan nama ke SQLite.',
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleRequestClose = () => {
    if (isFirstLaunch || saving) return;
    if (typeof onClose === 'function') {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleRequestClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          (!layout.isPhone || isFirstLaunch) && styles.backdropCentered,
        ]}
      >
        {!isFirstLaunch ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleRequestClose}
            accessibilityRole="button"
            accessibilityLabel="Tutup latar belakang modal ubah nama"
          />
        ) : null}

        <View
          style={[
            styles.sheetCard,
            layout.isPhone && !isFirstLaunch
              ? {
                  borderTopLeftRadius: RADIUS.sheetTop,
                  borderTopRightRadius: RADIUS.sheetTop,
                  paddingBottom: Math.max(
                    SPACING.xl,
                    layout.insets.bottom + SPACING.md
                  ),
                }
              : styles.dialogCard,
          ]}
        >
          <View style={styles.sheetHeader}>
            <View style={styles.previewRow}>
              <AvatarBadge
                displayName={displayName.trim() || 'P'}
                size={48}
                backgroundColor={COLORS.accentLime}
              />
              <View style={styles.headerTitleWrap}>
                <Text style={TYPOGRAPHY.sectionTitle}>
                  {isFirstLaunch ? 'Masukkan nama Anda' : 'Ubah nama tampilan'}
                </Text>
                <Text style={TYPOGRAPHY.caption}>
                  {isFirstLaunch
                    ? 'Dipakai untuk sapaan di aplikasi dan widget'
                    : 'Inisial diperbarui otomatis di seluruh layar'}
                </Text>
              </View>
            </View>

            {!isFirstLaunch ? (
              <Pressable
                onPress={handleRequestClose}
                hitSlop={TOUCH.hitSlopSmall}
                accessibilityRole="button"
                accessibilityLabel="Tutup jendela ubah nama"
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed && styles.pressed,
                ]}
              >
                <Feather name="x" size={18} color={COLORS.inkPrimary} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nama tampilan</Text>
            <TextInput
              value={displayName}
              onChangeText={(val) => {
                setDisplayName(val);
                if (errors.displayName) {
                  setErrors((prev) => ({ ...prev, displayName: '' }));
                }
              }}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
              maxLength={40}
              placeholder="Masukkan nama panggilan"
              placeholderTextColor={COLORS.inkSecondary}
              accessibilityLabel="Nama tampilan"
              style={[
                styles.input,
                Boolean(errors.displayName) && styles.inputError,
              ]}
            />
            {errors.displayName ? (
              <Text style={styles.errorText}>{errors.displayName}</Text>
            ) : (
              <Text style={styles.helperText}>
                Wajib 2 sampai 40 karakter ({String(displayName).trim().length}/40)
              </Text>
            )}
          </View>

          {errors.submit ? (
            <Text style={styles.errorText}>{errors.submit}</Text>
          ) : null}

          <View style={styles.actionsRow}>
            {!isFirstLaunch ? (
              <Pressable
                onPress={handleRequestClose}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel="Batal mengubah nama"
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryBtnText}>Batal</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Simpan Nama"
              style={({ pressed }) => [
                styles.primaryBtn,
                saving && styles.disabledBtn,
                pressed && !saving && styles.pressed,
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {saving ? 'Menyimpan...' : 'Simpan Nama'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  sheetCard: {
    width: '100%',
    backgroundColor: COLORS.surfacePage,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
  },
  dialogCard: {
    maxWidth: 440,
    borderRadius: RADIUS.card,
    paddingBottom: SPACING.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  previewRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  headerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  closeButton: {
    width: TOUCH.minTarget,
    height: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    ...TYPOGRAPHY.pillLabel,
    color: COLORS.inkPrimary,
  },
  input: {
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.md,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.inkPrimary,
  },
  inputError: {
    borderColor: COLORS.destructive,
    backgroundColor: COLORS.destructiveSoft,
  },
  helperText: {
    ...TYPOGRAPHY.captionTabular,
    color: COLORS.inkSecondary,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.destructive,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.inkPrimary,
  },
  primaryBtn: {
    flex: 1.4,
    minHeight: TOUCH.minTarget,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.inkOnCharcoal,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.84,
  },
});
