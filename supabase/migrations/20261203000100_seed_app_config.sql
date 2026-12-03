-- Configuração remota lida pelo app (ajustável sem nova versão).
-- Pacotes PENDENTES de confirmação no aparelho (ver "Perguntas em aberto").
insert into public.app_config (key, value) values
  ('uber_driver_package', '"com.ubercab.driver"'),
  ('ninety_nine_driver_package', '"com.app99.driver"'),
  ('parser_version', '0')
on conflict (key) do nothing;
