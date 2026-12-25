alter table public.sales add column if not exists cost_center_id uuid references public.cost_centers(id) on delete set null;
create index if not exists sales_company_cost_center_date_idx on public.sales(company_id,cost_center_id,sale_date);
