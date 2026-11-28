import { getDatabase } from './database.js';

export function deriveInitials(name) {
  const cleaned = String(name ?? '').trim();
  if (!cleaned) return 'P';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    displayName: row.display_name,
    workspaceTitle: row.workspace_title,
    avatarBg: row.avatar_bg,
    defaultReminderMinutes: Number(row.default_reminder_minutes),
    notificationsEnabled: Boolean(row.notifications_enabled),
    isOnboarded: Boolean(row.is_onboarded),
    updatedAt: row.updated_at,
    initials: deriveInitials(row.display_name),
  };
}

export async function getProfile() {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM user_profile WHERE id = 1;');
  return mapProfileRow(row);
}

export async function updateProfile(updates = {}) {
  const db = await getDatabase();
  const current = await getProfile();

  const nextName =
    updates.displayName !== undefined
      ? String(updates.displayName).trim()
      : current.displayName;

  if (nextName.length < 2 || nextName.length > 40) {
    throw new Error('Nama tampilan wajib berisi 2 sampai 40 karakter.');
  }

  const nextWorkspaceTitle =
    updates.workspaceTitle !== undefined
      ? String(updates.workspaceTitle).trim()
      : current.workspaceTitle;

  if (nextWorkspaceTitle.length < 2 || nextWorkspaceTitle.length > 60) {
    throw new Error('Judul ruang kerja wajib berisi 2 sampai 60 karakter.');
  }

  const nextAvatarBg =
    updates.avatarBg !== undefined
      ? String(updates.avatarBg).trim()
      : current.avatarBg;

  const nextReminderMinutes =
    updates.defaultReminderMinutes !== undefined
      ? Number(updates.defaultReminderMinutes)
      : current.defaultReminderMinutes;

  if (!Number.isInteger(nextReminderMinutes) || nextReminderMinutes < 0 || nextReminderMinutes > 1440) {
    throw new Error('Pengingat bawaan wajib berupa angka bulat antara 0 sampai 1440 menit.');
  }

  const nextNotificationsEnabled =
    updates.notificationsEnabled !== undefined
      ? (updates.notificationsEnabled ? 1 : 0)
      : (current.notificationsEnabled ? 1 : 0);

  const nextIsOnboarded =
    updates.isOnboarded !== undefined
      ? (updates.isOnboarded ? 1 : 0)
      : updates.displayName !== undefined
        ? 1
        : (current.isOnboarded ? 1 : 0);

  const nowIso = new Date().toISOString();

  await db.runAsync(
    `UPDATE user_profile
     SET display_name = ?,
         workspace_title = ?,
         avatar_bg = ?,
         default_reminder_minutes = ?,
         notifications_enabled = ?,
         is_onboarded = ?,
         updated_at = ?
     WHERE id = 1;`,
    [
      nextName,
      nextWorkspaceTitle,
      nextAvatarBg,
      nextReminderMinutes,
      nextNotificationsEnabled,
      nextIsOnboarded,
      nowIso,
    ]
  );

  return getProfile();
}
