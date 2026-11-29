-- G.E.I360: contas, sessões e movimentos do caixa.
-- Migration aditiva: não altera nem apaga lançamentos existentes.
create table if not exists public.cash_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 100),
  account_type text not null check (account_type in ('cash','bank','digital')),
  institution_name text,
  opening_balance numeric(14,2) not null default 0 check (opening_balance >= 0),
  is_active boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id,id)
);
create table if not exists public.cash_sessions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  account_id uuid not null,
  opened_by uuid not null references auth.users(id),
  opening_amount numeric(14,2) not null default 0 check (opening_amount >= 0),
  closing_amount numeric(14,2),
  expected_amount numeric(14,2),
  status text not null default 'open' check (status in ('open','closed')),
  notes text,
  opened_at timestamptz not null default now(),
  closed_by uuid references auth.users(id),
  closed_at timestamptz,
  unique (company_id,id),
  foreign key (company_id,account_id) references public.cash_accounts(company_id,id),
  check ((status = 'open' and closed_at is null and closing_amount is null) or
         (status = 'closed' and closed_at is not null and closing_amount is not null))
);
create unique index if not exists cash_sessions_one_open_per_account
  on public.cash_sessions(company_id,account_id) where status = 'open';
create index if not exists cash_sessions_company_opened_idx
  on public.cash_sessions(company_id,opened_at desc);
create table if not exists public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  account_id uuid not null,
  session_id uuid,
  financial_entry_id uuid,
  direction text not null check (direction in ('in','out')),
  transaction_type text not null check (transaction_type in ('sale','receipt','expense','withdrawal','deposit','adjustment','transfer')),
  amount numeric(14,2) not null check (amount > 0),
  description text not null check (length(btrim(description)) between 2 and 240),
  payment_method text,
  source_type text,
  source_id uuid,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (company_id,account_id) references public.cash_accounts(company_id,id),
  foreign key (company_id,session_id) references public.cash_sessions(company_id,id),
  foreign key (company_id,financial_entry_id) references public.financial_entries(company_id,id),
  check (financial_entry_id is null or
         (direction = 'in' and transaction_type in ('receipt','sale')) or
         (direction = 'out' and transaction_type = 'expense'))
);
create index if not exists cash_transactions_company_account_date_idx
  on public.cash_transactions(company_id,account_id,created_at desc);
create unique index if not exists cash_transactions_financial_entry_once
  on public.cash_transactions(company_id,financial_entry_id)
  where financial_entry_id is not null;
