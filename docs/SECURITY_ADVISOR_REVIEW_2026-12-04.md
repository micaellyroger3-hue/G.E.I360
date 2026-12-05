# Revisão dos alertas de segurança e desempenho — 04/12/2026

Auditoria somente de leitura no projeto Supabase `mxikqdarqgatqoecfprg`. Nenhuma policy, função, grant, índice, configuração de Auth ou dado foi alterado.

## Segurança

### `payment_webhook_events`

O Advisor informa RLS habilitado sem policies. A inspeção de `pg_policies` confirmou que não há policies para essa tabela. A consulta a `information_schema.role_table_grants` mostrou grants somente para `service_role` entre os papéis de API examinados; não foram encontrados grants para `anon`, `authenticated` ou `PUBLIC`.

**Leitura:** o desenho atual parece ser de tabela interna acessível apenas por código privilegiado. A ausência de policy não deve ser corrigida com uma policy genérica para usuários autenticados. Antes de qualquer mudança, confirmar que Edge Functions/webhooks são os únicos consumidores e que os secrets não são expostos.

### `public.receive_stock_batch(...)`

A função foi confirmada como `SECURITY DEFINER`, com `search_path` vazio e EXECUTE concedido a `authenticated` e `service_role` (além do owner). O corpo verificado:
- exige `auth.uid()` não nulo;
- exige papel `owner`, `admin` ou `manager` na empresa informada;
- exige módulos Estoque e Produtos e Serviços ativos;
- rejeita validade anterior à data atual;
- valida quantidade e custo;
- confirma que o produto pertence à mesma empresa;
- registra o lote e chama a rotina interna de movimentação de estoque.

**Leitura:** o alerta do Advisor é válido como sinal para revisão de função privilegiada, mas não prova, isoladamente, uma falha explorável. Não revogar EXECUTE nem trocar para SECURITY INVOKER sem testar o fluxo autorizado, pois a função depende de escrita privilegiada protegida por verificações explícitas. Manter a revisão de chamadas, grants e testes multiempresa como gate.

### Proteção contra senhas vazadas

O Advisor atual informa que a proteção de senhas comprometidas está desativada. O estado precisa ser habilitado/reconfirmado em Supabase Auth antes da prontidão de produção. Não foi alterado nesta auditoria.

## Desempenho

### Oito FKs sem índice de cobertura

O Advisor reportou:
1. `company_bank_accounts.created_by`
2. `gei_production_tickets.sale_id`
3. `payment_integrations.bank_account_id`
4. `payment_intents.integration_id`
5. `product_price_tiers.created_by`
6. `product_price_tiers.product_id`
7. `stock_batches.created_by`
8. `stock_batches.product_id`

Esses índices podem reduzir custo de joins e operações sobre FKs. A correção deve ser proposta em migration versionada e só aplicada depois da reconciliação do histórico; não executar DDL avulso em produção agora.

### Políticas SELECT sobrepostas

O Advisor encontrou duas policies permissivas para SELECT em `financial_entries`, incluindo `cash_pdv_read_sale_receivables` e `financial_entries_member_read`. Não remover nem combinar sem comparar integralmente os predicados e executar testes de autorização por papel e empresa. Uma simplificação incorreta pode tanto expor dados quanto bloquear o PDV.

### Índice duplicado em `cash_accounts`

O Advisor identificou `cash_accounts_company_id_id_idx` e `cash_accounts_company_id_id_key` como índices idênticos. O sufixo `_key` sugere índice associado a restrição de unicidade; não remover esse índice sem confirmar a constraint e dependências. A eventual remoção do índice redundante deve ser uma migration isolada e testada.

### 61 índices sem uso registrado

O Advisor listou 61 índices ainda não utilizados. O projeto tem volume baixo e várias tabelas novas; ausência de uso nesse momento não prova inutilidade. Não apagar índices por esse alerta isoladamente. Reavaliar após tráfego real e período de observação.

## Decisão

- Manter RLS e grants atuais de `payment_webhook_events`; validar consumidores privilegiados.
- Manter `receive_stock_batch` protegida enquanto se testa o fluxo legítimo e as verificações de empresa/papel/módulos.
- Reconfirmar proteção contra senhas vazadas em Auth.
- Tratar índices e policies sobrepostas em mudanças isoladas, após a reconciliação das migrations.
- Não executar `db push`, `db reset`, `migration repair` nem alterações SQL de produção nesta etapa.
