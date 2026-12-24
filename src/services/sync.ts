import type { SQLiteBindValue } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';

import { RideReader, type QueuedOffer, type QueuedTripEvent } from '../../modules/ride-reader';

import { evaluate } from '@/core/evaluate';
import { pickRuleSet } from '@/core/rules';
import { toVehicleCosts } from '@/db/models';
import { insertOffer, updateOffer } from '@/db/offers';
import { listRuleSets } from '@/db/ruleSets';
import { getDb, nowIso } from '@/db/sqlite';
import { listVehicles } from '@/db/vehicles';

import { supabase } from './supabase';

const TABLES = ['vehicles', 'rule_sets', 'offers'] as const;
type Table = (typeof TABLES)[number];
type Row = Record<string, unknown>;

const PAGE = 1000;
const TIMESTAMPS = new Set(['updated_at', 'deleted_at', 'detected_at']);
const cursorKey = (table: Table) => `sync:${table}`;

export async function importAutoOffers(): Promise<void> {
  if (!RideReader) return;
  const queued = JSON.parse(RideReader.readOffers()) as (QueuedOffer | QueuedTripEvent)[];
  if (queued.length === 0) return;
  const [vehicles, ruleSets] = await Promise.all([listVehicles(), listRuleSets()]);
  const vehicle = vehicles.find((v) => v.isActive);
  for (const item of queued) {
    if ('event' in item) {
      await updateOffer(item.offerId, {
        status: 'accepted',
        ...(item.event === 'completed' && { finalPrice: item.finalPrice }),
      });
      continue;
    }
    const { id, detectedAt, ...offer } = item;
    const rules = pickRuleSet(ruleSets, offer.platform);
    if (!vehicle || !rules) continue;
    await insertOffer({
      id,
      offer,
      evaluation: evaluate(offer, toVehicleCosts(vehicle), rules),
      source: 'auto',
      status: 'expired',
      vehicleId: vehicle.id,
      detectedAt: new Date(detectedAt).toISOString(),
    });
  }
  RideReader.removeOffers(queued.length);
}

function toRemote(row: Row, userId: string): Row {
  const { synced: _synced, ...rest } = row;
  const out: Row = { ...rest, user_id: userId };
  if ('is_active' in out) out.is_active = out.is_active === 1;
  if ('avoid_destinations' in out)
    out.avoid_destinations = JSON.parse(String(out.avoid_destinations));
  return out;
}

function toLocal(remote: Row, columns: string[]): SQLiteBindValue[] {
  return columns.map((c) => {
    const v = remote[c];
    if (c === 'synced') return 1;
    if (c === 'is_active') return v ? 1 : 0;
    if (c === 'avoid_destinations') return JSON.stringify(v ?? []);
    if (TIMESTAMPS.has(c) && typeof v === 'string') return new Date(v).toISOString();
    return (v ?? null) as SQLiteBindValue;
  });
}

async function pull(table: Table, userId: string): Promise<void> {
  const db = await getDb();
  const columns = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map(
    (c) => c.name,
  );
  const insert = `INSERT OR REPLACE INTO ${table} (${columns.join(', ')})
    VALUES (${columns.map(() => '?').join(', ')})`;
  let since = (await Storage.getItem(cursorKey(table))) ?? '1970-01-01T00:00:00Z';

  for (;;) {
    const { data, error } = await supabase!
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .gt('updated_at', since)
      .order('updated_at')
      .limit(PAGE);
    if (error) throw new Error(error.message);
    const rows = data as Row[];
    for (const remote of rows) {
      const local = await db.getFirstAsync<{ updated_at: string; synced: number }>(
        `SELECT updated_at, synced FROM ${table} WHERE id = ?`,
        [String(remote.id)],
      );
      const localWins =
        local?.synced === 0 && Date.parse(local.updated_at) > Date.parse(String(remote.updated_at));
      if (!localWins) await db.runAsync(insert, toLocal(remote, columns));
    }
    if (rows.length > 0) {
      since = String(rows[rows.length - 1]!.updated_at);
      await Storage.setItem(cursorKey(table), since);
    }
    if (rows.length < PAGE) break;
  }
}

async function keepOneActive(): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    `UPDATE vehicles SET is_active = 0, synced = 0, updated_at = ?
     WHERE is_active = 1 AND id <> (
       SELECT id FROM vehicles WHERE is_active = 1 AND deleted_at IS NULL
       ORDER BY updated_at DESC LIMIT 1)`,
    [now],
  );
  await db.runAsync(
    `UPDATE rule_sets SET is_active = 0, synced = 0, updated_at = ?
     WHERE is_active = 1 AND id <> (
       SELECT x.id FROM rule_sets x
       WHERE x.is_active = 1 AND x.deleted_at IS NULL AND x.platform IS rule_sets.platform
       ORDER BY x.updated_at DESC LIMIT 1)`,
    [now],
  );
}

async function push(table: Table, userId: string): Promise<void> {
  const db = await getDb();
  const order = table === 'offers' ? 'detected_at' : 'is_active';
  const rows = await db.getAllAsync<Row>(
    `SELECT * FROM ${table} WHERE synced = 0 ORDER BY ${order}`,
  );
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500);
    const { error } = await supabase!.from(table).upsert(chunk.map((r) => toRemote(r, userId)));
    if (error) throw new Error(error.message);
    for (const r of chunk) {
      await db.runAsync(
        `UPDATE ${table} SET synced = 1, user_id = ? WHERE id = ? AND updated_at = ?`,
        [userId, String(r.id), String(r.updated_at)],
      );
    }
  }
}

async function syncRemote(): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;
  for (const t of TABLES) await pull(t, userId);
  await keepOneActive();
  for (const t of TABLES) await push(t, userId);
}

let running: Promise<boolean> | null = null;
let again = false;

export function syncNow(): Promise<boolean> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await importAutoOffers();
        await syncRemote();
      } while (again);
      return true;
    } catch (e) {
      console.warn('sync falhou', e);
      return false;
    } finally {
      running = null;
    }
  })();
  return running;
}

export async function clearLocalData(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const t of TABLES) await db.runAsync(`DELETE FROM ${t}`);
  });
  for (const t of TABLES) await Storage.removeItem(cursorKey(t));
}
