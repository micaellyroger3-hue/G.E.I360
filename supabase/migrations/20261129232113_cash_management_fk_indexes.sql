-- Índices de suporte às novas FKs do Caixa e ao vínculo de custos de RH.
create index if not exists cash_accounts_created_by_idx on public.cash_accounts(created_by);
create index if not exists cash_sessions_opened_by_idx on public.cash_sessions(opened_by);
create index if not exists cash_sessions_closed_by_idx on public.cash_sessions(closed_by) where closed_by is not null;
create index if not exists cash_transactions_company_session_idx on public.cash_transactions(company_id,session_id) where session_id is not null;
create index if not exists cash_transactions_created_by_idx on public.cash_transactions(created_by);
create index if not exists hr_cost_postings_company_financial_entry_idx on public.hr_cost_postings(company_id,financial_entry_id);
