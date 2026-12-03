import { randomUUID } from 'expo-crypto';

import type { Color, Evaluation, Offer, OfferSource, OfferStatus, Platform } from '@/core/types';

import type { OfferRecord } from './models';
import { getDb, nowIso } from './sqlite';

type Row = {
  id: string;
  platform: string;
  source: string;
  detected_at: string;
  price: number;
  pickup_km: number;
  pickup_min: number;
  trip_km: number;
  trip_min: number;
  passenger_rating: number | null;
  destination_text: string | null;
  vehicle_id: string | null;
  cost_per_km: number;
  per_km: number;
  per_hour: number;
  profit: number;
  color: string;
  main_reason: string | null;
  status: string;
  final_price: number | null;
  updated_at: string;
};

const fromRow = (r: Row): OfferRecord => ({
  id: r.id,
  platform: r.platform as Platform,
  source: r.source as OfferSource,
  detectedAt: r.detected_at,
  price: r.price,
  pickupKm: r.pickup_km,
  pickupMin: r.pickup_min,
  tripKm: r.trip_km,
  tripMin: r.trip_min,
  passengerRating: r.passenger_rating,
  destinationText: r.destination_text,
  vehicleId: r.vehicle_id,
  costPerKm: r.cost_per_km,
  perKm: r.per_km,
  perHour: r.per_hour,
  profit: r.profit,
  color: r.color as Color,
  mainReason: r.main_reason,
  status: r.status as OfferStatus,
  finalPrice: r.final_price,
  updatedAt: r.updated_at,
});

export type NewOffer = {
  offer: Offer;
  evaluation: Evaluation;
  source: OfferSource;
  status: OfferStatus;
  vehicleId: string | null;
  detectedAt?: string;
};

export async function insertOffer(o: NewOffer): Promise<string> {
  const db = await getDb();
  const id = randomUUID();
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO offers (id, platform, source, detected_at, price, pickup_km, pickup_min, trip_km,
       trip_min, passenger_rating, destination_text, vehicle_id, cost_per_km, per_km, per_hour,
       profit, color, main_reason, status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      o.offer.platform,
      o.source,
      o.detectedAt ?? now,
      o.offer.price,
      o.offer.pickupKm,
      Math.round(o.offer.pickupMin),
      o.offer.tripKm,
      Math.round(o.offer.tripMin),
      o.offer.passengerRating ?? null,
      o.offer.destinationText ?? null,
      o.vehicleId,
      o.evaluation.costPerKm,
      o.evaluation.perKm,
      o.evaluation.perHour,
      o.evaluation.profit,
      o.evaluation.color,
      o.evaluation.mainReason ?? null,
      o.status,
      now,
    ],
  );
  return id;
}

export type OfferFilters = {
  from?: string; // ISO, inclusivo
  to?: string; // ISO, exclusivo
  platform?: Platform;
  color?: Color;
  status?: OfferStatus;
};

/** RF29 */
export async function listOffers(filters: OfferFilters = {}, limit = 200): Promise<OfferRecord[]> {
  const db = await getDb();
  const where = ['deleted_at IS NULL'];
  const params: (string | number)[] = [];
  if (filters.from) {
    where.push('detected_at >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    where.push('detected_at < ?');
    params.push(filters.to);
  }
  if (filters.platform) {
    where.push('platform = ?');
    params.push(filters.platform);
  }
  if (filters.color) {
    where.push('color = ?');
    params.push(filters.color);
  }
  if (filters.status) {
    where.push('status = ?');
    params.push(filters.status);
  }
  const rows = await db.getAllAsync<Row>(
    `SELECT * FROM offers WHERE ${where.join(' AND ')} ORDER BY detected_at DESC LIMIT ?`,
    [...params, limit],
  );
  return rows.map(fromRow);
}

export async function getOffer(id: string): Promise<OfferRecord | undefined> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>('SELECT * FROM offers WHERE id = ?', [id]);
  return row ? fromRow(row) : undefined;
}

/** RF31 e troca manual de status. */
export async function updateOffer(
  id: string,
  patch: { status?: OfferStatus; finalPrice?: number | null },
): Promise<void> {
  const db = await getDb();
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  if (patch.status !== undefined) {
    sets.push('status = ?');
    params.push(patch.status);
  }
  if (patch.finalPrice !== undefined) {
    sets.push('final_price = ?');
    params.push(patch.finalPrice);
  }
  if (sets.length === 0) return;
  await db.runAsync(
    `UPDATE offers SET ${sets.join(', ')}, updated_at = ?, synced = 0 WHERE id = ?`,
    [...params, nowIso(), id],
  );
}

export async function deleteOffer(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync('UPDATE offers SET deleted_at = ?, updated_at = ?, synced = 0 WHERE id = ?', [
    now,
    now,
    id,
  ]);
}
