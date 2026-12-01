-- Vincula cada cadastro bancário à conta gerencial usada pelo caixa/PDV.
create unique index if not exists cash_accounts_company_id_id_idx
  on public.cash_accounts(company_id, id);
alter table public.company_bank_accounts
  add column if not exists cash_account_id uuid;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'company_bank_accounts_cash_account_company_fk'
      and conrelid = 'public.company_bank_accounts'::regclass
  ) then
    alter table public.company_bank_accounts
      add constraint company_bank_accounts_cash_account_company_fk
      foreign key (company_id, cash_account_id)
      references public.cash_accounts(company_id, id)
      on delete restrict;
  end if;
end $$;
create index if not exists company_bank_accounts_cash_account_idx
  on public.company_bank_accounts(company_id, cash_account_id);
notify pgrst, 'reload schema';
