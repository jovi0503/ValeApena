alter table public.subscriptions
  add column trial_ends_at timestamptz;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, new.raw_user_meta_data ->> 'name');
  insert into public.subscriptions (user_id, trial_ends_at)
  values (new.id, now() + interval '15 days');
  return new;
end;
$$;

insert into public.subscriptions (user_id, trial_ends_at)
select id, now() + interval '15 days' from auth.users
on conflict (user_id) do update
  set trial_ends_at = coalesce(public.subscriptions.trial_ends_at, excluded.trial_ends_at);

create or replace function public.has_evaluator_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.trial_ends_at > now()
      or (s.plan = 'pro' and s.status = 'active'
          and (s.current_period_end is null or s.current_period_end > now()))
    from public.subscriptions s
    where s.user_id = (select auth.uid())
  ), false);
$$;

revoke execute on function public.has_evaluator_access() from public, anon;
grant execute on function public.has_evaluator_access() to authenticated;
