-- ValeApena — esquema inicial
-- Todas as tabelas do usuário têm RLS com user_id = auth.uid().

create extension if not exists "pgcrypto";

-- updated_at automático ------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles --------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  city text,
  platforms text[] not null default '{uber,99}'
    check (platforms <@ array['uber', '99']::text[]),
  daily_goal numeric(10, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil junto com o usuário.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, new.raw_user_meta_data ->> 'name');
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- vehicles --------------------------------------------------------------------
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null check (type in ('car', 'moto')),
  fuel_type text not null check (fuel_type in ('gasoline', 'ethanol', 'cng', 'electric')),
  km_per_unit numeric(6, 2) not null check (km_per_unit > 0),
  fuel_price numeric(6, 2) not null check (fuel_price >= 0),
  maintenance_per_km numeric(6, 3) not null default 0,
  depreciation_per_km numeric(6, 3) not null default 0,
  rental_per_km numeric(6, 3) not null default 0,
  -- Entrada do RF05 (rental_per_km = rental_daily / avg_km_per_day), guardada para edição.
  rental_daily numeric(8, 2),
  avg_km_per_day numeric(6, 1),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Apenas um veículo ativo por usuário.
create unique index vehicles_one_active on public.vehicles (user_id)
  where is_active and deleted_at is null;
create index vehicles_user on public.vehicles (user_id, updated_at);

create trigger vehicles_updated_at before update on public.vehicles
  for each row execute function public.set_updated_at();

-- rule_sets -------------------------------------------------------------------
create table public.rule_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  platform text check (platform in ('uber', '99')), -- null = vale para as duas
  min_per_km numeric(6, 2) not null default 0,
  min_per_hour numeric(8, 2) not null default 0,
  min_profit numeric(8, 2) not null default 0,
  max_pickup_km numeric(6, 2) not null default 0,
  max_pickup_min int not null default 0,
  min_rating numeric(3, 2),
  yellow_tolerance numeric(3, 2) not null default 0.10
    check (yellow_tolerance between 0 and 1),
  avoid_destinations text[] not null default '{}',
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Um conjunto ativo por escopo de plataforma (uber / 99 / ambas).
create unique index rule_sets_one_active on public.rule_sets (user_id, coalesce(platform, 'all'))
  where is_active and deleted_at is null;
create index rule_sets_user on public.rule_sets (user_id, updated_at);

create trigger rule_sets_updated_at before update on public.rule_sets
  for each row execute function public.set_updated_at();

-- offers ----------------------------------------------------------------------
create table public.offers (
  id uuid primary key, -- gerado no app (sync offline)
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('uber', '99')),
  source text not null check (source in ('auto', 'manual')),
  detected_at timestamptz not null,
  price numeric(8, 2) not null,
  pickup_km numeric(6, 2) not null,
  pickup_min int not null,
  trip_km numeric(6, 2) not null,
  trip_min int not null,
  passenger_rating numeric(3, 2),
  destination_text text,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  cost_per_km numeric(6, 3) not null,
  per_km numeric(8, 2) not null,
  per_hour numeric(8, 2) not null,
  profit numeric(8, 2) not null,
  color text not null check (color in ('green', 'yellow', 'red')),
  main_reason text,
  status text not null check (status in ('accepted', 'declined', 'expired')),
  final_price numeric(8, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index offers_user_detected on public.offers (user_id, detected_at desc);
create index offers_user_platform_detected on public.offers (user_id, platform, detected_at);
create index offers_user_updated on public.offers (user_id, updated_at);

create trigger offers_updated_at before update on public.offers
  for each row execute function public.set_updated_at();

-- subscriptions (fase 2) ------------------------------------------------------
-- Escrita só pela Edge Function do webhook (service role); o app apenas lê.
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  provider_ref text,
  updated_at timestamptz not null default now()
);

create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- app_config (leitura pública) ------------------------------------------------
create table public.app_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create trigger app_config_updated_at before update on public.app_config
  for each row execute function public.set_updated_at();

-- RLS -------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.rule_sets enable row level security;
alter table public.offers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.app_config enable row level security;

create policy "profiles: dono lê" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: dono atualiza" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "vehicles: dono" on public.vehicles
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "rule_sets: dono" on public.rule_sets
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "offers: dono" on public.offers
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "subscriptions: dono lê" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

create policy "app_config: leitura pública" on public.app_config
  for select to anon, authenticated using (true);
