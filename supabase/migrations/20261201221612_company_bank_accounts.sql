-- Cadastro bancário separado dos caixas operacionais.
-- Dados sensíveis de conta e chave Pix ficam acessíveis somente a owner/admin.
create table if not exists public.company_bank_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  account_name text not null check (length(trim(account_name)) between 2 and 100),
  account_kind text not null check (account_kind in ('bank_account','digital_wallet','card_terminal')),
  provider_code text not null default 'other' check (provider_code in ('inter','picpay','pagbank','other')),
  holder_name text,
  holder_document text,
  bank_code text,
  branch_number text,
  account_number text,
  account_digit text,
  pix_key_type text check (pix_key_type is null or pix_key_type in ('cpf','cnpj','email','phone','random')),
  pix_key text,
  is_primary boolean not null default false,
  receives_pix boolean not null default true,
  receives_card boolean not null default false,
  is_active boolean not null default true,
  notes text,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists company_bank_accounts_one_primary_idx
  on public.company_bank_accounts(company_id) where is_primary and is_active;
create index if not exists company_bank_accounts_company_idx
  on public.company_bank_accounts(company_id, created_at desc);
alter table public.company_bank_accounts enable row level security;
revoke all on public.company_bank_accounts from anon, public;
grant select, insert, update, delete on public.company_bank_accounts to authenticated;
drop policy if exists company_bank_accounts_read on public.company_bank_accounts;
create policy company_bank_accounts_read on public.company_bank_accounts
  for select to authenticated
  using (private.has_company_role(company_id, array['owner','admin']));
drop policy if exists company_bank_accounts_insert on public.company_bank_accounts;
create policy company_bank_accounts_insert on public.company_bank_accounts
  for insert to authenticated
  with check (created_by = (select auth.uid()) and private.has_company_role(company_id, array['owner','admin']));
drop policy if exists company_bank_accounts_update on public.company_bank_accounts;
create policy company_bank_accounts_update on public.company_bank_accounts
  for update to authenticated
  using (private.has_company_role(company_id, array['owner','admin']))
  with check (private.has_company_role(company_id, array['owner','admin']));
drop policy if exists company_bank_accounts_delete on public.company_bank_accounts;
create policy company_bank_accounts_delete on public.company_bank_accounts
  for delete to authenticated
  using (private.has_company_role(company_id, array['owner','admin']));
comment on table public.company_bank_accounts is 'Dados bancários e chaves Pix da empresa; somente proprietário e administrador podem consultar.';
notify pgrst, 'reload schema';
