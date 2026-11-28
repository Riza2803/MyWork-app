import { getDatabase, SCHEMA_VERSION } from './database.js';
import { getProfile, updateProfile } from './profileRepo.js';
import {
  createTask,
  deleteTask,
  getMonthCalendarSummary,
  getStatusCounts,
  getTaskById,
  getWeeklyWorkload,
  listTasks,
  toggleTaskStatus,
  updateTask,
} from './taskRepo.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`DB Self-Check gagal: ${message}`);
  }
}

async function assertRejects(asyncFn, label) {
  let failed = false;
  try {
    await asyncFn();
  } catch (_) {
    failed = true;
  }
  assert(failed, `Seharusnya menolak operasi tidak sah (${label})`);
}

export async function runDatabaseSelfCheck() {
  const db = await getDatabase();

  const ver = await db.getFirstAsync('PRAGMA user_version;');
  assert(Number(ver?.user_version) === SCHEMA_VERSION, 'user_version tidak cocok');

  const fk = await db.getFirstAsync('PRAGMA foreign_keys;');
  assert(Number(fk?.foreign_keys) === 1, 'foreign_keys belum aktif');

  // Pastikan tabel riwayat pengingat lama sudah tidak ada.
  const droppedHistoryTable = await db.getFirstAsync(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'notifications_log';"
  );
  assert(
    droppedHistoryTable === null,
    'Tabel notifications_log seharusnya sudah dihapus pada skema v2'
  );

  const initialProfile = await getProfile();
  assert(initialProfile.id === 1, 'id profil awal bukan 1');
  assert(initialProfile.displayName === 'Pengguna', 'display_name awal bukan Pengguna');
  assert(initialProfile.workspaceTitle === 'Manage your task', 'workspace_title awal salah');
  assert(initialProfile.isOnboarded === false, 'is_onboarded awal harus false');

  const initialTasks = await listTasks();
  assert(initialTasks.length === 0, 'Tabel tasks harus kosong tanpa data fiktif saat awal');

  await assertRejects(
    () =>
      db.runAsync(
        `INSERT INTO user_profile (id, display_name, workspace_title, updated_at)
         VALUES (2, 'Kedua', 'Workspace', ?);`,
        [new Date().toISOString()]
      ),
    'CHECK user_profile id = 1'
  );
  await assertRejects(() => updateProfile({ displayName: 'A' }), 'Nama < 2 karakter');
  await assertRejects(
    () => updateProfile({ displayName: 'X'.repeat(41) }),
    'Nama > 40 karakter'
  );

  const renamed = await updateProfile({
    displayName: 'Tim Produk',
    workspaceTitle: 'Agenda Proyek',
  });
  assert(renamed.initials === 'TP', 'Inisial Tim Produk harus TP');
  assert(renamed.isOnboarded === true, 'is_onboarded harus true setelah simpan nama');

  await assertRejects(
    () =>
      db.runAsync(
        `INSERT INTO tasks (
          title, task_date, start_time, end_time, status, priority, card_color, progress_pct, created_at, updated_at
        ) VALUES ('Uji', '2026-11-24', '09:00', '10:00', 'invalid_status', 'high', 'charcoal', 10, 'now', 'now');`
      ),
    'CHECK status tasks'
  );
  await assertRejects(
    () =>
      db.runAsync(
        `INSERT INTO tasks (
          title, task_date, start_time, end_time, status, priority, card_color, progress_pct, created_at, updated_at
        ) VALUES ('Uji', '2026-11-24', '09:00', '10:00', 'in_progress', 'high', 'charcoal', 150, 'now', 'now');`
      ),
    'CHECK progress_pct <= 100'
  );

  const t1 = await createTask({
    title: 'Susun skema database',
    description: 'Migrasi SQLite WAL',
    taskDate: '2026-11-24',
    startTime: '09:00',
    endTime: '11:00',
    status: 'urgent',
    priority: 'high',
    cardColor: 'charcoal',
    progressPct: 40,
    teamCount: 3,
    reviewCount: 2,
  });

  const t2 = await createTask({
    title: 'Uji komponen kalender',
    taskDate: '2026-11-24',
    startTime: '13:00',
    endTime: '15:00',
    status: 'in_review',
    priority: 'medium',
    cardColor: 'lavender',
    progressPct: 80,
  });

  const t3 = await createTask({
    title: 'Verifikasi widget layar utama',
    taskDate: '2026-11-26',
    startTime: '10:00',
    endTime: '11:30',
    status: 'in_progress',
    priority: 'low',
    cardColor: 'lime',
    progressPct: 25,
  });

  const updatedT3 = await updateTask(t3.id, { progressPct: 60 });
  assert(updatedT3.progressPct === 60, 'updateTask progressPct gagal');

  const completedT2 = await toggleTaskStatus(t2.id, 'completed');
  assert(completedT2.status === 'completed' && completedT2.progressPct === 100, 'toggleTaskStatus completed gagal');
  assert(Boolean(completedT2.completedAt), 'completedAt wajib terisi saat selesai');

  const searchHits = await listTasks({ search: 'kalender' });
  assert(searchHits.length === 1 && searchHits[0].id === t2.id, 'Pencarian tugas gagal');

  const monthSummary = await getMonthCalendarSummary('2026-11');
  assert(monthSummary.length === 2, 'Ringkasan kalender November harus memiliki 2 tanggal aktif');
  const day24 = monthSummary.find((d) => d.date === '2026-11-24');
  assert(day24.totalCount === 2 && day24.activeCount === 1 && day24.completedCount === 1, 'Hitungan tanggal 24 salah');
  assert(day24.dominantColor === 'charcoal' && day24.hasUrgent === true, 'Warna dominan tanggal 24 harus charcoal');

  const statusCounts = await getStatusCounts({
    startDate: '2026-11-01',
    endDate: '2026-11-30',
  });
  assert(
    statusCounts.urgent === 1 &&
      statusCounts.completed === 1 &&
      statusCounts.in_progress === 1 &&
      statusCounts.in_review === 0 &&
      statusCounts.total === 3,
    'getStatusCounts 4 status tidak akurat'
  );

  const weekly = await getWeeklyWorkload('2026-11-22');
  assert(weekly.length === 7 && weekly[0].dayLabel === 'S', 'getWeeklyWorkload harus 7 hari dimulai S');
  const tue = weekly.find((d) => d.date === '2026-11-24');
  assert(tue.totalTasks === 2 && tue.totalMinutes === 240, 'Total tugas/menit hari Selasa salah');
  assert(tue.segments.charcoal === 1 && tue.segments.lime === 1, 'Segmen batang bertumpuk Selasa salah');

  await deleteTask(t3.id);
  assert((await getTaskById(t3.id)) === null, 'Tugas t3 seharusnya terhapus');

  await deleteTask(t1.id);
  await deleteTask(t2.id);
  await updateProfile({
    displayName: 'Pengguna',
    workspaceTitle: 'Manage your task',
    isOnboarded: false,
  });

  return {
    ok: true,
    schemaVersion: SCHEMA_VERSION,
    checkedTables: ['user_profile', 'tasks'],
  };
}
