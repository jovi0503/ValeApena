import * as SQLite from 'expo-sqlite';

import { MIGRATIONS } from './migrations';

const DATABASE_NAME = 'valeapena.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;

export async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= MIGRATIONS.length) return;

  await db.execAsync('PRAGMA journal_mode = WAL');
  for (let version = current; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]!);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

/** Banco único do app, aberto e migrado na primeira chamada. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await migrate(db);
    return db;
  })();
  return dbPromise;
}

export const nowIso = (): string => new Date().toISOString();
export const toBool = (v: number | null | undefined): boolean => v === 1;
export const fromBool = (v: boolean): number => (v ? 1 : 0);
