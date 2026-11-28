export const DB_NAME = 'mywork.db';
export const SCHEMA_VERSION = 3;

let dbInstancePromise = null;
let customOpener = null;

export function setDatabaseOpener(openerFn) {
  customOpener = openerFn;
  dbInstancePromise = null;
}

export async function closeDatabase() {
  if (!dbInstancePromise) return;
  const db = await dbInstancePromise;
  dbInstancePromise = null;
  if (typeof db?.closeAsync === 'function') {
    await db.closeAsync();
  }
}

async function openRawDatabase() {
  if (typeof customOpener === 'function') {
    return customOpener(DB_NAME);
  }
  const SQLite = await import('expo-sqlite');
  return SQLite.openDatabaseAsync(DB_NAME);
}

const MIGRATION_V1_CORE_SQL = `
CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  display_name TEXT NOT NULL DEFAULT 'Pengguna',
  workspace_title TEXT NOT NULL DEFAULT 'Manage your task',
  avatar_bg TEXT NOT NULL DEFAULT '#EDEDED',
  default_reminder_minutes INTEGER NOT NULL DEFAULT 15,
  notifications_enabled INTEGER NOT NULL DEFAULT 1,
  is_onboarded INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  task_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'in_review', 'urgent', 'completed')),
  priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  card_color TEXT NOT NULL CHECK (card_color IN ('charcoal', 'lime', 'lavender')),
  progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  team_count INTEGER NOT NULL DEFAULT 1 CHECK (team_count >= 1),
  team_initials TEXT NOT NULL DEFAULT '',
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  reminder_minutes_before INTEGER NOT NULL DEFAULT 15,
  scheduled_notification_id TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(task_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status_date ON tasks(status, task_date);
`;

const MIGRATION_V2_DROP_HISTORY_SQL = `
DROP INDEX IF EXISTS idx_notifications_unread;
DROP TABLE IF EXISTS notifications_log;
`;

async function initializeAndMigrate(db) {
  try {
    // shortcut: Web VFS tertentu tidak mendukung WAL, abaikan error mode jurnal namun tetap paksa foreign_keys.
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch (_) {
    // Fallback ke mode jurnal bawaan platform bila VFS tidak mendukung WAL.
  }

  await db.execAsync('PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync('PRAGMA user_version;');
  const currentVersion = Number(versionRow?.user_version ?? 0);

  if (currentVersion < 1) {
    await db.execAsync(MIGRATION_V1_CORE_SQL);
  }

  if (currentVersion < 2) {
    await db.execAsync(MIGRATION_V2_DROP_HISTORY_SQL);
  }

  if (currentVersion < 3) {
    const cols = await db.getAllAsync('PRAGMA table_info(user_profile);');
    const hasIsOnboarded = (cols || []).some(
      (col) => col.name === 'is_onboarded'
    );
    if (!hasIsOnboarded) {
      await db.execAsync(
        'ALTER TABLE user_profile ADD COLUMN is_onboarded INTEGER NOT NULL DEFAULT 0;'
      );
    }
    await db.execAsync(
      "UPDATE user_profile SET is_onboarded = 1 WHERE display_name != 'Pengguna';"
    );
  }

  if (currentVersion < SCHEMA_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }

  const nowIso = new Date().toISOString();
  await db.runAsync(
    `INSERT OR IGNORE INTO user_profile (
      id, display_name, workspace_title, avatar_bg, default_reminder_minutes, notifications_enabled, is_onboarded, updated_at
    ) VALUES (1, 'Pengguna', 'Manage your task', '#EDEDED', 15, 1, 0, ?);`,
    [nowIso]
  );

  return db;
}

export function getDatabase() {
  if (!dbInstancePromise) {
    dbInstancePromise = openRawDatabase()
      .then((db) => initializeAndMigrate(db))
      .catch((err) => {
        dbInstancePromise = null;
        throw err;
      });
  }
  return dbInstancePromise;
}
