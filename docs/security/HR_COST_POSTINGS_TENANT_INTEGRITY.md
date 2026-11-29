# Proposta operacional — integridade multiempresa em lançamentos de custo de RH

**Status:** proposta revisável; não aplicada em produção.  
**Origem:** achado de segurança registrado na revisão da PR #48 em 25/11/2026.  
**Escopo:** impedir que um registro em `public.hr_cost_postings` aponte para um lançamento financeiro pertencente a outra empresa.

## Evidência verificada

- `hr_cost_postings.company_id` e `financial_entry_id` são UUID e obrigatórios.
- `financial_entries` tem chave primária em `id`; `company_id` também é obrigatório.
- A FK atual de `hr_cost_postings.financial_entry_id` referencia somente `financial_entries(id)`.
- A tabela `hr_cost_postings` estava vazia na consulta de auditoria.
- A política INSERT exige autor autenticado e papel owner/admin na empresa, mas não valida que o lançamento financeiro referenciado pertença à mesma empresa.

## Correção proposta

A chave estrangeira composta torna impossível gravar um vínculo cruzado mesmo que uma política RLS seja alterada no futuro. A constraint única composta é necessária para que o PostgreSQL aceite a referência.

```sql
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
```

## Pré-condições obrigatórias antes de converter em migration ativa

1. Reconfirmar o nome das constraints e a estrutura no banco-alvo.
2. Fazer backup lógico completo e comprovar restauração em projeto separado.
3. Resolver a reconciliação das quatro migrations-base extras da PR #48. Não executar `db push`, `migration repair` ou `db reset` como tentativa.
4. Confirmar que não existem lançamentos de RH com referência financeira de outra empresa:

```sql
select h.id, h.company_id, h.financial_entry_id, f.company_id as financial_company_id
from public.hr_cost_postings h
join public.financial_entries f on f.id = h.financial_entry_id
where h.company_id <> f.company_id;
```

5. Executar a migration primeiro em projeto de homologação restaurado; conferir que vínculo da mesma empresa funciona e vínculo entre empresas é rejeitado.
6. Só então mover o SQL para `supabase/migrations` com versão posterior à reconciliação e abrir revisão específica.

## Critérios de aceite

- [ ] Vínculo RH → financeiro da mesma empresa continua permitido.
- [ ] Vínculo RH → financeiro de outra empresa é rejeitado pelo PostgreSQL.
- [ ] INSERT legítimo continua respeitando RLS e papel owner/admin.
- [ ] Nenhuma linha existente é perdida ou reescrita.
- [ ] Migration testada em restauração isolada e histórico CLI reconciliado.

## Por que ainda não está em `supabase/migrations`

A árvore ativa contém quatro migrations-base que não constam no histórico remoto e uma delas possui SQL malformado. Colocar mais um arquivo ativo antes de resolver isso poderia ampliar o risco de reaplicação fora de ordem. Esta proposta transforma o achado em uma correção concreta e revisável, sem executar DDL na produção.
