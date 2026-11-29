-- Keep RH cost postings linked only to financial entries from the same company.
-- Applied to Supabase production as migration 20261129224809.

begin;

alter table public.financial_entries
  add constraint financial_entries_company_id_id_key
  unique (company_id, id);

alter table public.hr_cost_postings
  drop constraint hr_cost_postings_financial_entry_id_fkey;

alter table public.hr_cost_postings
  add constraint hr_cost_postings_company_financial_entry_fkey
  foreign key (company_id, financial_entry_id)
  references public.financial_entries (company_id, id)
  not valid;

alter table public.hr_cost_postings
  validate constraint hr_cost_postings_company_financial_entry_fkey;

commit;
