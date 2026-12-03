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
      '<summary><strong>Começar sem equipe — guia rápido</strong><span class="muted"> Para MEI e quem trabalha sozinho</span></summary>' +
      '<div class="gei-solo-guide-body">' +
        '<p>Você pode começar usando apenas seu acesso de proprietário. Não precisa cadastrar funcionários nem clientes para fazer uma venda de balcão.</p>' +
        '<ol>' +
          '<li>Cadastre seus produtos ou serviços e seus preços no catálogo.</li>' +
          (hasPdv ? '<li>Cadastre uma conta de caixa e abra o turno antes de receber vendas pelo PDV.</li>' : '<li>Use o fluxo de vendas disponível para sua empresa. O Frente de Caixa ainda não está habilitado neste perfil.</li>') +
          '<li>Na venda, mantenha “Consumidor não identificado” quando não precisar identificar o cliente.</li>' +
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
