# G.E.I360 — auditoria técnica e histórico do produto

**Data da conferência:** 15/12/2026  
**Repositório:** `micaellyroger3-hue/G.E.I360`  
**Branch de produção:** `main`  
**Projeto Supabase:** `mxikqdarqgatqoecfprg` — ativo/saudável  
**Escopo:** estado do código principal, assets PWA, branches/PRs recentes, estado do Supabase e histórico de decisões recuperável.

> Esta auditoria diferencia defeito comprovado, aviso de ferramenta, funcionalidade ainda em desenvolvimento e homologação pendente. “Zero erros” só pode ser afirmado para as verificações executadas; não existe como provar ausência absoluta de defeitos sem testes funcionais completos em dispositivos e fluxos reais.

## 1. A ideia original e a identidade do produto

O projeto nasceu da ideia de construir uma ferramenta que ajudasse o pequeno empresário a administrar o negócio sem depender de vários sistemas separados. O nome definido foi **G.E.I360 — Gestão Empresarial Inteligente 360°**.

A visão evoluiu de um ERP inicial para uma plataforma SaaS:
- multiempresa, com isolamento de dados entre clientes;
- multissetorial, sem ser limitada a supermercado;
- modular, permitindo que cada empresa ative somente o que utiliza;
- responsiva, pensada primeiro para celular e também para tablet/computador;
- capaz de acompanhar desde o MEI que trabalha sozinho até empresas com equipe;
- comercializável para empresas diferentes, cada uma com seus próprios dados, usuários e configurações.

Foi corrigida explicitamente a confusão entre plataforma e piloto: **G.E.I360 é o produto. RM Mercado é apenas uma empresa-piloto que poderá usar o G.E.I360; não é dona do produto nem define o escopo da plataforma.** Não compartilhar usuários, vendas, estoque ou financeiro entre empresas.

## 2. Segmentos e operação por ramo

O catálogo e as decisões do produto abrangem:
- mercados, supermercados, mercearias e hortifrutis;
- lanchonetes, restaurantes, pizzarias e alimentação preparada;
- padarias e confeitarias;
- comércio e lojas;
- serviços;
- distribuidoras;
- e-commerce;
- construção e outros ramos.

A experiência deve adaptar categorias, cadastros, menus e operações ao ramo. Exemplos discutidos: mercado com Frios, Laticínios, Mercearia; alimentação com tamanhos, lanches, combos e bebidas. Os registros de operação por ramo precisam permanecer separados das movimentações oficiais, a menos que uma integração específica esteja implementada e testada.

## 3. Evolução técnica registrada no GitHub

Abaixo estão marcos relevantes recuperados do histórico de PRs. PR mesclada indica que a alteração entrou no código principal, não que todo cenário real foi homologado.

### Base multiempresa, segurança e setores
- PRs #5 a #14: perfis empresariais, categorias, operações por ramo, criação segura de empresa, datas locais, revogação de RPCs legadas, permissões e exportações.
- PRs #31, #32, #34–#41: endurecimento de privilégios, JWT, helpers RLS privados, isolamento de funcionários, controle de módulos e scanner.
- PR #72: responsividade para celular/tablet/computador e catálogo por ramo.
- PR #73 e #74: categorias e preparação inicial por ramo.
- PR #81: arquitetura híbrida de módulos opcionais por empresa.

### RH e jornada
- PR #15: módulo RH, custos por funcionário e integração financeira.
- PR #16 e #17: jornadas, escalas 12x36, ponto e apuração/fechamento.
- PRs #18–#27: índices, descanso semanal, cálculos de horas extras/intervalos, parâmetros tributários e ajustes de navegação.
- Limite permanente: ferramenta gerencial, não folha oficial ou sistema de ponto homologado.

### Estoque, compras e produtos
- PR #53 e #54: avaliação financeira do estoque e custo médio no recebimento.
- PR #82: lotes e validade.
- PR #84: importação de itens de XML de nota recebida para conferência.
- PR #83: preços por quantidade/atacado.
- PR #102 (mesclada em main em 15/12): inventário móvel e pedidos ao fornecedor em modo local, com contagem, divergências, sugestão de reposição, CSV e rascunhos compartilháveis.

### PDV e caixa
- PR #50 e #51: caixa operacional integrado ao financeiro.
- PR #55: PDV visual e comprovante por WhatsApp.
- PR #56–#58: fechamento/conferência por forma de pagamento, sangria/suprimento e troco.
- PR #59–#61: touch, carrinho, testes de regressão e fechamento atômico contra duplicidade.
- PR #65–#70: catálogo visual, PDV premium, modo híbrido e legibilidade mobile.
- PR #71: ação única de finalizar venda.
- PR #89: scanner USB/Bluetooth no caixa e recebimento.
- PR #95: câmera integrada ao PDV e recebimento.
- PR #96: caixa do proprietário sem funcionário, confirmação visual/sonora e vibração da bipagem.
- PR #97: correção de privilégios de `payment_integrations`.
- PR #99–#101: simplificação da abertura de caixa e orientação de fluxo.

