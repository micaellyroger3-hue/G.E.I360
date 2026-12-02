-- Mirror provider-confirmed payments into the company's linked bank ledger.
-- Idempotency is enforced by a unique source reference per payment intent.
create unique index if not exists bank_account_movements_payment_intent_unique
on public.bank_account_movements(source_type, source_id)
where source_type = 'payment_intent' and source_id is not null;

create or replace function private.sync_paid_payment_to_bank_ledger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bank_account_id uuid;
  v_account_active boolean;
  v_company_owner uuid;
begin
  if new.status <> 'paid' or old.status = 'paid' then
    return new;
  end if;

  select pi.bank_account_id, coalesce(ba.is_active, false), c.created_by
    into v_bank_account_id, v_account_active, v_company_owner
  from public.payment_integrations pi
  join public.companies c on c.id = pi.company_id
  left join public.company_bank_accounts ba
    on ba.id = pi.bank_account_id
   and ba.company_id = pi.company_id
  where pi.id = new.integration_id
    and pi.company_id = new.company_id
    and pi.provider = new.provider
  for key share of pi;

  if v_bank_account_id is null or not coalesce(v_account_active, false) then
    raise exception 'payment_bank_account_not_configured_or_inactive';
  end if;

  insert into public.bank_account_movements(
    company_id, bank_account_id, movement_type, direction, amount,
    description, reference, source_type, source_id, occurred_at, created_by
  )
  values (
    new.company_id,
    v_bank_account_id,
    case when new.sale_id is not null then 'sale_receipt' else 'income' end,
    'in',
    new.amount,
    'Recebimento confirmado — ' || upper(new.provider),
    coalesce(new.provider_txid, new.id::text),
    'payment_intent',
    new.id,
    coalesce(new.paid_at, now()),
    v_company_owner
  )
  on conflict (source_type, source_id)
    where source_type = 'payment_intent' and source_id is not null
    do nothing;

  return new;
end;
$$;

drop trigger if exists payment_intent_sync_bank_ledger on public.payment_intents;
create trigger payment_intent_sync_bank_ledger
after update of status on public.payment_intents
for each row
when (new.status = 'paid' and old.status is distinct from new.status)
execute function private.sync_paid_payment_to_bank_ledger();

revoke all on function private.sync_paid_payment_to_bank_ledger() from public, anon, authenticated;
