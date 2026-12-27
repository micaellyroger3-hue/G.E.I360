# G.E.I360 — Escopo consolidado e plano de entrega

**Produto:** G.E.I360 — Gestão Empresarial Inteligente 360°  
**Natureza:** SaaS ERP independente, modular, multiempresa e multissetorial.  
**Empresa-piloto:** RM Mercado (somente referência de homologação; não é o produto).  
**Regra central:** cada empresa mantém usuários, cadastros, documentos, estoque, vendas, caixa, financeiro e configurações isolados por `company_id`. Nenhum dado de uma empresa pode aparecer em outra.

Este documento consolida as decisões e ideias de produto. Ele não declara que todos os itens estejam implementados ou homologados.

## 1. Princípios do produto

- Atender MEI, pequeno empresário que trabalha sozinho e empresas com equipe.
- Funcionar em celular, tablet e computador, com experiência simples e responsiva.
- Ser multissetorial: mercados, supermercados, mercearias, hortifruti, restaurantes, lanchonetes, pizzarias, padarias, varejo, serviços, distribuidoras, e-commerce, construção e outros ramos.
- Cada empresa ativa somente os módulos que utiliza.
- Sugestões por ramo podem criar categorias iniciais editáveis, mas nunca criar produtos, preços, compras ou saldo de estoque automaticamente.
- Automatizar integrações internas quando a origem do dado for confiável; pedir confirmação humana quando houver incerteza ou ação externa.
- Não confundir configuração, rascunho local, homologação e integração efetivamente ativa.
- Não anunciar como concluído o que ainda não foi testado no ambiente real.

## 2. Operação principal e módulos

- Visão geral e indicadores.
- Minha empresa, perfil do ramo, usuários e permissões.
- RH, equipe, jornada, ponto e apuração gerencial.
- Estoque, produtos, categorias, movimentações, lotes, validade, inventário e perdas.
- Fornecedores, histórico de preços, pedidos, compras e recebimento.
- Clientes.
- Vendas e PDV.
- Caixa, contas e movimentações.
- Financeiro, contas a pagar/receber, DRE, rentabilidade, centros de custo e relatórios.
- Documentos, comprovantes e gestão fiscal.
- Operação específica por ramo, sem misturar registros operacionais com lançamentos oficiais sem integração testada.

## 3. Estoque e catálogo

### Experiência desejada para mercado/mercearia
- Tela inicial visual com cartões de categorias grandes: Bebidas, Mercearia, Padaria, Hortifruti, Higiene e limpeza, Congelados/Frios e Adicionar categoria.
- A categoria escolhida abre o cadastro de produto já vinculado a ela.
- Categorias sugeridas devem ser editáveis e não criar produtos ou estoque.
- Cadastro com nome, SKU/código interno, código de barras, unidade, custo, preço de venda, estoque mínimo, ativo, foto e opção de combo.
- Leitura pela câmera, leitor USB/Bluetooth e digitação manual.
- Atacado por quantidade mínima e preço unitário; combos com composição, sem combo dentro de combo.
- Histórico de movimentações, inventário, divergências, lotes e validade.

### Compras e recebimento
- Fluxo: pedido ao fornecedor → conferência do recebido → confirmação → estoque e custo médio → obrigação financeira.
- Comparação de preços e histórico por fornecedor.
- Sugestão de divisão de pedidos por fornecedor, sempre revisável.
- Registrar falta, substituição, divergência, recusa e negociação.
- Preservar histórico de versões e evitar duplicar recebimentos.
- Conferência auxiliar local não pode ser apresentada como entrada oficial de estoque.

## 4. Vendas, PDV e caixa

- Busca e catálogo visual por toque, carrinho, quantidade, desconto e validação de disponibilidade.
- Leitura de código por câmera e scanner físico; retorno sonoro/visual e vibração quando suportados.
- Pagamentos: dinheiro, Pix, débito, crédito e outros meios configurados.
- Fechamento transacional e idempotente; uma tentativa repetida não pode criar duas vendas.
- Venda confirmada deve atualizar estoque, caixa e financeiro uma única vez.
- Crédito deve permanecer a receber até liquidação real.
- Comprovante compartilhável por WhatsApp; não chamar recibo gerencial de documento fiscal.
- Proprietário pode operar sozinho, sem cadastro fictício de funcionário.
- Futuro: integração com maquininha/TEF, somente com provedor homologado.

## 5. PWA e operação offline

