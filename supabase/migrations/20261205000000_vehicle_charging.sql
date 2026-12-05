alter table public.vehicles
  add column charge_home_price numeric(6, 2) check (charge_home_price > 0),
  add column charge_public_price numeric(6, 2) check (charge_public_price > 0),
  add column charge_home_share numeric(4, 3) check (charge_home_share between 0 and 1);
