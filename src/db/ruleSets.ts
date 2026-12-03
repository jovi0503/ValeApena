import { randomUUID } from 'expo-crypto';

import type { Platform } from '@/core/types';

import type { RuleSet, RuleSetInput } from './models';
import { getDb, nowIso, toBool } from './sqlite';

type Row = {
  id: string;
  name: string;
  platform: string | null;
  min_per_km: number;
  min_per_hour: number;
  min_profit: number;
  max_pickup_km: number;
  max_pickup_min: number;
  min_rating: number | null;
  yellow_tolerance: number;
  avoid_destinations: string;
  is_active: number;
  updated_at: string;
};

const fromRow = (r: Row): RuleSet => ({
  id: r.id,
  name: r.name,
  platform: r.platform as Platform | null,
  minPerKm: r.min_per_km,
  minPerHour: r.min_per_hour,
  minProfit: r.min_profit,
  maxPickupKm: r.max_pickup_km,
  maxPickupMin: r.max_pickup_min,
  minRating: r.min_rating ?? undefined,
  yellowTolerance: r.yellow_tolerance,
  avoidDestinations: JSON.parse(r.avoid_destinations) as string[],
  isActive: toBool(r.is_active),
  updatedAt: r.updated_at,
});

export async function listRuleSets(): Promise<RuleSet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(
    'SELECT * FROM rule_sets WHERE deleted_at IS NULL ORDER BY is_active DESC, name',
  );
  return rows.map(fromRow);
}

/**
 * Insere (sem id) ou atualiza. Um conjunto novo fica ativo se ainda não houver
 * outro ativo para a mesma plataforma.
 */
export async function saveRuleSet(input: RuleSetInput, id?: string): Promise<string> {
  const db = await getDb();
  const now = nowIso();
  const values = [
    input.name,
    input.platform,
    input.minPerKm,
    input.minPerHour,
    input.minProfit,
    input.maxPickupKm,
    input.maxPickupMin,
    input.minRating ?? null,
    input.yellowTolerance,
    JSON.stringify(input.avoidDestinations),
    now,
  ];

  if (id) {
    await db.runAsync(
      `UPDATE rule_sets SET name = ?, platform = ?, min_per_km = ?, min_per_hour = ?, min_profit = ?,
         max_pickup_km = ?, max_pickup_min = ?, min_rating = ?, yellow_tolerance = ?,
         avoid_destinations = ?, updated_at = ?, synced = 0
       WHERE id = ?`,
      [...values, id],
    );
    // Mudar a plataforma pode gerar dois ativos no mesmo escopo; reativar resolve.
    const row = await db.getFirstAsync<{ is_active: number }>(
      'SELECT is_active FROM rule_sets WHERE id = ?',
      [id],
    );
    if (toBool(row?.is_active)) await setActiveRuleSet(id);
    return id;
  }

  const newId = randomUUID();
  const activeInScope = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM rule_sets
     WHERE deleted_at IS NULL AND is_active = 1 AND platform IS ?`,
    [input.platform],
  );
  await db.runAsync(
    `INSERT INTO rule_sets (name, platform, min_per_km, min_per_hour, min_profit, max_pickup_km,
       max_pickup_min, min_rating, yellow_tolerance, avoid_destinations, updated_at, id, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...values, newId, (activeInScope?.n ?? 0) === 0 ? 1 : 0],
  );
  return newId;
}

/** Ativa o conjunto e desativa os outros do mesmo escopo de plataforma (RF14). */
export async function setActiveRuleSet(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    const target = await db.getFirstAsync<{ platform: string | null }>(
      'SELECT platform FROM rule_sets WHERE id = ?',
      [id],
    );
    if (!target) return;
    await db.runAsync(
      `UPDATE rule_sets SET is_active = 0, updated_at = ?, synced = 0
       WHERE is_active = 1 AND id <> ? AND platform IS ?`,
      [now, id, target.platform],
    );
    await db.runAsync(
      'UPDATE rule_sets SET is_active = 1, updated_at = ?, synced = 0 WHERE id = ?',
      [now, id],
    );
  });
}

export async function deleteRuleSet(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    'UPDATE rule_sets SET deleted_at = ?, is_active = 0, updated_at = ?, synced = 0 WHERE id = ?',
    [now, now, id],
  );
}
