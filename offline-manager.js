/* G.E.I360 — central offline seguro (consulta de rascunhos locais, sem gravar no servidor).
   Nenhuma venda, baixa de estoque ou lançamento financeiro é confirmado sem o Supabase. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const read=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback}catch(_){return fallback}};
 const count=value=>value&&typeof value==='object'?Object.keys(value).length:0;
 function escapeText(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
 function render(){
  const host=$('offlineWorkspace');if(!host)return;
  const company=read('gei360:last-company-context',null);
  if(!company?.id){host.innerHTML='<h2>Recursos locais</h2><p>Este aparelho ainda não tem uma empresa selecionada e sincronizada para consulta offline. Conecte-se e abra a empresa para preparar os rascunhos locais.</p>';return}
  const suffix=':'+company.id,productsRaw=read('gei360:inventory-products'+suffix,[]),inventory=read('gei360:inventory-count'+suffix,{counts:{}}),ordersRaw=read('gei360:supplier-orders'+suffix,[]),products=Array.isArray(productsRaw)?productsRaw:[],orders=Array.isArray(ordersRaw)?ordersRaw:[];
  const counted=count(inventory.counts||{}),pending=orders.filter(o=>!['Recebido','Cancelado'].includes(o.status)).length;
  host.innerHTML='<h2>Recursos locais deste aparelho</h2><p><b>'+escapeText(company.name||'Empresa')+'</b> · dados locais separados por empresa</p><div class="offline-metrics"><div class="offline-metric"><b>'+products.length+'</b><small>Produtos em cache local</small></div><div class="offline-metric"><b>'+counted+'</b><small>Itens contados</small></div><div class="offline-metric"><b>'+pending+'</b><small>Pedidos locais em aberto</small></div></div><div class="offline-actions-local"><button type="button" id="offlineExportLocal">Exportar rascunhos</button><button type="button" class="alt" id="offlineCheckCache">Verificar arquivos do app</button></div><p id="offlineLocalStatus" role="status">Contagens e pedidos locais são rascunhos deste aparelho. Não alteram o estoque, o caixa ou o financeiro oficial.</p><p class="offline-warning">Vendas, recebimentos, caixa, financeiro e alterações oficiais continuam bloqueados sem conexão. Não considere uma operação concluída até ela ser confirmada pelo servidor.</p>';
  $('offlineExportLocal').onclick=()=>exportLocal(company,products,inventory,orders);
  $('offlineCheckCache').onclick=checkCache;
 }
 function exportLocal(company,products,inventory,orders){
  const payload={app:'G.E.I360',type:'rascunhos-locais',exported_at:new Date().toISOString(),company:{id:company.id,name:company.name},notice:'Arquivo de rascunhos locais. Não representa backup completo do banco nem confirma operações.',inventory_products:products,inventory_count:inventory,supplier_orders:orders};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='gei360-rascunhos-locais-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  const status=$('offlineLocalStatus');if(status)status.textContent='Arquivo de rascunhos locais exportado. Guarde-o em local seguro; ele pode conter dados comerciais.';
 }
 async function checkCache(){
  const status=$('offlineLocalStatus');if(!('caches' in window)){status.textContent='Este navegador não oferece Cache Storage.';return}
  try{const keys=await caches.keys(),shell=keys.filter(k=>k.startsWith('gei360-shell-'));let found=0;
   for(const key of shell){const cache=await caches.open(key);for(const path of ['./index.html','./manifest.webmanifest','./offline-manager.js?v=20261220-01','./modules.js?v=20261212-cash-clarity-03'])if(await cache.match(path))found++}
   status.textContent='Cache local verificado: '+shell.length+' versão(ões) e '+found+' arquivos essenciais encontrados. Isso não testa módulos nem sincronização.';
  }catch(e){status.textContent='Não foi possível verificar o cache: '+e.message}
 }
 window.GEI360Offline={render,checkCache};
 if(!navigator.onLine||!$('offlineMode')?.classList.contains('hidden'))render();
})();
