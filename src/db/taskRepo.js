import { getDatabase } from './database.js';

export const VALID_STATUSES = Object.freeze([
  'in_progress',
  'in_review',
  'urgent',
  'completed',
]);

export const VALID_PRIORITIES = Object.freeze(['high', 'medium', 'low']);
export const VALID_CARD_COLORS = Object.freeze(['charcoal', 'lime', 'lavender']);

const DAY_LABELS = Object.freeze(['S', 'M', 'T', 'W', 'T', 'F', 'S']);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_MONTH_RE = /^\d{4}-\d{2}$/;
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function toIsoDateString(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate) {
  if (!DATE_RE.test(String(isoDate ?? ''))) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

function assertValidIsoDate(dateStr, fieldLabel = 'Tanggal tugas') {
  if (!DATE_RE.test(String(dateStr ?? ''))) {
    throw new Error(`${fieldLabel} wajib berformat YYYY-MM-DD.`);
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    throw new Error(`${fieldLabel} bukan tanggal kalender yang sah.`);
  }
}

function assertValidTime(timeStr, fieldLabel) {
  if (!TIME_RE.test(String(timeStr ?? ''))) {
    throw new Error(`${fieldLabel} wajib berformat HH:MM (00:00 sampai 23:59).`);
  }
}

function parseMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function addDaysIso(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toIsoDateString(dt);
}

function getStartOfWeekSundayIso(referenceDate = new Date()) {
  const dt = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  dt.setDate(dt.getDate() - dt.getDay());
  return toIsoDateString(dt);
}

function normalizeTaskInput(payload, fallback = null) {
  const title = String(payload.title ?? fallback?.title ?? '').trim();
  if (!title || title.length > 140) {
    throw new Error('Judul tugas wajib diisi (1 sampai 140 karakter).');
  }

  const description = String(payload.description ?? fallback?.description ?? '').trim();

  const taskDate = String(
    payload.taskDate ?? payload.task_date ?? fallback?.taskDate ?? ''
  ).trim();
  assertValidIsoDate(taskDate, 'Tanggal tugas');

  const startTime = String(
    payload.startTime ?? payload.start_time ?? fallback?.startTime ?? '09:00'
  ).trim();
  const endTime = String(
    payload.endTime ?? payload.end_time ?? fallback?.endTime ?? '10:00'
  ).trim();
  assertValidTime(startTime, 'Jam mulai');
  assertValidTime(endTime, 'Jam selesai');

  if (parseMinutes(endTime) < parseMinutes(startTime)) {
    throw new Error('Jam selesai tidak boleh lebih awal dari jam mulai.');
  }

  const status = payload.status ?? fallback?.status ?? 'in_progress';
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Status tugas tidak valid: ${status}`);
  }

  const priority = payload.priority ?? fallback?.priority ?? 'medium';
  if (!VALID_PRIORITIES.includes(priority)) {
    throw new Error(`Prioritas tugas tidak valid: ${priority}`);
  }

  const cardColor =
    payload.cardColor ?? payload.card_color ?? fallback?.cardColor ?? 'charcoal';
  if (!VALID_CARD_COLORS.includes(cardColor)) {
    throw new Error(`Warna kartu tidak valid: ${cardColor}`);
  }

  const rawProgress =
    payload.progressPct ??
    payload.progress_pct ??
    (status === 'completed' ? 100 : (fallback?.progressPct ?? 0));
  const progressPct = Number(rawProgress);
  if (!Number.isInteger(progressPct) || progressPct < 0 || progressPct > 100) {
    throw new Error('Persentase progres wajib bilangan bulat 0 sampai 100.');
  }

  const teamCount = Number(
    payload.teamCount ?? payload.team_count ?? fallback?.teamCount ?? 1
  );
  if (!Number.isInteger(teamCount) || teamCount < 1) {
    throw new Error('Jumlah anggota tim minimal 1.');
  }

  const teamInitials = String(
    payload.teamInitials ?? payload.team_initials ?? fallback?.teamInitials ?? ''
  ).trim();

  const reviewCount = Number(
    payload.reviewCount ?? payload.review_count ?? fallback?.reviewCount ?? 0
  );
  if (!Number.isInteger(reviewCount) || reviewCount < 0) {
    throw new Error('Jumlah ulasan tidak boleh negatif.');
  }

  const rawReminder =
    payload.reminderEnabled ??
    payload.reminder_enabled ??
    fallback?.reminderEnabled ??
    true;
  const reminderEnabled = rawReminder ? 1 : 0;

  const reminderMinutesBefore = Number(
    payload.reminderMinutesBefore ??
      payload.reminder_minutes_before ??
      fallback?.reminderMinutesBefore ??
      15
  );
  if (
    !Number.isInteger(reminderMinutesBefore) ||
    reminderMinutesBefore < 0 ||
    reminderMinutesBefore > 1440
  ) {
    throw new Error('Waktu pengingat sebelum mulai wajib antara 0 sampai 1440 menit.');
  }

  const scheduledNotificationId =
    payload.scheduledNotificationId !== undefined
      ? payload.scheduledNotificationId
      : payload.scheduled_notification_id !== undefined
        ? payload.scheduled_notification_id
        : (fallback?.scheduledNotificationId ?? null);

  return {
    title,
    description,
    taskDate,
    startTime,
    endTime,
    status,
    priority,
    cardColor,
    progressPct: status === 'completed' && payload.progressPct === undefined && payload.progress_pct === undefined
      ? 100
      : progressPct,
    teamCount,
    teamInitials,
    reviewCount,
    reminderEnabled,
    reminderMinutesBefore,
    scheduledNotificationId: scheduledNotificationId ? String(scheduledNotificationId) : null,
  };
}

function mapTaskRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    taskDate: row.task_date,
    displayDate: formatDisplayDate(row.task_date),
    startTime: row.start_time,
    endTime: row.end_time,
    status: row.status,
    priority: row.priority,
    cardColor: row.card_color,
    progressPct: Number(row.progress_pct),
    teamCount: Number(row.team_count),
    teamInitials: row.team_initials,
    reviewCount: Number(row.review_count),
    reminderEnabled: Boolean(row.reminder_enabled),
    reminderMinutesBefore: Number(row.reminder_minutes_before),
    scheduledNotificationId: row.scheduled_notification_id ?? null,
    completedAt: row.completed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTasks({ date, status, search } = {}) {
  const db = await getDatabase();
  const conditions = [];
  const params = [];

  if (date) {
    assertValidIsoDate(date, 'Filter tanggal');
    conditions.push('task_date = ?');
    params.push(date);
  }

  if (status && status !== 'all') {
    if (!VALID_STATUSES.includes(status)) {
      throw new Error(`Filter status tidak valid: ${status}`);
    }
    conditions.push('status = ?');
    params.push(status);
  }

  if (search && String(search).trim()) {
    const q = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(title) LIKE ? OR LOWER(description) LIKE ?)');
    params.push(q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db.getAllAsync(
    `SELECT * FROM tasks
     ${whereClause}
     ORDER BY
       CASE WHEN status = 'completed' THEN 1 ELSE 0 END ASC,
       CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END ASC,
       task_date ASC,
       start_time ASC,
       id DESC;`,
    params
  );

  return rows.map(mapTaskRow);
}

export async function getTaskById(id) {
  const db = await getDatabase();
  const row = await db.getFirstAsync('SELECT * FROM tasks WHERE id = ?;', [Number(id)]);
  return mapTaskRow(row);
}

export async function createTask(payload = {}) {
  const db = await getDatabase();
  const data = normalizeTaskInput(payload);
  const nowIso = new Date().toISOString();
  const completedAt = data.status === 'completed' ? nowIso : null;

  const result = await db.runAsync(
    `INSERT INTO tasks (
      title, description, task_date, start_time, end_time,
      status, priority, card_color, progress_pct, team_count,
      team_initials, review_count, reminder_enabled, reminder_minutes_before,
      scheduled_notification_id, completed_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      data.title,
      data.description,
      data.taskDate,
      data.startTime,
      data.endTime,
      data.status,
      data.priority,
      data.cardColor,
      data.progressPct,
      data.teamCount,
      data.teamInitials,
      data.reviewCount,
      data.reminderEnabled,
      data.reminderMinutesBefore,
      data.scheduledNotificationId,
      completedAt,
      nowIso,
      nowIso,
    ]
  );

  return getTaskById(result.lastInsertRowId);
}

