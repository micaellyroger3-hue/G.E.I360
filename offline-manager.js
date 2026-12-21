/* G.E.I360 — operação offline assistida.
   Vendas são apenas enfileiradas localmente; a confirmação ocorre no RPC transacional,
   com checkout_key idempotente, após reconexão e revalidação de preço/caixa.
   Nenhuma tela offline declara uma venda como confirmada. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const read=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback}catch(_){return fallback}};
 const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
 const escapeText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const companyContext=()=>{const value=read('gei360:last-company-context',null);return value?{...value,user_id:value.user_id||session?.user?.id||null}:null};
 const queueKey=company=>'gei360:offline-sales:'+(company.user_id||'unknown')+':'+company.id;
 const snapshotKey=company=>'gei360:offline-pdv:'+(company.user_id||'unknown')+':'+company.id;
 const ordersKey=id=>'gei360:supplier-orders:'+id;
 const inventoryKey=id=>'gei360:inventory-count:'+id;
 const productsKey=id=>'gei360:inventory-products:'+id;
 const money=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const uuid=()=>{if(!crypto?.randomUUID)throw Error('Este navegador não oferece identificador seguro para a venda offline.');return crypto.randomUUID()};
 const readQueue=company=>{const q=read(queueKey(company),[]);return Array.isArray(q)?q:[]};
 function saveQueue(company,rows){write(queueKey(company),rows)}
 const byId=(rows,id)=>rows.find(x=>x.id===id);
 function render(){
  const host=$('offlineWorkspace');if(!host)return;
  const company=companyContext();
  if(!company?.id){host.innerHTML='<h2>Recursos locais</h2><p>Este aparelho ainda não tem uma empresa selecionada. Conecte-se e abra a empresa para preparar os recursos offline.</p>';return}
  const suffix=':'+company.id,productsRaw=read(productsKey(company.id),[]),inventory=read(inventoryKey(company.id),{counts:{}}),ordersRaw=read(ordersKey(company.id),[]),products=Array.isArray(productsRaw)?productsRaw:[],orders=Array.isArray(ordersRaw)?ordersRaw:[],queue=readQueue(company),snap=read(snapshotKey(company),null);
  const counted=Object.keys(inventory?.counts||{}).length,pendingOrders=orders.filter(o=>!['Recebido','Cancelado'].includes(o.status)).length,pendingSales=queue.filter(o=>o.status==='pending').length,syncedSales=queue.filter(o=>o.status==='synced').length,blockedSales=queue.filter(o=>o.status==='needs_review').length;
  host.innerHTML='<h2>Recursos locais deste aparelho</h2><p><b>'+escapeText(company.name||'Empresa')+'</b> · dados separados por empresa</p><div class="offline-metrics"><div class="offline-metric"><b>'+products.length+'</b><small>Produtos guardados</small></div><div class="offline-metric"><b>'+counted+'</b><small>Itens contados</small></div><div class="offline-metric"><b>'+pendingOrders+'</b><small>Pedidos locais em aberto</small></div></div>'+
   '<div class="offline-actions-local"><button type="button" id="offlineExportLocal">Exportar rascunhos</button><button type="button" class="alt" id="offlineCheckCache">Verificar arquivos do app</button></div>'+
   '<p id="offlineLocalStatus" role="status">Rascunhos de inventário e pedidos ficam neste aparelho. Não alteram o estoque, o caixa ou o financeiro oficial.</p>'+
   '<p class="offline-warning">Vendas offline ficam pendentes até o servidor confirmar. O estoque e o caixa são revalidados ao sincronizar; preço alterado, caixa fechado ou estoque insuficiente bloqueiam a confirmação para revisão.</p>'+
   '<div id="offlinePdvHost"></div>'+
   '<p class="offline-queue-summary">Fila de vendas: '+pendingSales+' pendente(s) · '+syncedSales+' sincronizada(s) · '+blockedSales+' para revisão.</p>';
  $('offlineExportLocal').onclick=()=>exportLocal(company,products,inventory,orders,queue);
  $('offlineCheckCache').onclick=checkCache;
  renderOfflinePdv(company,snap,queue);
 }
 function renderOfflinePdv(company,snapshot,queue){
  const host=$('offlinePdvHost');if(!host)return;
  if(!snapshot?.pdv_enabled||!Array.isArray(snapshot.products)||!snapshot.products.length){host.innerHTML='<section class="offline-pdv"><h2>Venda offline</h2><p>O PDV ainda não tem catálogo local preparado para esta empresa. Conecte-se, abra Vendas uma vez e aguarde o carregamento completo para preparar os dados necessários.</p></section>';return}
  const products=snapshot.products.filter(p=>p.active!==false),accounts=Array.isArray(snapshot.cash_accounts)?snapshot.cash_accounts:[],sessions=Array.isArray(snapshot.cash_sessions)?snapshot.cash_sessions:[],bundleItems=Array.isArray(snapshot.bundle_items)?snapshot.bundle_items:[],cart=[];
  const cashOptions=sessions.map(s=>{const a=byId(accounts,s.account_id);return a?'<option value="'+escapeText(s.id)+'" data-account="'+escapeText(a.id)+'">'+escapeText(a.name)+'</option>':''}).join('');
  host.innerHTML='<section class="offline-pdv"><h2>Venda offline — fila local</h2><p>Use somente se o catálogo e o caixa foram preparados anteriormente com internet. Catálogo salvo em '+escapeText(snapshot.saved_at?new Date(snapshot.saved_at).toLocaleString('pt-BR'):'data não informada')+'. A venda será enviada quando a conexão voltar; até lá, não é venda confirmada.</p>'+
   '<div class="offline-pdv-grid"><label>Produto<select id="offlineProduct"><option value="">Selecione produto</option>'+products.map(p=>'<option value="'+escapeText(p.id)+'">'+escapeText(p.name)+' · '+money(p.sale_price)+' · saldo cache '+Number(p.stock_quantity||0)+'</option>').join('')+'</select></label>'+
   '<label>Quantidade<input id="offlineQty" type="number" min="0.001" step="0.001" value="1" inputmode="decimal"></label></div>'+
   '<button type="button" id="offlineAddItem">Adicionar ao carrinho</button><div id="offlineCart" class="offline-cart">Carrinho vazio.</div>'+
   
   '<div class="offline-pdv-grid"><label>Pagamento<select id="offlinePayment"><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit">Cartão de débito</option><option value="credit">Cartão de crédito</option><option value="transfer">Transferência</option><option value="other">Outro</option></select></label>'+
   '<label id="offlineCashSessionWrap">Caixa aberto<select id="offlineCashSession"><option value="">Selecione um caixa aberto</option>'+cashOptions+'</select></label>'+
   '<label>Valor recebido em dinheiro<input id="offlineCashReceived" type="number" min="0" step="0.01" value="0" inputmode="decimal"></label>'+
   '<label>Desconto (R$)<input id="offlineDiscount" type="number" min="0" step="0.01" value="0" inputmode="decimal"></label>'+
   '<label>Observações<input id="offlineNotes" maxlength="500" placeholder="Observação da venda"></label></div>'+
   '<p id="offlinePdvStatus" role="status">Os preços e saldos exibidos são a última cópia local. O servidor valida tudo novamente.</p>'+
   '<button type="button" id="offlineQueueSale" disabled>Guardar venda para sincronizar</button>'+
   '<div id="offlineQueueList"></div></section>';
  const $p=id=>$(id),renderCart=()=>{const total=cart.reduce((n,x)=>n+x.quantity*x.sale_price,0),discount=Number($p('offlineDiscount').value||0);$p('offlineCart').innerHTML=cart.length?'<ul>'+cart.map((x,i)=>'<li>'+escapeText(x.name)+' × '+x.quantity+' — '+money(x.quantity*x.sale_price)+' <button type="button" data-offline-remove="'+i+'">Remover</button></li>').join('')+'</ul><b>Subtotal estimado: '+money(total)+' · Total estimado: '+money(total-discount)+'</b>':'Carrinho vazio.';$p('offlineQueueSale').disabled=!cart.length||discount<0||discount>=total;host.querySelectorAll('[data-offline-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.offlineRemove),1);renderCart()})};
  const drawQueue=()=>{$p('offlineQueueList').innerHTML='<h3>Vendas neste aparelho</h3>'+(queue.length?'<ul>'+queue.slice().reverse().map(o=>'<li><b>'+escapeText(o.local_number)+'</b> · '+escapeText(({pending:'Aguardando internet',synced:'Confirmada pelo servidor',needs_review:'Precisa de revisão'})[o.status]||o.status)+(o.status==='needs_review'&&o.error?'<small>'+escapeText(o.error)+'</small>':'')+'</li>').join('')+'</ul>':'<p>Nenhuma venda offline salva.</p>')};
  $p('offlineAddItem').onclick=()=>{const id=$p('offlineProduct').value,product=byId(products,id),qty=Number($p('offlineQty').value);if(!product||!Number.isFinite(qty)||qty<=0){$p('offlinePdvStatus').textContent='Selecione um produto e uma quantidade válida.';return}const existing=cart.find(x=>x.product_id===id),reserved=queue.filter(o=>new Date(o.created_at).getTime()>new Date(snapshot.saved_at||0).getTime()&&['pending','synced','needs_review'].includes(o.status)).reduce((n,o)=>n+o.items.filter(i=>i.product_id===id).reduce((a,i)=>a+Number(i.quantity),0),0);if(!product.is_bundle&&qty+(existing?.quantity||0)+reserved>Number(product.stock_quantity||0)){$p('offlinePdvStatus').textContent='A quantidade supera o saldo guardado no aparelho. Confira o estoque quando a internet voltar.';return}if(existing)existing.quantity+=qty;else cart.push({product_id:id,name:product.name,quantity:qty,sale_price:Number(product.sale_price||0)});renderCart()};
  $p('offlineDiscount').oninput=renderCart;
  $p('offlinePayment').onchange=()=>{$p('offlineCashSessionWrap').style.display=$p('offlinePayment').value==='credit'?'none':''};
  $p('offlineQueueSale').onclick=()=>{
   try{
    const subtotal=cart.reduce((n,x)=>n+x.quantity*x.sale_price,0),discount=Number($p('offlineDiscount').value||0),total=subtotal-discount,method=$p('offlinePayment').value;
    if(!Number.isFinite(discount)||discount<0||discount>=subtotal||total<=0)throw Error('Confira o desconto e o total da venda.');
    if(method==='cash'&&Number($p('offlineCashReceived').value||0)<total)throw Error('O valor recebido precisa cobrir o total.');
    let cashSession=null,cashAccount=null;
    if(method!=='credit'){const sessionId=$p('offlineCashSession').value;cashSession=byId(sessions,sessionId);cashAccount=cashSession&&byId(accounts,cashSession.account_id);if(!cashSession||!cashAccount)throw Error('Não há caixa aberto guardado no aparelho. Para Pix, dinheiro, débito ou transferência, abra o caixa com internet antes de ficar offline.')}
    const row={local_number:String(queue.length+1).padStart(4,'0'),checkout_key:uuid(),company_id:company.id,customer_id:null,items:cart.map(x=>({product_id:x.product_id,quantity:x.quantity,expected_price:x.sale_price})),discount,notes:$p('offlineNotes').value||'Venda iniciada offline; sincronizar após reconexão.',payment_method:method,cash_account_id:cashAccount?.id||null,cash_session_id:cashSession?.id||null,cash_received:Number($p('offlineCashReceived').value||0),created_at:new Date().toISOString(),status:'pending'};
    queue.push(row);saveQueue(company,queue);cart.length=0;$p('offlineDiscount').value='0';$p('offlineNotes').value='';renderCart();drawQueue();$p('offlinePdvStatus').textContent='Venda '+row.local_number+' guardada neste aparelho e aguardando confirmação do servidor. Não entregue como venda confirmada antes da sincronização.';
    const summary=$('offlineWorkspace')?.querySelector('.offline-queue-summary');if(summary)summary.textContent='Fila de vendas: '+queue.filter(o=>o.status==='pending').length+' pendente(s) · '+queue.filter(o=>o.status==='synced').length+' sincronizada(s) · '+queue.filter(o=>o.status==='needs_review').length+' para revisão.';
   }catch(e){$p('offlinePdvStatus').textContent=e.message}
  };
  renderCart();drawQueue();
 }
 let syncPromise=null;
 async function runSyncQueuedSales(){
  if(!navigator.onLine||typeof window.api!=='function')return;
  const company=companyContext();if(!company?.id)return;
  const snap=read(snapshotKey(company),null);if(!snap?.pdv_enabled)return;
  const queue=readQueue(company);let synced=0,reviewed=0;
  for(const sale of queue.filter(x=>x.status==='pending')){
   try{
    if(sale.company_id!==company.id)throw Error('Empresa da venda não corresponde à empresa selecionada.');
    const ids=[...new Set(sale.items.map(x=>x.product_id))],filter='('+ids.join(',')+')';
    const currentProducts=await window.api('/rest/v1/products?select=id,sale_price,active&company_id=eq.'+encodeURIComponent(company.id)+'&id=in.'+encodeURIComponent(filter));
    if(!Array.isArray(currentProducts)||currentProducts.length!==ids.length)throw Error('Um ou mais produtos não existem mais nesta empresa.');
    for(const item of sale.items){const p=byId(currentProducts,item.product_id);if(!p||p.active!==true)throw Error('Produto inativo ou indisponível. Revise a venda.');if(Number(p.sale_price)!==Number(item.expected_price))throw Error('O preço de '+(snap.products.find(x=>x.id===item.product_id)?.name||'um produto')+' mudou desde o último carregamento. Revise antes de confirmar.')}
    if(sale.payment_method!=='credit'){
     const [sessions,accounts]=await Promise.all([
      window.api('/rest/v1/cash_sessions?select=id,account_id,status&company_id=eq.'+encodeURIComponent(company.id)+'&id=eq.'+encodeURIComponent(sale.cash_session_id)+'&status=eq.open&limit=1'),
      window.api('/rest/v1/cash_accounts?select=id,is_active&company_id=eq.'+encodeURIComponent(company.id)+'&id=eq.'+encodeURIComponent(sale.cash_account_id)+'&is_active=eq.true&limit=1')
     ]);
     if(!Array.isArray(sessions)||!sessions.length||!Array.isArray(accounts)||!accounts.length||sessions[0].account_id!==sale.cash_account_id)throw Error('O caixa usado na venda offline não está mais aberto. Revise a venda.');
    }
    const result=await window.api('/rest/v1/rpc/create_sale_cart_checkout',{method:'POST',body:{p_company_id:sale.company_id,p_customer_id:sale.customer_id,p_items:sale.items.map(x=>({product_id:x.product_id,quantity:x.quantity})),p_discount:sale.discount,p_notes:sale.notes,p_checkout_key:sale.checkout_key,p_payment_method:sale.payment_method,p_cash_account_id:sale.cash_account_id,p_cash_session_id:sale.cash_session_id,p_cash_received:sale.cash_received}});
    sale.status='synced';sale.synced_at=new Date().toISOString();sale.server_result=result;sale.error=null;synced++;saveQueue(company,queue);
   }catch(error){
    const network=/failed to fetch|networkerror|load failed|timeout|fetch failed|HTTP 5\d\d|duplicate key|unique constraint|temporarily unavailable|gateway/i.test(error?.message||'')||!navigator.onLine;
    if(network)break;
    sale.status='needs_review';sale.error=String(error?.message||error);reviewed++;saveQueue(company,queue);
   }
  }
  if(synced&&typeof window.erpRenderSales==='function'){try{await window.erpRenderSales()}catch(_){}}
  if((synced||reviewed)&&typeof window.message==='function'&&$('view'))window.message($('view'),synced+' venda(s) confirmada(s) pelo servidor.'+(reviewed?' '+reviewed+' venda(s) precisam de revisão.':''),reviewed?'notice':'ok');
  return {synced,reviewed};
 }
 function exportLocal(company,products,inventory,orders,queue){
  const payload={app:'G.E.I360',type:'rascunhos-locais',exported_at:new Date().toISOString(),company:{id:company.id,name:company.name},notice:'Arquivo de rascunhos locais. Não representa backup completo do banco.',inventory_products:products,inventory_count:inventory,supplier_orders:orders,offline_sales:queue};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gei360-rascunhos-locais-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  const status=$('offlineLocalStatus');if(status)status.textContent='Arquivo de rascunhos locais exportado. Guarde-o em local seguro; pode conter dados comerciais.';
 }
 async function checkCache(){
  const status=$('offlineLocalStatus');if(!status)return;if(!('caches' in window)){status.textContent='Este navegador não oferece Cache Storage.';return}
  try{const keys=await caches.keys(),shell=keys.filter(k=>k.startsWith('gei360-shell-'));let found=0;for(const key of shell){const cache=await caches.open(key);for(const path of ['./index.html','./manifest.webmanifest','./offline-manager.js?v=20261220-01','./modules.js?v=20261212-cash-clarity-03'])if(await cache.match(path))found++}status.textContent='Cache local: '+shell.length+' versão(ões), '+found+' arquivos essenciais encontrados. Isso não comprova o funcionamento de cada módulo.';
  }catch(e){status.textContent='Não foi possível verificar o cache: '+e.message}
 }
 function syncQueuedSales(){if(syncPromise)return syncPromise;syncPromise=runSyncQueuedSales().finally(()=>{syncPromise=null});return syncPromise;}
 window.GEI360Offline={render,checkCache,syncQueuedSales};
 if(!navigator.onLine&&!$('app')?.classList.contains('hidden'))render();
 if(navigator.onLine&&!$('app')?.classList.contains('hidden'))syncQueuedSales();
})();
