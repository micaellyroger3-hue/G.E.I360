-- Batch and expiry-date tracking. Batch receipt and stock ledger movement
-- are performed in one transaction through the RPC below.
create table if not exists public.stock_batches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  batch_code text,
  expires_on date not null,
  quantity_received numeric(14,3) not null check (quantity_received > 0),
  quantity_remaining numeric(14,3) not null check (quantity_remaining >= 0),
  unit_cost numeric(14,4) not null default 0 check (unit_cost >= 0),
  received_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint stock_batches_company_product_code_expiry_unique
    unique (company_id, product_id, batch_code, expires_on)
);

create index if not exists stock_batches_company_expiry_idx
  on public.stock_batches(company_id, expires_on)
  where quantity_remaining > 0;
create index if not exists stock_batches_company_product_idx
  on public.stock_batches(company_id, product_id, expires_on);

alter table public.stock_batches enable row level security;

drop policy if exists stock_batches_member_read on public.stock_batches;
create policy stock_batches_member_read on public.stock_batches
for select to authenticated
using (private.is_company_member(company_id));

drop policy if exists stock_batches_manager_insert on public.stock_batches;
create policy stock_batches_manager_insert on public.stock_batches
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_company_role(company_id, array['owner','admin','manager']::text[])
  and private.is_company_module_enabled(company_id, 'estoque')
);

drop policy if exists stock_batches_manager_update on public.stock_batches;
create policy stock_batches_manager_update on public.stock_batches
for update to authenticated
using (
  private.has_company_role(company_id, array['owner','admin','manager']::text[])
  and private.is_company_module_enabled(company_id, 'estoque')
)
with check (
  private.has_company_role(company_id, array['owner','admin','manager']::text[])
  and private.is_company_module_enabled(company_id, 'estoque')
);

create or replace function public.receive_stock_batch(
  p_company_id uuid,
  p_product_id uuid,
  p_batch_code text,
  p_expires_on date,
  p_quantity numeric,
  p_unit_cost numeric default 0,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_batch public.stock_batches%rowtype;
begin
  if v_user is null then raise exception 'Faça login novamente.'; end if;
  if not private.has_company_role(p_company_id, array['owner','admin','manager']::text[]) then
    raise exception 'Sem permissão para receber lote.';
  end if;
  if not private.is_company_module_enabled(p_company_id, 'estoque')
     or not private.is_company_module_enabled(p_company_id, 'produtos_servicos') then
    raise exception 'Ative os módulos Estoque e Produtos e Serviços.';
  end if;
  if p_expires_on is null or p_expires_on < current_date then
    raise exception 'Informe uma validade futura ou de hoje. Para produtos sem validade, use a movimentação de entrada comum.';
  end if;
  if p_quantity is null or p_quantity <= 0 or p_unit_cost is null or p_unit_cost < 0 then
    raise exception 'Quantidade ou custo inválido.';
  end if;
  if not exists (select 1 from public.products where id=p_product_id and company_id=p_company_id) then
    raise exception 'Produto não encontrado nesta empresa.';
  end if;

  insert into public.stock_batches(
    company_id,product_id,batch_code,expires_on,quantity_received,
    quantity_remaining,unit_cost,created_by
  ) values (
    p_company_id,p_product_id,nullif(trim(p_batch_code),''),p_expires_on,
    p_quantity,p_quantity,p_unit_cost,v_user
  ) returning * into v_batch;

  perform private.record_stock_movement(
    p_company_id,p_product_id,'in',p_quantity,p_unit_cost,
    coalesce(nullif(trim(p_note),''),'Recebimento do lote '||coalesce(nullif(trim(p_batch_code),''),v_batch.id::text)||' · validade '||p_expires_on::text)
  );

  return jsonb_build_object('id',v_batch.id,'expires_on',v_batch.expires_on,
    'quantity_remaining',v_batch.quantity_remaining);
end;
$$;

revoke all on function public.receive_stock_batch(uuid,uuid,text,date,numeric,numeric,text) from public, anon;
grant execute on function public.receive_stock_batch(uuid,uuid,text,date,numeric,numeric,text) to authenticated;
