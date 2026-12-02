-- Consume tracked batches in FEFO order whenever stock is issued.
create or replace function private.consume_stock_batches_fefo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining numeric(14,3);
  v_available numeric(14,3);
  v_batch record;
  v_take numeric(14,3);
  v_is_tracked boolean;
begin
  if new.movement_type <> 'out' then return new; end if;

  select exists(
    select 1 from public.stock_batches
    where company_id=new.company_id and product_id=new.product_id
  ) into v_is_tracked;

  -- Products never batch-tracked retain the existing stock workflow.
  if not v_is_tracked then return new; end if;

  select coalesce(sum(quantity_remaining),0)
    into v_available
  from public.stock_batches
  where company_id=new.company_id
    and product_id=new.product_id
    and quantity_remaining > 0
    and expires_on >= current_date;

  if v_available < new.quantity then
    raise exception 'Lotes válidos insuficientes. Disponível por lote: %, solicitado: %.',
      v_available,new.quantity;
  end if;

  v_remaining := new.quantity;
  for v_batch in
    select id,quantity_remaining
    from public.stock_batches
    where company_id=new.company_id
      and product_id=new.product_id
      and quantity_remaining > 0
      and expires_on >= current_date
    order by expires_on asc, received_at asc, id asc
    for update
  loop
    exit when v_remaining <= 0;
    v_take := least(v_batch.quantity_remaining,v_remaining);
    update public.stock_batches
       set quantity_remaining=quantity_remaining-v_take
     where id=v_batch.id and company_id=new.company_id;
    v_remaining := v_remaining-v_take;
  end loop;

  return new;
end;
$$;

drop trigger if exists stock_movement_consume_batches_fefo on public.stock_movements;
create trigger stock_movement_consume_batches_fefo
after insert on public.stock_movements
for each row
when (new.movement_type = 'out')
execute function private.consume_stock_batches_fefo();

revoke all on function private.consume_stock_batches_fefo() from public, anon, authenticated;