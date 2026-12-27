# Roteiro de homologação G.E.I360

## Regras
- Usar exclusivamente empresas/usuários de teste; nunca usar dados pessoais ou financeiros reais.
- Registrar commit, aparelho, navegador, passos, resultado esperado/obtido, evidência e status (aprovado/reprovado/bloqueado).
- Não aplicar migrations nem alterar RLS em produção sem backup restaurável e revisão do diff.

## PWA e offline
1. Abrir online, autenticar e selecionar empresa de teste.
2. Carregar PDV, catálogo e caixa aberto; confirmar que a preparação local terminou.
3. Instalar PWA no Android; fechar/reabrir pelo ícone.
4. Ativar modo avião. Criar venda local e confirmar que aparece como pendente, nunca confirmada.
5. Reconectar. Confirmar uma única venda no servidor, com estoque/caixa/financeiro atualizados uma vez.
6. Repetir tentativa/duplo toque para validar idempotência.
7. Alterar preço, saldo ou fechar caixa antes da sincronização; validar que o conflito fica em revisão.
8. Testar limpar cache/atualizar service worker e confirmar que dados confirmados não somem.

## PDV e recebimento
- Testar câmera, leitor USB/Bluetooth, foco do campo, feedback sonoro/vibração quando suportados.
- Testar dinheiro, Pix, débito, crédito, desconto, troco, caixa do proprietário e duplo clique.
- Importar XML de NF-e de teste, conferir itens/quantidades/custos, divergência física e recebimento.
- Antes de confirmar recebimento, estoque e financeiro não devem mudar; depois, devem mudar uma única vez.

## Financeiro e DRE
- Testar venda, compra recebida, pagamento, competência, CMV, devolução, estorno e transferência entre contas próprias.
- Testar conta recorrente: criar títulos futuros sem duplicar o original; lembrete não pode marcar pagamento.
- Testar OFX/CSV com correspondência e transação ambígua; só conciliar com evidência suficiente.

## Multiempresa e permissões
- Criar duas empresas e usuários separados.
- Confirmar isolamento de produtos, estoque, vendas, despesas, documentos, Storage, cache e fila offline.
- Testar owner/admin/manager/employee/viewer; impedir troca de company_id e acesso sem vínculo.

## Fiscal
- Importação XML em ambiente de teste: validar fornecedor, itens, totais, impostos e vínculo com recebimento.
- Não transmitir NF-e/NFC-e/NFS-e reais até certificado, credenciais, autorização e homologação oficial estarem configurados.

## Bloqueios técnicos já observados
- PR #48: reconciliar migrations e árvore canônica antes de qualquer alteração no banco.
- Revisar SECURITY DEFINER receive_stock_batch e provar validação de papel/empresa.
- payment_webhook_events tem RLS sem policies: confirmar grants restritos a server-side.
- Auth: proteção contra senhas vazadas desativada.
- Performance Advisor: 10 FKs sem índice e policy SELECT permissiva duplicada em financial_entries; medir antes de alterar.
- README precisa refletir offline real apenas após homologação funcional.

## Critério de liberação
Backup restaurado em ambiente isolado; isolamento multiempresa e permissões aprovados; fluxo venda→estoque→caixa→financeiro→DRE sem duplicidade; offline homologado em Android; recebimento XML conferido; bloqueios de segurança revisados; evidências anexadas.
