# Auditoria de reconciliação de migrations — 04/12/2026

## Escopo e método

Auditoria somente de leitura, comparando:
- histórico remoto de migrations do projeto Supabase `mxikqdarqgatqoecfprg`;
- árvore Git `main`;
- árvore da branch `fix/reconcile-active-migrations-20261125` (PR #48).

A conferência abaixo compara **caminhos canônicos completos** (`timestamp_nome.sql`) e não presume equivalência de SQL apenas porque dois arquivos têm o mesmo nome lógico. Nenhum SQL foi executado, nenhuma migration foi aplicada/reparada e nenhum dado foi alterado.

## Contagens verificadas

| Origem | Migrations/arquivos |
|---|---:|
| Histórico remoto Supabase | 58 |
| Arquivos SQL ativos em `main` | 54 |
| Arquivos SQL ativos na branch da PR #48 | 47 |
| Arquivos da `main` com caminho exato correspondente ao histórico remoto | 17 |
| Arquivos da PR #48 com caminho exato correspondente ao histórico remoto | 43 |

## Resultado da comparação da PR #48

A PR #48 contém 43 dos 58 caminhos canônicos remotos. Faltam os 15 arquivos abaixo:

1. `20261129232648_cash_pdv_employee_read.sql`
2. `20261129232857_cash_pdv_read_sale_receivables.sql`
3. `20261130010252_purchase_receive_weighted_average_cost.sql`
4. `20261130172915_pdv_atomic_checkout.sql`
5. `20261130173104_pdv_payment_method_sync.sql`
6. `20261201180815_product_bundles_and_component_stock.sql`
7. `20261201181031_product_bundle_fk_indexes.sql`
8. `20261201182010_gei_production_tickets.sql`
9. `20261201221612_company_bank_accounts.sql`
10. `20261201221848_link_bank_accounts_cash_ledger.sql`
11. `20261201232531_create_secure_payment_integration_foundation.sql`
12. `20261202172527_sync_paid_payments_to_bank_ledger.sql`
13. `20261202172549_fix_payment_bank_ledger_actor.sql`
14. `20261202235134_stock_batches_expiry.sql`
15. `20261202235227_stock_batches_fefo.sql`

### Possíveis fontes encontradas em `main`

Para 12 dos 15 nomes ausentes da PR #48, a árvore de `main` contém um arquivo com o mesmo nome lógico, mas prefixo de timestamp diferente:

- `cash_pdv_employee_read`
- `cash_pdv_read_sale_receivables`
- `purchase_receive_weighted_average_cost`
- `pdv_atomic_checkout`
- `pdv_payment_method_sync`
- `product_bundles_and_component_stock`
- `product_bundle_fk_indexes`
- `company_bank_accounts`
- `link_bank_accounts_cash_ledger`
- `sync_paid_payments_to_bank_ledger`
- `stock_batches_expiry`
- `stock_batches_fefo`

A existência desses arquivos com timestamps diferentes **não prova** que seus conteúdos sejam idênticos ao SQL aplicado remotamente. Eles não devem ser renomeados, copiados como canônicos ou usados para alterar o histórico remoto sem comparar o conteúdo original e a origem do commit.

### Três migrations sem arquivo de mesmo nome lógico localizado

Não foi encontrado arquivo com o mesmo nome lógico na árvore de `main` nem na árvore da PR #48 para:

- `gei_production_tickets`
- `create_secure_payment_integration_foundation`
- `fix_payment_bank_ledger_actor`

É necessário recuperar os SQLs originais do histórico Git/branches de origem ou obter uma cópia confiável antes de completar a PR. Não reconstruir esses SQLs por suposição.

## Arquivos extras da PR #48

A branch da PR #48 mantém quatro arquivos-base que não aparecem como versões no histórico remoto:

- `202611070001_employees.sql`
- `202611080001_erp_modules.sql`
- `202611080002_finance_links.sql`
- `202611080003_protect_linked_finance.sql`

O arquivo `202611080001_erp_modules.sql` já foi identificado em revisão anterior como contendo delimitador de função malformado e definições antigas de RPC/grants. Não reaplicar esses arquivos na produção.

## Situação e decisão

- PR #48 permanece em rascunho e não está pronta para merge.
- O estado do banco e o histórico Git não estão reconciliados.
- O backup completo e a restauração de ensaio continuam sem comprovação.
- Não executar `db push`, `db reset`, `migration repair` ou alteração direta em `supabase_migrations.schema_migrations`.
- Não ativar FORCE RLS em lote nem fazer alterações de políticas como parte desta reconciliação.
- A comparação de caminhos é um inventário objetivo; ainda não é uma prova de equivalência semântica dos SQLs.

## Próximas etapas seguras

1. Recuperar os três SQLs sem fonte localizada, usando histórico de commits/branches de origem.
2. Comparar o conteúdo integral dos 12 pares com timestamp divergente e registrar hash/conclusão por migration.
3. Revisar as quatro migrations-base extras e definir estratégia de baseline somente depois de backup restaurável.
4. Atualizar o validador e executar CI sobre a branch reconciliada.
5. Só considerar merge depois da revisão completa, CI aprovado e prova de restauração em projeto separado.

**Resultado desta auditoria:** inventário atualizado em 04/12/2026; nenhuma alteração no banco de produção.
