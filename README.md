# G.E.I360

**Gestão Empresarial Inteligente 360°** — plataforma de gestão empresarial SaaS, multiempresa e multissetorial, com módulos ativados conforme a necessidade de cada empresa.

## Acesso
- Aplicativo: https://micaellyroger3-hue.github.io/G.E.I360/
- Apresentação: https://micaellyroger3-hue.github.io/G.E.I360/apresentacao-mercadinhos.html
- Formato: PWA instalável em Android e desktop.
- Publicação: GitHub Pages.
- Autenticação e operações oficiais no Supabase exigem internet. O PWA mantém recursos locais limitados (rascunhos de inventário/pedidos e fila de vendas); vendas offline ficam pendentes e só são confirmadas após reconexão, revalidação e processamento transacional. Não anunciar operação integral offline.

## Princípio do produto
O G.E.I360 é o produto independente. Cada empresa cliente possui sua própria identidade, usuários, cadastros, estoque, compras, vendas, caixa, financeiro e configurações. O catálogo é multissetorial: mercados e hortifrutis; restaurantes, lanchonetes, pizzarias e padarias; varejo; serviços; distribuidoras; e-commerce; construção e outros. Cada empresa ativa somente os módulos que utiliza.

Uma empresa-piloto pode validar o produto em operação real, mas não define o escopo nem compartilha dados com outras empresas.

## Funcionalidades existentes no código principal
- Autenticação, recuperação de senha, sessão e seleção/cadastro de empresa.
- Perfil empresarial, catálogo de módulos e habilitação por empresa.
- Cadastros de produtos, serviços, categorias, clientes e fornecedores.
- Produtos com SKU, código de barras, preço, custo, foto e categorias por ramo.
- Estoque, movimentações, recebimentos, custo médio, lotes e validade.
- Compras/recebimento com confirmação transacional; importação de itens de XML de NF-e recebida para conferência.
- Vendas e PDV visual/touch, carrinho, formas de pagamento, fechamento único e proteção contra repetição.
- Leitor USB/Bluetooth e leitura contínua pela câmera no PDV e no recebimento, sujeitos à compatibilidade do navegador e homologação física.
- Confirmação visual/sonora e vibração da bipagem; preferências locais no dispositivo.
- Caixa com abertura/fechamento, conferência, sangria/suprimento e opção de o proprietário abrir o próprio caixa sem funcionário cadastrado.
- Financeiro com contas a pagar/receber e integração interna com caixa/vendas.
- Cadastro de contas bancárias, razão bancária interno, saldos calculados por lançamentos e transferências.
- Estrutura de configuração para integração Pix do Inter; não equivale a conexão bancária/API real já homologada.
- Combos com composição e baixa de componentes.
- Faixas de preço por quantidade/atacado.
- Inventário móvel com contagem, divergência, sugestão de reposição e exportação; persistência local no navegador.
- Rascunhos de pedidos a fornecedores e compartilhamento manual por WhatsApp/e-mail; não é portal integrado nem confirmação automática.
- Operações por ramo, documentos, relatórios e exportações.
- RH gerencial: cadastros, remuneração, escalas, ponto e apuração de jornada.

## Limites e distinções importantes
- **Banco Inter:** há cadastro bancário, razão interno e configuração inicial Pix. OAuth/mTLS, credenciais, webhooks e processamento real precisam de implementação/homologação. Saldo interno não consulta o saldo bancário em tempo real.
- **Maquininha/TEF:** não há integração universal homologada com adquirentes nem confirmação automática de cartão.
- **Pix:** registrar um pagamento como pago no sistema pode alimentar o razão interno; isso não prova que o banco confirmou o Pix por webhook.
- **Fiscal:** importar XML de nota recebida é ferramenta de conferência; não emite nem transmite NF-e/NFC-e à SEFAZ.
- **Marketplace:** não há sincronização oficial com iFood ou marketplaces.
- **Fornecedor:** pedidos da fase atual são rascunhos locais e compartilhamento externo; não há portal seguro multiusuário, chat integrado ou negociação sincronizada.
- **Inventário:** contagem local não altera saldo oficial automaticamente; ajustes precisam ser conferidos e lançados pelo fluxo próprio.
- **RH:** cálculos e apuração são gerenciais; não substituem folha oficial, eSocial, FGTS Digital nem REP-P/REP-A/REP-C homologado.
- **Operações por ramo:** registros operacionais específicos não devem ser confundidos com automações de estoque, produção, logística, caixa ou financeiro, salvo integração expressamente implementada e testada.