- Instalação PWA e shell essencial disponível sem internet.
- Consultas offline somente de dados previamente carregados, com prazo de validade e separação por usuário/empresa.
- Fila local de vendas identificada como pendente, nunca como confirmada antes da validação do servidor.
- Na reconexão, revalidar empresa, usuário, permissões, produto, preço, estoque, caixa e pagamento.
- Chave idempotente para impedir duplicidade; conflitos devem ir para revisão.
- Exportação/recuperação de rascunhos locais.
- Não declarar RH, financeiro, bancos ou documentos como disponíveis offline se não estiverem explicitamente implementados.
- Homologar modo avião, queda/reconexão, atualização do service worker e armazenamento no Android real e desktop.

## 6. Leitor inteligente de contas e despesas

Fluxo pretendido:
1. Fotografar a conta, ler código de barras/QR, anexar PDF ou digitar a linha/código.
2. Extrair, quando tecnicamente possível, fornecedor, valor, vencimento, emissão, referência/competência, código e identificadores.
3. Mostrar os dados reconhecidos para revisão; nunca lançar automaticamente uma leitura incerta.
4. Detectar possível duplicidade por fornecedor, código/linha, valor, vencimento e referência.
5. Permitir anexar o documento original em armazenamento privado da empresa.
6. Criar a conta a pagar no Financeiro, com categoria DRE e centro de custo.
7. Separar vencimento, data preferida de pagamento, competência e data real de pagamento.
8. Permitir lembretes configuráveis e recorrência mensal, com confirmação do dia preferido.
9. Recorrência deve gerar títulos futuros sem duplicar a obrigação original.
10. Marcar como pago somente após confirmação manual explícita ou conciliação bancária confiável.

Primeira fase pode oferecer captura/anexo e revisão manual; OCR, leitura avançada de QR/código e integrações com concessionárias dependem de compatibilidade e testes. A leitura não efetua pagamento.

## 7. Notas fiscais e gestão fiscal

Distinguir três processos:
- **Entrada de documento fiscal:** importar XML de NF-e de fornecedor (preferencialmente) ou usar PDF/foto como apoio; reconhecer fornecedor, itens, quantidades, unidades, valores, impostos e totais para conferência de compra.
- **Recebimento de mercadoria:** comparar XML/pedido/quantidade física; somente após confirmação lançar estoque, custo médio e obrigação financeira, sem duplicar.
- **Emissão fiscal:** preparar emissão/gestão de NF-e, NFC-e e/ou NFS-e conforme atividade, regime, inscrição e jurisdição. Exige estudo e homologação com SEFAZ ou prefeitura, certificado digital e credenciais apropriadas; não existe autorização genérica que habilite tudo.

Nunca armazenar certificado privado, senha fiscal ou segredo de API no frontend ou repositório. Preferir integração server-side segura. Manter trilha de auditoria, ambiente de homologação, numeração, contingência, cancelamento e tratamento de rejeições conforme a legislação aplicável. A plataforma não substitui validação contábil/fiscal.

## 8. Financeiro, DRE e automações

- Vendas geram receita/recebíveis; pagamentos confirmados alimentam caixa e razão bancário.
- Compras recebidas atualizam estoque/custo médio e criam obrigação; compra de estoque não deve ser lançada integralmente como despesa operacional da DRE.
- CMV reconhecido quando o item é vendido, usando custo histórico disponível.
- Descontos, devoluções, estornos, taxas, impostos e perdas devem ter classificação própria.
- Transferências entre contas próprias não são receita nem despesa.
- Despesas externas (aluguel, energia, internet, tributos) entram por captura de documento, lançamento manual, importação bancária ou integração oficial.
- DRE por competência, com receita bruta, deduções, receita líquida, CMV/custos variáveis, lucro bruto, despesas operacionais, resultado operacional, financeiro, tributos e resultado gerencial.
- Classificação gerencial de receitas/despesas, centros de custo, alocação, comparativos e indicadores de rentabilidade.
- Distinguir fluxo de caixa, DRE gerencial e apuração contábil/fiscal.
- Impedir lançamentos duplicados entre venda, caixa, compras, financeiro e banco.

## 9. Integração bancária e conciliação

Evolução sugerida:
1. Importação OFX/CSV e conciliação assistida sem custo de agregador.
2. Integração oficial do banco (ex.: Banco Inter PJ) em backend seguro, com OAuth/mTLS, segredos, webhooks, idempotência e homologação.
3. Avaliar Open Finance/agregador somente quando houver necessidade e orçamento.

