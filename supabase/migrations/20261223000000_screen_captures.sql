create table public.capture_testers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.capture_testers enable row level security;
revoke all on table public.capture_testers from anon, authenticated;

create or replace function public.can_send_captures()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.capture_testers t where t.user_id = (select auth.uid()));
$$;

revoke execute on function public.can_send_captures() from public, anon;
grant execute on function public.can_send_captures() to authenticated;

create table public.screen_captures (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  captured_at timestamptz not null,
  pkg text not null check (pkg in ('com.ubercab.driver', 'com.app99.driver')),
  source text not null check (source in ('ocr', 'tree')),
  parser int,
  offers int not null default 0,
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and octet_length(lines::text) <= 16384),
  created_at timestamptz not null default now()
);

create index screen_captures_user_time on public.screen_captures (user_id, captured_at);
create index screen_captures_created on public.screen_captures (created_at);

alter table public.screen_captures enable row level security;
revoke all on table public.screen_captures from anon, authenticated;
grant insert (captured_at, pkg, source, parser, offers, lines) on table public.screen_captures to authenticated;

create policy "testers insert own captures" on public.screen_captures
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_send_captures()));

create or replace function public.purge_old_screen_captures()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.screen_captures where created_at < now() - interval '30 days';
  return null;
end;
$$;

revoke execute on function public.purge_old_screen_captures() from public, anon, authenticated;

create trigger screen_captures_purge
  after insert on public.screen_captures
  for each statement execute function public.purge_old_screen_captures();