## Estado técnico verificado em 31/12/2026
- Supabase principal: projeto `mxikqdarqgatqoecfprg`, status `ACTIVE_HEALTHY`, PostgreSQL 17.11.
- Schema `public`: 47 tabelas-base; RLS habilitado em 47/47.
- Histórico remoto do Supabase: 66 migrations; a árvore de migrations da branch `main` ainda precisa de reconciliação integral com o histórico remoto antes de qualquer operação de schema.
- Storage: bucket `company-documents` privado.
- GitHub: commit principal mais recente consultado `b0b2170c65bf81b57d004b07940271f2977cc9a2` (27/12/2026).
- GitHub Actions nesse commit: validação concluída com sucesso e deploy do GitHub Pages concluído com sucesso (run 388; 31/12/2026).
- PWA: manifest e service worker presentes; shell offline com recursos locais limitados e fila de vendas pendentes, sem confirmação de venda até sincronização transacional.
- Advisor de performance: uma sobreposição de policies SELECT em `financial_entries` e avisos de índices sem uso; não remover índices sem observar consultas/carga.
- PR #48 continua aberta, em rascunho e não mergeável; descreve reconciliação de migrations e não deve ser integrada nem usada para `db push`/`migration repair` sem revisão, backup e ensaio de restauração.
- Acesso ao Vercel não foi verificado nesta auditoria; o fluxo de publicação configurado no repositório é GitHub Pages.

## Avisos de segurança e desempenho observados
- Supabase Auth: proteção contra senhas vazadas desativada (configuração/plano; não é bug de JavaScript).
- `public.receive_stock_batch`: SECURITY DEFINER, `search_path` vazio, valida `auth.uid()`, papel owner/admin/manager, empresa, módulos, produto, validade e quantidades; EXECUTE para anon é falso e para authenticated é verdadeiro para o fluxo legítimo de recebimento de lotes. O Advisor sinaliza o padrão; não revogar sem substituir a chamada com segurança.
- `public.payment_webhook_events`: RLS habilitado e sem policies; os grants observados são apenas para postgres e service_role, portanto o acesso via Data API dos papéis comuns fica negado. Manter server-only.
- Advisor também aponta uma sobreposição de policies SELECT em `financial_entries` e oito FKs sem índice de cobertura; são itens de desempenho/revisão, não falhas funcionais comprovadas.
- O Advisor lista índices sem uso; não remover sem observar carga real e validar as consultas.

## Bloqueios antes de clientes pagantes
1. Reconciliar integralmente os arquivos de migration da branch `main` com as 66 versões remotas. PR #48 está em rascunho, não mergeável e documenta uma divergência histórica; não integrar nem executar `db push`, `db reset --linked` ou `migration repair` antes da reconciliação e backup.
2. Produzir backup lógico completo, cópia dos objetos Storage e configuração Auth/Edge Functions, e comprovar restauração em projeto separado. Não há prova de restauração integral concluída.
3. Homologar isolamento multiempresa e matriz owner/admin/manager/employee/viewer com contas reais de teste.
4. Homologar PWA, câmera, som, vibração, scanner físico, caixa solo, vendas, recebimento, upload/download no Android e desktop.
5. Testar convites de funcionários, SMTP, Site URL e Redirect URLs.
6. Homologar fluxo bancário Inter com credenciais apropriadas em ambiente de teste; não inserir senha bancária, certificado ou chave privada no frontend/GitHub.
7. Revisão fiscal/contábil dos recursos e textos comerciais.

## Regras de segurança
- Nunca colocar `service_role`, `sb_secret_`, senhas, certificados digitais ou chaves privadas no frontend ou repositório.
- Não desativar RLS nem aplicar FORCE RLS em lote.
- Não executar migrations de produção sem backup restaurável e revisão do diff.
- Não anunciar integração real quando há apenas configuração ou lançamento interno.

Consulte `docs/TECHNICAL_AUDIT_2026-12-15.md` e a PR #48 para o histórico de reconciliação. Os números acima refletem a verificação de 31/12/2026.