Saldo interno calculado por lançamentos não é saldo bancário em tempo real. Configuração de conta ou Pix não prova integração ativa. Nunca guardar senha bancária ou chave privada no navegador/repositório.

## 10. Segurança, multiempresa e confiabilidade

- RLS em todas as tabelas expostas; policies verificadas por empresa e papel.
- Validar isolamento entre duas ou mais empresas de teste e perfis owner/admin/manager/employee/viewer.
- Não usar user_metadata como autorização.
- Não expor service_role, segredos, certificados ou tokens privados.
- Uploads privados com paths separados por empresa e políticas de Storage.
- Auditoria para operações sensíveis e documentos.
- Backup lógico, cópia de Storage e configuração Auth/Edge Functions; ensaio de restauração antes de mudanças estruturais.
- Nenhuma migration de produção sem revisão, backup restaurável, reconciliação e teste.
- Evitar SECURITY DEFINER como atalho para erro de permissão.

## 11. Integrações e limites externos

- WhatsApp para compartilhar comprovantes/pedidos, sem presumir API oficial.
- Cemig/concessionárias: integração somente se existir API/forma oficial de acesso; inicialmente captura de conta.
- Banco Inter: configuração existente não equivale a API homologada.
- Maquininha/TEF, marketplaces e emissão fiscal exigem parceiros e homologações específicas.
- RH gerencial não deve ser anunciado como folha oficial, eSocial ou ponto homologado.

## 12. Ordem de execução e critérios de aceite

### Etapa A — proteger a base
- Atualizar inventário de migrations e reconciliar histórico remoto/local.
- Backup verificável de banco, Storage, Auth e Edge Functions; restaurar em projeto separado.
- Auditar policies/RLS e isolamento multiempresa.
- Corrigir documentação para refletir o estado real.

### Etapa B — homologar o que já existe
- Fluxo completo cadastro → pedido → recebimento → estoque → venda → caixa → financeiro → DRE.
- PWA/offline em Android real e desktop, incluindo venda pendente e sincronização idempotente.
- Câmera, scanner físico, som, vibração, anexos e permissões.
- Corrigir somente defeitos reproduzidos; homologações pendentes não são bugs.

### Etapa C — concluir automações financeiras
- Leitor de contas, confirmação, calendário financeiro, lembretes e recorrência.
- Conciliação OFX/CSV e depois integração bancária oficial.
- Revisar competência, CMV, centros de custo, estornos e duplicidade.

### Etapa D — completar fiscal e compras
- Conferência/importação robusta de XML NF-e e documentos auxiliares.
- Recebimento com divergências e vínculo financeiro/estoque.
- Estudo fiscal por tipo de documento, estado/município e regime; integração server-side e homologação antes de produção.

### Etapa E — ampliar por ramo e escalar
- Refinar cadastros e fluxos por segmento.
- Sincronização multiaparelho de inventário/pedidos e portal do fornecedor.
- TEF, marketplaces e outras integrações conforme demanda e orçamento.

**Critério de conclusão:** cada item deve ter implementação identificável, testes automatizados aplicáveis, teste funcional no dispositivo/ambiente pertinente, segurança multiempresa validada e status documentado. Não usar “pronto” apenas porque a tela existe ou o código compila.

## 13. Observações de estado descobertas na conferência de 27/12/2026

- A branch `main` contém PDV com leitura de código por câmera, PWA e um fluxo de vendas offline pendentes com sincronização idempotente. A homologação física no Android continua necessária.
- Há também cache offline de consultas previamente carregadas; isso não significa que todos os módulos funcionem offline.
- O código atual tem módulos de inventário/recebimento e conferência local. Conferência local não deve ser confundida com entrada oficial de estoque.
- O README declara importação de itens de XML de NF-e recebida; a implementação exata e o fluxo ponta a ponta ainda precisam de auditoria de código e homologação.
- O banco remoto contém campos em `financial_entries` para anexo/código do documento e recorrência (`document_path`, `document_code`, `recurrence_rule`, `recurrence_day`, `reminder_days`, `recurrence_group_id`). A versão de migration remota correspondente não foi localizada no caminho esperado do repositório nesta conferência. Isso é divergência de histórico a reconciliar, não motivo para aplicar nova migration às cegas.
- A auditoria técnica existente no repositório é de 15/12/2026 e precisa ser atualizada após reconciliação.
- Nenhuma alteração de schema ou dado de produção foi feita durante a consolidação deste escopo.

---
Este documento é a referência de produto para organizar o desenvolvimento; não é promessa de que todos os módulos e integrações já estejam concluídos.
