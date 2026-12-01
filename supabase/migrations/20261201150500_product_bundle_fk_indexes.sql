-- G.E.I360 | Índices de apoio às chaves estrangeiras de composição de combos
begin;
create index if not exists product_bundle_items_parent_product_idx
  on public.product_bundle_items(parent_product_id);
create index if not exists product_bundle_items_component_product_idx
  on public.product_bundle_items(component_product_id);
create index if not exists product_bundle_items_created_by_idx
  on public.product_bundle_items(created_by);
commit;
