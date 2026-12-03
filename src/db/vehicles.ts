import { randomUUID } from 'expo-crypto';

import type { FuelType, VehicleType } from '@/core/types';

import type { Vehicle, VehicleInput } from './models';
import { fromBool, getDb, nowIso, toBool } from './sqlite';

type Row = {
  id: string;
  name: string;
  type: string;
  fuel_type: string;
  km_per_unit: number;
  fuel_price: number;
  maintenance_per_km: number;
  depreciation_per_km: number;
  rental_per_km: number;
  rental_daily: number | null;
  avg_km_per_day: number | null;
  is_active: number;
  updated_at: string;
};

const fromRow = (r: Row): Vehicle => ({
  id: r.id,
  name: r.name,
  type: r.type as VehicleType,
  fuelType: r.fuel_type as FuelType,
  kmPerUnit: r.km_per_unit,
  fuelPrice: r.fuel_price,
  maintenancePerKm: r.maintenance_per_km,
  depreciationPerKm: r.depreciation_per_km,
  rentalPerKm: r.rental_per_km,
  rentalDaily: r.rental_daily,
  avgKmPerDay: r.avg_km_per_day,
  isActive: toBool(r.is_active),
  updatedAt: r.updated_at,
});

export async function listVehicles(): Promise<Vehicle[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(
    'SELECT * FROM vehicles WHERE deleted_at IS NULL ORDER BY is_active DESC, name',
  );
  return rows.map(fromRow);
}

/** Insere (sem id) ou atualiza. O primeiro veículo cadastrado já fica ativo. */
export async function saveVehicle(input: VehicleInput, id?: string): Promise<string> {
  const db = await getDb();
  const now = nowIso();
  const values = [
    input.name,
    input.type,
    input.fuelType,
    input.kmPerUnit,
    input.fuelPrice,
    input.maintenancePerKm,
    input.depreciationPerKm,
    input.rentalPerKm,
    input.rentalDaily,
    input.avgKmPerDay,
    now,
  ];

  if (id) {
    await db.runAsync(
      `UPDATE vehicles SET name = ?, type = ?, fuel_type = ?, km_per_unit = ?, fuel_price = ?,
         maintenance_per_km = ?, depreciation_per_km = ?, rental_per_km = ?, rental_daily = ?,
         avg_km_per_day = ?, updated_at = ?, synced = 0
       WHERE id = ?`,
      [...values, id],
    );
    return id;
  }

  const newId = randomUUID();
  const count = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM vehicles WHERE deleted_at IS NULL',
  );
  await db.runAsync(
    `INSERT INTO vehicles (name, type, fuel_type, km_per_unit, fuel_price, maintenance_per_km,
       depreciation_per_km, rental_per_km, rental_daily, avg_km_per_day, updated_at, id, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...values, newId, fromBool((count?.n ?? 0) === 0)],
  );
  return newId;
}

/** RF07: só um ativo. */
export async function setActiveVehicle(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE vehicles SET is_active = 0, updated_at = ?, synced = 0 WHERE is_active = 1 AND id <> ?',
      [now, id],
    );
    await db.runAsync(
      'UPDATE vehicles SET is_active = 1, updated_at = ?, synced = 0 WHERE id = ?',
      [now, id],
    );
  });
}

/** RF08 */
export async function updateFuelPrice(id: string, fuelPrice: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE vehicles SET fuel_price = ?, updated_at = ?, synced = 0 WHERE id = ?', [
    fuelPrice,
    nowIso(),
    id,
  ]);
}

/** Exclusão lógica (o sync precisa propagar a remoção). */
export async function deleteVehicle(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    'UPDATE vehicles SET deleted_at = ?, is_active = 0, updated_at = ?, synced = 0 WHERE id = ?',
    [now, now, id],
  );
}
