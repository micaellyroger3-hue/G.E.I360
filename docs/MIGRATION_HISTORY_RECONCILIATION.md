# Reconciliação do histórico de migrations — G.E.I360

**Bloco histórico de 29/11/2026 — substituído pela auditoria de 04/12/2026.** Consulte primeiro [`MIGRATION_RECONCILIATION_2026-12-04.md`](MIGRATION_RECONCILIATION_2026-12-04.md) para o inventário atual (58 remotas, 54 arquivos em main, 47 na branch desta PR) e [`SECURITY_ADVISOR_REVIEW_2026-12-04.md`](SECURITY_ADVISOR_REVIEW_2026-12-04.md) para os alertas atuais. Os números abaixo são apenas o registro histórico da auditoria de 29/11 e não devem ser usados como estado atual.

## Estado atual confirmado no Supabase

| Fonte | Quantidade |
|---|---:|
| Histórico remoto Supabase | 45 versões |
| Arquivos SQL ativos após integração desta branch em main | 49 |
| Versões remotas com migration canônica | 45 |
| Migrations-base históricas adicionais sem registro remoto | 4 |
| Tabelas públicas | 36 |
| Tabelas públicas com RLS | 36 |
| Políticas RLS públicas | 136 |
| Tabelas com FORCE RLS | 0 |

As migrations novas aplicadas desde a auditoria anterior são:
- `20261129224809_enforce_hr_financial_company_match`: FK composta para impedir vínculo de custo de RH com lançamento financeiro de outra empresa.
- `20261129231840_cash_management`: contas, sessões e movimentações do Caixa.
- `20261129232113_cash_management_fk_indexes`: índices de FKs do Caixa e do vínculo financeiro de RH.
- `20261129232338_cash_manual_finance_link`: lançamentos avulsos de Caixa ligados automaticamente ao Financeiro.
- `20261129232452_cash_pdv_employee_sales`: permite venda por funcionário quando PDV e módulos de dependência estão habilitados.
- `20261129232648_cash_pdv_employee_read`: leitura de catálogo/vendas para funcionários autorizados pelo PDV.
- `20261129232857_cash_pdv_read_sale_receivables`: leitura limitada de contas a receber de vendas para funcionários do PDV.
- `20261129232931_cash_financial_payment_trigger_fix` e `20261129233011_cash_financial_payment_trigger_fix2`: compatibilidade do recebimento com a proteção de lançamentos financeiros vinculados.

As três tabelas novas do Caixa (`cash_accounts`, `cash_sessions`, `cash_transactions`) foram verificadas com RLS habilitado e 4, 3 e 2 políticas, respectivamente. O teste transacional autenticado confirmou abertura/fechamento, lançamento avulso, integração com Financeiro e fluxo de venda de funcionário com baixa de estoque; os testes foram revertidos e não deixaram registros de teste.

## Bloqueios ainda ativos

- As quatro migrations-base históricas de novembro continuam sem registro no histórico remoto. O arquivo `202611080001_erp_modules.sql` contém delimitador malformado e SQL antigo de RPC/grants. Não reaplicar.
- Não há prova de backup lógico completo nem de restauração de ensaio.
- O Supabase CLI `migration list` e `db push --dry-run` ainda precisam ser executados em checkout local; não foram executados pelas ferramentas conectadas.
- A lista de schemas expostos pela Data API precisa ser confirmada no painel.
- O aviso de Auth leaked-password protection continua ativo.
- FORCE RLS não foi ativado em lote; permanece 0/36.
- A PR #48 ainda não foi integrada em `main`; o GitHub Pages público ainda não recebeu a nova interface do Caixa.

**Não executar `db push`, `db reset` ou `migration repair` até comprovar backup/restauração e reconciliar as quatro migrations históricas.**

---

## Registro histórico da auditoria de 25/11/2026


**Atualização em 25/11/2026. Auditoria remota somente leitura; sem execução de SQL de alteração.**

## Estado conferido

| Fonte | Quantidade |
|---|---:|
| Histórico remoto Supabase | 36 versões |
| Arquivos SQL em `supabase/migrations` | 40 |
| Versões remotas com arquivo canônico ativo correspondente | 36 |
| Arquivos legados adicionais ainda ativos | 4 |
| Cópias históricas em `supabase/migrations_archive` | 29 |

As 36 versões retornadas por `supabase migration list` foram conferidas contra os nomes canônicos presentes na pasta ativa. Os três SQLs que faltavam na auditoria anterior foram recuperados do histórico remoto e agora estão no repositório:
- `20261111213231_foreign_key_indexes_rls_tuning.sql`
- `20261111213250_deduplicate_category_policies.sql`
- `20261119153922_hr_timekeeping_and_hourly_pay.sql`

