/* G.E.I360 — pedidos ao fornecedor e inventário móvel.
   Rascunhos ficam no navegador deste aparelho até existir backend seguro para pedidos.
   Não representa integração automática com WhatsApp nem portal autenticado do fornecedor. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const key=(kind)=>'gei360:'+kind+':'+String(companyId||'');
 const read=(kind)=>{try{return JSON.parse(localStorage.getItem(key(kind))||'[]')}catch(_){return []}};
 const write=(kind,value)=>localStorage.setItem(key(kind),JSON.stringify(value));
 const money=value=>'R$ '+Number(value||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=()=>new Date().toISOString();
 const displayDate=value=>{const parsed=new Date(value);return Number.isNaN(parsed.getTime())?String(value||'—'):parsed.toLocaleString('pt-BR')};
 const nextOrderNumber=rows=>String(Math.max(0,...rows.map(order=>Number(order.number)||0))+1).padStart(4,'0');
 let purchaseItems=[];
 let activeOrderId=null;
 let purchaseCompanyId=null;
 function enhancePurchases(){
  const currentCompany=String(companyId||'');
  if(purchaseCompanyId!==currentCompany){purchaseItems=[];activeOrderId=null;purchaseCompanyId=currentCompany;}
  const form=$('purchaseForm'); if(!form||$('geiSupplierOrderCard'))return;
  const suppliers=[...form.querySelectorAll('select[name="supplier_id"] option')].filter(o=>o.value);
  const products=[...form.querySelectorAll('select[name="product_id"] option')].filter(o=>o.value);
  const card=document.createElement('section');card.id='geiSupplierOrderCard';card.className='card';
  card.innerHTML='<h3>Pedido ao fornecedor</h3><p class="muted">Prepare uma solicitação antes de receber a mercadoria. Salvar rascunho não altera estoque nem financeiro. Os rascunhos ficam salvos somente neste navegador.</p>'+
   '<div class="grid"><div class="field"><label for="geiPoSupplier">Fornecedor</label><select id="geiPoSupplier"><option value="">Selecione o fornecedor</option>'+suppliers.map(o=>'<option value="'+safe(o.value)+'">'+safe(o.textContent)+'</option>').join('')+'</select></div>'+
   '<div class="field"><label for="geiPoDue">Entrega prevista</label><input id="geiPoDue" type="date"></div>'+
   '<div class="field"><label for="geiPoProduct">Produto</label><select id="geiPoProduct"><option value="">Selecione</option>'+products.map(o=>'<option value="'+safe(o.value)+'">'+safe(o.textContent)+'</option>').join('')+'</select></div>'+
   '<div class="field"><label for="geiPoQty">Quantidade solicitada</label><input id="geiPoQty" type="number" min="0.001" step="0.001" value="1"></div>'+
   '<div class="field"><label for="geiPoCost">Custo unitário combinado (R$)</label><input id="geiPoCost" type="number" min="0" step="0.01" value="0"></div></div>'+
   '<div class="toolbar"><button type="button" id="geiPoAdd">Adicionar item</button><button type="button" class="alt" id="geiPoImportCount">Importar sugestão da contagem</button></div>'+
   '<div id="geiPoItems" class="tablewrap"></div><div class="field"><label for="geiPoNotes">Observações e condições</label><textarea id="geiPoNotes" rows="2" maxlength="1000"></textarea></div>'+
   '<div class="toolbar"><button type="button" id="geiPoSave">Salvar rascunho</button><button type="button" class="alt" id="geiPoNew">Novo pedido</button><button type="button" class="alt" id="geiPoShare">Enviar pelo WhatsApp</button><button type="button" class="alt" id="geiPoEmail">Preparar e-mail</button></div>'+
   '<div id="geiPoStatus" class="notice" aria-live="polite">Nenhum pedido salvo nesta sessão.</div><div id="geiPoDrafts"></div>';
  form.parentNode.insertBefore(card,form);
  const drawItems=()=>{window.__geiPurchaseItems=purchaseItems;const host=$('geiPoItems');host.innerHTML=purchaseItems.length?'<table><thead><tr><th>Produto</th><th>Qtd.</th><th>Custo</th><th>Total</th><th></th></tr></thead><tbody>'+purchaseItems.map((x,i)=>'<tr><td>'+safe(x.name)+'</td><td>'+x.quantity+'</td><td>'+money(x.cost)+'</td><td>'+money(x.quantity*x.cost)+'</td><td><button type="button" class="secondary" data-po-remove="'+i+'">Remover</button></td></tr>').join('')+'</tbody></table><p><b>Total estimado: '+money(purchaseItems.reduce((n,x)=>n+x.quantity*x.cost,0))+'</b></p>':'<p class="empty">Adicione os produtos que deseja solicitar.</p>';host.querySelectorAll('[data-po-remove]').forEach(b=>b.onclick=()=>{purchaseItems.splice(Number(b.dataset.poRemove),1);drawItems()})};
  const messageText=order=>{const supplier=suppliers.find(o=>o.value===order.supplierId)?.textContent||'fornecedor';return 'PEDIDO DE COMPRA — G.E.I360\nFornecedor: '+supplier+'\nData: '+displayDate(order.createdAt)+'\nEntrega desejada: '+(order.dueDate||'A combinar')+'\n\n'+order.items.map(x=>'• '+x.name+' — '+x.quantity+' un. — '+money(x.cost)+' cada').join('\n')+'\n\nTotal estimado: '+money(order.total)+'\nObservações: '+(order.notes||'A combinar')+'\n\nPor favor, confirme disponibilidade, quantidades, preços e prazo. Esta mensagem é uma solicitação; aguarde confirmação do fornecedor.'};
  const drafts=()=>{const host=$('geiPoDrafts'),rows=read('supplier-orders');host.innerHTML='<h4>Pedidos e rascunhos deste aparelho</h4>'+(rows.length?rows.slice().reverse().map(o=>'<article class="card"><b>Pedido local '+safe(o.number)+'</b><p>'+safe(o.supplierName)+' · '+safe(o.status)+' · '+safe(displayDate(o.createdAt))+'</p><p>'+o.items.length+' item(ns) · '+money(o.total)+' · Versão '+Number(o.version||1)+'</p><details><summary>Histórico de versões ('+(o.versions||[]).length+')</summary>'+(o.versions||[]).slice().reverse().map(v=>'<p>Versão '+v.version+' · '+safe(displayDate(v.savedAt))+' · '+money(v.total)+'</p><ul>'+(v.items||[]).map(item=>'<li>'+safe(item.name)+' · '+item.quantity+' × '+money(item.cost)+'</li>').join('')+'</ul>').join('')+'</details><div class="toolbar"><button type="button" class="alt" data-po-edit="'+safe(o.id)+'">Editar</button><select data-po-status="'+safe(o.id)+'">'+['Rascunho','Enviado pelo WhatsApp/e-mail','Aguardando resposta','Confirmado manualmente','Alteração solicitada','Parcialmente atendido','Recebido (conferido manualmente)','Cancelado'].map(s=>'<option '+(o.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select><button type="button" class="alt" data-po-copy="'+safe(o.id)+'">Copiar pedido</button></div></article>').join(''):'<p class="muted">Nenhum rascunho salvo ainda.</p>');
   host.querySelectorAll('[data-po-edit]').forEach(button=>button.onclick=()=>{const order=read('supplier-orders').find(item=>item.id===button.dataset.poEdit);if(!order)return;activeOrderId=order.id;purchaseItems=(order.items||[]).map(item=>({...item}));$('geiPoSupplier').value=order.supplierId;$('geiPoDue').value=order.dueDate||'';$('geiPoNotes').value=order.notes||'';drawItems();$('geiPoStatus').textContent='Editando pedido local '+order.number+'. Salve para atualizar este mesmo pedido.';});
   host.querySelectorAll('[data-po-status]').forEach(el=>el.onchange=()=>{const all=read('supplier-orders'),o=all.find(x=>x.id===el.dataset.poStatus);if(o){o.status=el.value;o.updatedAt=date();write('supplier-orders',all)}});
   host.querySelectorAll('[data-po-copy]').forEach(button=>button.onclick=async()=>{const order=read('supplier-orders').find(item=>item.id===button.dataset.poCopy);if(!order)return;try{if(!navigator.clipboard?.writeText)throw Error('A cópia não está disponível neste navegador.');await navigator.clipboard.writeText(messageText(order));$('geiPoStatus').textContent='Pedido copiado. Envie e aguarde a confirmação do fornecedor.'}catch(error){$('geiPoStatus').textContent='Não foi possível copiar automaticamente: '+error.message+' Use o pedido aberto para copiar manualmente.'}});
  };
  $('geiPoAdd').onclick=()=>{const id=$('geiPoProduct').value,option=$('geiPoProduct').selectedOptions[0],qty=Number($('geiPoQty').value),cost=Number($('geiPoCost').value);if(!id||!Number.isFinite(qty)||qty<=0||!Number.isFinite(cost)||cost<0){$('geiPoStatus').textContent='Confira produto, quantidade e custo.';return}const existing=purchaseItems.find(x=>x.productId===id);if(existing){existing.quantity+=qty;existing.cost=cost}else purchaseItems.push({productId:id,name:option.textContent.split(' — ')[0],quantity:qty,cost});drawItems()};
  $('geiPoImportCount').onclick=async()=>{try{let products=read('inventory-products');if(!products.length){const loaded=await erpLoad('products');products=(loaded||[]).filter(p=>p.active).map(p=>({id:p.id,name:p.name,min_stock:Number(p.min_stock||0),cost_price:Number(p.cost_price||0),stock_quantity:Number(p.stock_quantity||0),barcode:p.barcode,sku:p.sku,category:p.category||''}));write('inventory-products',products)}const count=read('inventory-count');let added=0;Object.entries(count.counts||{}).forEach(([id,value])=>{const p=products.find(x=>x.id===id);if(!p||value===''||value===null)return;const need=Math.max(0,Number(p.min_stock||0)-Number(value));if(need>0){const existing=purchaseItems.find(x=>x.productId===id);if(existing)existing.quantity=Math.max(existing.quantity,need);else purchaseItems.push({productId:id,name:p.name,quantity:need,cost:Number(p.cost_price||0)});added++}});drawItems();$('geiPoStatus').textContent=added+' produto(s) com necessidade de reposição importados. Revise quantidades e custos antes de salvar.'}catch(error){$('geiPoStatus').textContent='Não foi possível importar a sugestão: '+error.message}};
  function productsFromForm(){return [...form.querySelectorAll('select[name="product_id"] option')].filter(o=>o.value).map(o=>({id:o.value,name:o.textContent.split(' — ')[0]})).map(x=>{const count=read('inventory-products').find(p=>p.id===x.id);return count||x})}
  const save=()=>{const supplierId=$('geiPoSupplier').value,supplierName=$('geiPoSupplier').selectedOptions[0]?.textContent||'';if(!supplierId){$('geiPoStatus').textContent='Selecione um fornecedor antes de salvar.';return null}if(!purchaseItems.length){$('geiPoStatus').textContent='Adicione pelo menos um produto.';return null}const rows=read('supplier-orders');let order=activeOrderId?rows.find(item=>item.id===activeOrderId):null;const values={supplierId,supplierName,dueDate:$('geiPoDue').value,notes:$('geiPoNotes').value,items:purchaseItems.map(x=>({...x})),total:purchaseItems.reduce((n,x)=>n+x.quantity*x.cost,0),updatedAt:date()};if(order){const comparable=fields=>({supplierId:fields.supplierId,supplierName:fields.supplierName,dueDate:fields.dueDate||'',notes:fields.notes||'',items:(fields.items||[]).map(item=>({productId:item.productId,name:item.name,quantity:Number(item.quantity),cost:Number(item.cost)})),total:Number(fields.total||0)});const changed=JSON.stringify(comparable(order))!==JSON.stringify(comparable(values));if(changed){const priorVersion=Number(order.version||1);order.versions=Array.isArray(order.versions)?order.versions:[];order.versions.push({version:priorVersion,savedAt:order.updatedAt||order.createdAt||date(),supplierId:order.supplierId,supplierName:order.supplierName,dueDate:order.dueDate,notes:order.notes,items:(order.items||[]).map(item=>({...item})),total:Number(order.total||0),status:order.status});order.version=priorVersion+1;Object.assign(order,values)}else $('geiPoStatus').textContent='Pedido já estava atualizado. Nenhuma versão duplicada foi criada.'}else{order={id:'local-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),number:nextOrderNumber(rows),...values,status:'Rascunho',version:1,versions:[],createdAt:date()};rows.push(order);activeOrderId=order.id;}write('supplier-orders',rows);if(!$('geiPoStatus').textContent.includes('Nenhuma versão duplicada'))$('geiPoStatus').textContent='Rascunho salvo neste aparelho. Para compartilhar, use WhatsApp ou e-mail.';drafts();return order};
  $('geiPoSave').onclick=save;
  $('geiPoNew').onclick=()=>{activeOrderId=null;purchaseItems=[];$('geiPoSupplier').value='';$('geiPoDue').value='';$('geiPoNotes').value='';drawItems();$('geiPoStatus').textContent='Novo pedido em branco. Os pedidos anteriores foram preservados.'};
  $('geiPoShare').onclick=()=>{let o=save();if(!o)return;const supplierPhone=(suppliers.find(s=>s.value===o.supplierId)?.dataset.phone||'').replace(/\D/g,'');const text=encodeURIComponent(messageText(o));const url=supplierPhone?'https://wa.me/'+supplierPhone+'?text='+text:'https://wa.me/?text='+text;window.open(url,'_blank','noopener');};
  $('geiPoEmail').onclick=()=>{const o=save();if(!o)return;const email='';window.location.href='mailto:'+email+'?subject='+encodeURIComponent('Pedido de compra G.E.I360 — '+o.supplierName)+'&body='+encodeURIComponent(messageText(o))};
  drawItems();drafts();
 }
 function enhanceInventory(){
  const host=$('stockTable');if(!host||$('geiInventoryCard'))return;
  const products=window.__geiStockProducts||[];
  // Recarrega o catálogo por meio da função já usada pelo módulo, mantendo escopo da empresa.
  const render=async()=>{const list=await erpLoad('products'),active=list.filter(p=>p.active);write('inventory-products',active.map(p=>({id:p.id,name:p.name,min_stock:Number(p.min_stock||0),cost_price:Number(p.cost_price||0),stock_quantity:Number(p.stock_quantity||0),barcode:p.barcode,sku:p.sku,category:p.category||''})));let state=read('inventory-count');if(!state||!state.counts)state={startedAt:date(),counts:{}};const card=document.createElement('section');card.id='geiInventoryCard';card.className='card';card.innerHTML='<h3>Inventário inteligente pelo celular</h3><p class="muted">Conte fisicamente os produtos por setor. A contagem é salva neste aparelho e não altera o saldo oficial até você revisar e registrar os ajustes no estoque.</p>'+
   '<div class="grid"><div class="field"><label for="geiInvSearch">Buscar produto / código</label><input id="geiInvSearch" type="search" placeholder="Nome, SKU ou código de barras"></div><div class="field"><label for="geiInvCategory">Setor / categoria</label><select id="geiInvCategory"><option value="">Todos os setores</option>'+[...new Set(active.map(p=>p.category||'Sem categoria'))].sort().map(c=>'<option>'+safe(c)+'</option>').join('')+'</select></div></div>'+
   '<div class="pdv-scan-field"><label for="geiInvScan">Bipar produto durante a contagem</label><input id="geiInvScan" type="text" autocomplete="off" placeholder="Leia o código e pressione Enter"><div class="toolbar"><button type="button" class="alt small" id="geiInvCameraStart">Usar câmera</button><button type="button" class="alt small" id="geiInvCameraStop">Parar câmera</button></div><video id="geiInvVideo" class="hidden" playsinline muted style="width:100%;max-width:360px;border-radius:10px"></video><small id="geiInvStatus" class="muted" aria-live="polite">Cada leitura soma uma unidade. Você pode editar a quantidade manualmente.</small></div>'+
   '<div class="grid"><div class="card"><span class="muted">Produtos cadastrados</span><div class="metric">'+active.length+'</div></div><div class="card"><span class="muted">Contados</span><div class="metric" id="geiInvDone">0</div></div><div class="card"><span class="muted">Divergências</span><div class="metric" id="geiInvDiff">0</div></div><div class="card"><span class="muted">Reposição sugerida</span><div class="metric" id="geiInvNeed">0</div></div></div>'+
   '<div id="geiInvRows" class="tablewrap"></div><div class="toolbar"><button type="button" id="geiInvExport" class="alt">Exportar contagem CSV</button><button type="button" id="geiInvReset" class="secondary">Zerar esta contagem</button></div><p class="muted">A sugestão de compra considera apenas o estoque mínimo cadastrado. Ela não considera vendas futuras, prazo do fornecedor ou sazonalidade. Revise antes de comprar.</p>';
   host.parentNode.insertBefore(card,host);
   const save=()=>write('inventory-count',state);
   const filtered=()=>active.filter(p=>{const q=$('geiInvSearch').value.trim().toLocaleLowerCase('pt-BR'),c=$('geiInvCategory').value;return (!c||(p.category||'Sem categoria')===c)&&(!q||[p.name,p.sku,p.barcode].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(q)))});
   const draw=()=>{const rows=filtered();$('geiInvRows').innerHTML='<table><thead><tr><th>Produto</th><th>Saldo sistema</th><th>Contagem física</th><th>Diferença</th><th>Reposição</th></tr></thead><tbody>'+rows.map(p=>{const v=state.counts[p.id],counted=v===undefined?'':v,diff=counted===''?null:Number(counted)-Number(p.stock_quantity||0),need=counted===''?0:Math.max(0,Number(p.min_stock||0)-Number(counted));return '<tr><td>'+safe(p.name)+'<small class="muted">'+safe(p.category||'Sem categoria')+'</small></td><td>'+Number(p.stock_quantity||0).toLocaleString('pt-BR')+' '+safe(p.unit||'un')+'</td><td><input type="number" min="0" step="0.001" inputmode="decimal" data-inv-count="'+p.id+'" value="'+(counted===''?'':Number(counted))+'" style="max-width:110px" aria-label="Contagem física de '+safe(p.name)+'"></td><td>'+(diff===null?'—':(diff>0?'+':'')+diff.toLocaleString('pt-BR'))+'</td><td>'+(need>0?need.toLocaleString('pt-BR'):'—')+'</td></tr>'}).join('')+'</tbody></table>';
    $('geiInvRows').querySelectorAll('[data-inv-count]').forEach(input=>input.onchange=()=>{const value=input.value.trim();if(value===''||!Number.isFinite(Number(value))||Number(value)<0){delete state.counts[input.dataset.invCount]}else state.counts[input.dataset.invCount]=Number(value);save();draw()});
    const counted=active.filter(p=>state.counts[p.id]!==undefined),diffs=counted.filter(p=>Number(state.counts[p.id])!==Number(p.stock_quantity||0)),needs=counted.filter(p=>Number(state.counts[p.id])<Number(p.min_stock||0));$('geiInvDone').textContent=counted.length;$('geiInvDiff').textContent=diffs.length;$('geiInvNeed').textContent=needs.length;
   };
   $('geiInvSearch').oninput=draw;$('geiInvCategory').onchange=draw;
   const addCode=code=>{const p=active.find(x=>String(x.barcode||'').trim()===code||String(x.sku||'').trim().toLowerCase()===code.toLowerCase());if(!p){$('geiInvStatus').textContent='Código '+code+' não encontrado no cadastro desta empresa.';return false}state.counts[p.id]=Number(state.counts[p.id]||0)+1;save();$('geiInvStatus').textContent=p.name+' contado: '+state.counts[p.id];$('geiInvSearch').value='';draw();return true};
   $('geiInvScan').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const code=e.target.value.trim();if(code)addCode(code);e.target.value=''}};
   if(typeof erpStartOperationalCamera==='function')erpStartOperationalCamera('geiInvVideo','geiInvStatus','geiInvCameraStart','geiInvCameraStop',addCode);
   $('geiInvExport').onclick=()=>{const rows=[['Produto','Categoria','Saldo sistema','Contagem física','Diferença','Estoque mínimo','Reposição sugerida'],...active.filter(p=>state.counts[p.id]!==undefined).map(p=>[p.name,p.category,p.stock_quantity,state.counts[p.id],Number(state.counts[p.id])-Number(p.stock_quantity||0),p.min_stock,Math.max(0,Number(p.min_stock||0)-Number(state.counts[p.id]))])];const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='gei360-inventario-'+new Date().toISOString().slice(0,10)+'.csv';a.click();URL.revokeObjectURL(url)};
   $('geiInvReset').onclick=()=>{if(!confirm('Apagar a contagem salva neste aparelho? O estoque oficial não será alterado.'))return;state={startedAt:date(),counts:{}};save();draw()};
   draw();
  };
  render().catch(err=>{const card=document.createElement('section');card.className='card';card.innerHTML='<p class="muted">Não foi possível abrir o inventário: '+safe(err.message)+'</p>';host.parentNode.insertBefore(card,host)});
 }
 const originalSetPage=window.setPage;
 if(typeof originalSetPage==='function')window.setPage=async function(page){await originalSetPage(page);if(page==='purchases')enhancePurchases();if(page==='stock')enhanceInventory()};
})();


/* G.E.I360 — recursos para operação solo (fase local, sem alterar saldos oficiais). */
(function(){
 'use strict';
 const companyKey=()=>String(typeof companyId!=='undefined'&&companyId?companyId:'');
 const read=(k)=>{try{return JSON.parse(localStorage.getItem('gei360:'+k+':'+companyKey())||'[]')}catch(_){return []}};
 const write=(k,v)=>localStorage.setItem('gei360:'+k+':'+companyKey(),JSON.stringify(v));
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const cash=n=>'R$ '+Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const formatLocalDate=value=>{const parsed=new Date(value);return Number.isNaN(parsed.getTime())?String(value||'—'):parsed.toLocaleString('pt-BR')};
 function inventoryHistory(){
  const card=document.getElementById('geiInventoryCard'); if(!card||card.dataset.historyReady)return;card.dataset.historyReady='1';
  const bar=document.createElement('div');bar.className='toolbar';bar.innerHTML='<button type="button" id="geiInvSaveHistory">Guardar fechamento da contagem</button><button type="button" class="alt" id="geiInvHistoryToggle">Ver histórico</button>';
  const reset=document.getElementById('geiInvReset');reset?.parentNode.insertBefore(bar,reset);
  const panel=document.createElement('div');panel.id='geiInvHistoryPanel';panel.hidden=true;bar.after(panel);
  document.getElementById('geiInvSaveHistory').onclick=()=>{
   const products=read('inventory-products'),state=read('inventory-count');const counts=state?.counts||{};
   const rows=products.filter(p=>counts[p.id]!==undefined).map(p=>({productId:p.id,name:p.name,system:Number(p.stock_quantity||0),counted:Number(counts[p.id]),difference:Number(counts[p.id])-Number(p.stock_quantity||0)}));
   if(!rows.length){alert('Faça pelo menos uma contagem antes de guardar.');return}
   const history=read('inventory-history');history.push({id:'inv-'+Date.now(),createdAt:new Date().toISOString(),companyId:companyKey(),items:rows,divergences:rows.filter(x=>x.difference!==0).length});write('inventory-history',history);
   document.getElementById('geiInvStatus').textContent='Fechamento guardado no histórico deste aparelho. O estoque oficial não foi alterado.';
  };
  document.getElementById('geiInvHistoryToggle').onclick=()=>{panel.hidden=!panel.hidden;const h=read('inventory-history');panel.innerHTML='<h4>Histórico de inventários deste aparelho</h4>'+(h.length?h.slice().reverse().map(x=>'<article class="card"><b>'+new Date(x.createdAt).toLocaleString('pt-BR')+'</b><p>'+x.items.length+' produtos contados · '+x.divergences+' divergências</p><details><summary>Ver diferenças</summary><ul>'+x.items.filter(i=>i.difference!==0).map(i=>'<li>'+esc(i.name)+': '+i.difference+'</li>').join('')+'</ul></details></article>').join(''):'<p class="muted">Nenhum fechamento guardado.</p>')};
 }
 function supplierTools(){
  const card=document.getElementById('geiSupplierOrderCard');if(!card||card.dataset.soloReady)return;card.dataset.soloReady='1';
  document.getElementById('geiPoSave')?.addEventListener('click',()=>setTimeout(recordPriceHistory,0));
  const toolbar=document.createElement('div');toolbar.className='toolbar';toolbar.innerHTML='<button type="button" class="alt" id="geiPoSplit">Dividir lista por fornecedor</button><button type="button" class="alt" id="geiPoPriceHistory">Histórico e comparação de preços</button><button type="button" class="alt" id="geiPoReceiveCheck">Conferir recebimento</button><button type="button" class="alt" id="geiPoReceiveHistory">Histórico de conferências</button>';
  document.getElementById('geiPoItems')?.after(toolbar);
  const panel=document.createElement('div');panel.id='geiSupplierToolsPanel';panel.className='card';panel.hidden=true;toolbar.after(panel);
  const suppliers=[...card.querySelectorAll('#geiPoSupplier option')].filter(o=>o.value);
  const products=read('inventory-products');
  
  document.getElementById('geiPoSplit').onclick=()=>{
   const items=[...document.querySelectorAll('#geiPoItems tbody tr')];
   const rows=items.length?items:[];
   const source=(window.__geiPurchaseItems||[]);
   const selected=source.length?source:[];
   const grouped={};
   selected.forEach(it=>{
    const candidates=read('supplier-price-history').filter(p=>p.productId===it.productId);
    const cheapest=candidates.filter(p=>suppliers.some(s=>s.value===p.supplierId)&&Number.isFinite(Number(p.unitCost))&&Number(p.unitCost)>=0).sort((a,b)=>Number(a.unitCost)-Number(b.unitCost))[0];
    const supplierId=cheapest?.supplierId||document.getElementById('geiPoSupplier').value;
    if(!supplierId)return;(grouped[supplierId]??=[]).push({...it,unitCost:cheapest?.unitCost??it.cost});
   });
   const names=Object.keys(grouped);
   if(!names.length){panel.hidden=false;panel.textContent='Adicione os itens ao pedido primeiro. A divisão usa os preços registrados; sem histórico, utiliza o fornecedor selecionado.';return}
   panel.hidden=false;
   panel.innerHTML='<h4>Separação sugerida por fornecedor</h4>'+names.map(id=>{const s=suppliers.find(x=>x.value===id)?.textContent||'Fornecedor';const list=grouped[id];return '<article class="card"><b>'+esc(s)+'</b><ul>'+list.map(x=>'<li>'+esc(x.name)+' — '+x.quantity+' × '+cash(x.unitCost)+'</li>').join('')+'</ul><p>Total estimado: '+cash(list.reduce((n,x)=>n+x.quantity*x.unitCost,0))+'</p></article>'}).join('')+'<p class="muted">Os valores são referências de pedidos salvos, não cotações confirmadas. Revise preço, frete, prazo e pedido mínimo.</p><button type="button" id="geiPoCreateSplit">Criar rascunhos separados</button>';
   document.getElementById('geiPoCreateSplit').onclick=()=>{
    const existing=read('supplier-orders'),stamp=Date.now(),created=[];
    names.forEach((id,index)=>{
     const s=suppliers.find(x=>x.value===id),list=grouped[id];
     const order={id:'local-split-'+stamp+'-'+index+'-'+Math.random().toString(36).slice(2,6),number:nextOrderNumber(existing),supplierId:id,supplierName:s?.textContent||'Fornecedor',dueDate:'',notes:'Rascunho gerado pela divisão automática. Revisar preços, frete e prazo antes de enviar.',items:list.map(x=>({productId:x.productId,name:x.name,quantity:x.quantity,cost:Number(x.unitCost||0)})),total:list.reduce((n,x)=>n+x.quantity*Number(x.unitCost||0),0),status:'Rascunho',version:1,versions:[],createdAt:new Date().toISOString()};
     existing.push(order);created.push(order);
    });
    write('supplier-orders',existing);recordPriceHistory();
    panel.insertAdjacentHTML('beforeend','<p class="ok">'+created.length+' rascunho(s) separado(s) criado(s). Nada foi enviado ao fornecedor nem lançado no estoque.</p>');
    const draftHost=document.getElementById('geiPoDrafts');
    if(draftHost)draftHost.innerHTML='<h4>Pedidos e rascunhos deste aparelho</h4>'+existing.slice().reverse().map(o=>'<article class="card"><b>Pedido local '+esc(o.number)+'</b><p>'+esc(o.supplierName)+' · '+esc(o.status)+' · '+esc(formatLocalDate(o.createdAt))+'</p><p>'+o.items.length+' item(ns) · '+cash(o.total)+'</p></article>').join('');
   };
  };
  document.getElementById('geiPoPriceHistory').onclick=()=>{
   panel.hidden=false;const history=read('supplier-price-history');
   panel.innerHTML='<h4>Preços informados em pedidos</h4><p class="muted">Referências digitadas em rascunhos ou pedidos salvos. Não são cotações verificadas nem necessariamente preços efetivamente pagos.</p>'+(history.length?history.slice().reverse().map(p=>'<p>'+esc(p.productName)+' · '+esc(p.supplierName)+' · '+cash(p.unitCost)+' · '+(Number.isNaN(new Date(p.date).getTime())?esc(p.date):new Date(p.date).toLocaleDateString('pt-BR'))+'</p>').join(''):'<p class="muted">Os preços serão registrados ao salvar pedidos novos. Histórico antigo não é reconstruído.</p>');
  };
  document.getElementById('geiPoReceiveHistory').onclick=()=>{
   const checks=read('receiving-checks').filter(check=>check&&typeof check==='object'&&!Array.isArray(check)).slice().reverse();
   const quantity=value=>Number.isFinite(Number(value))?esc(Number(value)):'—';
   const dateLabel=value=>{const parsed=new Date(value);return Number.isNaN(parsed.getTime())?'Data inválida':esc(parsed.toLocaleString('pt-BR'))};
   panel.hidden=false;
   panel.innerHTML='<h4>Histórico de conferências deste aparelho</h4>'+(checks.length?checks.map(check=>{
    const lines=Array.isArray(check.lines)?check.lines.filter(line=>line&&typeof line==='object'&&!Array.isArray(line)):[];
    const differences=lines.filter(line=>Number.isFinite(Number(line.difference))&&Number(line.difference)!==0).length;
    return '<article class="card"><b>Pedido '+esc(check.number)+' · '+esc(check.supplierName)+'</b><p>'+dateLabel(check.date)+' · '+lines.length+' item(ns) · '+differences+' divergência(s)</p><details><summary>Ver quantidades conferidas</summary><ul>'+lines.map(line=>'<li>'+esc(line.productName)+': pedido '+quantity(line.ordered)+', recebido '+quantity(line.received)+', diferença '+quantity(line.difference)+'</li>').join('')+'</ul></details></article>';
   }).join(''):'<p class="muted">Nenhuma conferência salva neste aparelho.</p>');
  };
  document.getElementById('geiPoReceiveCheck').onclick=()=>{
   const orders=read('supplier-orders');panel.hidden=false;
   panel.innerHTML='<h4>Conferência de recebimento</h4><p class="muted">Bipe os produtos pela câmera, leitor USB/Bluetooth ou digite o código. A conferência não lança entrada no estoque nem no financeiro.</p><label>Pedido salvo neste aparelho</label><select id="geiReceiveOrder"><option value="">Selecione</option>'+orders.map(o=>'<option value="'+esc(o.id)+'">'+esc(o.number)+' · '+esc(o.supplierName)+' · '+esc(o.status)+'</option>').join('')+'</select><div id="geiReceiveLines"></div><button type="button" id="geiReceiveSave">Guardar conferência</button>';
   const selectedOrder=()=>orders.find(x=>x.id===document.getElementById('geiReceiveOrder').value);
   const draw=()=>{
    const order=selectedOrder(),host=document.getElementById('geiReceiveLines');
    if(!order){host.innerHTML='';return}
    host.innerHTML='<div class="field"><label for="geiReceiveScan">Bipar código de barras / SKU</label><input id="geiReceiveScan" type="text" inputmode="none" autocomplete="off" placeholder="Leia o código e pressione Enter"><div class="toolbar"><button type="button" class="alt small" id="geiReceiveCameraStart">Abrir câmera</button><button type="button" class="alt small" id="geiReceiveCameraStop">Parar câmera</button></div><video id="geiReceiveVideo" class="hidden" playsinline muted style="width:100%;max-width:360px;border-radius:10px"></video><small id="geiReceiveStatus" class="muted" aria-live="polite">Cada leitura soma uma unidade ao item correspondente. Informe manualmente quando necessário.</small></div><div id="geiReceiveItemLines">'+order.items.map((it,i)=>'<div class="field"><label>'+esc(it.name)+' — pedido: '+it.quantity+'</label><input type="number" min="0" step="0.001" inputmode="decimal" data-received="'+i+'" value="" placeholder="Quantidade recebida"></div>').join('')+'</div>';
    const addCode=async raw=>{
     const code=String(raw||'').trim();if(!code)return false;
     let catalog=read('inventory-products');
     if(!catalog.length){
      try{const loaded=await erpLoad('products');catalog=(loaded||[]).filter(p=>p.active).map(p=>({id:p.id,name:p.name,barcode:p.barcode,sku:p.sku}));write('inventory-products',catalog)}
      catch(error){document.getElementById('geiReceiveStatus').textContent='Não foi possível consultar o cadastro. Use a quantidade manual: '+error.message;return false}
     }
     // A consulta pode terminar depois que o usuário troca o pedido selecionado.
     // Nunca aplicar uma leitura atrasada em campos de outro pedido.
     if(selectedOrder()?.id!==order.id){
      const status=document.getElementById('geiReceiveStatus');
      if(status)status.textContent='Leitura descartada: o pedido selecionado mudou durante a consulta.';
      return false;
     }
     const product=catalog.find(p=>String(p.barcode||'').trim()===code||String(p.sku||'').trim().toLocaleLowerCase('pt-BR')===code.toLocaleLowerCase('pt-BR'));
     if(!product){document.getElementById('geiReceiveStatus').textContent='Código '+code+' não encontrado no cadastro desta empresa.';return false}
     const index=order.items.findIndex(item=>String(item.productId)===String(product.id));
     if(index<0){document.getElementById('geiReceiveStatus').textContent=product.name+' não pertence a este pedido.';return false}
     const field=document.querySelector('#geiReceiveItemLines [data-received="'+index+'"]');
     if(!field||!field.isConnected)return false;
     field.value=String(Number(field.value||0)+1);
     document.getElementById('geiReceiveStatus').textContent=product.name+' — recebido na conferência: '+field.value;
     return true;
    };
    const scan=document.getElementById('geiReceiveScan');
    scan.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();const code=scan.value.trim();scan.value='';if(code)addCode(code)}};
    if(typeof erpStartOperationalCamera==='function')erpStartOperationalCamera('geiReceiveVideo','geiReceiveStatus','geiReceiveCameraStart','geiReceiveCameraStop',addCode);
    else document.getElementById('geiReceiveStatus').textContent='Câmera indisponível neste módulo. Use leitor USB/Bluetooth ou digite o código.';
   };
   document.getElementById('geiReceiveOrder').onchange=draw;
   document.getElementById('geiReceiveSave').onclick=()=>{
    const order=selectedOrder();if(!order){alert('Selecione um pedido.');return}
    const fields=[...panel.querySelectorAll('[data-received]')];
    if(!fields.length||fields.some(el=>el.value.trim()===''||!Number.isFinite(Number(el.value))||Number(el.value)<0)){alert('Informe a quantidade recebida de todos os itens. Use zero quando o item não chegou.');return}
    const result=fields.map(el=>{const item=order.items[Number(el.dataset.received)],received=Number(el.value);return {productName:item.name,productId:item.productId,ordered:item.quantity,received,difference:received-item.quantity}});
    const history=read('receiving-checks');history.push({id:'receive-'+Date.now(),orderId:order.id,number:order.number,supplierName:order.supplierName,date:new Date().toISOString(),lines:result,source:'manual-or-barcode'});
    write('receiving-checks',history);
    document.getElementById('geiReceiveStatus')?.replaceChildren(document.createTextNode('Conferência guardada neste aparelho. Divergências: '+result.filter(x=>x.difference!==0).length+'. O estoque oficial continua inalterado; registre a entrada pelo fluxo oficial após revisar.'));
    document.getElementById('geiReceiveSave').disabled=true;
   };
  };
 }
 function recordPriceHistory(){
  const drafts=read('supplier-orders'),history=read('supplier-price-history'),known=new Set(history.map(x=>x.orderItemKey));
  let changed=false;drafts.forEach(o=>(o.items||[]).forEach(it=>{const key=o.id+':'+it.productId+':'+Number(it.cost||it.unitCost||0).toFixed(4);if(known.has(key))return;history.push({orderItemKey:key,productId:it.productId,productName:it.name,supplierId:o.supplierId,supplierName:o.supplierName,unitCost:Number(it.cost||it.unitCost||0),date:o.updatedAt||o.createdAt||new Date().toISOString()});changed=true}));
  if(changed)write('supplier-price-history',history);
 }
 const prior=window.setPage;
 if(typeof prior==='function')window.setPage=async function(page){
  const result=await prior.apply(this,arguments);
  if(page==='purchases')setTimeout(()=>{supplierTools();recordPriceHistory()},0);
  if(page==='stock'){
   const host=document.getElementById('stockTable');
   if(host&&!document.getElementById('geiInventoryCard')){
    const observer=new MutationObserver(()=>{
     if(document.getElementById('geiInventoryCard')){observer.disconnect();inventoryHistory()}
    });
    observer.observe(host.parentNode||host,{childList:true,subtree:true});
    setTimeout(()=>{if(document.getElementById('geiInventoryCard')){observer.disconnect();inventoryHistory()}},1500);
   }else inventoryHistory();
  }
  return result
 };
})();
