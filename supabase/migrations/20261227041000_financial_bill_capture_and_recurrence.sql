alter table public.financial_entries
  add column if not exists document_path text,
  add column if not exists document_code text,
  add column if not exists recurrence_rule text not null default 'none',
  add column if not exists recurrence_day smallint,
  add column if not exists reminder_days smallint not null default 3,
  add column if not exists recurrence_group_id uuid;

alter table public.financial_entries
  drop constraint if exists financial_entries_recurrence_rule_check;
alter table public.financial_entries
  add constraint financial_entries_recurrence_rule_check
  check (recurrence_rule in ('none','monthly','yearly'));

alter table public.financial_entries
  drop constraint if exists financial_entries_recurrence_day_check;
alter table public.financial_entries
  add constraint financial_entries_recurrence_day_check
  check (recurrence_day is null or recurrence_day between 1 and 31);

alter table public.financial_entries
  drop constraint if exists financial_entries_reminder_days_check;
alter table public.financial_entries
  add constraint financial_entries_reminder_days_check
  check (reminder_days between 0 and 30);

create index if not exists financial_entries_company_due_recurrence_idx
  on public.financial_entries(company_id,due_date,recurrence_group_id)
  where recurrence_rule <> 'none';

create index if not exists financial_entries_company_document_code_idx
  on public.financial_entries(company_id,document_code)
  where document_code is not null;