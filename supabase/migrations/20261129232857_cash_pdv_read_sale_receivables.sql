drop policy if exists cash_pdv_read_sale_receivables on public.financial_entries;
create policy cash_pdv_read_sale_receivables on public.financial_entries
for select to authenticated
using (
  private.has_company_role(company_id,array['employee'])
  and private.is_company_module_enabled(company_id,'pdv')
  and entry_type = 'income'
  and source_type = 'sale'
);
