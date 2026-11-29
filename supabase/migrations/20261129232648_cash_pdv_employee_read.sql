drop policy if exists products_member_read on public.products;
create policy products_member_read on public.products
for select to authenticated
using (
  private.has_company_role(company_id,array['owner','admin','manager','viewer'])
  or (private.has_company_role(company_id,array['employee']) and private.is_company_module_enabled(company_id,'pdv'))
);

drop policy if exists sales_member_read on public.sales;
create policy sales_member_read on public.sales
for select to authenticated
using (
  private.has_company_role(company_id,array['owner','admin','manager','viewer'])
  or (private.has_company_role(company_id,array['employee']) and private.is_company_module_enabled(company_id,'pdv'))
);

drop policy if exists sale_items_member_read on public.sale_items;
create policy sale_items_member_read on public.sale_items
for select to authenticated
using (
  private.has_company_role(company_id,array['owner','admin','manager','viewer'])
  or (private.has_company_role(company_id,array['employee']) and private.is_company_module_enabled(company_id,'pdv'))
);

drop policy if exists customers_member_read on public.customers;
create policy customers_member_read on public.customers
for select to authenticated
using (
  private.has_company_role(company_id,array['owner','admin','manager','viewer'])
  or (private.has_company_role(company_id,array['employee']) and private.is_company_module_enabled(company_id,'pdv'))
);
