# Integridade multiempresa — lançamentos de custo de RH

**Status:** correção aplicada no Supabase de produção e registrada no repositório.  
**Migration:** `20261129224809_enforce_hr_financial_company_match`.  
**PR:** #49, baseada na PR #48.

## Problema corrigido

Antes, `hr_cost_postings.financial_entry_id` referenciava apenas `financial_entries(id)`. A FK não garantia que o lançamento financeiro pertencesse à mesma empresa do lançamento de RH.

## Alteração aplicada

A migration:
1. cria a constraint única `financial_entries(company_id, id)`;
2. substitui a FK simples por FK composta `(company_id, financial_entry_id)`;
3. valida a nova FK no banco.

Arquivo canônico: `supabase/migrations/20261129224809_enforce_hr_financial_company_match.sql`.

## Verificação posterior

- Supabase confirmou a migration no histórico remoto.
- A FK composta foi encontrada no catálogo de constraints.
- Consulta de vínculos cruzados retornou **0 registros** antes da alteração.
- A tabela `hr_cost_postings` estava vazia na auditoria anterior; portanto, nenhuma linha operacional foi reescrita.
- As 33 tabelas públicas continuam com RLS habilitado; FORCE RLS permanece desativado conforme a política de não aplicar mudança em lote sem homologação.

## Bloqueios independentes ainda abertos

1. **Reconciliação das quatro migrations-base históricas:** não executar `db push`, `migration repair` ou `db reset` até revisar baseline e dry-run CLI.
2. **Backup e restauração:** não há evidência de dump lógico completo e restauração isolada; a integração atual não fornece execução de CLI nem artefato de backup.
3. **Auth — senhas vazadas:** advisor ainda informa proteção desativada. Não há ferramenta conectada para alterar essa configuração Auth; requer painel/Management API com permissão apropriada.
4. **Data API / schema privado:** a conexão SQL confirma schema `private` e privilégios SQL, mas não revela a lista de schemas expostos no PostgREST. Confirmar no painel.
5. **FORCE RLS:** não ativar em lote; primeiro é necessário teste com owner/admin/manager/employee/viewer, inclusive funções SECURITY DEFINER e fluxos de manutenção.
6. **Homologação real:** ainda requer dois usuários em empresas distintas, teste de convite/SMTP, Android/PWA, câmera e upload/download.

## Critério de liberação

A correção de vínculo RH-financeiro está aplicada. Isso não equivale a liberar o ERP para produção comercial: os seis bloqueios acima continuam sendo gates separados.
