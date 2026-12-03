/* G.E.I360 | Início rápido para microempresas e operação individual
 * Ajuda quem trabalha sozinho a começar sem exigir equipe ou cadastro de clientes.
 * Não altera permissões, dados, caixa, estoque ou regras de venda.
 */
(function(){
  'use strict';
  if (typeof setPage !== 'function') return;

  function addSoloStartGuide(page){
    if (page !== 'sales') return;
    const view = document.getElementById('view');
    if (!view || document.getElementById('geiSoloStartGuide')) return;

    let canManage = false;
    try {
      canManage = ['owner','admin','manager'].includes(companyRole);
    } catch (_) {}
    if (!canManage) return;

    let hasPdv = false;
    try {
      hasPdv = typeof geiModuleEnabled === 'function' && geiModuleEnabled('pdv');
    } catch (_) {}

    const guide = document.createElement('details');
    guide.id = 'geiSoloStartGuide';
    guide.className = 'card gei-solo-start-guide';
    guide.innerHTML =
      '<summary><strong>Começar a operar — guia rápido</strong><span class="muted"> Para MEI e equipes pequenas, em qualquer ramo</span></summary>' +
      '<div class="gei-solo-guide-body">' +
        '<p>O G.E.I360 atende alimentação, mercados, varejo, serviços, distribuidoras, e-commerce, construção e outros ramos. Cada empresa ativa somente os módulos que utiliza. Você pode começar com seu acesso de proprietário, sem precisar cadastrar funcionários nem clientes para uma venda comum.</p>' +
        '<ol>' +
          '<li>Cadastre os produtos, itens ou serviços que sua empresa comercializa e seus preços.</li>' +
          (hasPdv ? '<li>Cadastre uma conta de caixa e abra o turno antes de receber vendas pelo PDV.</li>' : '<li>Use o fluxo de vendas disponível para sua empresa. O Frente de Caixa ainda não está habilitado neste perfil.</li>') +
          '<li>Na venda comum, use “Consumidor não identificado” quando não precisar identificar o cliente. Para pedidos, preparo, ordens de serviço, expedição ou obras, utilize a Operação do ramo quando estiver habilitada.</li>' +
        '</ol>' +
        '<div class="toolbar gei-solo-guide-actions">' +
          '<button type="button" class="alt" data-gei-solo-products>Abrir catálogo</button>' +
          (hasPdv ? '<button type="button" data-gei-solo-cash>Abrir e configurar caixa</button>' : '') +
        '</div>' +
        '<small class="muted">Os controles de estoque, autorização e fechamento do caixa continuam valendo. Este guia não cria dados automaticamente.</small>' +
      '</div>';

    view.insertBefore(guide, view.firstChild);
    guide.querySelector('[data-gei-solo-products]')?.addEventListener('click', () => setPage('products'));
    guide.querySelector('[data-gei-solo-cash]')?.addEventListener('click', () => setPage('cash'));
  }

  const geiSetPageBeforeSoloGuide = setPage;
  setPage = async function(page, ...args){
    const result = await geiSetPageBeforeSoloGuide(page, ...args);
    addSoloStartGuide(page);
    return result;
  };
})();