## Quatro migrations-base históricas adicionais

Estes quatro arquivos continuam na pasta ativa, mas não aparecem como versões no histórico remoto:
- `202611070001_employees.sql`
- `202611080001_erp_modules.sql`
- `202611080002_finance_links.sql`
- `202611080003_protect_linked_finance.sql`

Os objetos centrais relacionados foram encontrados no banco em consultas somente leitura. Isso não prova, por si só, que executar novamente esses quatro SQLs seja seguro. Eles também estão preservados em `supabase/migrations_archive/`. Não apagar nem mover da pasta ativa até conferir o comportamento do Supabase CLI e revisar cada SQL.

## Arquivos históricos e duplicidades

- Prefixos antigos que representam migrations remotas foram preservados no arquivo histórico com prefixo `legacy-prefix-`.
- Cópias antigas de RH foram arquivadas para preservar o conteúdo original e evitar colisões de versões na pasta ativa.
- O arquivo `20261119170000_hr_timekeeping.sql` e as cópias antigas de cálculo/fechamento foram mantidos em arquivo, não descartados.
- A pasta ativa contém os 36 nomes correspondentes às versões remotas e quatro arquivos-base adicionais.

## Segurança e produção

- A lista remota registra 36 versões.
- Nenhum `db push`, `db reset`, `migration repair` ou SQL de alteração foi executado nesta revisão.
- A consulta remota encontrou 33/33 tabelas públicas com RLS habilitado; FORCE RLS está desativado nas 33. Não foi alterado.
- O papel `anon` não tem concessões diretas de SELECT/INSERT/UPDATE/DELETE nas 33 tabelas públicas examinadas.
- A proteção contra senhas vazadas permanece desativada no Auth, conforme aviso do Advisor.

## Próximas ações seguras — exigem computador

1. No checkout desta branch, executar `supabase migration list` e guardar a saída.
2. Executar `supabase db push --dry-run`; não confirmar/aplicar nada.
3. Se o dry-run propor aplicar qualquer uma das quatro migrations-base históricas, parar e revisar o SQL completo, pois seus objetos já existem em produção.
4. Comparar o plano do CLI com as 36 versões remotas e confirmar que nenhuma migration canônica será reaplicada.
5. Fazer backup lógico, cópias separadas de Storage/Auth/Edge Functions e provar restauração em projeto separado antes de qualquer mudança de produção.

**Bloqueio mantido:** não executar `db push`, `db reset --linked`, `migration repair` nem alterar a tabela remota de histórico até concluir essas verificações e a restauração de ensaio.

## Bloqueio confirmado das quatro migrations-base extras — 25/11/2026

A árvore ativa tem 40 arquivos: 36 versões que correspondem exatamente ao histórico remoto e quatro versões locais adicionais (202611070001, 202611080001, 202611080002, 202611080003). Como essas quatro versões não existem em supabase_migrations.schema_migrations, o Supabase CLI as tratará como locais pendentes. O dry-run deve listá-las; não executar o push.

Consulta somente de leitura confirmou no banco os principais efeitos dessas quatro migrations: 11 tabelas operacionais, índices de empresa/financeiro, colunas source_type/source_id, funções e triggers de estoque/venda/compra/financeiro, políticas de funcionários e bucket privado company-documents. Isso comprova presença dos principais objetos, não equivalência integral nem segurança para reaplicar SQL antigo.

Achado adicional: 202611080001_erp_modules.sql contém um delimitador de função malformado (AS $ e fechamento $;) na definição de record_stock_movement. Não corrigir silenciosamente o arquivo histórico nem permitir sua execução em produção. A migration também contém definições antigas de RPCs e grants que podem substituir endurecimentos posteriores se reaplicada.

As quatro migrations dependem de objetos preexistentes como companies, company_members e helpers de autorização; não constituem, sozinhas, um bootstrap reproduzível de um projeto Supabase vazio.

Decisão: manter a PR em rascunho. Em computador, primeiro executar apenas supabase migration list --remote e supabase db push --dry-run --remote, registrar a saída e parar se listar qualquer uma das quatro versões extras. A estratégia de arquivo/linha de base ou migration repair --status applied só pode ser decidida após backup restaurável e revisão de todos os efeitos. Nenhum push, repair ou SQL foi executado nesta etapa.

**Atualização em 25/11/2026. Auditoria remota somente leitura; sem execução de SQL de alteração.**

## Estado conferido

| Fonte | Quantidade |
|---|---:|
| Histórico remoto Supabase | 36 versões |
| Arquivos SQL em `supabase/migrations` | 40 |
| Versões remotas com arquivo canônico ativo correspondente | 36 |
| Arquivos legados adicionais ainda ativos | 4 |
| Cópias históricas em `supabase/migrations_archive` | 29 |