alter table public.cash_accounts enable row level security;
alter table public.cash_sessions enable row level security;
alter table public.cash_transactions enable row level security;
drop policy if exists cash_accounts_read on public.cash_accounts;
create policy cash_accounts_read on public.cash_accounts for select to authenticated
using (private.has_company_role(company_id,array['owner','admin','manager','employee','viewer']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_accounts_insert on public.cash_accounts;
create policy cash_accounts_insert on public.cash_accounts for insert to authenticated
with check (created_by = (select auth.uid()) and private.has_company_role(company_id,array['owner','admin','manager']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_accounts_update on public.cash_accounts;
create policy cash_accounts_update on public.cash_accounts for update to authenticated
using (private.has_company_role(company_id,array['owner','admin','manager']) and private.is_company_module_enabled(company_id,'pdv'))
with check (private.has_company_role(company_id,array['owner','admin','manager']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_accounts_delete on public.cash_accounts;
create policy cash_accounts_delete on public.cash_accounts for delete to authenticated
using (private.has_company_role(company_id,array['owner','admin']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_sessions_read on public.cash_sessions;
create policy cash_sessions_read on public.cash_sessions for select to authenticated
using (private.has_company_role(company_id,array['owner','admin','manager','employee','viewer']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_sessions_insert on public.cash_sessions;
create policy cash_sessions_insert on public.cash_sessions for insert to authenticated
with check (opened_by = (select auth.uid()) and private.has_company_role(company_id,array['owner','admin','manager','employee']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_sessions_update on public.cash_sessions;
create policy cash_sessions_update on public.cash_sessions for update to authenticated
using (status = 'open' and private.has_company_role(company_id,array['owner','admin','manager','employee']) and private.is_company_module_enabled(company_id,'pdv'))
with check (status = 'closed' and closed_by = (select auth.uid()) and private.has_company_role(company_id,array['owner','admin','manager','employee']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_transactions_read on public.cash_transactions;
create policy cash_transactions_read on public.cash_transactions for select to authenticated
using (private.has_company_role(company_id,array['owner','admin','manager','employee','viewer']) and private.is_company_module_enabled(company_id,'pdv'));
drop policy if exists cash_transactions_insert on public.cash_transactions;
create policy cash_transactions_insert on public.cash_transactions for insert to authenticated
with check (created_by = (select auth.uid()) and private.has_company_role(company_id,array['owner','admin','manager','employee']) and private.is_company_module_enabled(company_id,'pdv'));

create or replace function private.cash_session_close_guard()
returns trigger language plpgsql set search_path = ''
as $cash$
begin
  if old.status <> 'open' or new.status <> 'closed'
     or new.company_id is distinct from old.company_id
     or new.account_id is distinct from old.account_id
     or new.opened_by is distinct from old.opened_by
     or new.opening_amount is distinct from old.opening_amount
     or new.opened_at is distinct from old.opened_at
     or new.closed_by is distinct from (select auth.uid())
     or new.closed_at is null
     or new.closing_amount is null
     or new.expected_amount is null then
    raise exception 'A sessão só pode ser fechada uma vez, preservando os dados de abertura.';
  end if;
  return new;
end;
$cash$;
revoke all on function private.cash_session_close_guard() from public, anon, authenticated;
drop trigger if exists cash_session_close_guard on public.cash_sessions;
create trigger cash_session_close_guard before update on public.cash_sessions
for each row execute function private.cash_session_close_guard();

create or replace function private.cash_validate_transaction_session()
returns trigger language plpgsql security definer set search_path = ''
as $cash$
begin
  if new.session_id is null or not exists (
    select 1 from public.cash_sessions s
     where s.id = new.session_id and s.company_id = new.company_id
       and s.account_id = new.account_id and s.status = 'open'
  ) then
    raise exception 'Abra uma sessão de caixa para esta conta antes de registrar movimentos.';
  end if;
  return new;
end;
$cash$;
revoke all on function private.cash_validate_transaction_session() from public, anon, authenticated;
drop trigger if exists cash_validate_transaction_session on public.cash_transactions;
create trigger cash_validate_transaction_session before insert on public.cash_transactions
for each row execute function private.cash_validate_transaction_session();

create or replace function private.cash_mark_financial_entry_paid()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.financial_entry_id is not null then
    update public.financial_entries
       set status = 'paid', paid_at = new.created_at,
           payment_method = coalesce(new.payment_method,payment_method), updated_at = now()
     where id = new.financial_entry_id and company_id = new.company_id
       and status = 'pending'
       and ((new.direction = 'in' and entry_type = 'income') or (new.direction = 'out' and entry_type = 'expense'))
       and amount = new.amount;
    if not found then
      raise exception 'O lançamento financeiro não está pendente ou os valores não correspondem ao recebimento.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.cash_mark_financial_entry_paid() from public, anon, authenticated;
drop trigger if exists cash_transaction_settle_financial_entry on public.cash_transactions;
create trigger cash_transaction_settle_financial_entry after insert on public.cash_transactions
for each row execute function private.cash_mark_financial_entry_paid();
grant select,insert,update,delete on public.cash_accounts to authenticated;
grant select,insert,update on public.cash_sessions to authenticated;
grant select,insert on public.cash_transactions to authenticated;
