-- Hybrid module activation: optional modules default to disabled.
alter table public.company_modules alter column is_enabled set default false;

-- Preserve the existing test-company experience explicitly.
-- RM Mercado starts with its grocery/retail operating set enabled.
insert into public.company_modules (company_id,module_code,is_enabled,enabled_by)
select c.id, m.code,
  case
    when c.id = '9e174068-eb75-408c-8b43-138fe4a0a590'::uuid then true
    when c.id = '6756a58d-0995-45d9-a4a6-5ad65f1254af'::uuid then
      m.code in ('dashboard','cadastros','produtos_servicos','estoque','compras','vendas','pdv','financeiro','rh','fiscal','relatorios','auditoria')
    else false
  end,
  c.created_by
from public.companies c
cross join public.gei_module_catalog m
where c.id in (
 '9e174068-eb75-408c-8b43-138fe4a0a590'::uuid,
 '6756a58d-0995-45d9-a4a6-5ad65f1254af'::uuid
)
on conflict (company_id,module_code)
do update set is_enabled=excluded.is_enabled, enabled_at=now(), enabled_by=excluded.enabled_by, updated_at=now();
