// Migrations do SQLite local. Cada item roda uma vez, em ordem; o índice + 1 vira o PRAGMA user_version.
// Nunca editar uma migration já publicada — adicionar uma nova no fim.
// Espelha vehicles, rule_sets e offers do Supabase, com a coluna `synced` para o sync offline.
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE vehicles (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    fuel_type TEXT NOT NULL,
    km_per_unit REAL NOT NULL,
    fuel_price REAL NOT NULL,
    maintenance_per_km REAL NOT NULL DEFAULT 0,
    depreciation_per_km REAL NOT NULL DEFAULT 0,
    rental_per_km REAL NOT NULL DEFAULT 0,
    rental_daily REAL,
    avg_km_per_day REAL,
    is_active INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE rule_sets (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    name TEXT NOT NULL,
    platform TEXT,
    min_per_km REAL NOT NULL DEFAULT 0,
    min_per_hour REAL NOT NULL DEFAULT 0,
    min_profit REAL NOT NULL DEFAULT 0,
    max_pickup_km REAL NOT NULL DEFAULT 0,
    max_pickup_min INTEGER NOT NULL DEFAULT 0,
    min_rating REAL,
    yellow_tolerance REAL NOT NULL DEFAULT 0.1,
    avoid_destinations TEXT NOT NULL DEFAULT '[]',
    is_active INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE offers (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    platform TEXT NOT NULL,
    source TEXT NOT NULL,
    detected_at TEXT NOT NULL,
    price REAL NOT NULL,
    pickup_km REAL NOT NULL,
    pickup_min INTEGER NOT NULL,
    trip_km REAL NOT NULL,
    trip_min INTEGER NOT NULL,
    passenger_rating REAL,
    destination_text TEXT,
    vehicle_id TEXT,
    cost_per_km REAL NOT NULL,
    per_km REAL NOT NULL,
    per_hour REAL NOT NULL,
    profit REAL NOT NULL,
    color TEXT NOT NULL,
    main_reason TEXT,
    status TEXT NOT NULL,
    final_price REAL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    synced INTEGER NOT NULL DEFAULT 0
  );

  CREATE INDEX offers_detected ON offers (detected_at DESC);
  CREATE INDEX offers_platform_detected ON offers (platform, detected_at);
  `,
];
