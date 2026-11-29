create or replace function private.cash_mark_financial_entry_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $cash$
begin
  if new.financial_entry_id is not null then
    update public.financial_entries
       set status = 'paid',
           paid_at = new.created_at,
           payment_method = coalesce(new.payment_method,payment_method)
     where id = new.financial_entry_id
       and company_id = new.company_id
       and status = 'pending'
       and ((new.direction = 'in' and entry_type = 'income') or
            (new.direction = 'out' and entry_type = 'expense'))
       and amount = new.amount;
    if not found then
      raise exception 'O lançamento financeiro não está pendente ou os valores não correspondem ao recebimento.';
    end if;
  end if;
  return new;
end;
$cash$;
revoke all on function private.cash_mark_financial_entry_paid() from public,anon,authenticated;
