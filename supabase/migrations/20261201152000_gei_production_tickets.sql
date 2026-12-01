begin;
create table if not exists public.gei_production_tickets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sale_id uuid not null references public.sales(id) on delete cascade,
  status text not null default 'received' check (status in ('received','preparing','ready','delivered','cancelled')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items)='array'),
  notes text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id,sale_id)
);
create index if not exists gei_production_tickets_company_status_created_idx
  on public.gei_production_tickets(company_id,status,created_at desc);
alter table public.gei_production_tickets enable row level security;
drop policy if exists gei_production_tickets_member_select on public.gei_production_tickets;
create policy gei_production_tickets_member_select on public.gei_production_tickets
for select to authenticated
using (private.is_company_member(company_id) and private.is_company_module_enabled(company_id,'vendas'));
drop policy if exists gei_production_tickets_member_insert on public.gei_production_tickets;
create policy gei_production_tickets_member_insert on public.gei_production_tickets
for insert to authenticated
with check (
  created_by=(select auth.uid())
  and private.has_company_role(company_id,array['owner','admin','manager','employee']::text[])
  and private.is_company_module_enabled(company_id,'vendas')
);
drop policy if exists gei_production_tickets_manager_update on public.gei_production_tickets;
create policy gei_production_tickets_manager_update on public.gei_production_tickets
for update to authenticated
using (private.has_company_role(company_id,array['owner','admin','manager','employee']::text[]) and private.is_company_module_enabled(company_id,'vendas'))
with check (private.has_company_role(company_id,array['owner','admin','manager','employee']::text[]) and private.is_company_module_enabled(company_id,'vendas'));
grant select,insert,update on public.gei_production_tickets to authenticated;
commit;