-- DRE gerencial, classificacao de receitas/despesas, centros de custo e custo historico dos itens.
-- A migration e aditiva: preserva dados existentes e respeita isolamento por empresa.
create table if not exists public.dre_categories (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 name text not null,
 entry_type text not null check(entry_type in ('income','expense')),
 dre_group text not null check(dre_group in ('gross_revenue','deductions','variable_cost','personnel','occupancy','administrative','sales_marketing','financial','taxes','other_income','other_expense')),
 is_active boolean not null default true,
 created_by uuid not null default auth.uid(),
 created_at timestamptz not null default now(),
 unique(company_id,name,entry_type)
);
create table if not exists public.cost_centers (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 name text not null,
 description text,
 is_active boolean not null default true,
 created_by uuid not null default auth.uid(),
 created_at timestamptz not null default now(),
 unique(company_id,name)
);
alter table public.financial_entries
 add column if not exists dre_category_id uuid references public.dre_categories(id) on delete set null,
 add column if not exists cost_center_id uuid references public.cost_centers(id) on delete set null,
 add column if not exists competence_date date;
alter table public.sale_items add column if not exists unit_cost_snapshot numeric(14,4);
create or replace function public.gei_snapshot_sale_item_cost()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if new.unit_cost_snapshot is null and new.product_id is not null then
  select p.cost_price into new.unit_cost_snapshot from public.products p
   where p.id=new.product_id and p.company_id=new.company_id;
 end if;
 return new;
end $$;
drop trigger if exists gei_sale_item_cost_snapshot on public.sale_items;
create trigger gei_sale_item_cost_snapshot before insert or update of product_id,company_id on public.sale_items
 for each row execute function public.gei_snapshot_sale_item_cost();
create index if not exists financial_entries_dre_period_idx on public.financial_entries(company_id,competence_date,entry_type);
create index if not exists financial_entries_dre_category_idx on public.financial_entries(company_id,dre_category_id);
create index if not exists financial_entries_cost_center_idx on public.financial_entries(company_id,cost_center_id);
create index if not exists sale_items_company_sale_idx on public.sale_items(company_id,sale_id);
alter table public.dre_categories enable row level security;
alter table public.cost_centers enable row level security;
drop policy if exists dre_categories_company_access on public.dre_categories;
create policy dre_categories_company_access on public.dre_categories for all
 using (private.is_company_member(company_id) and private.is_company_module_enabled(company_id,'financeiro'))
 with check (private.has_company_role(company_id,array['owner','admin','manager']) and private.is_company_module_enabled(company_id,'financeiro'));
drop policy if exists cost_centers_company_access on public.cost_centers;
create policy cost_centers_company_access on public.cost_centers for all
 using (private.is_company_member(company_id) and private.is_company_module_enabled(company_id,'financeiro'))
 with check (private.has_company_role(company_id,array['owner','admin','manager']) and private.is_company_module_enabled(company_id,'financeiro'));
grant select,insert,update,delete on public.dre_categories,public.cost_centers to authenticated;

alter table public.sales add column if not exists cost_center_id uuid references public.cost_centers(id) on delete set null;
create index if not exists sales_company_cost_center_date_idx on public.sales(company_id,cost_center_id,sale_date);

create or replace function public.set_sale_cost_center(p_sale_id uuid,p_cost_center_id uuid)
returns void language plpgsql security definer set search_path=public,private,pg_temp as $$
declare v_company uuid;
begin
 select company_id into v_company from public.sales where id=p_sale_id;
 if v_company is null then raise exception 'Venda não encontrada'; end if;
 if not private.has_company_role(v_company,array['owner','admin','manager']) or not private.is_company_module_enabled(v_company,'financeiro') then
  raise exception 'Sem permissão para alocar esta venda';
 end if;
 if p_cost_center_id is not null and not exists(select 1 from public.cost_centers c where c.id=p_cost_center_id and c.company_id=v_company and c.is_active) then
  raise exception 'Centro de custo inválido para esta empresa';
 end if;
 update public.sales set cost_center_id=p_cost_center_id where id=p_sale_id and company_id=v_company;
end $$;
revoke all on function public.set_sale_cost_center(uuid,uuid) from public,anon;
grant execute on function public.set_sale_cost_center(uuid,uuid) to authenticated;
