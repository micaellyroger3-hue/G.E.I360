create table if not exists public.product_price_tiers (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 min_quantity numeric(14,3) not null check(min_quantity>0), unit_price numeric(14,4) not null check(unit_price>=0),
 is_active boolean not null default true, created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint product_price_tiers_unique_qty unique(company_id,product_id,min_quantity)
);
create index if not exists product_price_tiers_lookup_idx on public.product_price_tiers(company_id,product_id,min_quantity desc) where is_active;
alter table public.product_price_tiers enable row level security;
drop policy if exists product_price_tiers_member_read on public.product_price_tiers;
create policy product_price_tiers_member_read on public.product_price_tiers for select to authenticated using(private.is_company_member(company_id));
drop policy if exists product_price_tiers_manager_insert on public.product_price_tiers;
create policy product_price_tiers_manager_insert on public.product_price_tiers for insert to authenticated with check(created_by=(select auth.uid()) and private.has_company_role(company_id,array['owner','admin','manager']::text[]) and private.is_company_module_enabled(company_id,'produtos_servicos'));
drop policy if exists product_price_tiers_manager_update on public.product_price_tiers;
create policy product_price_tiers_manager_update on public.product_price_tiers for update to authenticated using(private.has_company_role(company_id,array['owner','admin','manager']::text[]) and private.is_company_module_enabled(company_id,'produtos_servicos')) with check(private.has_company_role(company_id,array['owner','admin','manager']::text[]) and private.is_company_module_enabled(company_id,'produtos_servicos'));
drop policy if exists product_price_tiers_manager_delete on public.product_price_tiers;
create policy product_price_tiers_manager_delete on public.product_price_tiers for delete to authenticated using(private.has_company_role(company_id,array['owner','admin','manager']::text[]) and private.is_company_module_enabled(company_id,'produtos_servicos'));
grant select,insert,update,delete on public.product_price_tiers to authenticated;