As 36 versões retornadas por `supabase migration list` foram conferidas contra os nomes canônicos presentes na pasta ativa. Os três SQLs que faltavam na auditoria anterior foram recuperados do histórico remoto e agora estão no repositório:
- `20261111213231_foreign_key_indexes_rls_tuning.sql`
- `20261111213250_deduplicate_category_policies.sql`
- `20261119153922_hr_timekeeping_and_hourly_pay.sql`

## Quatro migrations-base históricas adicionais

Estes quatro arquivos continuam na pasta ativa, mas não aparecem como versões no histórico remoto:
- `202611070001_employees.sql`
- `202611080001_erp_modules.sql`
- `202611080002_finance_links.sql`
- `202611080003_protect_linked_finance.sql`

Os objetos centrais relacionados foram encontrados no banco em consultas somente leitura. Isso não prova, por si só, que executar novamente esses quatro SQLs seja seguro. Eles também estão preservados em `supabase/migrations_archive/`. Não apagar nem mover da pasta ativa até conferir o comportamento do Supabase CLI e revisar cada SQL.

## Arquivos históricos e duplicidades

- Prefixos antigos que representam migrations remotas foram preservados no arquivo histórico com prefixo `legacy-prefix-`.
- Cópias antigas de RH foram arquivadas para preservar o conteúdo original e evitar colisões de versões na pasta ativa.
- O arquivo `20261119170000_hr_timekeeping.sql` e as cópias antigas de cálculo/fechamento foram mantidos em arquivo, não descartados.
- A pasta ativa contém os 36 nomes correspondentes às versões remotas e quatro arquivos-base adicionais.

## Segurança e produção

- A lista remota registra 36 versões.
- Nenhum `db push`, `db reset`, `migration repair` ou SQL de alteração foi executado nesta revisão.
- A consulta remota encontrou 33/33 tabelas públicas com RLS habilitado; FORCE RLS está desativado nas 33. Não foi alterado.
- O papel `anon` não tem concessões diretas de SELECT/INSERT/UPDATE/DELETE nas 33 tabelas públicas examinadas.
- A proteção contra senhas vazadas permanece desativada no Auth, conforme aviso do Advisor.

## Próximas ações seguras — exigem computador

1. No checkout desta branch, executar `supabase migration list` e guardar a saída.
2. Executar `supabase db push --dry-run`; não confirmar/aplicar nada.
3. Se o dry-run propor aplicar qualquer uma das quatro migrations-base históricas, parar e revisar o SQL completo, pois seus objetos já existem em produção.
4. Comparar o plano do CLI com as 36 versões remotas e confirmar que nenhuma migration canônica será reaplicada.
5. Fazer backup lógico, cópias separadas de Storage/Auth/Edge Functions e provar restauração em projeto separado antes de qualquer mudança de produção.

**Bloqueio mantido:** não executar `db push`, `db reset --linked`, `migration repair` nem alterar a tabela remota de histórico até concluir essas verificações e a restauração de ensaio.

## Bloqueio confirmado das quatro migrations-base extras — 25/11/2026

A árvore ativa tem 40 arquivos: 36 versões que correspondem exatamente ao histórico remoto e quatro versões locais adicionais (202611070001, 202611080001, 202611080002, 202611080003). Como essas quatro versões não existem em supabase_migrations.schema_migrations, o Supabase CLI as tratará como locais pendentes. O dry-run deve listá-las; não executar o push.

Consulta somente de leitura confirmou no banco os principais efeitos dessas quatro migrations: 11 tabelas operacionais, índices de empresa/financeiro, colunas source_type/source_id, funções e triggers de estoque/venda/compra/financeiro, políticas de funcionários e bucket privado company-documents. Isso comprova presença dos principais objetos, não equivalência integral nem segurança para reaplicar SQL antigo.

Achado adicional: 202611080001_erp_modules.sql contém um delimitador de função malformado (AS $ e fechamento $;) na definição de record_stock_movement. Não corrigir silenciosamente o arquivo histórico nem permitir sua execução em produção. A migration também contém definições antigas de RPCs e grants que podem substituir endurecimentos posteriores se reaplicada.

As quatro migrations dependem de objetos preexistentes como companies, company_members e helpers de autorização; não constituem, sozinhas, um bootstrap reproduzível de um projeto Supabase vazio.

Decisão: manter a PR em rascunho. Em computador, primeiro executar apenas supabase migration list --remote e supabase db push --dry-run --remote, registrar a saída e parar se listar qualquer uma das quatro versões extras. A estratégia de arquivo/linha de base ou migration repair --status applied só pode ser decidida após backup restaurável e revisão de todos os efeitos. Nenhum push, repair ou SQL foi executado nesta etapa.
