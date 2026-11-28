import { DatabaseSync } from 'node:sqlite';
import { closeDatabase, setDatabaseOpener } from '../src/db/database.js';
import { runDatabaseSelfCheck } from '../src/db/verifyDbSelfCheck.js';

function createNodeSqliteAdapter(filename = ':memory:') {
  const raw = new DatabaseSync(filename);
  return {
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params = []) {
      const stmt = raw.prepare(sql);
      const res = stmt.run(...params);
      return {
        lastInsertRowId: Number(res.lastInsertRowid),
        changes: Number(res.changes),
      };
    },
    async getFirstAsync(sql, params = []) {
      const stmt = raw.prepare(sql);
      const row = stmt.get(...params);
      return row ? { ...row } : null;
    },
    async getAllAsync(sql, params = []) {
      const stmt = raw.prepare(sql);
      return stmt.all(...params).map((r) => ({ ...r }));
    },
    async closeAsync() {
      raw.close();
    },
  };
}

setDatabaseOpener(async () => createNodeSqliteAdapter(':memory:'));

try {
  const report = await runDatabaseSelfCheck();
  await closeDatabase();
  console.log('SQLITE_SELF_CHECK_PASS:', JSON.stringify(report));
} catch (error) {
  console.error('SQLITE_SELF_CHECK_FAIL:', error);
  process.exit(1);
}