export async function updateTask(id, payload = {}) {
  const db = await getDatabase();
  const existing = await getTaskById(id);
  if (!existing) {
    throw new Error(`Tugas dengan id ${id} tidak ditemukan.`);
  }

  const data = normalizeTaskInput(payload, existing);
  const nowIso = new Date().toISOString();
  const completedAt =
    data.status === 'completed'
      ? (existing.completedAt ?? nowIso)
      : null;

  await db.runAsync(
    `UPDATE tasks
     SET title = ?,
         description = ?,
         task_date = ?,
         start_time = ?,
         end_time = ?,
         status = ?,
         priority = ?,
         card_color = ?,
         progress_pct = ?,
         team_count = ?,
         team_initials = ?,
         review_count = ?,
         reminder_enabled = ?,
         reminder_minutes_before = ?,
         scheduled_notification_id = ?,
         completed_at = ?,
         updated_at = ?
     WHERE id = ?;`,
    [
      data.title,
      data.description,
      data.taskDate,
      data.startTime,
      data.endTime,
      data.status,
      data.priority,
      data.cardColor,
      data.progressPct,
      data.teamCount,
      data.teamInitials,
      data.reviewCount,
      data.reminderEnabled,
      data.reminderMinutesBefore,
      data.scheduledNotificationId,
      completedAt,
      nowIso,
      Number(id),
    ]
  );

  return getTaskById(id);
}

