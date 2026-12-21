/* G.E.I360 | PDV simplificado para quem opera sozinho */
(function(){
  'use strict';
  if (typeof setPage !== 'function') return;
  const originalSetPage = setPage;

  function enhanceSoloSales(){
    const form = document.getElementById('saleForm');
    if (!form || form.dataset.soloEnhanced === '1') return;
    const grid = form.querySelector(':scope > .grid');
    if (!grid) return;
    form.dataset.soloEnhanced = '1';
    form.classList.add('gei-solo-pdv');
    const extras = document.createElement('details');
    extras.className = 'gei-solo-sale-options';
    extras.innerHTML = '<summary>Opções adicionais <span>Cliente, desconto e observações (opcional)</span></summary><div class="gei-solo-sale-options-body"></div>';
    const body = extras.querySelector('.gei-solo-sale-options-body');

    const moveField = (selector) => {
      const control = form.querySelector(selector);
      const field = control?.closest('.field');
      if (field && field.parentElement !== body) body.appendChild(field);
    };
    moveField('[name="customer_id"]');
    moveField('[name="discount"]');
    moveField('[name="notes"]');

    const legacyLabel = [...form.querySelectorAll('label')].find(label => label.textContent.trim() === 'Produto (lista)');
    const legacySelect = form.querySelector('select[name="product_id"]');
    if (legacySelect && form.querySelector('#saleProductGrid')) {
      /* O catálogo por toque adiciona itens diretamente; o seletor legado é apenas alternativa. */
      legacySelect.required = false;
    }
    if (legacyLabel && legacySelect) {
      const fallback = document.createElement('div');
      fallback.className = 'gei-solo-list-fallback';
      fallback.append(legacyLabel, legacySelect);
      body.appendChild(fallback);
    }

    if (body.children.length) grid.insertAdjacentElement('afterend', extras);

    const cart = document.getElementById('saleCart');
    if (cart && !cart.dataset.mobileLabels) {
      cart.dataset.mobileLabels = '1';
      const labelCells = () => {
        const headers = [...cart.querySelectorAll('thead th')].map(th => th.textContent.trim());
        cart.querySelectorAll('tbody tr').forEach(row => {
          [...row.cells].forEach((cell, index) => {
            if (headers[index]) cell.dataset.label = headers[index];
          });
        });
      };
      labelCells();
      const observer = new MutationObserver(() => { if (!cart.isConnected) { observer.disconnect(); return; } labelCells(); });
      window.__geiSoloCartObserver = observer;
      observer.observe(cart, {childList:true,subtree:true});
    }

    const search = form.querySelector('#saleProductSearch');
    if (search) search.setAttribute('aria-label','Buscar produto pelo nome, código de barras ou SKU');
    const add = form.querySelector('#addSaleItem');
    if (add) add.textContent = 'Adicionar item ao carrinho';
    const finish = form.querySelector('#finishSale');
    if (finish) finish.textContent = 'Finalizar venda';
  }

  setPage = async function(page, ...args){
    if (window.__geiSoloCartObserver) { window.__geiSoloCartObserver.disconnect(); window.__geiSoloCartObserver = null; }
    const result = await originalSetPage(page, ...args);
    if (page === 'sales') enhanceSoloSales();
    return result;
  };
})();