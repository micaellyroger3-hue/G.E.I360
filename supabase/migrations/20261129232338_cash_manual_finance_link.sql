create or replace function private.cash_create_financial_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $cash$
declare
  v_entry_type text;
  v_category text;
begin
  if new.financial_entry_id is not null then
    return new;
  end if;

  if new.transaction_type in ('receipt','sale') and new.direction = 'in' then
    v_entry_type := 'income';
    v_category := 'Recebimento pelo Caixa';
  elsif new.transaction_type = 'expense' and new.direction = 'out' then
    v_entry_type := 'expense';
    v_category := 'Despesa paga pelo Caixa';
  else
    -- Depósitos, retiradas e ajustes são movimentos internos de saldo;
    -- não devem ser tratados automaticamente como receita/despesa.
    return new;
  end if;

  insert into public.financial_entries(
    company_id,entry_type,description,category,amount,due_date,status,
    payment_method,notes,created_by
  ) values (
    new.company_id,v_entry_type,new.description,v_category,new.amount,
    (now() at time zone 'America/Sao_Paulo')::date,'pending',
    new.payment_method,'Lançamento gerado automaticamente pelo Caixa.',new.created_by
  )
  returning id into new.financial_entry_id;

  return new;
end;
$cash$;

revoke all on function private.cash_create_financial_entry() from public,anon,authenticated;
drop trigger if exists cash_create_financial_entry on public.cash_transactions;
create trigger cash_create_financial_entry
before insert on public.cash_transactions
for each row execute function private.cash_create_financial_entry();