export async function toggleTaskStatus(id, nextStatus) {
  const existing = await getTaskById(id);
  if (!existing) {
    throw new Error(`Tugas dengan id ${id} tidak ditemukan.`);
  }

  const targetStatus =
    nextStatus !== undefined
      ? nextStatus
      : existing.status === 'completed'
        ? 'in_progress'
        : 'completed';

  if (!VALID_STATUSES.includes(targetStatus)) {
    throw new Error(`Status tujuan tidak valid: ${targetStatus}`);
  }

  const nextProgress =
    targetStatus === 'completed'
      ? 100
      : existing.progressPct === 100
        ? 50
        : existing.progressPct;

  return updateTask(id, {
    status: targetStatus,
    progressPct: nextProgress,
  });
}

export async function deleteTask(id) {
  const db = await getDatabase();
  const res = await db.runAsync('DELETE FROM tasks WHERE id = ?;', [Number(id)]);
  return {
    id: Number(id),
    deleted: Number(res?.changes ?? 0) > 0,
  };
}

const PRIORITY_WEIGHT = Object.freeze({ high: 3, medium: 2, low: 1 });

export async function getMonthCalendarSummary(yearMonth) {
  if (!YEAR_MONTH_RE.test(String(yearMonth ?? ''))) {
    throw new Error('Parameter bulan wajib berformat YYYY-MM.');
  }

  const db = await getDatabase();
  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-31`;

  const rows = await db.getAllAsync(
    `SELECT task_date, status, priority, card_color
     FROM tasks
     WHERE task_date >= ? AND task_date <= ?
     ORDER BY task_date ASC, start_time ASC, id ASC;`,
    [startDate, endDate]
  );

  const grouped = new Map();

  for (const row of rows) {
    const date = row.task_date;
    if (!grouped.has(date)) {
      grouped.set(date, {
        date,
        totalCount: 0,
        activeCount: 0,
        completedCount: 0,
        hasUrgent: false,
        dominantColor: row.card_color,
        dominantPriority: row.priority,
        dominantStatus: row.status,
        _bestScore: -1,
      });
    }

    const entry = grouped.get(date);
    entry.totalCount += 1;

    const isCompleted = row.status === 'completed';
    if (isCompleted) {
      entry.completedCount += 1;
    } else {
      entry.activeCount += 1;
    }

    if (row.status === 'urgent') {
      entry.hasUrgent = true;
    }

    // Tugas aktif dengan prioritas tertinggi menentukan warna sel kalender pada tanggal tersebut.
    const activeBonus = isCompleted ? 0 : 10;
    const urgentBonus = row.status === 'urgent' ? 5 : 0;
    const score = activeBonus + urgentBonus + (PRIORITY_WEIGHT[row.priority] ?? 1);

    if (score > entry._bestScore) {
      entry._bestScore = score;
      entry.dominantColor = row.card_color;
      entry.dominantPriority = row.priority;
      entry.dominantStatus = row.status;
    }
  }

  return Array.from(grouped.values()).map(({ _bestScore, ...clean }) => ({
    ...clean,
    allCompleted: clean.totalCount > 0 && clean.activeCount === 0,
  }));
}

export async function getStatusCounts({ startDate, endDate } = {}) {
  const db = await getDatabase();
  const conditions = [];
  const params = [];

  if (startDate) {
    assertValidIsoDate(startDate, 'Tanggal awal');
    conditions.push('task_date >= ?');
    params.push(startDate);
  }

  if (endDate) {
    assertValidIsoDate(endDate, 'Tanggal akhir');
    conditions.push('task_date <= ?');
    params.push(endDate);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db.getAllAsync(
    `SELECT status, COUNT(*) AS count
     FROM tasks
     ${whereClause}
     GROUP BY status;`,
    params
  );

  const counts = {
    in_progress: 0,
    in_review: 0,
    urgent: 0,
    completed: 0,
    total: 0,
  };

  for (const row of rows) {
    if (counts[row.status] !== undefined) {
      const n = Number(row.count);
      counts[row.status] = n;
      counts.total += n;
    }
  }

  return counts;
}

export async function getWeeklyWorkload(weekStartDate) {
  const startIso = weekStartDate
    ? String(weekStartDate).trim()
    : getStartOfWeekSundayIso(new Date());

  assertValidIsoDate(startIso, 'Tanggal awal minggu');
  const endIso = addDaysIso(startIso, 6);

  const db = await getDatabase();
  const rows = await db.getAllAsync(
    `SELECT task_date, status, card_color, start_time, end_time
     FROM tasks
     WHERE task_date >= ? AND task_date <= ?
     ORDER BY task_date ASC;`,
    [startIso, endIso]
  );

  const days = [];
  const byDate = new Map();

  for (let i = 0; i < 7; i += 1) {
    const iso = addDaysIso(startIso, i);
    const [y, m, d] = iso.split('-').map(Number);
    const weekdayIdx = new Date(y, m - 1, d).getDay();
    const item = {
      date: iso,
      dayLabel: DAY_LABELS[weekdayIdx],
      dayOfMonth: d,
      totalTasks: 0,
      totalMinutes: 0,
      byStatus: {
        in_progress: 0,
        in_review: 0,
        urgent: 0,
        completed: 0,
      },
      byColor: {
        charcoal: 0,
        lavender: 0,
        lime: 0,
      },
      segments: {
        charcoal: 0,
        lavender: 0,
        lime: 0,
      },
    };
    days.push(item);
    byDate.set(iso, item);
  }

  for (const row of rows) {
    const bucket = byDate.get(row.task_date);
    if (!bucket) continue;

    bucket.totalTasks += 1;
    if (bucket.byStatus[row.status] !== undefined) {
      bucket.byStatus[row.status] += 1;
    }
    if (bucket.byColor[row.card_color] !== undefined) {
      bucket.byColor[row.card_color] += 1;
    }

    const duration = Math.max(0, parseMinutes(row.end_time) - parseMinutes(row.start_time));
    bucket.totalMinutes += duration;

    // Tiga segmen bertumpuk dipetakan deterministik dari status: bawah (urgent/charcoal), tengah (in_progress/lavender), atas (in_review+completed/lime).
    if (row.status === 'urgent') {
      bucket.segments.charcoal += 1;
    } else if (row.status === 'in_progress') {
      bucket.segments.lavender += 1;
    } else {
      bucket.segments.lime += 1;
    }
  }

  return days;
}