### Financeiro e banco
- PR #76: cadastro bancário protegido.
- PR #78: tela de configuração do Pix Inter e seleção de ambiente, ainda pendente de credenciais/homologação real.
- PR #79: razão bancário interno, saldo por lançamentos e transferências.
- PR #80: ao marcar um payment intent como pago, sincroniza o lançamento para o razão bancário com idempotência. Isso não equivale a webhook bancário real.
- PR #97: GRANT mínimo para a tabela de integrações de pagamento, preservando RLS.

## 4. Check-up do código principal (main)

Arquivos conferidos na branch `main`:
- `index.html`
- `modules.js`
- `inventory-purchases.js`
- `sector-workflows.js`
- `hr.js`
- `hr-time.js`
- `hr-time-compliance.js`
- `business-profiles.js`
- `sw.js`
- `pdv-mobile.css`
- `manifest.webmanifest`
- `icon.svg`

Resultados:
- Os arquivos JavaScript listados passaram por compilação de sintaxe com Node/V8 (`new Function`).
- Os três scripts inline não vazios do HTML passaram na mesma verificação.
- Manifest PWA é JSON válido.
- Arquivos referenciados pelo HTML e service worker foram localizados.
- Versões de `modules.js`, `inventory-purchases.js` e `sector-workflows.js` no HTML coincidem com as versões no service worker.
- Service worker usa cache versionado (`gei360-shell-v68`) e apaga caches antigos do mesmo prefixo ao ativar.
- Última execução de validação do commit principal consultado concluiu com sucesso; a validação de aplicação e migrations passou. Há execução de deploy GitHub Pages concluída com sucesso em commit anterior.

**Resultado:** nenhum erro de sintaxe foi encontrado nos arquivos principais examinados. Isso não comprova que todos os botões, consultas REST, policies, fluxos de venda/compra ou comportamentos de câmera funcionem em cada dispositivo.

## 5. Check-up do Supabase (somente leitura)

Consulta ao projeto em 15/12/2026:
- Projeto `mxikqdarqgatqoecfprg`, status `ACTIVE_HEALTHY`, PostgreSQL 17.11.
- 45 tabelas no schema `public`; RLS habilitado em 45/45.
- 60 versões no histórico remoto de migrations.
- Edge Functions ativas: `inter-pix` e `invite-company-member`; ambas com verificação JWT habilitada.

### Avisos do Advisor e interpretação

1. **Leaked Password Protection desativada.** Aviso de configuração do Supabase Auth. Documentação do projeto registra que o recurso não está disponível no plano Free atual. Não é erro de código da aplicação.
2. **`public.receive_stock_batch` sinalizada por SECURITY DEFINER.** A inspeção do corpo mostra `search_path` vazio, exigência de `auth.uid()`, papel owner/admin/manager, módulos Estoque e Produtos habilitados, produto pertencente à empresa e validação de validade/quantidade/custo. `anon` não tem EXECUTE; `authenticated` tem EXECUTE para o fluxo legítimo de recebimento. O aviso do Advisor é relevante para revisão, mas não prova vulnerabilidade nem deve ser “corrigido” revogando a função sem substituição.
3. **`payment_webhook_events` com RLS sem policy.** Grants observados somente para `postgres` e `service_role`; sem policy, acesso por papéis comuns fica negado. É uma tabela server-only, não liberar policy pública.
4. **Policies SELECT sobrepostas em `financial_entries`.** Aviso de otimização. Antes de consolidar, comparar condições das policies e testar acesso de PDV/usuários para não retirar permissões legítimas.
5. **Oito FKs sem índice de cobertura.** Aviso de desempenho. Adicionar índices após plano de consulta e migration segura.
6. **Índices não utilizados.** Advisor lista candidatos; não remover automaticamente, pois o projeto pode ter pouca carga e o histórico de uso é limitado.

Nenhuma alteração de schema foi aplicada nesta auditoria. Não houve `db push`, reset, repair, grant, alteração de RLS ou manipulação de dados de produção.

## 6. Migrations, backup e segurança de implantação

- O banco registra atualmente 60 migrations remotas.
- PR #48 continua aberta/em rascunho. Seu próprio histórico documenta divergências de timestamps/arquivos, SQL remoto sem fonte local e uma validação da branch de reconciliação falhando por validador/branch desatualizados.
- Os documentos de reconciliação e backup que já existem foram escritos em novembro/início de dezembro e precisam ser atualizados com o inventário atual. Não considerar o histórico sincronizado só porque o workflow da main passa.
- Não há prova de backup lógico integral nem de restauração de ensaio em projeto separado.
- Um dump de banco sozinho não copia automaticamente objetos do Storage, configurações Auth, secrets e Edge Functions.
- Portanto, não executar `supabase db push`, `db reset --linked` ou `migration repair` em produção antes de backup/restauração e reconciliação comprovados.

