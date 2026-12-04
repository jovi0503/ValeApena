grant usage on schema public to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, update, delete on public.rule_sets to authenticated;
grant select, insert, update, delete on public.offers to authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.app_config to anon, authenticated;