## 7. Branches e PRs que ainda não fazem parte da main

- **PR #103 — Evoluir inventário e fornecedores para operação solo:** aberta, rascunho, 11 commits à frente da main. A branch altera `inventory-purchases.js`, `index.html` e `sw.js`; JavaScript da branch passou por compilação de sintaxe. Inclui histórico de preços e divisão sugerida de compras por fornecedor com rascunhos separados. Persistência é local ao navegador e não sincroniza entre aparelhos. Não foi mesclada nem homologada.
- **PR #93 — Operações por ramo:** aberta/rascunho; validação estática do seletor e fluxos por ramo, ainda precisa revisão e homologação.
- **PR #92 — Simplificação de venda MEI/solo:** aberta/rascunho; melhoria de interface e carrinho no celular, não mesclada.
- **PR #91 — Início rápido MEI/microempresa:** aberta/rascunho; guia para operar sem funcionário, não mesclada.
- **PR #48 — Reconciliação de migrations:** aberta/rascunho; bloqueada por reconciliação e backup.
- **PR #102** foi mesclada; é a base atualmente integrada para inventário móvel e pedidos locais.

As PRs abertas representam trabalho pendente/revisão, não erros automaticamente. Não mesclar apenas para reduzir a lista.

## 8. Classificação final: erro x homologação x pendência

### Erros comprovados nesta rodada
- Nenhum erro de sintaxe nos arquivos principais examinados.
- Nenhuma divergência encontrada entre as versões dos assets do HTML e service worker.
- Nenhuma tabela pública sem RLS no inventário consultado.
- Documentação de status estava desatualizada em relação ao código e ao banco: corrigida nesta branch de auditoria.

### Avisos de segurança/desempenho que permanecem documentados
- Proteção contra senhas vazadas desativada no Auth.
- SECURITY DEFINER do recebimento de lotes sinalizada pelo Advisor, com guardas explícitas e EXECUTE limitado a authenticated.
- Tabela de eventos de webhook sem policy, mas com grants apenas para postgres/service_role.
- Policies sobrepostas e FKs sem índice de cobertura.
- Índices sem uso a avaliar com carga real.

### Homologações pendentes — não são erros
- Câmera, bip sonoro e vibração no Android real.
- Scanner USB/Bluetooth físico.
- Fluxo de caixa do proprietário: abrir, vender, sangria/suprimento, fechar e conferir.
- Compra/recebimento com custo médio, lotes e divergências.
- Inventário móvel e exportação CSV.
- Convites de funcionários.
- Isolamento multiempresa e matriz de papéis em contas reais.
- PWA e atualização de cache em Android/desktop.
- Upload/download e permissões do bucket privado.
- Integração real do Banco Inter, Pix, webhooks e maquininha, quando desenvolvidos.
- Restauração de backup em projeto separado.

### Desenvolvimento pendente
- Pedido editável e versionado ao fornecedor, com portal seguro e conversa/negociação integrada.
- Sincronização dos rascunhos de inventário/pedidos entre usuários e aparelhos.
- Integração real com o Banco Inter e confirmação bancária via webhook.
- Emissão fiscal NF-e/NFC-e, marketplace/iFood, TEF e outras integrações ainda não implementadas.
- Concluir reconciliação das migrations e procedimento de backup/restauração.

## 9. Próxima sequência segura

1. Atualizar a matriz de migrations com as 60 versões remotas e provar a correspondência de cada arquivo SQL.
2. Obter backup lógico e cópias de Storage/Auth/Edge Functions; restaurar em projeto separado.
3. Corrigir e testar avisos de segurança/performance somente em migrations isoladas e com regressão.
4. Fazer testes automatizados de regras multiempresa/roles e testes funcionais no Android/desktop.
5. Revisar PRs #103, #93, #92 e #91 separadamente; mesclar somente as que passarem revisão.
6. Homologar o fluxo principal de uma empresa pequena operando sozinha: cadastro → inventário → pedido → recebimento → estoque → caixa → venda → financeiro → fechamento.

## 10. Instrução de continuidade para a próxima conversa

Começar por este repositório e preservar estas regras:
- G.E.I360 é o produto SaaS independente; RM Mercado é somente um piloto, não o produto.
- Plataforma multiempresa/multissetorial; cada empresa ativa apenas seus módulos e seus dados nunca se misturam.
- Não afirmar que homologação é erro.
- Não dizer “erro zero absoluto”; relatar somente testes realmente executados.
- Não alterar schema/produção nem fazer push/repair/reset de migrations sem backup restaurável e reconciliação.
- Não confundir configuração do Inter/razão interno com integração bancária real.
- Continuar a partir do estado de 15/12/2026 e verificar o HEAD atual antes de editar.
