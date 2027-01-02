// G.E.I360 - módulos operacionais v1
const GEI_SECTOR_CATEGORY_PRESETS={
 grocery:['Frios','Laticínios','Mercearia','Bebidas','Hortifruti','Padaria','Congelados','Higiene e limpeza','Utilidades'],
 restaurant:['Hambúrgueres','Lanches','Combos','Porções','Bebidas','Sobremesas','Adicionais','Pratos executivos'],
 bakery:['Pães','Bolos','Salgados','Doces','Confeitaria','Cafés e bebidas','Encomendas'],
 retail:['Novidades','Mais vendidos','Acessórios','Vestuário','Casa e decoração','Eletrônicos','Outros produtos'],
 services:['Serviços principais','Instalação','Manutenção','Visitas técnicas','Pacotes','Outros serviços'],
 distributor:['Mercearia','Bebidas','Higiene e limpeza','Alimentos','Descartáveis','Atacado','Varejo'],
 ecommerce:['Novidades','Mais vendidos','Ofertas','Categorias principais','Acessórios','Outros produtos'],
 construction:['Cimento e agregados','Areia e brita','Elétrica','Hidráulica','Ferramentas','Acabamento','Equipamentos','Serviços de obra'],
 other:['Produtos','Serviços','Materiais','Outros']
};
const GEI_SECTOR_TITLES={grocery:'Mercado',restaurant:'Lanchonete e restaurante',bakery:'Padaria',retail:'Loja e comércio',services:'Serviços',distributor:'Distribuidora',ecommerce:'E-commerce',construction:'Construção'};
const ERP = {
 suppliers:{table:'suppliers',title:'Fornecedores',desc:'Cadastro e relacionamento com fornecedores',fields:[['name','Nome / razão social','text',true],['document','CPF / CNPJ','text'],['email','E-mail','email'],['phone','Telefone','text'],['notes','Observações','text']]},
 customers:{table:'customers',title:'Clientes',desc:'Cadastro de clientes da empresa',fields:[['name','Nome / razão social','text',true],['document','CPF / CNPJ','text'],['email','E-mail','email'],['phone','Telefone','text'],['address','Endereço','text']]},
 categories:{table:'product_categories',title:'Categorias',desc:'Cadastre e organize as categorias de produtos da empresa',fields:[['name','Nome da categoria','text',true],['description','Descrição','text'],['is_active','Situação','select',true,['true','false']]]},
 products:{table:'products',title:'Estoque e produtos',desc:'Catálogo, preços, código de barras e saldo atual',fields:[['name','Nome do produto','text',true],['sku','Código interno / SKU','text'],['barcode','Código de barras','text'],['category_id','Categoria','category'],['unit','Unidade (un, kg, cx...)','text'],['cost_price','Custo (R$)','number'],['sale_price','Preço de venda (R$)','number'],['min_stock','Estoque mínimo','number'],['active','Ativo','select',true,['true','false']],['is_bundle','É um combo?','select',true,['false','true']] ]},
 finance:{table:'financial_entries',title:'Financeiro',desc:'Contas a pagar, receber e acompanhamento de pagamentos',fields:[['entry_type','Tipo','select',true,['expense','income']],['description','Descrição','text',true],['dre_category_id','Categoria gerencial','dreCategory',true],['amount','Valor (R$)','number',true],['due_date','Vencimento','date',true],['competence_date','Data de competência (DRE)','date'],['status','Situação','select',true,['pending','paid','cancelled']],['payment_method','Forma de pagamento','text'],['notes','Observações','text']]},
 documents:{table:'business_documents',title:'Documentos e notas',desc:'Organize comprovantes, notas recebidas, contratos e orçamentos',fields:[['document_type','Tipo','select',true,['invoice_received','receipt','contract','quote','other']],['title','Título / descrição','text',true],['document_number','Número do documento','text'],['issue_date','Data do documento','date'],['amount','Valor (R$)','number'],['notes','Observações / referência do arquivo','text']]}
};
const ERP_LABELS={expense:'Despesa',income:'Receita',pending:'Pendente',paid:'Pago',cancelled:'Cancelado',invoice_received:'Nota recebida',receipt:'Comprovante',contract:'Contrato',quote:'Orçamento',other:'Outro',true:'Sim',false:'Não',in:'Entrada',out:'Saída',adjustment:'Ajuste',draft:'Rascunho',confirmed:'Confirmada'};
let erpRows=[],erpCategories=[],erpDreCategories=[],erpEditing=null,erpPage='',erpReadOnly=false;
const erpFmt=v=>(ERP_LABELS[v]||v||'—');
const erpMoney=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function erpField(f,row={}){const [key,label,type='text',required=false,opts]=f;let value=row[key]??(key==='unit'?'un':key==='status'?'pending':key==='entry_type'?'expense':'');if(type==='category')return '<div class="field"><label>'+label+'</label><select name="'+key+'"><option value="">Sem categoria</option>'+erpCategories.map(c=>'<option value="'+esc(c.id)+'" '+(String(value)===String(c.id)?'selected':'')+'>'+esc(c.name)+(c.is_active?'':' (inativa)')+'</option>').join('')+'</select></div>';if(type==='dreCategory')return '<div class="field"><label>'+label+'</label><select name="'+key+'" required><option value="">Selecione a classificação gerencial</option>'+erpDreCategories.filter(c=>c.entry_type==='expense').map(c=>'<option value="'+esc(c.id)+'" '+(String(value)===String(c.id)?'selected':'')+'>'+esc(c.name)+' · '+esc(geiDreGroupLabel(c.dre_group))+'</option>').join('')+'</select><small class="muted">A categoria alimenta automaticamente a linha correspondente da DRE.</small></div>';if(type==='select')return '<div class="field"><label>'+label+'</label><select name="'+key+'" '+(required?'required':'')+'>'+opts.map(o=>'<option value="'+o+'" '+(String(value)===o?'selected':'')+'>'+erpFmt(o)+'</option>').join('')+'</select></div>';return '<div class="field"><label>'+label+'</label><input name="'+key+'" type="'+type+'" '+(required?'required':'')+' '+(type==='number'?'step="0.001" min="0"':'')+' value="'+esc(value)+'"></div>'}
async function erpLoad(table){
 const activeCompanyId=String(companyId??'').trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(activeCompanyId)){
  throw Error('A empresa selecionada não possui um identificador válido. Abra “Minha empresa”, selecione uma empresa cadastrada ou conclua o cadastro antes de acessar o painel.');
 }
 const all=[];const pageSize=500;let offset=0;
 while(true){
  const rows=await api('/rest/v1/'+table+'?select=*&company_id=eq.'+encodeURIComponent(activeCompanyId)+'&order=created_at.desc,id.desc&limit='+pageSize+'&offset='+offset);
  if(!Array.isArray(rows))throw Error('Resposta inválida ao carregar '+table+'.');
  all.push(...rows);if(rows.length<pageSize)break;offset+=pageSize;
 }
 return all;
}
function erpPageShell(title,desc,body){if(typeof erpStopBarcode==='function')erpStopBarcode();$('view').innerHTML='<div class="head"><div><h1>'+title+'</h1><span class="muted">'+desc+'</span></div></div>'+body}
async function erpRenderCrud(page,options={}){erpReadOnly=!!options.readOnly;const c=ERP[page];erpPage=page;erpEditing=null;try{erpRows=await erpLoad(c.table);erpDreCategories=page==='finance'?await api('/rest/v1/dre_categories?select=id,name,entry_type,dre_group,is_active&company_id=eq.'+encodeURIComponent(companyId)+'&is_active=eq.true&order=name.asc'):[];const erpPriceTiers=page==='products'?await api('/rest/v1/product_price_tiers?select=id,product_id,min_quantity,unit_price,is_active&company_id=eq.'+encodeURIComponent(companyId)+'&order=min_quantity.desc').catch(()=>[]):[];erpCategories=page==='products'?await erpLoad('product_categories'):[];const erpBundleItems=page==='products'?await api('/rest/v1/product_bundle_items?select=id,parent_product_id,component_product_id,quantity&company_id=eq.'+encodeURIComponent(companyId)+'&order=created_at.asc').catch(()=>[]):[];erpPageShell(c.title,c.desc,'<div class="card '+(options.readOnly?'hidden':'')+'"><form id="erpForm"><input type="hidden" name="id"><div class="grid">'+c.fields.map(f=>erpField(f)).join('')+(page==='products'?'<div class="field"><label>Foto do produto</label><input id="productPhoto" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"><small class="muted">Tire uma foto ou escolha uma imagem. JPG, PNG ou WEBP, até 5 MB.</small><div id="productPhotoPreview"></div></div><div class="field"><label>Código de barras pela câmera</label><div class="toolbar"><span class="muted">Use o campo Código de barras acima.</span><button type="button" class="alt" id="scanBarcode">Ler pela câmera</button></div><video id="barcodeVideo" class="hidden" playsinline style="width:100%;max-width:360px;border-radius:10px"></video><small class="muted" id="barcodeStatus">Também aceita leitor USB/Bluetooth ou digitação.</small></div>':'')+'</div><div class="toolbar"><button id="erpSave">Cadastrar</button><button type="button" class="alt" id="erpCancel" style="display:none">Cancelar edição</button></div></form></div><div class="toolbar"><input id="erpSearch" class="search" placeholder="Pesquisar...">'+(page==='finance'?'<select id="financeType" aria-label="Filtrar tipo"><option value="">Todos os tipos</option><option value="income">A receber</option><option value="expense">A pagar</option></select><select id="financeStatus" aria-label="Filtrar situação"><option value="">Todas as situações</option><option value="pending">Pendente</option><option value="paid">Pago</option><option value="cancelled">Cancelado</option><option value="overdue">Vencido</option></select>':'')+'</div><div id="erpTable"></div>');if(page==='categories'&&!options.readOnly){const presetWrap=document.createElement('section');presetWrap.className='card gei-sector-presets';presetWrap.innerHTML='<div class="head"><div><h3>Preparar categorias do meu ramo</h3><span class="muted">Cria somente categorias que ainda não existem. Seus produtos e categorias atuais são preservados.</span></div></div><div class="field"><label for="geiPresetSector">Ramo para sugerir categorias</label><select id="geiPresetSector"><option value="">Escolha um ramo...</option>'+Object.entries(GEI_SECTOR_TITLES).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></div><div id="geiPresetPreview" class="gei-preset-preview"></div><button type="button" id="geiApplyPreset" disabled>Adicionar categorias sugeridas</button><small class="muted">As sugestões são cadastros iniciais editáveis; não criam produtos nem alteram estoque.</small>';const view=$('view');const formCard=$('erpForm')?.closest('.card');if(formCard)view.insertBefore(presetWrap,formCard.nextSibling);const sector=$('geiPresetSector'),preview=$('geiPresetPreview'),apply=$('geiApplyPreset');sector.onchange=()=>{const key=sector.value,names=GEI_SECTOR_CATEGORY_PRESETS[key]||[];preview.innerHTML=names.length?'<div class="gei-preset-chips">'+names.map(n=>'<span>'+esc(n)+'</span>').join('')+'</div>':'<span class="muted">Selecione o ramo para visualizar as categorias.</span>';apply.disabled=!names.length};apply.onclick=async()=>{const key=sector.value,names=GEI_SECTOR_CATEGORY_PRESETS[key]||[];if(!names.length)return;apply.disabled=true;apply.textContent='Criando categorias...';try{const existing=new Set(erpRows.map(x=>String(x.name||'').trim().toLocaleLowerCase('pt-BR')));const missing=names.filter(n=>!existing.has(n.toLocaleLowerCase('pt-BR')));for(const name of missing){await api('/rest/v1/product_categories',{method:'POST',body:{company_id:companyId,created_by:session.user.id,name,description:'Categoria sugerida para '+GEI_SECTOR_TITLES[key],is_active:true}})}message($('view'),missing.length?missing.length+' categorias adicionadas para '+GEI_SECTOR_TITLES[key]+'.':'Todas essas categorias já existem.');await erpRenderCrud('categories')}catch(err){message($('view'),'Não foi possível concluir: '+err.message);apply.disabled=false;apply.textContent='Tentar novamente'}}};$('erpForm').onsubmit=erpSave;if(page==='products'&&!options.readOnly){const active=erpRows.filter(p=>p.active);const productById=new Map(erpRows.map(p=>[p.id,p]));const parentIds=new Set(erpBundleItems.map(x=>x.parent_product_id));const componentIds=new Set(erpBundleItems.map(x=>x.component_product_id));const eligibleParents=active.filter(p=>p.is_bundle&&!componentIds.has(p.id));const renderBundleManager=()=>{const grouped=new Map();erpBundleItems.forEach(row=>{const parent=productById.get(row.parent_product_id),component=productById.get(row.component_product_id);if(!parent||!component)return;if(!grouped.has(parent.id))grouped.set(parent.id,{parent,items:[]});grouped.get(parent.id).items.push({row,component})});const host=$('geiBundleRows');if(!host)return;host.innerHTML=grouped.size?[...grouped.values()].map(group=>'<section class="gei-bundle-group"><div class="gei-bundle-title"><b>'+esc(group.parent.name)+'</b><strong>'+erpMoney(group.parent.sale_price)+'</strong></div>'+group.items.map(x=>'<div class="gei-bundle-line"><span>'+esc(x.component.name)+' × '+Number(x.row.quantity).toLocaleString('pt-BR')+'</span><button type="button" class="danger small" data-bundle-delete="'+x.row.id+'">Remover</button></div>').join('')+'</section>').join(''):'<p class="muted">Nenhuma composição cadastrada. Cadastre primeiro o produto que será vendido como combo e depois inclua os componentes.</p>';host.querySelectorAll('[data-bundle-delete]').forEach(btn=>btn.onclick=async()=>{if(!confirm('Remover este componente da composição?'))return;btn.disabled=true;try{await api('/rest/v1/product_bundle_items?id=eq.'+encodeURIComponent(btn.dataset.bundleDelete),{method:'DELETE'});await erpRenderCrud('products')}catch(err){message($('view'),'Não foi possível remover: '+err.message);btn.disabled=false}})};const manager=document.createElement('section');manager.className='card gei-bundle-manager';manager.innerHTML='<div class="head"><div><h3>Combos e composição de produtos</h3><p class="muted">O preço é o do produto principal. Ao finalizar a venda, o sistema baixa do estoque cada componente na quantidade configurada.</p></div></div><div class="grid"><div class="field"><label for="geiBundleParent">Produto vendido como combo</label><select id="geiBundleParent"><option value="">Selecione o combo...</option>'+eligibleParents.map(p=>'<option value="'+p.id+'">'+esc(p.name)+' — '+erpMoney(p.sale_price)+'</option>').join('')+'</select></div><div class="field"><label for="geiBundleComponent">Componente do combo</label><select id="geiBundleComponent"><option value="">Selecione o componente...</option>'+active.filter(p=>!p.is_bundle&&!parentIds.has(p.id)).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select></div><div class="field"><label for="geiBundleQty">Quantidade por combo</label><input id="geiBundleQty" type="number" min="0.001" step="0.001" value="1"></div></div><button type="button" id="geiBundleAdd" '+(!eligibleParents.length||active.length<2?'disabled':'')+'>Adicionar componente</button><div id="geiBundleRows" class="gei-bundle-list"></div><small class="muted">Não é permitido usar um combo dentro de outro. O saldo do produto principal não é usado para controlar os componentes.</small>';const formCard=$('erpForm')?.closest('.card');if(formCard)formCard.parentNode.insertBefore(manager,formCard.nextSibling);const parent=$('geiBundleParent'),component=$('geiBundleComponent'),add=$('geiBundleAdd');parent.onchange=()=>{const current=component.value;component.innerHTML='<option value="">Selecione o componente...</option>'+active.filter(p=>p.id!==parent.value&&!p.is_bundle&&!parentIds.has(p.id)).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('');if([...component.options].some(o=>o.value===current))component.value=current};add.onclick=async()=>{const parentId=parent.value,componentId=component.value,quantity=Number($('geiBundleQty').value);if(!parentId||!componentId||parentId===componentId||!Number.isFinite(quantity)||quantity<=0){message($('view'),'Escolha o combo, o componente e uma quantidade válida.');return}if(parentIds.has(componentId)){message($('view'),'Um combo não pode ser componente de outro combo.');return}add.disabled=true;try{await api('/rest/v1/product_bundle_items',{method:'POST',body:{company_id:companyId,parent_product_id:parentId,component_product_id:componentId,quantity,created_by:session.user.id}});message($('view'),'Componente adicionado ao combo.');await erpRenderCrud('products')}catch(err){message($('view'),'Não foi possível adicionar: '+err.message);add.disabled=false}};renderBundleManager()}$('erpSearch').oninput=erpDraw;$('financeType')?.addEventListener('change',erpDraw);$('financeStatus')?.addEventListener('change',erpDraw);if(page==='products'&&!options.readOnly){const tierCard=document.createElement('section');tierCard.className='card';tierCard.innerHTML=`<h3>Preços por quantidade · atacado</h3><p class="muted">Defina quantidade mínima e preço unitário. O PDV aplica a faixa automaticamente.</p><div class="grid"><div class="field"><label>Produto</label><select id="tierProduct">${erpRows.filter(p=>p.active&&!p.is_bundle).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')}</select></div><div class="field"><label>Quantidade mínima</label><input id="tierMinQty" type="number" min="0.001" step="0.001" value="6"></div><div class="field"><label>Preço unitário (R$)</label><input id="tierPrice" type="number" min="0" step="0.01"></div></div><button type="button" id="tierSave">Salvar faixa de atacado</button><div id="tierRows" class="tablewrap"></div>`;const formCard=$('erpForm')?.closest('.card');if(formCard)formCard.parentNode.insertBefore(tierCard,formCard.nextSibling);const drawTiers=()=>{$('tierRows').innerHTML=erpPriceTiers.length?'<table><thead><tr><th>Produto</th><th>Mínimo</th><th>Preço</th><th></th></tr></thead><tbody>'+erpPriceTiers.map(t=>'<tr><td>'+esc(erpRows.find(p=>p.id===t.product_id)?.name||'Produto')+'</td><td>'+Number(t.min_quantity).toLocaleString('pt-BR')+'</td><td>'+erpMoney(t.unit_price)+'</td><td><button type="button" class="danger small" data-tier-del="'+t.id+'">Excluir</button></td></tr>').join('')+'</tbody></table>':'<p class="muted">Nenhuma faixa de atacado cadastrada.</p>';$('tierRows').querySelectorAll('[data-tier-del]').forEach(btn=>btn.onclick=async()=>{btn.disabled=true;try{await api('/rest/v1/product_price_tiers?id=eq.'+encodeURIComponent(btn.dataset.tierDel),{method:'DELETE'});await erpRenderCrud('products')}catch(err){message($('view'),'Não foi possível excluir: '+err.message);btn.disabled=false}})};$('tierSave').onclick=async()=>{const productId=$('tierProduct').value,min=Number($('tierMinQty').value),price=Number($('tierPrice').value);if(!productId||!Number.isFinite(min)||min<=0||!Number.isFinite(price)||price<0){message($('view'),'Informe produto, quantidade mínima e preço válidos.');return}const button=$('tierSave');button.disabled=true;try{await api('/rest/v1/product_price_tiers',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:{company_id:companyId,product_id:productId,min_quantity:min,unit_price:price,is_active:true,created_by:session.user.id}});message($('view'),'Faixa de atacado salva.');await erpRenderCrud('products')}catch(err){message($('view'),'Não foi possível salvar: '+err.message);button.disabled=false}};drawTiers()}if(page==='finance'&&!options.readOnly){const type=$('erpForm').elements.entry_type,category=$('erpForm').elements.dre_category_id;const sync=()=>{const allowed=erpDreCategories.filter(x=>x.entry_type===type.value);const current=category.value;category.innerHTML='<option value="">Selecione a classificação gerencial</option>'+allowed.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(geiDreGroupLabel(x.dre_group))+'</option>').join('');if(allowed.some(x=>x.id===current))category.value=current};type.addEventListener('change',sync);sync();}if(page==='products'){erpInitBarcode();const photo=$('productPhoto');photo?.addEventListener('change',()=>{const file=photo.files?.[0],preview=$('productPhotoPreview');if(!preview)return;if(!file){preview.innerHTML='';return}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){message($('view'),'A foto deve ser JPG, PNG ou WEBP e ter até 5 MB.');photo.value='';preview.innerHTML='';return}const url=URL.createObjectURL(file);preview.innerHTML='<img src="'+url+'" alt="Prévia do produto" style="width:112px;height:112px;object-fit:cover;border-radius:12px;margin-top:8px">'})}if(page==='documents'){const f=document.createElement('div');f.className='field';f.innerHTML='<label>Anexar arquivo (PDF ou imagem, até 10 MB)</label><input id="documentFile" type="file" accept=".pdf,image/*"><small class="muted">O arquivo ficará privado e vinculado à empresa.</small>';$('erpForm').querySelector('.grid').appendChild(f)}$('erpCancel').onclick=()=>erpReset();erpDraw();if(page==='finance'){const cashButton=document.createElement('button');cashButton.type='button';cashButton.className='alt';cashButton.textContent='Caixa e contas';cashButton.onclick=()=>setPage('cash');const healthButton=document.createElement('button');healthButton.type='button';healthButton.className='alt';healthButton.textContent='Saúde financeira';healthButton.onclick=()=>setPage('health');const financeToolbar=$('erpSearch')?.parentElement;if(financeToolbar){if(geiModuleEnabled('pdv'))financeToolbar.appendChild(cashButton);financeToolbar.appendChild(healthButton)}const sum=erpRows.reduce((a,r)=>{const n=Number(r.amount||0);if(r.status==='pending'&&r.entry_type==='income')a.toReceive+=n;if(r.status==='pending'&&r.entry_type==='expense')a.toPay+=n;if(r.status==='pending'&&erpEffectiveDueDate(r)<erpToday())a.overdue+=n;if(r.status==='paid'&&r.entry_type==='income')a.received+=n;if(r.status==='paid'&&r.entry_type==='expense')a.paid+=n;return a},{toReceive:0,toPay:0,overdue:0,received:0,paid:0});const panel=document.createElement('div');panel.className='grid';panel.innerHTML='<div class="card"><span class="muted">A receber</span><div class="metric">'+erpMoney(sum.toReceive)+'</div></div><div class="card"><span class="muted">A pagar</span><div class="metric">'+erpMoney(sum.toPay)+'</div></div><div class="card"><span class="muted">Recebido</span><div class="metric">'+erpMoney(sum.received)+'</div></div><div class="card"><span class="muted">Pago</span><div class="metric">'+erpMoney(sum.paid)+'</div></div><div class="card"><span class="muted">Vencido</span><div class="metric">'+erpMoney(sum.overdue)+'</div></div>';const search=$('erpSearch').parentElement;search.parentElement.insertBefore(panel,search)}}catch(e){erpPageShell(c.title,c.desc,'<div class="err">'+esc(e.message)+'</div>')}}
function erpBrazilDateFromDate(date){if(!(date instanceof Date)||Number.isNaN(date.getTime()))return '';const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);const part=type=>parts.find(p=>p.type===type)?.value||'';return part('year')+'-'+part('month')+'-'+part('day')}
function erpToday(){return erpBrazilDateFromDate(new Date())}
function erpDisplayDate(value){if(!value)return '—';const d=new Date(value+'T12:00:00');return Number.isNaN(d.getTime())?esc(value):d.toLocaleDateString('pt-BR')}
function erpLocalDateFromTimestamp(value){if(!value)return '';const d=new Date(value);if(Number.isNaN(d.getTime()))return '';return erpBrazilDateFromDate(d)}
function erpSaleLocalDate(sale){return erpLocalDateFromTimestamp(sale?.created_at)||sale?.sale_date||''}
function erpSaleMonthKey(sale){return erpMonthKey(erpSaleLocalDate(sale))}
function erpEffectiveDueDate(entry){return entry?.source_type?(erpLocalDateFromTimestamp(entry.created_at)||entry.due_date):entry?.due_date}
function erpDraw(){
 const c=ERP[erpPage],target=$('erpTable');if(!c||!target)return;
 const q=($('erpSearch')?.value||'').toLowerCase(),type=$('financeType')?.value||'',status=$('financeStatus')?.value||'',today=erpToday();
 const rows=erpRows.filter(r=>JSON.stringify(r).toLowerCase().includes(q)&&(!type||r.entry_type===type)&&(!status||(status==='overdue'?r.status==='pending'&&erpEffectiveDueDate(r)<today:r.status===status)));
 let extraHead='',extraCells=()=>'',headers=c.fields.slice(0,5);
 if(erpPage==='products'){extraHead='<th>Preço de venda</th><th>Saldo atual</th><th>Estoque mínimo</th><th>Tipo</th><th>Situação</th>';extraCells=r=>'<td>'+erpMoney(r.sale_price)+'</td><td>'+(r.is_bundle?'Por composição':Number(r.stock_quantity||0).toLocaleString('pt-BR')+' '+esc(r.unit||'un'))+'</td><td>'+Number(r.min_stock||0).toLocaleString('pt-BR')+' '+esc(r.unit||'un')+'</td><td>'+(r.is_bundle?'<span class="success-text">Combo</span>':'Produto')+'</td><td>'+(r.is_bundle?'<span class="success-text">Componentes</span>':(Number(r.stock_quantity||0)<=Number(r.min_stock||0)?'<span class="danger-text">Estoque baixo</span>':'<span class="success-text">Normal</span>'))+'</td>'}
 if(erpPage==='finance'){extraHead='<th>Situação</th><th>Origem</th>';extraCells=r=>'<td>'+((r.status==='pending'&&erpEffectiveDueDate(r)<today)?'<span class="danger-text">Vencido</span>':esc(erpFmt(r.status)))+'</td><td>'+ (r.source_type?esc(r.source_type==='sale'?'Venda vinculada':'Compra vinculada'):'Manual')+'</td>'}
 if(erpPage==='documents'){extraHead='<th>Anexo</th>';extraCells=r=>'<td>'+ (r.storage_path?'Anexado':'Sem arquivo')+'</td>'}
 target.innerHTML=rows.length?'<div class="tablewrap"><table><thead><tr>'+headers.map(f=>'<th>'+f[1]+'</th>').join('')+extraHead+'<th>Ações</th></tr></thead><tbody>'+rows.map(r=>'<tr data-row-id="'+r.id+'">'+headers.map(f=>{let v=r[f[0]];if(f[0].includes('price')||f[0]==='amount')v=erpMoney(v);else if(f[0]==='active')v=v?'Sim':'Não';else if(f[0]==='is_active')v=v?'Ativo':'Inativo';else if(f[0]==='category_id')v=erpCategories.find(x=>x.id===v)?.name||'—';else if(f[2]==='date')v=erpDisplayDate(f[0]==='due_date'?erpEffectiveDueDate(r):v);else v=erpFmt(v);return '<td>'+esc(v)+'</td>'}).join('')+extraCells(r)+'<td><div class="actions">'+(erpReadOnly?'<span class="muted">Consulta</span>':(erpPage==='finance'&&r.source_type?'<span class="muted">Vinculado</span>':'<button class="alt small" data-edit="'+r.id+'">Editar</button>'+(['owner','admin'].includes(companyRole)?'<button class="danger small" data-delete="'+r.id+'">Excluir</button>':'')))+(erpPage==='finance'&&!erpReadOnly?'<button class="alt small" data-status-toggle="'+r.id+'">'+((r.status==='paid'||r.status==='cancelled')?'Reabrir':'Marcar '+(r.entry_type==='income'?'recebido':'pago'))+'</button>':'')+(erpPage==='documents'&&r.storage_path?'<button class="alt small" data-open="'+esc(r.storage_path)+'">Abrir arquivo</button>':'')+'</div></td></tr>').join('')+'</tbody></table></div>':'<div class="card empty">Nenhum registro cadastrado.</div>';
 target.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>erpEdit(b.dataset.edit));
 target.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>erpDelete(b.dataset.delete));
 target.querySelectorAll('[data-status-toggle]').forEach(b=>b.onclick=async()=>{const row=erpRows.find(x=>x.id===b.dataset.statusToggle);if(!row)return;const nextStatus=(row.status==='paid'||row.status==='cancelled')?'pending':'paid';b.disabled=true;try{await api('/rest/v1/financial_entries?id=eq.'+row.id,{method:'PATCH',body:{status:nextStatus,paid_at:nextStatus==='pending'?null:new Date().toISOString()}});await erpRenderCrud('finance')}catch(e){message($('view'),'Não foi possível atualizar o pagamento: '+e.message);b.disabled=false}});
 target.querySelectorAll('[data-open]').forEach(b=>b.onclick=async()=>{try{await erpOpenDocument(b.dataset.open)}catch(e){message($('view'),'Arquivo: '+e.message)}});
}
async function erpUploadDocument(file){if(!file)return null;if(!(file.type==='application/pdf'||['image/jpeg','image/png','image/webp'].includes(file.type)))throw Error('Formato não permitido. Use PDF, JPG, PNG ou WEBP.');if(file.size>10*1024*1024)throw Error('O arquivo ultrapassa 10 MB.');if(!(file.type==='application/pdf'||file.type.startsWith('image/')))throw Error('Envie um PDF ou uma imagem.');const safe=file.name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100)||'documento';const path=companyId+'/'+crypto.randomUUID()+'-'+safe;const response=await fetch(SUPABASE_URL+'/storage/v1/object/company-documents/'+path,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':file.type||'application/octet-stream','x-upsert':'false'},body:file});if(!response.ok){const raw=await response.text();throw Error(raw||'Falha ao enviar arquivo.')}return path}
async function erpOpenDocument(path){const tab=window.open('about:blank','_blank');if(!tab)throw Error('Permita abrir nova guia para visualizar o anexo.');try{const response=await fetch(SUPABASE_URL+'/storage/v1/object/sign/company-documents/'+path,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300})});const data=await response.json();if(!response.ok)throw Error(data.message||'Não foi possível abrir o arquivo.');tab.location.href=SUPABASE_URL+'/storage/v1'+data.signedURL}catch(e){if(tab&&!tab.closed)tab.close();throw e}}
async function erpSave(e){e.preventDefault();const c=ERP[erpPage],fd=new FormData(e.target),id=fd.get('id'),payload={},oldRow=id?erpRows.find(x=>x.id===id):null;let uploadedPath=null,saved=false;if(!id){payload.company_id=companyId;payload.created_by=session.user.id;}for(const f of c.fields){let v=fd.get(f[0]);if(f[2]==='number')v=v===''?0:Number(v);if(f[0]==='active'||f[0]==='is_active'||f[0]==='is_bundle')v=v==='true';payload[f[0]]=v===''?null:v}if(erpPage==='finance'){const category=erpDreCategories.find(item=>item.id===payload.dre_category_id&&item.entry_type===payload.entry_type);if(!category)throw Error('Selecione uma categoria gerencial compatível com receita ou despesa.');payload.category=category.name;}try{if(erpPage==='products'){const selected=erpCategories.find(c=>c.id===payload.category_id);payload.category=selected?.name||null;const photo=$('productPhoto')?.files?.[0];if(photo){if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>5*1024*1024)throw Error('A foto deve ser JPG, PNG ou WEBP e ter até 5 MB.');uploadedPath=await erpUploadDocument(photo);payload.image_path=uploadedPath}else if(oldRow?.image_path)payload.image_path=oldRow.image_path}if(erpPage==='documents'){const file=$('documentFile')?.files?.[0];if(file){uploadedPath=await erpUploadDocument(file);payload.storage_path=uploadedPath}}if(id)await api('/rest/v1/'+c.table+'?id=eq.'+id,{method:'PATCH',body:payload});else await api('/rest/v1/'+c.table,{method:'POST',body:payload});saved=true;if(erpPage==='documents'&&oldRow?.storage_path&&uploadedPath&&oldRow.storage_path!==uploadedPath){await fetch(SUPABASE_URL+'/storage/v1/object/company-documents/'+oldRow.storage_path,{method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}})}await erpRenderCrud(erpPage)}catch(err){if(uploadedPath&&!saved){await fetch(SUPABASE_URL+'/storage/v1/object/company-documents/'+uploadedPath,{method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}}).catch(()=>{})}message($('view'),'Não foi possível salvar: '+err.message)}}
function erpEdit(id){const c=ERP[erpPage],r=erpRows.find(x=>x.id===id),form=$('erpForm');form.elements.id.value=id;for(const f of c.fields){let el=form.elements[f[0]];if(el)el.value=r[f[0]]??''}if(erpPage==='products'&&r.image_path){const preview=$('productPhotoPreview');if(preview){const path=r.image_path;fetch(SUPABASE_URL+'/storage/v1/object/sign/company-documents/'+path,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600})}).then(x=>x.json()).then(d=>{if(d.signedURL&&preview.isConnected)preview.innerHTML='<img src="'+SUPABASE_URL+'/storage/v1'+d.signedURL+'" alt="Foto atual do produto" style="width:112px;height:112px;object-fit:cover;border-radius:12px;margin-top:8px">'}).catch(()=>{})}} $('erpSave').textContent='Salvar alterações';$('erpCancel').style.display='inline-block';form.scrollIntoView({behavior:'smooth',block:'start'})}
function erpReset(){const f=$('erpForm');f.reset();f.elements.id.value='';$('erpSave').textContent='Cadastrar';$('erpCancel').style.display='none'}
async function erpDelete(id){if(!confirm('Excluir este registro?'))return;try{const row=erpRows.find(x=>x.id===id);if(erpPage==='documents'&&row?.storage_path){const rm=await fetch(SUPABASE_URL+'/storage/v1/object/company-documents/'+row.storage_path,{method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}});if(!rm.ok){const raw=await rm.text();throw Error('Não foi possível remover o arquivo: '+raw)}}await api('/rest/v1/'+ERP[erpPage].table+'?id=eq.'+id,{method:'DELETE'});await erpRenderCrud(erpPage)}catch(e){const detail=erpPage==='categories'&&/foreign key|23503|referenced/i.test(e.message)?'Não é possível excluir esta categoria porque ela está vinculada a um ou mais produtos. Marque-a como inativa.':e.message;message($('view'),'Não foi possível excluir: '+detail)}}
async function erpRenderStock(options={}){const readOnly=!!options.readOnly;erpPage='stock';try{const [products,moves,batches]=await Promise.all([erpLoad('products'),erpLoad('stock_movements'),erpLoad('stock_batches')]);const activeStock=products.filter(p=>p.active&&Number(p.stock_quantity)>0);const stockUnits=activeStock.reduce((n,p)=>n+Number(p.stock_quantity||0),0);const stockCost=activeStock.reduce((n,p)=>n+Number(p.stock_quantity||0)*Number(p.cost_price||0),0);const stockRetail=activeStock.reduce((n,p)=>n+Number(p.stock_quantity||0)*Number(p.sale_price||0),0);const stockPotential=stockRetail-stockCost;const stockValuation='<section class="gei-kpis" style="margin-bottom:16px"><article class="gei-kpi"><span>Valor investido no estoque</span><strong>'+erpMoney(stockCost)+'</strong><small>Quantidade atual × custo unitário</small></article><article class="gei-kpi"><span>Valor potencial de venda</span><strong>'+erpMoney(stockRetail)+'</strong><small>Quantidade atual × preço de venda</small></article><article class="gei-kpi"><span>Diferença bruta potencial</span><strong>'+erpMoney(stockPotential)+'</strong><small>Antes de despesas, impostos e perdas</small></article><article class="gei-kpi"><span>Unidades em estoque</span><strong>'+stockUnits.toLocaleString("pt-BR")+'</strong><small>'+activeStock.length+' produto(s) ativo(s) com saldo</small></article></section><section class="card"><h3>Valor de cada produto no estoque</h3><p class="muted">Estimativa baseada no saldo atual e nos preços cadastrados. Não representa dinheiro disponível nem lucro realizado.</p><div class="tablewrap"><table><thead><tr><th>Produto</th><th>Qtd.</th><th>Custo un.</th><th>Valor investido</th><th>Venda un.</th><th>Venda potencial</th></tr></thead><tbody>'+activeStock.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+Number(p.stock_quantity||0).toLocaleString("pt-BR")+'</td><td>'+erpMoney(p.cost_price)+'</td><td>'+erpMoney(Number(p.stock_quantity||0)*Number(p.cost_price||0))+'</td><td>'+erpMoney(p.sale_price)+'</td><td>'+erpMoney(Number(p.stock_quantity||0)*Number(p.sale_price||0))+'</td></tr>').join('')+'</tbody></table></div></section>';erpPageShell('Estoque e movimentações','Consulte o valor das mercadorias e registre entradas, saídas e ajustes.',''+stockValuation+'<div class="card '+(readOnly?'hidden':'')+'"><form id="stockForm"><div class="grid"><div class="field"><label>Produto</label><input id="pdvProductSearch" type="search" placeholder="Buscar produto pelo nome ou código"><div id="pdvProductGrid" class="pdv-product-grid"></div><select name="product_id" required>'+products.map(p=>'<option value="'+p.id+'">'+esc(p.name)+' (saldo '+p.stock_quantity+' '+esc(p.unit)+')</option>').join('')+'</select></div><div class="field"><label>Movimento</label><select name="movement_type"><option value="in">Entrada</option><option value="out">Saída</option><option value="adjustment">Ajustar saldo para</option></select></div><div class="field"><label>Quantidade</label><input name="quantity" type="number" step="0.001" min="0" required></div><div class="field"><label>Custo unitário (R$)</label><input name="unit_cost" type="number" step="0.01" min="0" value="0"></div><div class="field"><label>Observação</label><input name="note"></div></div><button>Registrar movimentação</button></form></div><section class="card"><h3>Receber lote com validade</h3><p class="muted">Registre lote, vencimento e quantidade. O recebimento gera a entrada no estoque na mesma operação.</p><form id="stockBatchForm" class="'+(readOnly?'hidden':'')+'"><div class="grid"><div class="field"><label>Produto</label><select name="product_id" required>'+products.filter(p=>p.active).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select></div><div class="field"><label>Código do lote</label><input name="batch_code" maxlength="80" placeholder="Opcional"></div><div class="field"><label>Data de validade</label><input name="expires_on" type="date" min="'+new Date().toISOString().slice(0,10)+'" required></div><div class="field"><label>Quantidade recebida</label><input name="quantity" type="number" step="0.001" min="0.001" required></div><div class="field"><label>Custo unitário (R$)</label><input name="unit_cost" type="number" step="0.0001" min="0" value="0"></div><div class="field"><label>Observação</label><input name="note" maxlength="240"></div></div><button type="submit">Receber lote e atualizar estoque</button></form><div class="tablewrap"><table><thead><tr><th>Produto</th><th>Lote</th><th>Validade</th><th>Saldo do lote</th><th>Status</th></tr></thead><tbody>'+(batches.filter(b=>Number(b.quantity_remaining)>0).sort((a,b)=>String(a.expires_on).localeCompare(String(b.expires_on))).map(b=>{const days=Math.ceil((new Date(b.expires_on+'T00:00:00')-new Date(new Date().toISOString().slice(0,10)+'T00:00:00'))/86400000);const status=days<0?'Vencido':days<=30?'Vence em até 30 dias':'Em dia';return '<tr><td>'+esc(products.find(p=>p.id===b.product_id)?.name||'Produto')+'</td><td>'+esc(b.batch_code||'—')+'</td><td>'+new Date(b.expires_on+'T12:00:00').toLocaleDateString('pt-BR')+'</td><td>'+Number(b.quantity_remaining).toLocaleString('pt-BR')+'</td><td>'+status+'</td></tr>'}).join('')||'<tr><td colspan="5">Nenhum lote com saldo registrado.</td></tr>')+'</tbody></table></div></section><div id="stockTable"></div>');if(!readOnly){$('stockForm').elements.movement_type.onchange=e=>{$('stockForm').elements.quantity.min=e.target.value==='adjustment'?'0':'0.001';$('stockForm').elements.quantity.value=e.target.value==='adjustment'?'0':'1'};$('stockForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api('/rest/v1/rpc/record_stock_movement',{method:'POST',body:{p_company_id:companyId,p_product_id:f.get('product_id'),p_movement_type:f.get('movement_type'),p_quantity:Number(f.get('quantity')),p_unit_cost:Number(f.get('unit_cost')||0),p_note:f.get('note')||null}});await erpRenderStock()}catch(err){message($('view'),'Movimentação não registrada: '+err.message)}}};$('stockBatchForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api('/rest/v1/rpc/receive_stock_batch',{method:'POST',body:{p_company_id:companyId,p_product_id:f.get('product_id'),p_batch_code:f.get('batch_code')||null,p_expires_on:f.get('expires_on'),p_quantity:Number(f.get('quantity')),p_unit_cost:Number(f.get('unit_cost')||0),p_note:f.get('note')||null}});await erpRenderStock()}catch(err){message($('view'),'Lote não recebido: '+err.message)}};$('stockTable').innerHTML=moves.length?'<div class="tablewrap"><table><thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Quantidade</th><th>Observação</th></tr></thead><tbody>'+moves.map(m=>'<tr><td>'+new Date(m.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td><td>'+esc(products.find(p=>p.id===m.product_id)?.name||'Produto')+'</td><td>'+erpFmt(m.movement_type)+'</td><td>'+m.quantity+'</td><td>'+esc(m.note||'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="card empty">Nenhuma movimentação registrada.</div>'}catch(e){erpPageShell('Movimentações de estoque','Entradas, saídas e ajustes','<div class="notice">Cadastre produtos primeiro. '+esc(e.message)+'</div>')}}
async function erpRenderSales(options={}){const readOnly=!!options.readOnly;erpPage='sales';try{const pdvEnabled=geiModuleEnabled('pdv');const [products,customers,sales,saleItems,cashAccounts,cashSessions,categories,profiles,bundleItems,priceTiers]=await Promise.all([erpLoad('products'),erpLoad('customers'),erpLoad('sales'),erpLoad('sale_items'),pdvEnabled?api('/rest/v1/cash_accounts?select=id,name,account_type&company_id=eq.'+companyId+'&is_active=eq.true&order=name.asc'):Promise.resolve([]),pdvEnabled?api('/rest/v1/cash_sessions?select=id,account_id&company_id=eq.'+companyId+'&status=eq.open&order=opened_at.desc'):Promise.resolve([]),erpLoad('product_categories'),api('/rest/v1/company_business_profiles?select=business_type&company_id=eq.'+encodeURIComponent(companyId)+'&limit=1').catch(()=>[]),api('/rest/v1/product_bundle_items?select=parent_product_id,component_product_id,quantity&company_id=eq.'+encodeURIComponent(companyId)).catch(()=>[]),api('/rest/v1/product_price_tiers?select=product_id,min_quantity,unit_price&company_id=eq.'+encodeURIComponent(companyId)+'&is_active=eq.true&order=min_quantity.desc').catch(()=>[])]);const activeProducts=products.filter(p=>p.active);if(pdvEnabled&&!readOnly){try{localStorage.setItem('gei360:offline-pdv:'+String(session?.user?.id||'unknown')+':'+companyId,JSON.stringify({company_id:companyId,saved_at:new Date().toISOString(),pdv_enabled:true,products:activeProducts.map(p=>({id:p.id,name:p.name,barcode:p.barcode||null,sku:p.sku||null,sale_price:Number(p.sale_price||0),stock_quantity:Number(p.stock_quantity||0),min_stock:Number(p.min_stock||0),unit:p.unit||'un',is_bundle:!!p.is_bundle,active:!!p.active})),cash_accounts:cashAccounts,cash_sessions:cashSessions,bundle_items:bundleItems}));}catch(cacheError){console.warn('G.E.I360: não foi possível atualizar o catálogo offline.',cacheError)}}const bundleByParent=new Map();bundleItems.forEach(row=>{if(!bundleByParent.has(row.parent_product_id))bundleByParent.set(row.parent_product_id,[]);bundleByParent.get(row.parent_product_id).push(row)});const productById=new Map(products.map(p=>[p.id,p]));const bundleAvailable=p=>{const parts=bundleByParent.get(p.id);if(!parts?.length)return p.is_bundle?0:Number(p.stock_quantity||0);return Math.min(...parts.map(part=>{const component=productById.get(part.component_product_id);return component?Math.floor((Number(component.stock_quantity||0)/Number(part.quantity||1))*1000)/1000:0}))};const openCashSessions=cashSessions;const availableCashAccounts=cashAccounts.filter(a=>openCashSessions.some(s=>s.account_id===a.id));let cart=[];const productOptions=activeProducts.map(p=>'<option value="'+p.id+'" data-price="'+p.sale_price+'" data-stock="'+bundleAvailable(p)+'">'+esc(p.name)+(p.is_bundle?' · COMBO':'')+' — '+erpMoney(p.sale_price)+' (disponível '+bundleAvailable(p)+')</option>').join('');const pdvLowStock=activeProducts.filter(p=>!p.is_bundle&&Number(p.stock_quantity||0)<=Number(p.min_stock||0));
const pdvSoldUnits=new Map();saleItems.forEach(item=>{const key=item.product_id;pdvSoldUnits.set(key,(pdvSoldUnits.get(key)||0)+Number(item.quantity||0))});
const pdvTopProducts=[...pdvSoldUnits.entries()].map(([id,qty])=>({product:activeProducts.find(p=>p.id===id),qty})).filter(x=>x.product).sort((a,b)=>b.qty-a.qty).slice(0,3);
const pdvTopProductIds=new Set(pdvTopProducts.map(x=>x.product.id));
const pdvLowStockIds=new Set(pdvLowStock.map(p=>p.id));
let pdvFilter='all';
const pdvRecentSales=[...sales].sort((a,b)=>new Date(b.created_at||b.sale_date||0)-new Date(a.created_at||a.sale_date||0)).slice(0,3);
const pdvInsightsMarkup='<section class="pdv-intelligence" aria-label="Inteligência comercial"><div class="pdv-intelligence-head"><div><span class="pdv-eyebrow">G.E.I360 · VISÃO DO CAIXA</span><h3>Operação inteligente</h3><p>Indicadores calculados com os dados desta empresa.</p></div><span class="pdv-live-dot">Dados da empresa</span></div><div class="pdv-insight-grid"><article class="pdv-insight-card"><span>Produtos ativos</span><strong>'+activeProducts.length+'</strong><small>Disponíveis no catálogo</small></article><article class="pdv-insight-card '+(pdvLowStock.length?'is-alert':'')+'"><span>Estoque baixo</span><strong>'+pdvLowStock.length+'</strong><small>Produtos no mínimo ou abaixo</small></article><article class="pdv-insight-card"><span>Vendas registradas</span><strong>'+sales.length+'</strong><small>Histórico desta empresa</small></article><article class="pdv-insight-card"><span>Clientes cadastrados</span><strong>'+customers.length+'</strong><small>Base de relacionamento</small></article></div><div class="pdv-intelligence-lists"><div class="pdv-intelligence-list"><h4>Mais vendidos</h4>'+(pdvTopProducts.length?'<ul>'+pdvTopProducts.map(x=>'<li><span>'+esc(x.product.name)+'</span><b>'+x.qty.toLocaleString('pt-BR')+' un.</b></li>').join('')+'</ul>':'<p>As vendas de produtos aparecerão aqui conforme forem registradas.</p>')+'</div><div class="pdv-intelligence-list"><h4>Últimas vendas</h4>'+(pdvRecentSales.length?'<ul>'+pdvRecentSales.map(x=>'<li><span>Venda #'+esc(String(x.id).slice(0,8))+'</span><b>'+erpMoney(x.total_amount||x.total||0)+'</b></li>').join('')+'</ul>':'<p>Nenhuma venda registrada até o momento.</p>')+'</div><div class="pdv-intelligence-list '+(pdvLowStock.length?'is-alert':'')+'"><h4>Atenção ao estoque</h4>'+(pdvLowStock.length?'<ul>'+pdvLowStock.slice(0,4).map(x=>'<li><span>'+esc(x.name)+'</span><b>'+Number(x.stock_quantity||0)+' / mín. '+Number(x.min_stock||0)+'</b></li>').join('')+'</ul>':'<p>Nenhum alerta de estoque mínimo.</p>')+'</div></div></section>';
erpPageShell('Vendas','Monte um carrinho com vários produtos. Ao finalizar, todos os itens são registrados e baixados do estoque na mesma operação.',pdvInsightsMarkup+'<div class="card '+(readOnly?'hidden':'')+'"><form id="saleForm" class="pdv-workspace"><div class="grid"><div class="field"><label>Cliente</label><select name="customer_id"><option value="">Consumidor não identificado</option>'+customers.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')+'</select></div><div class="field"><label>Forma de pagamento</label><select name="payment_method" required><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit">Cartão de débito</option><option value="credit">Cartão de crédito</option><option value="transfer">Transferência</option><option value="other">Outro</option></select></div><div class="field hidden" id="saleCashChangeField"><label>Valor recebido em dinheiro (R$)</label><input name="cash_received" type="number" min="0" step="0.01" value="0"></div><div class="field hidden" id="saleChangeDisplay"><label>Troco</label><strong id="saleChangeValue">R$ 0,00</strong></div>'+(pdvEnabled?'<div class="field" id="saleCashAccountField"><label>Conta / caixa de recebimento</label><select name="cash_account_id"><option value="">Selecione um caixa aberto</option>'+availableCashAccounts.map(a=>'<option value="'+a.id+'">'+esc(a.name)+'</option>').join('')+'</select>'+(availableCashAccounts.length?'':'<small class="muted">Nenhum caixa aberto. Acesse Financeiro → Caixa e contas para cadastrar uma conta e abrir o caixa.</small>')+'</div>':'')+'<div class="field"><label id="saleCatalogTitle">Catálogo de produtos — toque para adicionar</label><div class="pdv-scan-field"><label for="saleBarcodeScan">Leitura rápida no caixa</label><input id="saleBarcodeScan" type="text" inputmode="none" autocomplete="off" placeholder="Passe o código no leitor e aguarde o bip/Enter" aria-describedby="saleBarcodeStatus"><small id="saleBarcodeStatus" class="muted" role="status" aria-live="polite">Leitor USB/Bluetooth: aponte para o campo e leia o código.</small><div id="saleBarcodeFeedback" class="notice pdv-scan-feedback" role="status" aria-live="assertive">Aguardando leitura de produto…</div><div class="toolbar"><label class="muted"><input id="saleBarcodeSound" type="checkbox" checked> Som</label><label class="muted"><input id="saleBarcodeVibration" type="checkbox" checked> Vibração</label></div><div class="toolbar"><button type="button" class="alt small" id="saleCameraStart">Ler pela câmera</button><button type="button" class="alt small" id="saleCameraStop">Parar câmera</button></div><video id="saleBarcodeVideo" class="hidden" playsinline muted style="width:100%;max-width:360px;border-radius:10px"></video></div><input id="saleProductSearch" type="search" placeholder="Buscar produto manualmente pelo nome ou código"><div id="saleCategoryTiles" class="pdv-category-tiles" aria-label="Setores e categorias"></div><select id="saleCategoryFilter" class="hidden"><option value="">Todas as categorias</option></select><div class="pdv-quick-filters" role="group" aria-label="Filtros rápidos do catálogo"><button type="button" data-pdv-filter="all" aria-pressed="true">Todos</button><button type="button" data-pdv-filter="best" aria-pressed="false">Mais vendidos</button><button type="button" data-pdv-filter="low" aria-pressed="false">Estoque baixo</button></div><div id="saleProductGrid" class="pdv-product-grid"></div><label>Produto (lista)</label><select name="product_id" required>'+(productOptions||'<option value="">Cadastre produtos ativos primeiro</option>')+'</select></div><div class="field"><label>Quantidade</label><input name="quantity" type="number" step="0.001" min="0.001" value="1" required></div></div><button type="button" id="addSaleItem" '+(!activeProducts.length?'disabled':'')+'>Adicionar ao carrinho</button><div id="saleCart" class="tablewrap" style="margin-top:14px"></div><div class="grid" style="margin-top:12px"><div class="field"><label>Desconto total (R$)</label><input name="discount" type="number" min="0" step="0.01" value="0"></div><div class="field"><label>Observações</label><input name="notes"></div></div><div id="saleTotals" class="notice">Subtotal: R$ 0,00 · Total: R$ 0,00</div><button id="finishSale" '+(!activeProducts.length?'disabled':'')+'>Finalizar venda</button></form></div><div id="salesTable"></div>');const priceForQty=(product,quantity)=>{const tier=priceTiers.filter(t=>t.product_id===product.id&&Number(t.min_quantity)<=quantity).sort((a,b)=>Number(b.min_quantity)-Number(a.min_quantity))[0];return tier?Number(tier.unit_price):Number(product.sale_price)};const addProductToCart=(product,qty=1)=>{if(!product||!Number.isFinite(qty)||qty<=0){message($('view'),'Selecione um produto e informe uma quantidade válida.');return}const existing=cart.find(x=>x.product_id===product.id),newQty=qty+(existing?existing.quantity:0),available=bundleAvailable(product);if(newQty>available){message($('view'),'Quantidade maior que a disponibilidade calculada de '+product.name+'. Disponível: '+available+'.');return}if(existing){existing.quantity=newQty;existing.unit_price=priceForQty(product,newQty)}else cart.push({product_id:product.id,name:product.name,quantity:qty,unit_price:priceForQty(product,qty),isBundle:!!product.is_bundle});renderCart()};const renderCart=()=>{const el=$('saleCart'),totals=$('saleTotals');if(!el||!totals)return;const subtotal=cart.reduce((sum,item)=>sum+Math.round(item.quantity*item.unit_price*100)/100,0);const discount=Number(new FormData($('saleForm')).get('discount')||0);el.innerHTML=cart.length?'<table><thead><tr><th>Produto</th><th>Qtd.</th><th>Unitário</th><th>Total</th><th></th></tr></thead><tbody>'+cart.map((item,i)=>'<tr><td>'+esc(item.name)+'</td><td><div class="pdv-quantity-control"><button type="button" class="secondary" data-qty-down="'+i+'" aria-label="Diminuir quantidade">−</button><b>'+item.quantity+'</b><button type="button" class="secondary" data-qty-up="'+i+'" aria-label="Aumentar quantidade">+</button></div></td><td>'+erpMoney(item.unit_price)+'</td><td>'+erpMoney(item.quantity*item.unit_price)+'</td><td><button type="button" data-remove="'+i+'" class="secondary">Remover</button></td></tr>').join('')+'</tbody></table>':'<div class="empty">Nenhum produto no carrinho. Toque em um produto para começar.</div>';const total=subtotal-discount;totals.textContent='Subtotal: '+erpMoney(subtotal)+' · Desconto: '+erpMoney(discount)+' · Total: '+erpMoney(total);const changeValue=$('saleChangeValue');if(changeValue){const received=Number(new FormData($('saleForm')).get('cash_received')||0);changeValue.textContent=erpMoney(Math.max(0,received-total));}el.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=()=>{cart.splice(Number(btn.dataset.remove),1);renderCart()});el.querySelectorAll('[data-qty-up]').forEach(btn=>btn.onclick=()=>{const item=cart[Number(btn.dataset.qtyUp)],product=activeProducts.find(p=>p.id===item?.product_id);if(item&&product&&item.quantity+1<=bundleAvailable(product)){item.quantity+=1;item.unit_price=priceForQty(product,item.quantity);renderCart()}else if(item)message($('view'),'Quantidade máxima disponível no estoque: '+Number(product?.stock_quantity||0)+'.')});el.querySelectorAll('[data-qty-down]').forEach(btn=>btn.onclick=()=>{const index=Number(btn.dataset.qtyDown),item=cart[index];if(!item)return;if(item.quantity<=1)cart.splice(index,1);else item.quantity-=1;const product=activeProducts.find(p=>p.id===item?.product_id);if(item&&product)item.unit_price=priceForQty(product,item.quantity);renderCart()});};if(!readOnly){const form=$('saleForm');const syncCashAccountField=()=>{const method=form.elements.payment_method.value,field=$('saleCashAccountField'),cashField=$('saleCashChangeField'),changeDisplay=$('saleChangeDisplay');if(field)field.classList.toggle('hidden',method==='credit'||method==='debit');if(cashField)cashField.classList.toggle('hidden',method!=='cash');if(changeDisplay)changeDisplay.classList.toggle('hidden',method!=='cash');};form.elements.payment_method.onchange=()=>{syncCashAccountField();renderCart()};form.elements.cash_received?.addEventListener('input',renderCart);syncCashAccountField();$('addSaleItem').onclick=()=>{const f=new FormData(form),product=activeProducts.find(p=>p.id===f.get('product_id')),qty=Number(f.get('quantity'));addProductToCart(product,qty)};form.elements.discount.oninput=renderCart;const grid=$('saleProductGrid'),search=$('saleProductSearch'),categoryFilter=$('saleCategoryFilter'),categoryTiles=$('saleCategoryTiles');const profileType=profiles?.[0]?.business_type||'other';const catalogSector=profileType;const categoryById=new Map((categories||[]).map(c=>[String(c.id),c]));const productCategoryName=p=>{const linked=categoryById.get(String(p.category_id||''));return linked?.name||p.category||'Sem categoria'};const categoryGroups=[...new Map(activeProducts.map(p=>{const name=productCategoryName(p);return [name,{name,id:p.category_id?String(p.category_id):'name:'+name,count:0}]})).values()];categoryGroups.forEach(group=>group.count=activeProducts.filter(p=>productCategoryName(p)===group.name).length);categoryGroups.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));let selectedCategory='';const catalogTitle=$('saleCatalogTitle');if(catalogTitle)catalogTitle.textContent=catalogSector==='grocery'?'Setores do mercado — toque para abrir':catalogSector==='restaurant'?'Cardápio — escolha uma categoria':catalogSector==='bakery'?'Categorias da padaria — toque para abrir':catalogSector==='services'?'Serviços — escolha uma categoria':catalogSector==='construction'?'Materiais e serviços da obra — escolha uma categoria':catalogSector==='distributor'?'Catálogo de atacado — escolha uma categoria':catalogSector==='ecommerce'?'Vitrine da loja virtual — escolha uma categoria':'Departamentos — escolha uma categoria';const drawCategoryTiles=()=>{if(!categoryTiles)return;categoryTiles.innerHTML='<button type="button" class="pdv-category-tile '+(!selectedCategory?'is-active':'')+'" data-category=""><span class="pdv-category-symbol">▦</span><b>Todos</b><small>'+activeProducts.length+' produtos</small></button>'+categoryGroups.map(group=>'<button type="button" class="pdv-category-tile '+(selectedCategory===group.name?'is-active':'')+'" data-category="'+esc(group.name)+'"><span class="pdv-category-symbol">'+(catalogSector==='restaurant'||catalogSector==='bakery'?'🍽️':catalogSector==='grocery'?'🛒':catalogSector==='services'?'🛠️':catalogSector==='construction'?'🏗️':catalogSector==='distributor'?'📦':'▤')+'</span><b>'+esc(group.name)+'</b><small>'+group.count+' produtos</small></button>').join('');categoryTiles.querySelectorAll('[data-category]').forEach(btn=>btn.onclick=()=>{selectedCategory=btn.dataset.category;categoryFilter.value=selectedCategory;drawCategoryTiles();drawProductGrid()})};categoryFilter.innerHTML='<option value="">Todas as categorias</option>'+categoryGroups.map(group=>'<option value="'+esc(group.name)+'">'+esc(group.name)+'</option>').join('');const drawProductGrid=()=>{const term=(search?.value||'').trim().toLocaleLowerCase('pt-BR'),cat=selectedCategory;const matches=activeProducts.filter(p=>(!cat||productCategoryName(p)===cat)&&(pdvFilter==='all'||(pdvFilter==='best'&&pdvTopProductIds.has(p.id))||(pdvFilter==='low'&&pdvLowStockIds.has(p.id)))&&(p.name+' '+(p.sku||'')+' '+(p.barcode||'')+' '+productCategoryName(p)).toLocaleLowerCase('pt-BR').includes(term));grid.innerHTML=matches.map(p=>'<button type="button" class="pdv-product-tile" data-pdv-product="'+p.id+'"><span class="pdv-product-image" id="sale-photo-'+p.id+'">'+(p.image_path?'Carregando foto':'📦')+'</span><span class="pdv-product-meta">'+esc(productCategoryName(p))+(p.is_bundle?' · COMBO':'')+'</span><b>'+esc(p.name)+'</b><strong>'+erpMoney(p.sale_price)+'</strong><small>'+bundleAvailable(p).toLocaleString('pt-BR')+' disponíveis</small><span class="pdv-add-hint">＋ Adicionar</span></button>').join('')||'<div class="empty">Nenhum produto encontrado nesta categoria.</div>';grid.querySelectorAll('[data-pdv-product]').forEach(btn=>btn.onclick=()=>addProductToCart(activeProducts.find(p=>p.id===btn.dataset.pdvProduct),Number(form.elements.quantity.value||1)));matches.filter(p=>p.image_path).forEach(p=>fetch(SUPABASE_URL+'/storage/v1/object/sign/company-documents/'+p.image_path,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600})}).then(r=>r.json()).then(d=>{const slot=$('sale-photo-'+p.id);if(d.signedURL&&slot)slot.innerHTML='<img src="'+SUPABASE_URL+'/storage/v1'+d.signedURL+'" alt="'+esc(p.name)+'">'}).catch(()=>{}))};search?.addEventListener('input',drawProductGrid);
const saleScan=$('saleBarcodeScan'),saleScanStatus=$('saleBarcodeStatus');
const saleSound=$('saleBarcodeSound'),saleVibration=$('saleBarcodeVibration');
if(saleSound){saleSound.checked=localStorage.getItem('gei360_scan_sound')!=='off';saleSound.onchange=()=>localStorage.setItem('gei360_scan_sound',saleSound.checked?'on':'off');}
if(saleVibration){saleVibration.checked=localStorage.getItem('gei360_scan_vibration')!=='off';saleVibration.onchange=()=>localStorage.setItem('gei360_scan_vibration',saleVibration.checked?'on':'off');}
if(saleScan){saleScan.addEventListener('keydown',event=>{if(event.key!=='Enter')return;event.preventDefault();const code=saleScan.value.trim();if(!code)return;const product=activeProducts.find(p=>String(p.barcode||'').trim()===code||String(p.sku||'').trim().toLocaleLowerCase('pt-BR')===code.toLocaleLowerCase('pt-BR'));if(!product){if(saleScanStatus)saleScanStatus.textContent='Código '+code+' não encontrado. Confira o cadastro do produto.';erpBarcodeShowFeedback('Código não cadastrado: '+code,false);saleScan.select();return;}const quantity=Number(form.elements.quantity.value||1),before=cart.reduce((n,x)=>n+x.quantity,0);addProductToCart(product,quantity);const after=cart.reduce((n,x)=>n+x.quantity,0);if(after>before){if(saleScanStatus)saleScanStatus.textContent=product.name+' adicionado ao carrinho.';erpBarcodeShowFeedback('✓ '+product.name+' adicionado · '+after+' unidade(s) no carrinho');erpBarcodeConfirm();saleScan.value='';saleScan.focus();}else {if(saleScanStatus)saleScanStatus.textContent='Não foi possível adicionar '+product.name+'. Confira o estoque disponível.';erpBarcodeShowFeedback('Estoque insuficiente para '+product.name,false);}});}
erpStartOperationalCamera('saleBarcodeVideo','saleBarcodeStatus','saleCameraStart','saleCameraStop',code=>{
 const product=activeProducts.find(p=>String(p.barcode||'').trim()===code||String(p.sku||'').trim().toLocaleLowerCase('pt-BR')===code.toLocaleLowerCase('pt-BR'));
 if(!product){if(saleScanStatus)saleScanStatus.textContent='Código '+code+' não cadastrado. Confira o produto.';erpBarcodeShowFeedback('Código não cadastrado: '+code,false);return false;}
 const quantity=Number(form.elements.quantity.value||1),before=cart.reduce((n,x)=>n+x.quantity,0);
 addProductToCart(product,quantity);
 const after=cart.reduce((n,x)=>n+x.quantity,0);
 if(after>before){if(saleScanStatus)saleScanStatus.textContent=product.name+' adicionado ao carrinho.';erpBarcodeShowFeedback('✓ '+product.name+' adicionado · '+after+' unidade(s) no carrinho');return true;}
 else {if(saleScanStatus)saleScanStatus.textContent='Estoque insuficiente para '+product.name+'.';erpBarcodeShowFeedback('Estoque insuficiente para '+product.name,false);return false;}
});
categoryFilter?.addEventListener('change',()=>{selectedCategory=categoryFilter.value;drawCategoryTiles();drawProductGrid()});drawCategoryTiles();form.querySelectorAll('[data-pdv-filter]').forEach(btn=>btn.addEventListener('click',()=>{pdvFilter=btn.dataset.pdvFilter;form.querySelectorAll('[data-pdv-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===btn)));drawProductGrid()}));drawProductGrid();form.onsubmit=async e=>{e.preventDefault();if(!cart.length){message($('view'),'Adicione pelo menos um produto ao carrinho.');return}const f=new FormData(form),discount=Number(f.get('discount')||0),subtotal=cart.reduce((sum,item)=>sum+Math.round(item.quantity*item.unit_price*100)/100,0);if(!Number.isFinite(discount)||discount<0||discount>subtotal){message($('view'),'O desconto deve ser válido e não pode superar o subtotal.');return}if(f.get('payment_method')==='cash'&&(!Number.isFinite(Number(f.get('cash_received')))||Number(f.get('cash_received'))<subtotal-discount)){message($('view'),'O valor recebido em dinheiro precisa cobrir o total da venda.');return}const selectedCashSession=openCashSessions.find(s=>s.account_id===f.get('cash_account_id'));if(pdvEnabled&&!['credit','debit'].includes(f.get('payment_method'))&&!selectedCashSession){message($('view'),'Abra um caixa em Financeiro → Caixa e contas antes de finalizar a venda.');return}const finish=$('finishSale');finish.disabled=true;try{if(pdvEnabled){
 const checkoutKey=form.dataset.checkoutKey||(form.dataset.checkoutKey=crypto.randomUUID());
 const checkout=await api('/rest/v1/rpc/create_sale_cart_checkout',{method:'POST',body:{
  p_company_id:companyId,
  p_customer_id:f.get('customer_id')||null,
  p_items:cart.map(item=>({product_id:item.product_id,quantity:item.quantity})),
  p_discount:discount,
  p_notes:f.get('notes')||null,
  p_checkout_key:checkoutKey,
  p_payment_method:f.get('payment_method'),
  p_cash_account_id:selectedCashSession?f.get('cash_account_id'):null,
  p_cash_session_id:selectedCashSession?.id||null,
  p_cash_received:Number(f.get('cash_received')||0)
 }});
 message($('view'),['credit','debit'].includes(f.get('payment_method'))?'Venda registrada. O cartão ficou em A receber, aguardando a liquidação da operadora.':'Venda registrada; estoque, caixa e financeiro atualizados na mesma operação.','success');
 await erpRenderSales();
 return;
}
const saleResult=await api('/rest/v1/rpc/create_sale_cart',{method:'POST',body:{p_company_id:companyId,p_customer_id:f.get('customer_id')||null,p_items:cart.map(item=>({product_id:item.product_id,quantity:item.quantity})),p_discount:discount,p_notes:f.get('notes')||null}});const paymentLabels={pix:'Pix',cash:'Dinheiro',debit:'Cartão de débito',credit:'Cartão de crédito',transfer:'Transferência',other:'Outro'};try{if(f.get('payment_method')==='credit'){const pendingEntry=await api('/rest/v1/financial_entries?company_id=eq.'+companyId+'&source_type=eq.sale&source_id=eq.'+encodeURIComponent(saleResult.id),{method:'PATCH',headers:{Prefer:'return=representation'},body:{payment_method:'Cartão de crédito',notes:'Venda no cartão de crédito; aguarda liquidação da operadora.'}});if(!Array.isArray(pendingEntry)||pendingEntry.length!==1)throw Error('A venda foi criada, mas não foi possível classificar o recebimento pendente.');}else{const updatedEntries=await api('/rest/v1/financial_entries?company_id=eq.'+companyId+'&source_type=eq.sale&source_id=eq.'+encodeURIComponent(saleResult.id),{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'paid',paid_at:new Date().toISOString(),payment_method:paymentLabels[f.get('payment_method')]||'Outro',notes:'Recebimento confirmado no Caixa G.EI360'}});if(!Array.isArray(updatedEntries)||updatedEntries.length!==1)throw Error('O lançamento automático da venda não foi localizado para confirmação.');}}catch(financeError){message($('view'),'Venda registrada e estoque baixado, mas o recebimento não foi lançado no Financeiro. Faça a conferência antes de fechar o caixa: '+financeError.message);await erpRenderSales();return}message($('view'),f.get('payment_method')==='credit'?'Venda registrada. O valor do cartão de crédito ficou em A receber; confirme pelo Caixa quando a operadora depositar.':(pdvEnabled?'Venda registrada, estoque baixado e recebimento lançado no caixa e no Financeiro.':'Venda registrada, estoque atualizado e recebimento lançado no Financeiro.'),'success');await erpRenderSales()}catch(err){message($('view'),'Não foi possível registrar a venda: '+err.message)}finally{if($('finishSale'))$('finishSale').disabled=false}};renderCart()}$('salesTable').innerHTML=sales.length?'<div class="tablewrap"><table><thead><tr><th>Número</th><th>Data</th><th>Itens</th><th>Total</th><th>Situação</th><th>Comprovante</th></tr></thead><tbody>'+sales.map(s=>'<tr><td>#'+s.sale_number+'</td><td>'+erpDisplayDate(erpSaleLocalDate(s))+'</td><td>'+saleItems.filter(x=>x.sale_id===s.id).map(x=>esc(x.description)+' × '+x.quantity).join('<br>')+'</td><td>'+erpMoney(s.total)+'</td><td>'+erpFmt(s.status)+'</td><td><button type="button" class="secondary" data-share-sale="'+s.id+'">Enviar pelo WhatsApp</button></td></tr>').join('')+'</tbody></table></div>':'<div class="card empty">Nenhuma venda registrada.</div>';document.querySelectorAll('[data-share-sale]').forEach(btn=>btn.onclick=async()=>{const sale=sales.find(s=>s.id===btn.dataset.shareSale);if(!sale)return;const items=saleItems.filter(x=>x.sale_id===sale.id);const lines=items.map(x=>'• '+x.description+' — '+x.quantity+' × '+erpMoney(x.unit_price)+' = '+erpMoney(x.line_total));let payment='';try{const rows=await api('/rest/v1/financial_entries?select=payment_method,status&company_id=eq.'+companyId+'&source_type=eq.sale&source_id=eq.'+encodeURIComponent(sale.id));if(Array.isArray(rows)&&rows[0])payment='Pagamento: '+(rows[0].payment_method||'não informado')+' ('+(rows[0].status==='paid'?'recebido':rows[0].status==='pending'?'pendente':'registrado')+')'}catch(e){}const receipt=['G.E.I360','Comprovante de venda #'+sale.sale_number,erpDisplayDate(erpSaleLocalDate(sale)),...lines,'TOTAL: '+erpMoney(sale.total),payment,'Obrigado pela preferência!'].filter(Boolean).join('\n');window.open('https://wa.me/?text='+encodeURIComponent(receipt),'_blank','noopener,noreferrer')})}catch(e){erpPageShell('Vendas','Registro de vendas','<div class="notice">Cadastre produtos antes de vender. '+esc(e.message)+'</div>')}}
async function erpRenderHealth(){
 try{
  const [sales,entries]=await Promise.all([erpLoad('sales'),erpLoad('financial_entries')]);
  const today=erpToday(),now=new Date(),weekday=(now.getDay()+6)%7,weekStart=new Date(now);weekStart.setDate(now.getDate()-weekday);
  const weekKey=erpBrazilDateFromDate(weekStart),monthKey=today.slice(0,7);
  const confirmed=sales.filter(s=>s.status==='confirmed');
  const paid=entries.filter(e=>e.status==='paid');
  const periods=[
   {key:'day',label:'Hoje',test:d=>d===today},
   {key:'week',label:'Esta semana',test:d=>d>=weekKey&&d<=today},
   {key:'month',label:'Este mês',test:d=>d.slice(0,7)===monthKey}
  ];
  const totals=periods.map(p=>{const rows=paid.filter(e=>{const d=erpLocalDateFromTimestamp(e.paid_at||e.created_at)||e.due_date||'';return p.test(d)});const income=rows.filter(e=>e.entry_type==='income').reduce((n,e)=>n+Number(e.amount||0),0);const expense=rows.filter(e=>e.entry_type==='expense').reduce((n,e)=>n+Number(e.amount||0),0);const salesTotal=confirmed.filter(s=>{const d=erpSaleLocalDate(s);return p.test(d)}).reduce((n,s)=>n+Number(s.total||0),0);return {label:p.label,income,expense,result:income-expense,salesTotal}});
  const pendingIn=entries.filter(e=>e.entry_type==='income'&&e.status==='pending').reduce((n,e)=>n+Number(e.amount||0),0);
  const pendingOut=entries.filter(e=>e.entry_type==='expense'&&e.status==='pending').reduce((n,e)=>n+Number(e.amount||0),0);
  const month=totals[2],tone=month.result>0?'good':month.result<0?'alert':'info';
  erpPageShell('Saúde financeira','Acompanhamento diário, semanal e mensal com base nos lançamentos efetivamente registrados.', '<div class="card"><span class="muted">Resultado de caixa do mês</span><div class="metric">'+erpMoney(month.result)+'</div><b class="'+(tone==='good'?'success-text':tone==='alert'?'danger-text':'')+'">'+(month.result>0?'Saldo positivo nos lançamentos pagos':month.result<0?'Atenção: saídas pagas superam entradas pagas':'Sem resultado líquido de caixa no período')+'</b><p class="muted">Este é um indicador de fluxo de caixa, não lucro contábil ou DRE.</p></div><div class="grid">'+totals.map(x=>'<div class="card"><b>'+x.label+'</b><p class="muted">Vendas: '+erpMoney(x.salesTotal)+'</p><div>Entradas pagas: <b>'+erpMoney(x.income)+'</b></div><div>Saídas pagas: <b>'+erpMoney(x.expense)+'</b></div><div>Resultado de caixa: <b>'+erpMoney(x.result)+'</b></div></div>').join('')+'</div><div class="grid"><div class="card"><span class="muted">A receber</span><div class="metric">'+erpMoney(pendingIn)+'</div></div><div class="card"><span class="muted">A pagar</span><div class="metric">'+erpMoney(pendingOut)+'</div></div></div><div class="notice">Os valores dependem dos lançamentos cadastrados. Impostos, taxas, custo das mercadorias, perdas e lucro líquido contábil ainda precisam de classificação e apuração próprias. Não use este resumo como cálculo fiscal.</div>');
 }catch(e){erpPageShell('Saúde financeira','Resumo gerencial','<div class="err">Não foi possível calcular os indicadores: '+esc(e.message)+'</div>')}
}
async function erpRenderReports(){
 try{
  const [products,sales,entries,customers,suppliers,saleItems]=await Promise.all([erpLoad('products'),erpLoad('sales'),erpLoad('financial_entries'),erpLoad('customers'),erpLoad('suppliers'),erpLoad('sale_items')]);
  const today=erpToday(),active=products.filter(p=>p.active),confirmed=sales.filter(s=>s.status==='confirmed');
  const income=entries.filter(x=>x.entry_type==='income'&&x.status==='paid').reduce((a,x)=>a+Number(x.amount||0),0);
  const expense=entries.filter(x=>x.entry_type==='expense'&&x.status==='paid').reduce((a,x)=>a+Number(x.amount||0),0);
  const toReceive=entries.filter(x=>x.entry_type==='income'&&x.status==='pending').reduce((a,x)=>a+Number(x.amount||0),0);
  const toPay=entries.filter(x=>x.entry_type==='expense'&&x.status==='pending').reduce((a,x)=>a+Number(x.amount||0),0);
  const overdue=entries.filter(x=>x.status==='pending'&&erpEffectiveDueDate(x)<today).reduce((a,x)=>a+Number(x.amount||0),0);
  const low=active.filter(p=>Number(p.stock_quantity)<=Number(p.min_stock));
  const confirmedIds=new Set(confirmed.map(s=>s.id));
  const abcTotals=new Map();
  saleItems.filter(item=>confirmedIds.has(item.sale_id)&&item.product_id).forEach(item=>{
   const current=abcTotals.get(item.product_id)||{quantity:0,revenue:0};
   current.quantity+=Number(item.quantity||0);
   current.revenue+=Number(item.line_total??(Number(item.quantity||0)*Number(item.unit_price||0)));
   abcTotals.set(item.product_id,current);
  });
  const abcRows=Array.from(abcTotals.entries()).map(([id,value])=>({product:products.find(p=>p.id===id),...value}))
   .filter(row=>row.product).sort((a,b)=>b.revenue-a.revenue);
  const abcGrand=abcRows.reduce((sum,row)=>sum+row.revenue,0);
  let abcAccum=0;
  abcRows.forEach(row=>{abcAccum+=row.revenue;row.cumulative=abcGrand?abcAccum/abcGrand*100:0;row.class=row.cumulative<=80?'A':row.cumulative<=95?'B':'C'});
  erpPageShell('Relatórios gerenciais','Indicadores operacionais e financeiros da empresa selecionada','<div class="toolbar"><button type="button" id="exportReport">Exportar resumo CSV</button></div><div class="grid"><div class="card"><span class="muted">Produtos ativos</span><div class="metric">'+active.length+'</div></div><div class="card"><span class="muted">Clientes</span><div class="metric">'+customers.length+'</div></div><div class="card"><span class="muted">Fornecedores</span><div class="metric">'+suppliers.length+'</div></div><div class="card"><span class="muted">Vendas confirmadas</span><div class="metric">'+confirmed.length+'</div></div><div class="card"><span class="muted">Recebido</span><div class="metric">'+erpMoney(income)+'</div></div><div class="card"><span class="muted">Pago</span><div class="metric">'+erpMoney(expense)+'</div></div><div class="card"><span class="muted">A receber</span><div class="metric">'+erpMoney(toReceive)+'</div></div><div class="card"><span class="muted">A pagar</span><div class="metric">'+erpMoney(toPay)+'</div></div><div class="card"><span class="muted">Vencido</span><div class="metric">'+erpMoney(overdue)+'</div></div><div class="card"><span class="muted">Resultado recebido</span><div class="metric">'+erpMoney(income-expense)+'</div></div></div><div class="card"><b>Produtos no nível mínimo ou abaixo</b><p>'+(low.length?low.map(p=>esc(p.name)+' — saldo '+Number(p.stock_quantity||0)+' / mínimo '+Number(p.min_stock||0)).join('<br>'):'Nenhum produto em alerta.')+'</p></div><section class="card"><b>Curva ABC de produtos</b><p class="muted">Classificação por faturamento das vendas confirmadas: A até 80% acumulado, B até 95%, C restante. Considera itens vinculados a produtos cadastrados.</p>'+(abcRows.length?'<div class="tablewrap"><table><thead><tr><th>Classe</th><th>Produto</th><th>Qtd. vendida</th><th>Faturamento</th><th>% acumulado</th></tr></thead><tbody>'+abcRows.map(row=>'<tr><td><b>'+row.class+'</b></td><td>'+esc(row.product.name)+'</td><td>'+row.quantity.toLocaleString("pt-BR")+'</td><td>'+erpMoney(row.revenue)+'</td><td>'+row.cumulative.toLocaleString("pt-BR",{maximumFractionDigits:1})+'%</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Ainda não há vendas confirmadas com itens de produtos para calcular a Curva ABC.</div>')+'</section><div class="notice">Relatório operacional. Valores dependem dos lançamentos registrados e não substituem contabilidade ou demonstrações fiscais oficiais.</div>');
  $('exportReport').onclick=()=>{
   const rows=[['Indicador','Valor'],['Produtos ativos',active.length],['Clientes',customers.length],['Fornecedores',suppliers.length],['Vendas confirmadas',confirmed.length],['Recebido',income.toFixed(2)],['Pago',expense.toFixed(2)],['A receber',toReceive.toFixed(2)],['A pagar',toPay.toFixed(2)],['Vencido',overdue.toFixed(2)],['Resultado recebido',(income-expense).toFixed(2)],[],['Produtos em nível mínimo','Saldo','Estoque mínimo'],...low.map(p=>[p.name,p.stock_quantity,p.min_stock])];
   const csv='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
   const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download='gei360-relatorio-'+erpToday()+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  };
 }catch(e){erpPageShell('Relatórios gerenciais','Indicadores operacionais','<div class="err">Não foi possível gerar o relatório: '+esc(e.message)+'</div>')}
}

async function erpRenderPurchases(options={}){const readOnly=!!options.readOnly;erpPage='purchases';try{const [products,suppliers,orders,orderItems]=await Promise.all([erpLoad('products'),erpLoad('suppliers'),erpLoad('purchase_orders'),erpLoad('purchase_order_items')]);const activeProducts=products.filter(p=>p.active);let cart=[];const productOptions=activeProducts.map(p=>'<option value="'+p.id+'" data-stock="'+p.stock_quantity+'">'+esc(p.name)+' — saldo '+p.stock_quantity+'</option>').join('');erpPageShell('Compras e recebimento','Monte um recebimento com vários produtos. Ao confirmar, o estoque aumenta, o custo médio de compra é recalculado e a despesa é lançada no Financeiro automaticamente.','<div class="card '+(readOnly?'hidden':'')+'"><form id="purchaseForm"><div class="field"><label>Importar nota fiscal eletrônica (XML)</label><input id="purchaseNfeXml" type="file" accept=".xml,text/xml,application/xml"><small class="muted">Lê itens de XML de NF-e/NFC-e. Confira produtos, quantidades e custos antes de confirmar o recebimento.</small><div id="purchaseXmlStatus" class="muted"></div></div><div class="pdv-scan-field"><label for="purchaseBarcodeScan">Leitura rápida no recebimento</label><input id="purchaseBarcodeScan" type="text" inputmode="none" autocomplete="off" placeholder="Passe o código no leitor e aguarde Enter" aria-describedby="purchaseBarcodeStatus"><small id="purchaseBarcodeStatus" class="muted" role="status" aria-live="polite">Leitor USB/Bluetooth: leia o código para incluir o produto na entrada.</small><div class="toolbar"><button type="button" class="alt small" id="purchaseCameraStart">Ler pela câmera</button><button type="button" class="alt small" id="purchaseCameraStop">Parar câmera</button></div><video id="purchaseBarcodeVideo" class="hidden" playsinline muted style="width:100%;max-width:360px;border-radius:10px"></video></div><div class="grid"><div class="field"><label>Fornecedor</label><select name="supplier_id"><option value="">Não informado</option>'+suppliers.map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join('')+'</select></div><div class="field"><label>Produto</label><select name="product_id" required>'+(productOptions||'<option value="">Cadastre produtos ativos primeiro</option>')+'</select></div><div class="field"><label>Quantidade recebida</label><input name="quantity" type="number" min="0.001" step="0.001" value="1" required></div><div class="field"><label>Custo unitário (R$)</label><input name="unit_cost" type="number" min="0" step="0.01" value="0" required></div></div><button type="button" id="addPurchaseItem" '+(!activeProducts.length?'disabled':'')+'>Adicionar ao recebimento</button><div id="purchaseCart" class="tablewrap" style="margin-top:14px"></div><div class="field" style="margin-top:12px"><label>Observações</label><input name="notes"></div><div id="purchaseTotals" class="notice">Total: R$ 0,00</div><button id="finishPurchase" '+(!activeProducts.length?'disabled':'')+'>Confirmar recebimento e atualizar estoque</button></form></div><div id="purchaseTable"></div>');const xmlInput=$('purchaseNfeXml');if(xmlInput&&!readOnly){xmlInput.onchange=async()=>{const file=xmlInput.files&&xmlInput.files[0];if(!file)return;if(file.size>5*1024*1024){message($('view'),'XML acima de 5 MB.');xmlInput.value='';return}try{const xmlText=await file.text(),doc=new DOMParser().parseFromString(xmlText,'application/xml');if(doc.querySelector('parsererror'))throw Error('O arquivo não é um XML válido.');const nodes=[...doc.getElementsByTagNameNS('*','det')];if(!nodes.length)throw Error('Não encontrei itens de produtos neste XML de NF-e.');let imported=0,unmatched=[];for(const det of nodes){const prod=det.getElementsByTagNameNS('*','prod')[0];if(!prod)continue;const val=tag=>{const el=prod.getElementsByTagNameNS('*',tag)[0];return el?el.textContent.trim():''};const code=val('cProd'),ean=val('cEAN'),name=val('xProd'),qty=Number(val('qCom')),cost=Number(val('vUnCom'));if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(cost)||cost<0)continue;const product=activeProducts.find(p=>(ean&&ean!=='SEM GTIN'&&p.barcode===ean)||(code&&p.sku===code)||(name&&p.name.trim().toLowerCase()===name.trim().toLowerCase()));if(!product){unmatched.push(name||code||'Item sem descrição');continue}const existing=cart.find(x=>x.product_id===product.id);if(existing){const totalQty=existing.quantity+qty;existing.unit_cost=(existing.quantity*existing.unit_cost+qty*cost)/totalQty;existing.quantity=totalQty}else cart.push({product_id:product.id,name:product.name,quantity:qty,unit_cost:cost});imported++}renderCart();const status=$('purchaseXmlStatus');status.textContent=imported+' item(ns) reconhecido(s) e incluído(s). '+(unmatched.length?unmatched.length+' item(ns) precisam ser cadastrados ou adicionados manualmente: '+unmatched.slice(0,5).join('; '):'Todos os itens foram reconhecidos.');if(!imported)message($('view'),'Nenhum produto do XML correspondeu ao cadastro. Confira SKU, código de barras ou nome.')}catch(err){message($('view'),'Não foi possível importar o XML: '+err.message)}finally{xmlInput.value=''}}};const renderCart=()=>{const el=$('purchaseCart'),totals=$('purchaseTotals');if(!el||!totals)return;const total=cart.reduce((sum,x)=>sum+x.quantity*x.unit_cost,0);el.innerHTML=cart.length?'<table><thead><tr><th>Produto</th><th>Qtd.</th><th>Custo unit.</th><th>Total</th><th></th></tr></thead><tbody>'+cart.map((x,i)=>'<tr><td>'+esc(x.name)+'</td><td>'+x.quantity+'</td><td>'+erpMoney(x.unit_cost)+'</td><td>'+erpMoney(x.quantity*x.unit_cost)+'</td><td><button type="button" data-remove="'+i+'" class="secondary">Remover</button></td></tr>').join('')+'</tbody></table>':'<div class="empty">Nenhum produto adicionado.</div>';totals.textContent='Total do recebimento: '+erpMoney(total);el.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=()=>{cart.splice(Number(btn.dataset.remove),1);renderCart()})};if(!readOnly){const form=$('purchaseForm');$('addPurchaseItem').onclick=()=>{const f=new FormData(form),product=activeProducts.find(p=>p.id===f.get('product_id')),qty=Number(f.get('quantity')),cost=Number(f.get('unit_cost'));if(!product||!Number.isFinite(qty)||qty<=0||!Number.isFinite(cost)||cost<0){message($('view'),'Confira produto, quantidade e custo.');return}const existing=cart.find(x=>x.product_id===product.id);if(existing){const nextQty=existing.quantity+qty;existing.unit_cost=(existing.quantity*existing.unit_cost+qty*cost)/nextQty;existing.quantity=nextQty}else cart.push({product_id:product.id,name:product.name,quantity:qty,unit_cost:cost});renderCart()};form.onsubmit=async e=>{e.preventDefault();if(!cart.length){message($('view'),'Adicione pelo menos um produto ao recebimento.');return}const f=new FormData(form),btn=$('finishPurchase');btn.disabled=true;try{await api('/rest/v1/rpc/receive_purchase_cart',{method:'POST',body:{p_company_id:companyId,p_supplier_id:f.get('supplier_id')||null,p_items:cart.map(x=>({product_id:x.product_id,quantity:x.quantity,unit_cost:x.unit_cost})),p_notes:f.get('notes')||null}});message($('view'),'Recebimento registrado e estoque atualizado.');await erpRenderPurchases()}catch(err){message($('view'),'Não foi possível registrar o recebimento: '+err.message)}finally{if($('finishPurchase'))$('finishPurchase').disabled=false}};renderCart();
const purchaseScan=$('purchaseBarcodeScan'),purchaseScanStatus=$('purchaseBarcodeStatus');
if(purchaseScan){purchaseScan.addEventListener('keydown',event=>{if(event.key!=='Enter')return;event.preventDefault();const code=purchaseScan.value.trim();if(!code)return;const product=activeProducts.find(p=>String(p.barcode||'').trim()===code||String(p.sku||'').trim().toLocaleLowerCase('pt-BR')===code.toLocaleLowerCase('pt-BR'));if(!product){if(purchaseScanStatus)purchaseScanStatus.textContent='Código '+code+' não encontrado. Confira o cadastro do produto.';purchaseScan.select();return;}const existing=cart.find(x=>x.product_id===product.id);if(existing)existing.quantity+=1;else cart.push({product_id:product.id,name:product.name,quantity:1,unit_cost:Number(product.cost_price||0)});form.elements.product_id.value=product.id;form.elements.quantity.value='1';form.elements.unit_cost.value=Number(product.cost_price||0);renderCart();if(purchaseScanStatus)purchaseScanStatus.textContent=product.name+' incluído no recebimento. Ajuste quantidade e custo se necessário.';purchaseScan.value='';purchaseScan.focus();});}
erpStartOperationalCamera('purchaseBarcodeVideo','purchaseBarcodeStatus','purchaseCameraStart','purchaseCameraStop',code=>{
 const product=activeProducts.find(p=>String(p.barcode||'').trim()===code||String(p.sku||'').trim().toLocaleLowerCase('pt-BR')===code.toLocaleLowerCase('pt-BR'));
 if(!product){if(purchaseBarcodeStatus)purchaseBarcodeStatus.textContent='Código '+code+' não cadastrado. Confira o produto.';return false;}
 const existing=cart.find(x=>x.product_id===product.id);
 if(existing)existing.quantity+=1;else cart.push({product_id:product.id,name:product.name,quantity:1,unit_cost:Number(product.cost_price||0)});
 form.elements.product_id.value=product.id;form.elements.quantity.value='1';form.elements.unit_cost.value=Number(product.cost_price||0);
 renderCart();if(purchaseBarcodeStatus)purchaseBarcodeStatus.textContent=product.name+' incluído no recebimento. Ajuste quantidade e custo se necessário.';return true;
});
} $('purchaseTable').innerHTML=orders.length?'<div class="tablewrap"><table><thead><tr><th>Pedido</th><th>Data</th><th>Itens recebidos</th><th>Total</th><th>Situação</th></tr></thead><tbody>'+orders.map(o=>'<tr><td>#'+o.order_number+'</td><td>'+erpDisplayDate(erpLocalDateFromTimestamp(o.received_at||o.created_at))+'</td><td>'+orderItems.filter(x=>x.purchase_order_id===o.id).map(x=>{const p=products.find(y=>y.id===x.product_id);return esc(p?p.name:'Produto')+' × '+x.quantity}).join('<br>')+'</td><td>'+erpMoney(o.total)+'</td><td>'+erpFmt(o.status)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="card empty">Nenhuma compra registrada.</div>'}catch(e){erpPageShell('Compras e recebimento','Entrada de mercadorias','<div class="notice">Cadastre produtos primeiro. '+esc(e.message)+'</div>')}}
let geiDreAutoRefreshTimer=null,geiDreLoading=false;let erpBarcodeStream=null,erpBarcodeTimer=null;
function erpStopBarcode(){if(erpBarcodeTimer){clearInterval(erpBarcodeTimer);erpBarcodeTimer=null}if(erpBarcodeStream){erpBarcodeStream.getTracks().forEach(t=>t.stop());erpBarcodeStream=null}['barcodeVideo','saleBarcodeVideo','purchaseBarcodeVideo'].forEach(id=>{const v=$(id);if(v){v.pause();v.srcObject=null;v.classList.add('hidden')}})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)erpStopBarcode()});
document.addEventListener('pagehide',erpStopBarcode);

function erpBarcodePrepareAudio(){
 try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(AudioCtx&&!window.__geiBarcodeAudio){window.__geiBarcodeAudio=new AudioCtx()}if(window.__geiBarcodeAudio?.state==='suspended')window.__geiBarcodeAudio.resume().catch(()=>{});}catch(error){}
}
function erpBarcodeConfirm(){
 try{
  const sound=$('saleBarcodeSound'),vibration=$('saleBarcodeVibration');
  const soundOn=sound?sound.checked:localStorage.getItem('gei360_scan_sound')!=='off';
  const vibrationOn=vibration?vibration.checked:localStorage.getItem('gei360_scan_vibration')!=='off';
  if(soundOn){
   erpBarcodePrepareAudio();
   const ctx=window.__geiBarcodeAudio; if(ctx){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(1250,ctx.currentTime);gain.gain.setValueAtTime(0.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(0.16,ctx.currentTime+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.105);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+0.11);}
  }
  if(vibrationOn&&navigator.vibrate)navigator.vibrate(65);
 }catch(error){}
}
function erpBarcodeShowFeedback(messageText,success=true){
 const box=$('saleBarcodeFeedback');if(!box)return;
 box.textContent=messageText;
 box.className='notice pdv-scan-feedback '+(success?'is-success':'is-error');
 box.style.fontSize='1.05rem';box.style.fontWeight='700';box.style.minHeight='48px';box.style.display='flex';box.style.alignItems='center';box.style.padding='12px';
 box.style.background=success?'#eaf8ef':'#fff0f0';box.style.color=success?'#14532d':'#991b1b';
}
async function erpStartOperationalCamera(videoId,statusId,startButtonId,stopButtonId,onCode){
 const video=$(videoId),status=$(statusId),start=$(startButtonId),stop=$(stopButtonId);
 if(!video||!status||!start)return;
 const stopCamera=()=>{if(erpBarcodeTimer){clearInterval(erpBarcodeTimer);erpBarcodeTimer=null}if(erpBarcodeStream){erpBarcodeStream.getTracks().forEach(track=>track.stop());erpBarcodeStream=null}video.pause();video.srcObject=null;video.classList.add('hidden');};
 if(stop)stop.onclick=()=>{stopCamera();status.textContent='Câmera desligada.'};
 start.onclick=async()=>{
  erpBarcodePrepareAudio();
  stopCamera();
  if(!('BarcodeDetector' in window)){status.textContent='Este navegador não oferece leitura de código pela câmera. Use leitor USB/Bluetooth ou digite o código.';return;}
  if(!navigator.mediaDevices?.getUserMedia){status.textContent='A câmera não está disponível neste navegador.';return;}
  try{
   const supported=await window.BarcodeDetector.getSupportedFormats?.();
   const wanted=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf'];
   const formats=Array.isArray(supported)?wanted.filter(x=>supported.includes(x)):[];
   const detector=formats.length?new window.BarcodeDetector({formats}):new window.BarcodeDetector();
   erpBarcodeStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   video.srcObject=erpBarcodeStream;video.classList.remove('hidden');await video.play();
   status.textContent='Aponte a câmera para o código de barras.';
   let busy=false,lastCode='',lastSeenAt=0;
   erpBarcodeTimer=setInterval(async()=>{
    if(busy||!video.isConnected||video.readyState<2)return;
    busy=true;
    try{
     const found=await detector.detect(video),value=found?.[0]?.rawValue?String(found[0].rawValue).trim():'',now=Date.now();
     if(value){
      if(value!==lastCode||now-lastSeenAt>1300){
       lastCode=value;
       status.textContent='Código lido: '+value;
       const accepted=await onCode(value);
       if(accepted!==false)erpBarcodeConfirm();
       status.textContent+=' Câmera continua ativa; retire o produto da imagem para ler o próximo.';
      }
      lastSeenAt=now;
     }else if(lastCode&&now-lastSeenAt>1100){lastCode='';}
    }catch(error){}finally{busy=false}
   },250);
   status.textContent='Câmera ativa. Mostre um produto por vez; retire-o da imagem antes de ler o próximo.';
  }catch(error){stopCamera();status.textContent=error?.name==='NotAllowedError'?'Permita o acesso à câmera nas configurações do navegador.':'Não foi possível abrir a câmera neste aparelho.';}
 };
}

async function erpInitBarcode(){
 const b=$('scanBarcode');
 if(!b)return;
 b.onclick=async()=>{
  const status=$('barcodeStatus'),video=$('barcodeVideo'),form=$('erpForm');
  const field=form&&form.elements?form.elements.barcode:null;
  if(!status||!video||!field)return;
  if(!('BarcodeDetector' in window)){
   status.textContent='Leitura automática indisponível neste navegador. Digite o código ou use leitor USB/Bluetooth.';
   return;
  }
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
   status.textContent='Este navegador não disponibiliza acesso à câmera. Digite o código ou use leitor USB/Bluetooth.';
   return;
  }
  try{
   erpStopBarcode();
   let detector;
   if(typeof window.BarcodeDetector.getSupportedFormats==='function'){
    const supported=await window.BarcodeDetector.getSupportedFormats();
    const desired=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf'];
    const formats=desired.filter(format=>supported.includes(format));
    detector=formats.length?new window.BarcodeDetector({formats}):new window.BarcodeDetector();
   }else{
    detector=new window.BarcodeDetector();
   }
   erpBarcodeStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   video.srcObject=erpBarcodeStream;
   video.muted=true;
   video.setAttribute('playsinline','');
   video.classList.remove('hidden');
   await video.play();
   status.textContent='Aponte a câmera para o código.';
   let scanning=false;
   erpBarcodeTimer=setInterval(async()=>{
    if(scanning||!video.isConnected||video.readyState<2)return;
    scanning=true;
    try{
     const found=await detector.detect(video);
     const raw=found&&found[0]?found[0].rawValue:null;
     if(raw&&field.isConnected){
      field.value=raw;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      status.textContent='Código lido: '+raw;
      erpStopBarcode();
     }
    }catch(e){}finally{scanning=false}
   },350);
  }catch(e){
   status.textContent=e&&e.name==='NotAllowedError'
    ?'Permita o acesso à câmera nas configurações do navegador e tente novamente.'
    :'Câmera indisponível. Verifique a permissão do navegador.';
   erpStopBarcode();
  }
 };
}


function erpMonthKey(date){const d=new Date(date+'T12:00:00');return Number.isNaN(d.getTime())?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function erpMonthLabel(key){const [y,m]=key.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}

async function erpRenderCash(){
 try{
  const canManageBankAccounts=['owner','admin'].includes(companyRole);
  const [accounts,sessions,pendingReceivables,bankAccounts,paymentIntegrations,bankMovements]=await Promise.all([
   api('/rest/v1/cash_accounts?select=*&company_id=eq.'+companyId+'&order=created_at.desc'),
   api('/rest/v1/cash_sessions?select=*&company_id=eq.'+companyId+'&order=opened_at.desc&limit=100'),
   api('/rest/v1/financial_entries?select=id,description,amount,source_type,source_id&company_id=eq.'+companyId+'&entry_type=eq.income&status=eq.pending&order=due_date.asc'),
   canManageBankAccounts?api('/rest/v1/company_bank_accounts?select=*&company_id=eq.'+companyId+'&order=is_primary.desc,created_at.desc'):Promise.resolve([]),
   canManageBankAccounts?api('/rest/v1/payment_integrations?select=*&company_id=eq.'+companyId+'&provider=eq.inter&limit=1'):Promise.resolve([]),
   canManageBankAccounts?api('/rest/v1/bank_account_movements?select=*&company_id=eq.'+companyId+'&order=occurred_at.desc&limit=500'):Promise.resolve([])
  ]);
  const transactions=[];let txOffset=0;while(true){const page=await api('/rest/v1/cash_transactions?select=*&company_id=eq.'+companyId+'&order=created_at.desc&limit=500&offset='+txOffset);if(!Array.isArray(page))throw Error('Resposta inválida ao carregar movimentos do caixa.');transactions.push(...page);if(page.length<500)break;txOffset+=500;}
  const openSessions=sessions.filter(s=>s.status==='open');
  const typeLabels={cash:'Dinheiro',bank:'Conta bancária',digital:'Carteira digital'};
  const directionLabels={in:'Entrada',out:'Saída'};
  const movementLabels={sale:'Venda',receipt:'Recebimento',expense:'Despesa',withdrawal:'Retirada',deposit:'Depósito',adjustment:'Ajuste',transfer:'Transferência'};
  const balanceFor=a=>Number(a.opening_balance||0)+transactions.filter(t=>t.account_id===a.id).reduce((n,t)=>n+(t.direction==='in'?1:-1)*Number(t.amount||0),0);
  const sessionTotals=s=>transactions.filter(t=>t.session_id===s.id).reduce((o,t)=>{o[t.direction]+=Number(t.amount||0);return o},{in:0,out:0});
  const accountCards=accounts.map(a=>{
   const session=openSessions.find(s=>s.account_id===a.id),totals=session?sessionTotals(session):{in:0,out:0};
   return '<article class="card"><div class="toolbar" style="justify-content:space-between"><div><b>'+esc(a.name)+'</b><div class="muted">'+(typeLabels[a.account_type]||esc(a.account_type))+(a.institution_name?' · '+esc(a.institution_name):'')+'</div></div><div><small class="muted">Saldo da conta</small><b>'+erpMoney(balanceFor(a))+'</b></div></div>'+
    '<div class="muted">Saldo registrado na conta: saldo inicial + movimentações lançadas. O dinheiro informado ao abrir cada expediente aparece separadamente como fundo de abertura.</div>'+
    (session?'<div class="notice">Caixa aberto desde '+new Date(session.opened_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' · Responsável: '+(session.opened_by===session.user?.id?'Você (proprietário)':'Operador registrado')+' · Abertura '+erpMoney(session.opening_amount)+' · Movimentos '+erpMoney(totals.in-totals.out)+'</div>'+(['owner','admin','manager','employee'].includes(companyRole)?'<form data-close-session="'+session.id+'" class="grid"><p class="muted">Informe quanto foi contado ou conferido em cada forma de pagamento. A abertura entra como dinheiro.</p>'+[['cash','Dinheiro'],['pix','Pix'],['debit','Débito'],['credit','Crédito'],['transfer','Transferência'],['other','Outros']].map(([key,label])=>'<div class="field"><label>'+label+' contado (R$)</label><input name="count_'+key+'" type="number" min="0" step="0.01" value="0" required></div>').join('')+'<button type="submit" class="alt">Conferir e fechar caixa</button></form>':'')
    :(!a.is_active?'<p class="muted">Conta inativa.</p>':(['owner','admin','manager','employee'].includes(companyRole)?'<form data-open-session="'+a.id+'" class="grid"><div class="field"><label>Dinheiro físico para começar (R$)</label><input name="opening_amount" type="number" min="0" step="0.01" value="0" required><small class="muted">Informe o troco/dinheiro que ficará no caixa. Se começar sem dinheiro, informe zero.</small></div><button type="submit">Abrir este caixa</button></form>':'<p class="muted">Consulta somente.</p>')))+
    (['owner','admin','manager'].includes(companyRole)?'<button type="button" class="secondary small" data-toggle-account="'+a.id+'" data-active="'+a.is_active+'">'+(a.is_active?'Desativar conta':'Ativar conta')+'</button>':'')+'</article>';
  }).join('');
  const bankProviderLabels={inter:'Banco Inter',picpay:'PicPay',pagbank:'PagBank',other:'Outro'};
  const bankKindLabels={bank_account:'Conta bancária',digital_wallet:'Carteira digital',card_terminal:'Maquininha / adquirente'};
  const bankBalance=a=>Number(a.opening_balance||0)+bankMovements.filter(m=>m.bank_account_id===a.id).reduce((n,m)=>n+(m.direction==='in'?1:-1)*Number(m.amount||0),0);
  const bankCards=bankAccounts.map(a=>'<article class="card"><div class="toolbar" style="justify-content:space-between"><div><b>'+esc(a.account_name)+'</b><div class="muted">'+esc(bankProviderLabels[a.provider_code]||a.provider_code)+' · '+esc(bankKindLabels[a.account_kind]||a.account_kind)+'</div></div>'+(a.is_primary?'<span class="badge">Principal</span>':'')+'</div>'+
   '<div class="toolbar"><b>Saldo interno: '+erpMoney(bankBalance(a))+'</b><span class="muted">'+(a.is_primary?'Conta principal':'Conta secundária')+'</span></div>'+
   '<div class="muted">Saldo calculado pelo saldo inicial e pelos movimentos registrados no G.E.I360; não é consulta bancária em tempo real.</div>'+
   '<div class="muted">Titular: '+esc(a.holder_name||'Não informado')+' · Documento: '+esc(a.holder_document||'Não informado')+'</div>'+
   '<div class="muted">Conta vinculada ao caixa: '+esc(accounts.find(x=>x.id===a.cash_account_id)?.name||'Não vinculada')+'</div>'+
   '<div class="muted">Agência: '+esc(a.branch_number||'—')+' · Conta: '+esc((a.account_number||'—')+(a.account_digit?'-'+a.account_digit:''))+' · Banco: '+esc(a.bank_code||'—')+'</div>'+
   '<div class="muted">Chave Pix ('+esc(a.pix_key_type||'não definida')+'): '+esc(a.pix_key||'Não cadastrada')+'</div>'+
   '<div class="muted">Recebe Pix: '+(a.receives_pix?'Sim':'Não')+' · Recebe cartão: '+(a.receives_card?'Sim':'Não')+' · '+(a.is_active?'Ativa':'Inativa')+'</div>'+
   '<div class="toolbar"><button type="button" class="secondary small" data-bank-edit="'+a.id+'">Editar</button>'+(a.is_active&&!a.is_primary?'<button type="button" class="secondary small" data-bank-primary="'+a.id+'">Tornar principal</button>':'')+'<button type="button" class="secondary small" data-bank-toggle="'+a.id+'" data-active="'+a.is_active+'">'+(a.is_active?'Desativar':'Ativar')+'</button></div></article>').join('');
  const closedHistory=sessions.filter(s=>s.status==='closed').slice(0,20).map(s=>{const difference=Number(s.closing_amount||0)-Number(s.expected_amount||0);return '<tr><td>'+esc(accounts.find(a=>a.id===s.account_id)?.name||'Conta')+'</td><td>'+new Date(s.opened_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td><td>'+new Date(s.closed_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td><td>'+erpMoney(s.expected_amount)+'</td><td>'+erpMoney(s.closing_amount)+'</td><td class=\"'+(difference===0?'success-text': 'danger-text')+'\">'+erpMoney(difference)+'</td></tr>'}).join('');
  const sessionOptions=openSessions.map(s=>'<option value="'+s.id+'">'+esc(accounts.find(a=>a.id===s.account_id)?.name||'Conta')+' · aberto '+new Date(s.opened_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</option>').join('');
  const recent=transactions.slice(0,40).map(t=>'<tr><td>'+new Date(t.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td><td>'+esc(accounts.find(a=>a.id===t.account_id)?.name||'Conta')+'</td><td>'+esc(movementLabels[t.transaction_type]||t.transaction_type)+'</td><td>'+esc(t.description)+'</td><td>'+esc(t.payment_method||'—')+'</td><td class="'+(t.direction==='in'?'success-text':'danger-text')+'">'+(t.direction==='in'?'+':'−')+erpMoney(t.amount)+'</td></tr>').join('');
  erpPageShell('Caixa e contas','Primeiro abra um caixa para começar a registrar vendas. Contas bancárias ficam na parte financeira.', 
   '<div class="card"><h3>Comece por aqui</h3><div class="notice"><b>O que é abrir o caixa?</b><p>É iniciar o controle do expediente. Informe quanto dinheiro físico você tem no começo (por exemplo, o troco). Isso não é saldo do banco e não movimenta sua conta bancária.</p><p><b>Se já existe uma conta de caixa:</b> encontre-a em “Contas e caixas” abaixo, informe o dinheiro inicial e toque em “Abrir este caixa”.</p>' + (!accounts.some(a=>a.is_active&&a.account_type==='cash')&&['owner','admin'].includes(companyRole)?'<p><b>Vai trabalhar sozinho?</b> Crie e abra seu caixa como proprietário. Não precisa cadastrar funcionário.</p><form id="ownerCashSetupForm" class="grid"><div class="field"><label>Dinheiro físico para começar (R$)</label><input name="opening_amount" type="number" min="0" step="0.01" value="0" required><small class="muted">Se não tiver dinheiro para troco, deixe R$ 0,00.</small></div><button type="submit">Criar e abrir meu caixa</button></form>':'<p>Você pode abrir uma das contas de caixa ativas listadas abaixo. Não crie outra conta se já existe uma para essa operação.</p>')+'</div></div>'+
   '<div class="card"><h3>Contas e caixas</h3><p class="muted">Aqui você abre o caixa do expediente, acompanha o valor inicial e fecha quando terminar. Não é a conta bancária.</p><div class="grid">'+(accountCards||'<div class="card empty">Nenhuma conta cadastrada. Cadastre a primeira acima.</div>')+'</div>'+'<div class="card"><h3>Histórico de fechamentos</h3>'+(closedHistory?'<div class="tablewrap"><table><thead><tr><th>Conta</th><th>Abertura</th><th>Fechamento</th><th>Esperado</th><th>Contado</th><th>Diferença</th></tr></thead><tbody>'+closedHistory+'</tbody></table></div>':'<p class="muted">Ainda não há fechamentos registrados.</p>')+'</div>'+
   '<div class="card"><h3>Cadastrar outra conta (opcional)</h3><p class="muted">Use esta opção somente quando precisar cadastrar uma nova conta. Se já existe um caixa, abra-o na seção acima.</p>'+(['owner','admin','manager'].includes(companyRole)?'<form id="cashAccountForm"><div class="grid"><div class="field"><label>Nome da conta</label><input name="name" minlength="2" maxlength="100" placeholder="Ex.: Caixa da loja, Inter, PicPay" required></div><div class="field"><label>Tipo</label><select name="account_type"><option value="cash">Dinheiro em caixa</option><option value="bank">Conta bancária</option><option value="digital">Carteira digital</option></select></div><div class="field"><label>Banco / instituição (opcional)</label><input name="institution_name" maxlength="120" placeholder="Ex.: Banco Inter"></div><div class="field"><label>Saldo inicial da conta (R$)</label><input name="opening_balance" type="number" min="0" step="0.01" value="0" required><small class="muted">Valor de referência da conta; não é o dinheiro físico informado na abertura do expediente.</small></div></div><button type="submit">Cadastrar conta</button></form>':'<p class="muted">Somente proprietário, administrador ou gerente cadastra e ativa contas.</p>')+'</div>'+
   '<div class="card"><h3>Contas bancárias e recebimentos</h3><p class="muted">Cadastre os dados bancários e a chave Pix da empresa. Estas informações ficam visíveis somente para proprietário e administrador. Não informe senha, token, código de acesso ou dados de cartão.</p>'+(canManageBankAccounts?'<form id="bankAccountForm"><input type="hidden" name="id"><div class="grid"><div class="field"><label>Nome para identificação</label><input name="account_name" maxlength="100" placeholder="Ex.: Inter — Principal" required></div><div class="field"><label>Instituição</label><select name="provider_code"><option value="inter">Banco Inter</option><option value="picpay">PicPay</option><option value="pagbank">PagBank</option><option value="other">Outra</option></select></div><div class="field"><label>Tipo</label><select name="account_kind"><option value="bank_account">Conta bancária</option><option value="digital_wallet">Carteira digital</option><option value="card_terminal">Maquininha / adquirente</option></select></div><div class="field"><label>Saldo inicial (R$)</label><input name="opening_balance" type="number" min="0" step="0.01" value="0"></div><div class="field"><label>Nome do titular</label><input name="holder_name" maxlength="140"></div><div class="field"><label>CPF / CNPJ do titular</label><input name="holder_document" maxlength="20"></div><div class="field"><label>Código do banco (opcional)</label><input name="bank_code" maxlength="12"></div><div class="field"><label>Agência</label><input name="branch_number" maxlength="20"></div><div class="field"><label>Número da conta</label><input name="account_number" maxlength="30"></div><div class="field"><label>Dígito da conta</label><input name="account_digit" maxlength="8"></div><div class="field"><label>Conta correspondente em Caixa e contas</label><select name="cash_account_id"><option value="">Selecione uma conta do caixa</option>'+accounts.filter(x=>x.is_active).map(x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+esc(x.institution_name||x.account_type)+'</option>').join('')+'</select><small class="muted">Crie primeiro a conta em “Nova conta” acima. Esta vinculação identifica em qual caixa o recebimento será lançado.</small></div><div class="field"><label>Tipo de chave Pix</label><select name="pix_key_type"><option value="">Não informar agora</option><option value="cpf">CPF</option><option value="cnpj">CNPJ</option><option value="email">E-mail</option><option value="phone">Telefone</option><option value="random">Aleatória</option></select></div><div class="field"><label>Chave Pix</label><input name="pix_key" maxlength="200" placeholder="Chave Pix desta conta"></div></div><div class="toolbar"><label><input type="checkbox" name="is_primary"> Conta principal para recebimentos</label><label><input type="checkbox" name="receives_pix" checked> Recebe Pix</label><label><input type="checkbox" name="receives_card"> Recebe cartão</label></div><div class="toolbar"><button type="submit">Salvar dados bancários</button><button type="button" id="bankAccountCancel" class="secondary">Limpar formulário</button></div></form><div class="grid" style="margin-top:12px">'+(bankCards||'<div class="empty">Nenhuma conta bancária cadastrada.</div>')+'</div>':'<p class="muted">Por segurança, somente proprietário e administrador podem consultar ou alterar dados bancários.</p>')+'</div>'+
   '<div class="card"><h3>Integração Pix — Banco Inter</h3><p class="muted">Esta configuração vincula a conta Inter da empresa ao conector seguro do G.E.I360. Ainda não ativa cobranças: a autenticação mTLS e as credenciais oficiais precisam ser configuradas no servidor.</p>'+(canManageBankAccounts?'<form id="interIntegrationForm"><div class="grid"><div class="field"><label>Conta Inter vinculada</label><select name="bank_account_id" required><option value="">Selecione a conta Inter</option>'+bankAccounts.filter(a=>a.provider_code==='inter'&&a.is_active).map(a=>'<option value="'+a.id+'" '+(paymentIntegrations[0]?.bank_account_id===a.id?'selected':'')+'>'+esc(a.account_name)+'</option>').join('')+'</select></div><div class="field"><label>Ambiente de integração</label><select name="environment"><option value="sandbox" '+((paymentIntegrations[0]?.environment||'sandbox')==='sandbox'?'selected':'')+'>Sandbox (testes)</option><option value="production" '+(paymentIntegrations[0]?.environment==='production'?'selected':'')+'>Produção (somente após homologar)</option></select></div></div><div class="toolbar"><button type="submit">Salvar configuração Inter</button><button type="button" class="secondary" id="interCheckStatus">Verificar prontidão técnica</button></div></form><div id="interIntegrationStatus" class="notice">'+(paymentIntegrations[0]?'Configuração salva · '+(paymentIntegrations[0].environment==='production'?'Produção':'Sandbox')+' · '+(paymentIntegrations[0].status==='active'?'Ativa':'Aguardando credenciais e certificado'):'Ainda não configurada')+'</div>':'<p class="muted">Somente proprietário e administrador podem configurar integrações bancárias.</p>')+'<p class="muted">Nunca coloque senha do banco, certificado ou chave privada nesta tela. As credenciais serão guardadas somente nos segredos do servidor.</p><p><a href="https://developers.inter.co/docs/introducao/nossas-apis" target="_blank" rel="noopener">Documentação oficial das APIs do Inter</a></p></div>'+
   '<div class="card"><h3>Movimentações das contas bancárias</h3><p class="muted">Registre entradas e saídas confirmadas manualmente. Estes lançamentos atualizam o saldo interno; não movimentam dinheiro no banco.</p>'+(canManageBankAccounts?'<form id="bankMovementForm"><div class="grid"><div class="field"><label>Conta</label><select name="bank_account_id" required><option value="">Selecione</option>'+bankAccounts.filter(a=>a.is_active).map(a=>'<option value="'+a.id+'">'+esc(a.account_name)+'</option>').join('')+'</select></div><div class="field"><label>Movimento</label><select name="direction"><option value="in">Entrada</option><option value="out">Saída</option></select></div><div class="field"><label>Valor (R$)</label><input name="amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label>Descrição</label><input name="description" maxlength="180" required></div><div class="field"><label>Data</label><input name="occurred_at" type="datetime-local" value="'+new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)+'" required></div></div><button type="submit">Registrar movimentação</button></form><hr><h4>Transferir entre contas</h4><form id="bankTransferForm"><div class="grid"><div class="field"><label>Conta de origem</label><select name="from_account" required><option value="">Selecione</option>'+bankAccounts.filter(a=>a.is_active).map(a=>'<option value="'+a.id+'">'+esc(a.account_name)+'</option>').join('')+'</select></div><div class="field"><label>Conta de destino</label><select name="to_account" required><option value="">Selecione</option>'+bankAccounts.filter(a=>a.is_active).map(a=>'<option value="'+a.id+'">'+esc(a.account_name)+'</option>').join('')+'</select></div><div class="field"><label>Valor (R$)</label><input name="amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label>Descrição</label><input name="description" maxlength="180" value="Transferência entre contas" required></div></div><button type="submit">Registrar transferência</button></form>':'<p class="muted">Somente proprietário e administrador podem registrar movimentos nas contas bancárias.</p>')+'</div>'+
   '<div class="card"><h3>Receber conta pendente</h3>'+(sessionOptions&&pendingReceivables.length&&['owner','admin','manager','employee'].includes(companyRole)?'<form id="cashSettlementForm"><div class="grid"><div class="field"><label>Caixa que recebeu</label><select name="session_id" required>'+sessionOptions+'</select></div><div class="field"><label>Conta a receber</label><select name="financial_entry_id" required><option value="">Selecione uma conta pendente</option>'+pendingReceivables.map(e=>'<option value="'+e.id+'" data-amount="'+e.amount+'">'+esc(e.description)+' · '+erpMoney(e.amount)+'</option>').join('')+'</select></div><div class="field"><label>Forma de recebimento</label><select name="payment_method"><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit">Débito</option><option value="credit">Crédito</option><option value="transfer">Transferência</option><option value="other">Outro</option></select></div></div><button type="submit">Confirmar recebimento</button></form>':'<p class="muted">Para baixar uma conta, abra um caixa e tenha uma conta a receber pendente.</p>')+'</div>'+'<div class="card"><h3>Registrar movimentação</h3>'+(sessionOptions&&['owner','admin','manager','employee'].includes(companyRole)?'<form id="cashMovementForm"><div class="grid"><div class="field"><label>Caixa aberto</label><select name="session_id" required>'+sessionOptions+'</select></div><div class="field"><label>Movimento</label><select name="movement_type"><option value="receipt">Recebimento / entrada</option><option value="expense">Despesa / saída</option><option value="deposit">Suprimento / depósito</option><option value="withdrawal">Sangria / retirada</option><option value="adjustment">Ajuste de saldo</option></select></div><div class="field"><label>Direção do ajuste</label><select name="adjustment_direction"><option value="in">Entrada</option><option value="out">Saída</option></select></div><div class="field"><label>Valor (R$)</label><input name="amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label>Forma de pagamento</label><select name="payment_method"><option value="cash">Dinheiro</option><option value="pix">Pix</option><option value="debit">Débito</option><option value="credit">Crédito</option><option value="transfer">Transferência</option><option value="other">Outro</option></select></div><div class="field"><label>Descrição</label><input name="description" minlength="2" maxlength="240" required></div></div><button type="submit">Registrar movimento</button></form>':'<p class="muted">Abra um caixa em uma das contas para registrar movimentos.</p>')+'</div>'+
   '<div class="card"><h3>Movimentações recentes</h3>'+(recent?'<div class="tablewrap"><table><thead><tr><th>Data</th><th>Conta</th><th>Tipo</th><th>Descrição</th><th>Pagamento</th><th>Valor</th></tr></thead><tbody>'+recent+'</tbody></table></div>':'<p class="muted">Nenhuma movimentação registrada.</p>')+'</div>'+
   '<p class="muted">O saldo é gerencial: saldo inicial + entradas − saídas. Transferências entre contas e conciliação bancária exigem movimentações pareadas e não são simuladas automaticamente.</p>');
  if($('cashAccountForm'))$('cashAccountForm').onsubmit=async e=>{e.preventDefault();const form=new FormData(e.target);try{await api('/rest/v1/cash_accounts',{method:'POST',body:{company_id:companyId,name:String(form.get('name')).trim(),account_type:form.get('account_type'),institution_name:String(form.get('institution_name')||'').trim()||null,opening_balance:Number(form.get('opening_balance')||0),created_by:session.user.id}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível cadastrar a conta: '+err.message)}};
  if($('ownerCashSetupForm'))$('ownerCashSetupForm').onsubmit=async e=>{
   e.preventDefault();const button=e.target.querySelector('button[type="submit"]'),opening=Number(new FormData(e.target).get('opening_amount')||0);
   if(!Number.isFinite(opening)||opening<0){message($('view'),'Informe um valor inicial válido.');return;}
   button.disabled=true;
   try{
    let created=await api('/rest/v1/cash_accounts?select=id&company_id=eq.'+encodeURIComponent(companyId)+'&name=eq.Caixa%20do%20propriet%C3%A1rio&account_type=eq.cash&is_active=eq.true&order=created_at.desc&limit=1');
    if(!Array.isArray(created)||!created[0]?.id){
     await api('/rest/v1/cash_accounts',{method:'POST',body:{company_id:companyId,name:'Caixa do proprietário',account_type:'cash',institution_name:'Operação individual',opening_balance:0,created_by:session.user.id}});
     created=await api('/rest/v1/cash_accounts?select=id&company_id=eq.'+encodeURIComponent(companyId)+'&name=eq.Caixa%20do%20propriet%C3%A1rio&account_type=eq.cash&is_active=eq.true&order=created_at.desc&limit=1');
    }
    if(!Array.isArray(created)||!created[0]?.id)throw Error('A conta foi criada, mas não foi possível localizá-la para abrir a sessão.');
    const existingOpen=await api('/rest/v1/cash_sessions?select=id&company_id=eq.'+encodeURIComponent(companyId)+'&account_id=eq.'+encodeURIComponent(created[0].id)+'&status=eq.open&limit=1');
    if(!Array.isArray(existingOpen)||!existingOpen.length)await api('/rest/v1/cash_sessions',{method:'POST',body:{company_id:companyId,account_id:created[0].id,opened_by:session.user.id,opening_amount:opening}});
    message($('view'),'Seu caixa foi criado e aberto. Você já pode operar como proprietário.','success');await erpRenderCash();
   }catch(err){message($('view'),'Não foi possível criar e abrir seu caixa: '+err.message);button.disabled=false;}
  };
  const interForm=$('interIntegrationForm');
  if(interForm){
   interForm.onsubmit=async e=>{e.preventDefault();const data=new FormData(interForm),bankAccountId=String(data.get('bank_account_id')||''),environment=String(data.get('environment')||'sandbox'),existing=paymentIntegrations[0],payload={company_id:companyId,bank_account_id:bankAccountId,provider:'inter',environment,status:'pending_credentials',pix_enabled:false,webhook_enabled:false,last_error:null,updated_at:new Date().toISOString()};
    try{if(existing)await api('/rest/v1/payment_integrations?id=eq.'+existing.id+'&company_id=eq.'+companyId,{method:'PATCH',body:payload});else await api('/rest/v1/payment_integrations',{method:'POST',body:payload});message($('interIntegrationStatus'),'Configuração salva. A conexão real ainda depende das credenciais e do certificado mTLS do Inter.','success');await erpRenderCash()}catch(err){message($('interIntegrationStatus'),'Não foi possível salvar a configuração: '+err.message)}
   };
   const check=$('interCheckStatus');
   if(check)check.onclick=async()=>{const status=$('interIntegrationStatus');check.disabled=true;status.textContent='Consultando o conector seguro…';try{const result=await api('/functions/v1/inter-pix?company_id='+encodeURIComponent(companyId));status.textContent=result?.message||'Conector consultado.';if(result?.missing_credentials?.length)status.textContent+=' Itens pendentes: '+result.missing_credentials.join(', ');if(result?.pix_api_ready!==true)status.textContent+=' Pix real ainda não está habilitado.'}catch(err){status.textContent='Não foi possível consultar o conector: '+err.message}finally{check.disabled=false}};
  }
  const bankMovementForm=$('bankMovementForm');
  if(bankMovementForm)bankMovementForm.onsubmit=async e=>{e.preventDefault();const f=new FormData(bankMovementForm),amount=Number(f.get('amount'));if(!(amount>0)){message($('view'),'Informe um valor maior que zero.');return}try{await api('/rest/v1/bank_account_movements',{method:'POST',body:{company_id:companyId,bank_account_id:String(f.get('bank_account_id')),movement_type:f.get('direction')==='in'?'income':'expense',direction:f.get('direction'),amount,description:String(f.get('description')).trim(),occurred_at:new Date(String(f.get('occurred_at'))).toISOString(),created_by:session.user.id}});message($('view'),'Movimentação registrada. O saldo interno foi atualizado.','success');await erpRenderCash()}catch(err){message($('view'),'Não foi possível registrar: '+err.message)}};
  const bankTransferForm=$('bankTransferForm');
  if(bankTransferForm)bankTransferForm.onsubmit=async e=>{e.preventDefault();const f=new FormData(bankTransferForm),from=String(f.get('from_account')),to=String(f.get('to_account')),amount=Number(f.get('amount'));if(from===to){message($('view'),'Escolha contas diferentes para transferir.');return}if(!(amount>0)){message($('view'),'Informe um valor maior que zero.');return}try{await api('/rest/v1/rpc/transfer_between_bank_accounts',{method:'POST',body:{p_company_id:companyId,p_from_account_id:from,p_to_account_id:to,p_amount:amount,p_description:String(f.get('description')||'Transferência entre contas')}});message($('view'),'Transferência registrada nas duas contas, sem gerar receita ou despesa.','success');await erpRenderCash()}catch(err){message($('view'),'Não foi possível transferir: '+err.message)}};
  const bankForm=$('bankAccountForm');
  if(bankForm){
   const clearBankForm=()=>{bankForm.reset();bankForm.elements.id.value='';bankForm.elements.receives_pix.checked=true;bankForm.querySelector('button[type="submit"]').textContent='Salvar dados bancários'};
   $('bankAccountCancel').onclick=clearBankForm;
   bankForm.onsubmit=async e=>{e.preventDefault();const f=new FormData(bankForm),id=String(f.get('id')||'').trim(),primary=f.get('is_primary')==='on',now=new Date().toISOString();
    const payload={account_name:String(f.get('account_name')||'').trim(),account_kind:f.get('account_kind'),provider_code:f.get('provider_code'),cash_account_id:String(f.get('cash_account_id')||'').trim()||null,opening_balance:Number(f.get('opening_balance')||0),holder_name:String(f.get('holder_name')||'').trim()||null,holder_document:String(f.get('holder_document')||'').trim()||null,bank_code:String(f.get('bank_code')||'').trim()||null,branch_number:String(f.get('branch_number')||'').trim()||null,account_number:String(f.get('account_number')||'').trim()||null,account_digit:String(f.get('account_digit')||'').trim()||null,pix_key_type:String(f.get('pix_key_type')||'').trim()||null,pix_key:String(f.get('pix_key')||'').trim()||null,is_primary:primary,receives_pix:f.get('receives_pix')==='on',receives_card:f.get('receives_card')==='on',updated_at:now};
    if((payload.receives_pix||payload.receives_card)&&!payload.cash_account_id){message($('view'),'Vincule esta instituição a uma conta em Caixa e contas antes de habilitar recebimentos.');return}
    try{if(primary)await api('/rest/v1/company_bank_accounts?company_id=eq.'+companyId+'&is_primary=eq.true'+(id?'&id=neq.'+id:''),{method:'PATCH',body:{is_primary:false,updated_at:now}});
     if(id)await api('/rest/v1/company_bank_accounts?id=eq.'+id+'&company_id=eq.'+companyId,{method:'PATCH',body:payload});
     else await api('/rest/v1/company_bank_accounts',{method:'POST',body:{...payload,company_id:companyId,created_by:session.user.id}});
     message($('view'),'Dados bancários salvos com segurança.','success');await erpRenderCash();
    }catch(err){message($('view'),'Não foi possível salvar os dados bancários: '+err.message)}
   };
   document.querySelectorAll('[data-bank-edit]').forEach(button=>button.onclick=()=>{const a=bankAccounts.find(x=>x.id===button.dataset.bankEdit);if(!a)return;for(const key of ['id','account_name','provider_code','account_kind','cash_account_id','opening_balance','holder_name','holder_document','bank_code','branch_number','account_number','account_digit','pix_key_type','pix_key'])bankForm.elements[key].value=a[key]||'';bankForm.elements.is_primary.checked=!!a.is_primary;bankForm.elements.receives_pix.checked=!!a.receives_pix;bankForm.elements.receives_card.checked=!!a.receives_card;bankForm.querySelector('button[type="submit"]').textContent='Atualizar dados bancários';bankForm.scrollIntoView({behavior:'smooth',block:'start'});});
   document.querySelectorAll('[data-bank-primary]').forEach(button=>button.onclick=async()=>{const now=new Date().toISOString();try{await api('/rest/v1/company_bank_accounts?company_id=eq.'+companyId+'&is_primary=eq.true',{method:'PATCH',body:{is_primary:false,updated_at:now}});await api('/rest/v1/company_bank_accounts?id=eq.'+button.dataset.bankPrimary+'&company_id=eq.'+companyId,{method:'PATCH',body:{is_primary:true,updated_at:now}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível definir a conta principal: '+err.message)}});
   document.querySelectorAll('[data-bank-toggle]').forEach(button=>button.onclick=async()=>{try{await api('/rest/v1/company_bank_accounts?id=eq.'+button.dataset.bankToggle+'&company_id=eq.'+companyId,{method:'PATCH',body:{is_active:button.dataset.active!=='true',is_primary:false,updated_at:new Date().toISOString()}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível atualizar a conta: '+err.message)}});
  }
  document.querySelectorAll('[data-open-session]').forEach(form=>form.onsubmit=async e=>{e.preventDefault();const data=new FormData(form);try{await api('/rest/v1/cash_sessions',{method:'POST',body:{company_id:companyId,account_id:form.dataset.openSession,opened_by:session.user.id,opening_amount:Number(data.get('opening_amount')||0)}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível abrir o caixa: '+err.message)}});
  document.querySelectorAll('[data-close-session]').forEach(form=>form.onsubmit=async e=>{e.preventDefault();const sid=form.dataset.closeSession,data=new FormData(form),s=sessions.find(x=>x.id===sid);const methods=['cash','pix','debit','credit','transfer','other'];const counted=Object.fromEntries(methods.map(k=>[k,Number(data.get('count_'+k)||0)]));if(methods.some(k=>!Number.isFinite(counted[k])||counted[k]<0)){message($('view'),'Confira os valores contados.');return}try{const rows=await api('/rest/v1/cash_transactions?select=direction,amount,payment_method&company_id=eq.'+companyId+'&session_id=eq.'+sid);const openingMethod=sessions.find(x=>x.id===sid)&&accounts.find(a=>a.id===s.account_id)?.account_type==='cash'?'cash':'transfer';const expectedByMethod={cash:openingMethod==='cash'?Number(s.opening_amount||0):0,pix:0,debit:0,credit:0,transfer:openingMethod==='transfer'?Number(s.opening_amount||0):0,other:0};rows.forEach(t=>{const methodMap={'Dinheiro':'cash','Pix':'pix','Cartão de débito':'debit','Cartão de crédito':'credit','Transferência':'transfer','Outro':'other'};const raw=String(t.payment_method||'other');const method=methods.includes(raw)?raw:(methodMap[raw]||'other');expectedByMethod[method]+=(t.direction==='in'?1:-1)*Number(t.amount||0)});const expected=Object.values(expectedByMethod).reduce((a,b)=>a+b,0),closing=Object.values(counted).reduce((a,b)=>a+b,0),difference=closing-expected;const breakdown={version:1,expected_by_method:expectedByMethod,counted_by_method:counted,difference_by_method:Object.fromEntries(methods.map(k=>[k,counted[k]-expectedByMethod[k]]))};await api('/rest/v1/cash_sessions?id=eq.'+sid+'&company_id=eq.'+companyId,{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'closed',closing_amount:closing,expected_amount:expected,notes:'GEI360_CASH_RECONCILIATION:'+JSON.stringify(breakdown),closed_by:session.user.id,closed_at:new Date().toISOString()}});message($('view'),'Caixa fechado. Esperado: '+erpMoney(expected)+' · Contado: '+erpMoney(closing)+' · Diferença: '+erpMoney(difference),'success');await erpRenderCash()}catch(err){message($('view'),'Não foi possível fechar o caixa: '+err.message)}});
  document.querySelectorAll('[data-toggle-account]').forEach(button=>button.onclick=async()=>{try{await api('/rest/v1/cash_accounts?id=eq.'+button.dataset.toggleAccount+'&company_id=eq.'+companyId,{method:'PATCH',body:{is_active:button.dataset.active!=='true',updated_at:new Date().toISOString()}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível atualizar a conta: '+err.message)}});
  if($('cashSettlementForm'))$('cashSettlementForm').onsubmit=async e=>{e.preventDefault();const data=new FormData(e.target),sid=data.get('session_id'),entryId=data.get('financial_entry_id'),entry=pendingReceivables.find(x=>x.id===entryId),cashSession=sessions.find(x=>x.id===sid);if(!entry||!cashSession){message($('view'),'Selecione uma conta pendente e um caixa aberto.');return}try{await api('/rest/v1/cash_transactions',{method:'POST',body:{company_id:companyId,account_id:cashSession.account_id,session_id:sid,financial_entry_id:entry.id,direction:'in',transaction_type:'receipt',amount:Number(entry.amount),description:entry.description,payment_method:data.get('payment_method'),created_by:session.user.id}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível confirmar o recebimento: '+err.message)}};
  if($('cashMovementForm'))$('cashMovementForm').onsubmit=async e=>{e.preventDefault();const data=new FormData(e.target),sid=data.get('session_id'),s=sessions.find(x=>x.id===sid),type=data.get('movement_type'),direction=type==='expense'||type==='withdrawal'?'out':type==='adjustment'?data.get('adjustment_direction'):'in';try{await api('/rest/v1/cash_transactions',{method:'POST',body:{company_id:companyId,account_id:s.account_id,session_id:sid,direction,transaction_type:type,amount:Number(data.get('amount')),description:String(data.get('description')).trim(),payment_method:data.get('payment_method'),created_by:session.user.id}});await erpRenderCash()}catch(err){message($('view'),'Não foi possível registrar o movimento: '+err.message)}};
 }catch(err){erpPageShell('Caixa e contas','Abertura, fechamento e movimentações','<div class="err">Não foi possível carregar o caixa: '+esc(err.message)+'</div>')}
}

async function erpRenderDashboard(){
  erpPage='dashboard';
  try{
    const [products,sales,entries,customers,suppliers]=await Promise.all([
      erpLoad('products'),erpLoad('sales'),erpLoad('financial_entries'),erpLoad('customers'),erpLoad('suppliers')
    ]);
    await loadEmployees();
    const now=new Date(),today=erpToday(),monthKey=today.slice(0,7);
    const confirmed=sales.filter(s=>s.status==='confirmed');
    const monthSales=confirmed.filter(s=>erpSaleMonthKey(s)===monthKey);
    const monthTotal=monthSales.reduce((n,s)=>n+Number(s.total||0),0);
    const received=entries.filter(e=>e.entry_type==='income'&&e.status==='paid').reduce((n,e)=>n+Number(e.amount||0),0);
    const payable=entries.filter(e=>e.entry_type==='expense'&&e.status==='pending').reduce((n,e)=>n+Number(e.amount||0),0);
    const receivable=entries.filter(e=>e.entry_type==='income'&&e.status==='pending').reduce((n,e)=>n+Number(e.amount||0),0);
    const low=products.filter(p=>p.active&&Number(p.stock_quantity)<=Number(p.min_stock));
    const overdue=entries.filter(e=>e.status==='pending'&&erpEffectiveDueDate(e)<today);
    const overdueTotal=overdue.reduce((n,e)=>n+Number(e.amount||0),0);
    const inactiveProducts=products.filter(p=>!p.active).length;
    const insights=[];
    if(low.length)insights.push({level:'alert',title:'Reposição de estoque',text:low.length+' produto(s) estão no estoque mínimo ou abaixo. Confira a lista de estoque antes de novas vendas.'});
    else insights.push({level:'good',title:'Estoque dentro do mínimo cadastrado',text:'Nenhum produto ativo está no nível mínimo ou abaixo, conforme os limites informados.'});
    if(overdue.length)insights.push({level:'alert',title:'Contas vencidas',text:overdue.length+' lançamento(s) pendente(s), somando '+erpMoney(overdueTotal)+'. Priorize a conferência das cobranças e vencimentos.'});
    if(receivable>0)insights.push({level:'info',title:'Valores a receber',text:'Há '+erpMoney(receivable)+' em receitas pendentes. Confira datas e situação no Financeiro.'});
    if(payable>0)insights.push({level:'info',title:'Compromissos a pagar',text:'Há '+erpMoney(payable)+' em despesas pendentes. Planeje os pagamentos conforme o caixa disponível.'});
    if(monthSales.length===0)insights.push({level:'info',title:'Movimento de vendas',text:'Ainda não há vendas confirmadas neste mês nos registros carregados.'});
    if(inactiveProducts)insights.push({level:'info',title:'Produtos inativos',text:inactiveProducts+' produto(s) estão marcados como inativos e não entram na lista de venda.'});
    const [currentYear,currentMonth]=today.split('-').map(Number),keys=[];for(let i=5;i>=0;i--){const d=new Date(currentYear,currentMonth-1-i,1);keys.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}
    const totals=keys.map(k=>confirmed.filter(s=>erpSaleMonthKey(s)===k).reduce((n,s)=>n+Number(s.total||0),0));
    const max=Math.max(1,...totals);
    const bars=keys.map((k,i)=>'<div class="gei-chart-col"><div class="gei-chart-value">'+(totals[i]?erpMoney(totals[i]):'')+'</div><div class="gei-chart-track"><div class="gei-chart-bar" style="height:'+Math.max(2,totals[i]/max*100)+'%"></div></div><small>'+erpMonthLabel(k)+'</small></div>').join('');
    const recent=confirmed.slice().sort((a,b)=>String(erpSaleLocalDate(b)).localeCompare(String(erpSaleLocalDate(a)))).slice(0,5);
    erpPageShell('Visão geral','Indicadores da operação · '+erpDisplayDate(today),`
      <div class="gei-dashboard">
        <section class="gei-welcome"><div><span class="gei-eyebrow">PAINEL DE GESTÃO</span><h2>Visão clara do seu negócio.</h2><p>Resumo atualizado com os registros da empresa selecionada.</p></div><div class="gei-welcome-mark">360°</div></section>
        <section class="gei-kpis">
          <article class="gei-kpi"><span>Vendas neste mês</span><strong>${erpMoney(monthTotal)}</strong><small>${monthSales.length} venda(s) confirmada(s)</small></article>
          <article class="gei-kpi"><span>Valores recebidos</span><strong>${erpMoney(received)}</strong><small>Contas marcadas como recebidas</small></article>
          <article class="gei-kpi"><span>A receber</span><strong>${erpMoney(receivable)}</strong><small>Contas pendentes de entrada</small></article>
          <article class="gei-kpi"><span>A pagar</span><strong>${erpMoney(payable)}</strong><small>Contas pendentes de saída</small></article>
        </section>
        <section class="gei-dashboard-grid">
          <article class="gei-panel gei-sales-panel"><div class="gei-panel-head"><div><h3>Desempenho de vendas</h3><p>Vendas confirmadas · últimos 6 meses</p></div><span class="gei-panel-tag">R$</span></div><div class="gei-chart">${bars}</div></article>
          <article class="gei-panel"><div class="gei-panel-head"><div><h3>Visão operacional</h3><p>Cadastros da empresa</p></div></div><div class="gei-stat-list"><div><span>Produtos ativos</span><b>${products.filter(p=>p.active).length}</b></div><div><span>Funcionários</span><b>${employees.filter(e=>e.status==='active').length}</b></div><div><span>Clientes</span><b>${customers.length}</b></div><div><span>Fornecedores</span><b>${suppliers.length}</b></div></div></article>
          <article class="gei-panel"><div class="gei-panel-head"><div><h3>Atenção ao estoque</h3><p>Produtos no mínimo ou abaixo</p></div><span class="gei-count">${low.length}</span></div>${low.length?'<div class="gei-alert-list">'+low.slice(0,6).map(p=>'<div><span>'+esc(p.name)+'</span><b>'+Number(p.stock_quantity).toLocaleString('pt-BR')+' / mín. '+Number(p.min_stock).toLocaleString('pt-BR')+'</b></div>').join('')+'</div>':'<div class="gei-empty-state">Tudo certo. Nenhum produto em alerta.</div>'}</article>
          <article class="gei-panel"><div class="gei-panel-head"><div><h3>Vendas recentes</h3><p>Últimas operações confirmadas</p></div></div>${recent.length?'<div class="gei-recent-list">'+recent.map(s=>'<div><span>Venda #'+s.sale_number+'<small>'+erpDisplayDate(erpSaleLocalDate(s))+'</small></span><b>'+erpMoney(s.total)+'</b></div>').join('')+'</div>':'<div class="gei-empty-state">As vendas confirmadas aparecerão aqui.</div>'}</article>
        </section>
        <section class="gei-panel gei-insights"><div class="gei-panel-head"><div><h3>Inteligência de gestão</h3><p>Análises automáticas com os dados registrados nesta empresa</p></div><span class="gei-panel-tag">ANÁLISE</span></div><div class="gei-insight-list">${insights.map(x=>'<article class="gei-insight gei-insight-'+x.level+'"><b>'+esc(x.title)+'</b><p>'+esc(x.text)+'</p></article>').join('')}</div><p class="gei-footnote">Esta primeira camada usa regras e cálculos transparentes, não um modelo de IA generativa. Os resultados dependem da qualidade e atualização dos registros; confira os módulos antes de decidir.</p></section>
        <p class="gei-footnote">Indicadores calculados a partir dos lançamentos cadastrados. Confira os módulos de origem antes de tomar decisões financeiras.</p>
      </div>`);
  }catch(e){erpPageShell('Visão geral','Indicadores da empresa','<div class="err">Não foi possível carregar o painel: '+esc(e.message)+'</div>')}
}



/* Operações específicas por ramo: registros append-only em gei_records.
 * Não simula integração externa nem altera automaticamente estoque/financeiro.
 */
const GEI_SECTOR_OPS = {
 restaurant:{title:'Operação · Restaurante e lanchonete',desc:'Controle diário de produção, desperdício e fichas de preparo.',records:[
  {type:'waste',label:'Desperdício',fields:[['item','Produto / insumo','text',true],['quantity','Quantidade descartada','number',true],['unit','Unidade','text',true],['reason','Motivo','text',true],['estimated_cost','Custo estimado (R$)','number'],['occurred_on','Data','date',true]]},
  {type:'production',label:'Produção',fields:[['item','Produto preparado','text',true],['quantity','Quantidade produzida','number',true],['unit','Unidade','text',true],['responsible','Responsável','text'],['occurred_on','Data','date',true],['notes','Observações','text']]},
  {type:'recipe',label:'Ficha de preparo',fields:[['item','Prato / lanche','text',true],['yield','Rendimento (porções)','number',true],['ingredients','Ingredientes e quantidades','textarea',true],['estimated_cost','Custo total estimado (R$)','number'],['notes','Modo de preparo / observações','textarea']]}
 ]},
 grocery:{title:'Operação · Mercado e mercearia',desc:'Acompanhamento de validade, perdas e reposição.',records:[
  {type:'expiry',label:'Controle de validade',fields:[['item','Produto','text',true],['quantity','Quantidade','number',true],['unit','Unidade','text',true],['expires_on','Validade','date',true],['action','Ação planejada','select',true,['Monitorar','Promocionar','Retirar da venda']],['notes','Observações','text']]},
  {type:'loss',label:'Perda / avaria',fields:[['item','Produto','text',true],['quantity','Quantidade perdida','number',true],['unit','Unidade','text',true],['reason','Motivo','text',true],['estimated_cost','Custo estimado (R$)','number'],['occurred_on','Data','date',true]]},
  {type:'replenishment',label:'Necessidade de reposição',fields:[['item','Produto','text',true],['quantity','Quantidade necessária','number',true],['unit','Unidade','text',true],['supplier','Fornecedor sugerido','text'],['notes','Observações','text']]}
 ]},
 retail:{title:'Operação · Loja e comércio',desc:'Acompanhamento de campanhas, preços e tarefas comerciais.',records:[
  {type:'promotion',label:'Campanha / promoção',fields:[['item','Produto / campanha','text',true],['old_price','Preço anterior (R$)','number'],['new_price','Preço promocional (R$)','number',true],['starts_on','Início','date'],['ends_on','Fim','date'],['notes','Condições','text']]},
  {type:'task',label:'Tarefa comercial',fields:[['item','Tarefa','text',true],['responsible','Responsável','text'],['due_on','Prazo','date'],['status','Situação','select',true,['Pendente','Em andamento','Concluída']],['notes','Detalhes','textarea']]}
 ]},
 services:{title:'Operação · Prestação de serviços',desc:'Ordens de serviço, agenda e acompanhamento de clientes.',records:[
  {type:'work_order',label:'Ordem de serviço',fields:[['item','Serviço solicitado','text',true],['customer','Cliente','text',true],['responsible','Responsável','text'],['due_on','Prazo','date'],['status','Situação','select',true,['Orçamento','Agendado','Em execução','Concluído','Cancelado']],['amount','Valor combinado (R$)','number'],['notes','Detalhes','textarea']]}
 ]},
 distributor:{title:'Operação · Distribuidora e atacado',desc:'Separação, expedição e entregas.',records:[
  {type:'dispatch',label:'Expedição / entrega',fields:[['item','Pedido / cliente','text',true],['quantity','Volumes','number'],['responsible','Responsável','text'],['due_on','Data prevista','date'],['status','Situação','select',true,['A separar','Separado','Saiu para entrega','Entregue','Ocorrência']],['notes','Observações','textarea']]}
 ]},
 ecommerce:{title:'Operação · E-commerce',desc:'Separação, embalagem e expedição de pedidos.',records:[
  {type:'fulfillment',label:'Separação de pedido',fields:[['item','Número do pedido','text',true],['customer','Cliente','text'],['responsible','Separado por','text'],['due_on','Prazo de envio','date'],['status','Situação','select',true,['A separar','Separado','Embalado','Enviado','Ocorrência']],['notes','Observações','textarea']]}
 ]},
 construction:{title:'Operação · Obras e construção',desc:'Diário de obra, etapas e materiais.',records:[
  {type:'site_diary',label:'Diário de obra',fields:[['item','Obra / projeto','text',true],['stage','Etapa executada','text',true],['responsible','Responsável','text'],['quantity','Quantidade / medição','number'],['occurred_on','Data','date',true],['materials','Materiais utilizados','textarea'],['notes','Ocorrências / observações','textarea']]}
 ]},
 other:{title:'Operação · Registros da empresa',desc:'Registros operacionais organizados para o seu negócio.',records:[
  {type:'task',label:'Registro operacional',fields:[['item','Assunto','text',true],['responsible','Responsável','text'],['due_on','Prazo','date'],['status','Situação','select',true,['Pendente','Em andamento','Concluída']],['notes','Detalhes','textarea']]}
 ]}
};
async function erpRenderSectorOperations(options={}){
 const readOnly=!!options.readOnly;
 try{
  const profiles=await api('/rest/v1/company_business_profiles?select=business_type&company_id=eq.'+encodeURIComponent(companyId)+'&limit=1');
  const type=profiles?.[0]?.business_type||'other';
  const config=GEI_SECTOR_OPS[type]||GEI_SECTOR_OPS.other;
  const records=await api('/rest/v1/gei_records?select=id,record_type,payload,created_at&company_id=eq.'+encodeURIComponent(companyId)+'&module_code=eq.sector_ops&order=created_at.desc&limit=100');
  const formOptions=config.records.map((r,i)=>'<option value="'+i+'">'+esc(r.label)+'</option>').join('');
  const body='<section class="card"><div class="head"><div><b>'+esc(config.title)+'</b><p class="muted">'+esc(config.desc)+'</p></div><span class="gei-panel-tag">'+esc(type.toUpperCase())+'</span></div>'+
   (readOnly?'<div class="notice">Seu perfil tem acesso de consulta. Peça ao administrador para registrar novas operações.</div>':'<form id="sectorOpsForm"><div class="field"><label>Tipo de registro</label><select id="sectorOpsType">'+formOptions+'</select></div><div id="sectorOpsFields"></div><button id="sectorOpsSave">Salvar registro</button></form>')+
   '</section><section class="card"><div class="head"><div><b>Histórico operacional</b><p class="muted">Últimos 100 registros desta empresa.</p></div><span class="gei-count" id="sectorOpsCount">'+records.length+'</span></div><div class="toolbar"><input id="sectorOpsSearch" class="search" type="search" placeholder="Pesquisar no histórico..." aria-label="Pesquisar registros operacionais"><button type="button" class="alt" id="sectorOpsExport">Exportar CSV</button></div><div id="sectorOpsHistory"></div></section>';
  erpPageShell(config.title,config.desc,body);
  const renderFields=()=>{
   const selected=config.records[Number($('sectorOpsType')?.value||0)]||config.records[0];
   $('sectorOpsFields').innerHTML=selected.fields.map(([key,label,kind,required,choices])=>{
    const req=required?'required':'';
    if(kind==='textarea')return '<div class="field"><label>'+esc(label)+'</label><textarea name="'+key+'" '+req+' rows="3" style="width:100%;padding:10px;border:1px solid #dce3ec;border-radius:8px"></textarea></div>';
    if(kind==='select')return '<div class="field"><label>'+esc(label)+'</label><select name="'+key+'" '+req+'>'+choices.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></div>';
    return '<div class="field"><label>'+esc(label)+'</label><input name="'+key+'" type="'+kind+'" '+req+' '+(kind==='number'?'min="0" step="0.001"':'')+'></div>';
   }).join('');
  };
  if(!readOnly){renderFields();$('sectorOpsType').onchange=renderFields;$('sectorOpsForm').onsubmit=async event=>{
   event.preventDefault();const selected=config.records[Number($('sectorOpsType').value)||0];const formData=new FormData(event.currentTarget);const payload={};
   for(const [key,label,kind] of selected.fields){const value=formData.get(key);payload[key]=kind==='number'?(value===''?null:Number(value)):(String(value||'').trim()||null)}
   $('sectorOpsSave').disabled=true;
   try{
    await api('/rest/v1/gei_records',{method:'POST',body:{company_id:companyId,module_code:'sector_ops',record_type:selected.type,payload,created_by:session.user.id}});
    await erpRenderSectorOperations(options);
   }catch(error){message($('view'),'Não foi possível salvar o registro: '+error.message)}
   finally{const button=$('sectorOpsSave');if(button)button.disabled=false}
  }}
  const history=$('sectorOpsHistory');
  const renderHistory=()=>{
   const query=($('sectorOpsSearch')?.value||'').trim().toLocaleLowerCase('pt-BR');
   const filtered=records.filter(record=>{
    const definition=config.records.find(item=>item.type===record.record_type);
    return [definition?.label||record.record_type,JSON.stringify(record.payload||{}),record.created_at].join(' ').toLocaleLowerCase('pt-BR').includes(query);
   });
   const count=$('sectorOpsCount');
   if(count)count.textContent=filtered.length+(query?' / '+records.length:'');
   history.innerHTML=filtered.length?'<div class="tablewrap"><table><thead><tr><th>Tipo</th><th>Resumo</th><th>Data de registro</th></tr></thead><tbody>'+filtered.map(record=>{
    const definition=config.records.find(item=>item.type===record.record_type);
    const summary=Object.entries(record.payload||{}).filter(([,value])=>value!==null&&value!=='').slice(0,4).map(([key,value])=>'<div><b>'+esc(key.replaceAll('_',' '))+':</b> '+esc(value)+'</div>').join('');
    return '<tr><td>'+esc(definition?.label||record.record_type)+'</td><td>'+summary+'</td><td>'+new Date(record.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td></tr>';
   }).join('')+'</tbody></table></div>':'<div class="empty">'+(query?'Nenhum registro corresponde à pesquisa.':'Nenhum registro operacional foi lançado ainda.')+'</div>';
  };
  $('sectorOpsSearch').oninput=renderHistory;
  $('sectorOpsExport').onclick=()=>{
   const rows=[['Tipo','Resumo','Data de registro'],...records.map(record=>{
    const definition=config.records.find(item=>item.type===record.record_type);
    const summary=Object.entries(record.payload||{}).filter(([,value])=>value!==null&&value!=='').map(([key,value])=>key.replaceAll('_',' ')+': '+String(value)).join(' | ');
    return [definition?.label||record.record_type,summary,new Date(record.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})];
   })];
   const csv='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
   const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='gei360-operacao-'+erpToday()+'.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
  };
  renderHistory();
 }catch(error){erpPageShell('Operação do ramo','Módulos operacionais específicos','<div class="err">Não foi possível abrir esta área: '+esc(error.message)+'</div>')}
}

const erpSetPage= setPage;
setPage=async function(page){erpStopBarcode();document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));const titles={home:'Visão geral',company:'Minha empresa',employees:'Funcionários',products:'Estoque',stock:'Movimentações',suppliers:'Fornecedores',customers:'Clientes',sales:'Vendas',purchases:'Compras',finance:'Financeiro',documents:'Documentos',reports:'Relatórios',categories:'Categorias',sector:'Operação do ramo'};$('pageTitle').textContent=titles[page]||'G.E.I360';if(page==='home'){return erpRenderDashboard()}if(page==='sector'){return erpRenderSectorOperations({readOnly:companyRole==='viewer'})}if(['company','employees'].includes(page)){return erpSetPage(page)}if(!companyId){return erpPageShell('Empresa necessária','Cadastre ou selecione uma empresa antes de usar os módulos.','<div class="notice">Acesse Minha empresa e conclua o cadastro.</div>')}if(!['owner','admin','manager'].includes(companyRole)){if(ERP[page])return erpRenderCrud(page,{readOnly:true});if(page==='stock')return erpRenderStock({readOnly:true});if(page==='sales')return erpRenderSales({readOnly:true});if(page==='purchases')return erpRenderPurchases({readOnly:true});if(page==='reports')return erpRenderReports();}if(ERP[page])return erpRenderCrud(page);if(page==='stock')return erpRenderStock();if(page==='sales')return erpRenderSales();if(page==='purchases')return erpRenderPurchases();if(page==='reports')return erpRenderReports()};


// Proteções de interação: mantém os controles principais funcionais mesmo após
// a troca dinâmica do conteúdo da tela.
document.addEventListener('click', function(event) {
  const newEmployeeButton = event.target.closest('#newEmployee');
  if (newEmployeeButton) {
    event.preventDefault();
    if (!companyId) {
      message($('view'), 'Selecione ou cadastre uma empresa antes de incluir funcionários.');
      return;
    }
    openEmployee();
    return;
  }
  if (event.target.closest('#closeModal')) {
    event.preventDefault();
    $('modal').style.display = 'none';
    return;
  }
  if (event.target === $('modal')) {
    $('modal').style.display = 'none';
  }
});

document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && $('modal')?.style.display === 'flex') {
    $('modal').style.display = 'none';
  }
});

// Evita que uma falha inesperada deixe o painel sem explicação.
window.addEventListener('unhandledrejection', function(event) {
  const view = $('view');
  if (view && $('app') && !$('app').classList.contains('hidden')) {
    message(view, 'O módulo encontrou um erro ao executar uma operação: ' +
      (event.reason?.message || String(event.reason || 'erro desconhecido')));
  }
});


// Catálogo dinâmico de módulos por empresa.
// A navegação é uma conveniência de interface; RLS e políticas do banco
// continuam sendo a barreira real de autorização.
const GEI_MODULE_PAGES = {
  dashboard: ['home'],
  cadastros: ['suppliers','customers','categories'],
  produtos_servicos: ['products'],
  estoque: ['stock'],
  compras: ['purchases'],
  vendas: ['sales'],
  pdv: ['cash'],
  financeiro: ['finance'],
  rh: ['employees'],
  fiscal: ['documents'],
  relatorios: ['reports']
};
const GEI_MODULE_LABELS = {
  home:'Visão geral', sector:'Operação do ramo', company:'Minha empresa',
  employees:'Funcionários', timepayroll:'Apuração de jornada', products:'Estoque', stock:'Movimentações',
  suppliers:'Fornecedores', customers:'Clientes', categories:'Categorias',
  sales:'Vendas', purchases:'Compras', finance:'Financeiro', cash:'Caixa',
  documents:'Documentos', reports:'Relatórios', dre:'DRE e rentabilidade'
};
let geiModuleCatalog = [];
let geiCompanyModuleRows = [];
let geiModuleAccess = {};
let geiModuleLoadError = '';

function geiModuleEnabled(code) {
  const item = geiModuleCatalog.find(x => x.code === code);
  if (!item || !item.is_available) return false;
  if (item.is_core === true) return true;
  const assigned = geiCompanyModuleRows.find(x => x.module_code === code);
  // Empresas existentes recebem uma configuração explícita; módulos opcionais
  // não são ativados automaticamente em novas empresas.
  return assigned ? assigned.is_enabled === true : false;
}
async function geiLoadModuleAccess() {
  if (!companyId) return;
  const [catalog, assignments] = await Promise.all([
    api('/rest/v1/gei_module_catalog?select=code,name,description,category,is_core,is_available,display_order&is_available=eq.true&order=display_order.asc,code.asc'),
    api('/rest/v1/company_modules?select=id,module_code,is_enabled&company_id=eq.' + companyId)
  ]);
  if (!Array.isArray(catalog) || !Array.isArray(assignments)) throw Error('Catálogo de módulos indisponível.');
  geiModuleCatalog = catalog;
  geiCompanyModuleRows = assignments;
  geiModuleAccess = {};
  for (const item of catalog) geiModuleAccess[item.code] = geiModuleEnabled(item.code);
  geiModuleLoadError = '';
}
function geiPageIsEnabled(page) {
  if (!page) return false;
  if (companyRole === 'employee') {
    if (page === 'cash') return geiModuleEnabled('pdv');
    if (page === 'timeclock') return geiModuleEnabled('rh');
    if (page === 'sector') return geiModuleEnabled('servicos') || geiModuleEnabled('industria');
    return false;
  }
  if (page === 'company') return true;
  if (page === 'sector') return geiModuleEnabled('servicos') || geiModuleEnabled('industria');
  if (page === 'employees' || page === 'timepayroll') return ['owner','admin'].includes(companyRole) && geiModuleEnabled('rh');
  if (page === 'timeclock') return ['owner','admin','manager'].includes(companyRole) && geiModuleEnabled('rh');
  const pairs = {
    home:'dashboard', employees:'rh', timeclock:'rh', timepayroll:'rh',
    products:'produtos_servicos', stock:'estoque', suppliers:'cadastros',
    customers:'cadastros', categories:'cadastros', sales:'vendas', purchases:'compras',
    finance:'financeiro', dre:'financeiro', cash:'pdv', documents:'fiscal', reports:'relatorios'
  };
  const code = pairs[page];
  return !!code && geiModuleEnabled(code);
}
function geiAddNavButton(nav, page) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.page = page;
  button.textContent = page==='cash'?'Caixa':(GEI_MODULE_LABELS[page] || page);
  nav.appendChild(button);
}
function geiRenderModuleNavigation() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const activePage = nav.querySelector('[data-page].active')?.dataset.page || 'home';
  nav.replaceChildren();
  if (!geiModuleCatalog.length) return;
  if (companyRole === 'employee') {
    if (geiModuleEnabled('servicos') || geiModuleEnabled('industria')) geiAddNavButton(nav,'sector');
    if (geiModuleEnabled('rh')) geiAddNavButton(nav,'timeclock');
    if (geiModuleEnabled('pdv')) geiAddNavButton(nav,'cash');
    nav.querySelectorAll('[data-page]').forEach(button => {
      button.onclick = () => setPage(button.dataset.page);
      button.classList.toggle('active',button.dataset.page===activePage);
    });
    return;
  }
  if (geiModuleEnabled('dashboard')) geiAddNavButton(nav,'home');
  if (geiModuleEnabled('servicos') || geiModuleEnabled('industria')) geiAddNavButton(nav,'sector');
  geiAddNavButton(nav,'company');
  const order = [];
  if (['owner','admin'].includes(companyRole)) order.push(['rh','employees']);
  if (['owner','admin','manager'].includes(companyRole)) order.push(['rh','timeclock']);
  if (['owner','admin'].includes(companyRole)) order.push(['rh','timepayroll']);
  order.push(
    ['produtos_servicos','products'],['estoque','stock'],
    ['cadastros','suppliers'],['cadastros','customers'],['cadastros','categories'],
    ['vendas','sales'],['compras','purchases'],['financeiro','finance'],['financeiro','dre'],['pdv','cash'],
    ['fiscal','documents'],['relatorios','reports']
  );
  for (const [code,page] of order) {
    if (geiModuleEnabled(code)) geiAddNavButton(nav,page);
  }
  nav.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => setPage(button.dataset.page);
    button.classList.toggle('active',button.dataset.page===activePage);
  });
}
async function geiRefreshModuleNavigation() {
  if (!companyId) return;
  try {
    await geiLoadModuleAccess();
    geiRenderModuleNavigation();
  } catch (error) {
    geiModuleLoadError = error.message || 'Falha ao carregar módulos.';
    console.warn('G.E.I360 catálogo:', geiModuleLoadError);
    // Mantém a navegação atual em caso de falha de leitura, sem bloquear a operação.
  }
}
async function geiRenderCompanyModuleSettings() {
  const host = $('view');
  document.getElementById('geiModuleSettings')?.remove();
  if (!host || !companyId || !['owner','admin'].includes(companyRole)) return;
  try {
    await geiLoadModuleAccess();
    const supported = geiModuleCatalog.filter(item =>
      Object.prototype.hasOwnProperty.call(GEI_MODULE_PAGES,item.code) ||
      ['servicos','industria'].includes(item.code)
    );
    const rows = supported.map(item => {
      const enabled = geiModuleEnabled(item.code);
      const locked = item.is_core === true;
      return '<div class="gei-module-row" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid #e5eaf1">' +
        '<div><b>' + esc(item.name) + '</b><div class="muted" style="font-size:12px">' + esc(item.description || '') + '</div></div>' +
        (locked ? '<span class="muted">Essencial</span>' :
          '<button type="button" class="' + (enabled ? 'alt' : '') + ' small" data-module-toggle="' + esc(item.code) + '" data-enabled="' + (enabled?'true':'false') + '">' + (enabled?'Ativado':'Desativado') + '</button>') +
        '</div>';
    }).join('');
    const card = document.createElement('section');
    card.className = 'card';
    card.id = 'geiModuleSettings';
    card.innerHTML = '<div class="head"><div><b>Módulos da empresa</b><div class="muted" style="font-size:12px">Ative ou desative áreas disponíveis para esta empresa.</div></div></div>' +
      rows + '<p class="muted" style="font-size:11px;margin:12px 0 0">Módulos ainda não implementados não aparecem aqui. As permissões de dados continuam protegidas no banco.</p>';
    $('view').appendChild(card);
  } catch (error) {
    const note = document.createElement('div');
    note.className = 'notice';
    note.textContent = 'Não foi possível carregar a configuração de módulos: ' + (error.message || 'erro desconhecido');
    host.appendChild(note);
  }
}
const geiOriginalCompanyRender = renderCompany;
renderCompany = async function() {
  await geiOriginalCompanyRender();
  await geiRenderCompanyModuleSettings();
};
const geiOriginalRenderWithModules = render;
render = async function() {
  await geiOriginalRenderWithModules();
  await geiRefreshModuleNavigation();
  if (companyRole === 'employee') {
    if (geiModuleEnabled('rh')) return setPage('timeclock');
    if (geiModuleEnabled('servicos') || geiModuleEnabled('industria')) return setPage('sector');
    erpPageShell('Acesso restrito','Nenhum módulo de trabalho está habilitado para seu perfil.','<div class="notice">Peça ao proprietário ou administrador para habilitar Jornada e Ponto ou Operação do ramo.</div>');
    return;
  }
  if (geiModuleEnabled('dashboard')) return setPage('home');
};
const geiOriginalSetPageWithModules = setPage;
setPage = async function(page) {
  if (!geiPageIsEnabled(page)) {
    erpStopBarcode();
    erpPageShell('Acesso não permitido','Esta área não está habilitada para seu perfil ou para a empresa selecionada.','<div class="notice">Confira as permissões do seu perfil ou peça ao proprietário/administrador para habilitar o módulo.</div>');
    document.querySelectorAll('[data-page]').forEach(button => button.classList.toggle('active',button.dataset.page===page));
    return;
  }
  return geiOriginalSetPageWithModules(page);
};
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-module-toggle]');
  if (!button) return;
  if (!companyId || !['owner','admin'].includes(companyRole)) return;
  const code = button.dataset.moduleToggle;
  const next = button.dataset.enabled !== 'true';
  const currentPage = document.querySelector('.nav button.active')?.dataset.page || 'home';
  button.disabled = true;
  try {
    const current = geiCompanyModuleRows.find(row => row.module_code === code);
    if (current) {
      await api('/rest/v1/company_modules?id=eq.' + current.id,{method:'PATCH',body:{is_enabled:next,enabled_by:session.user.id,updated_at:new Date().toISOString(),...(next?{enabled_at:new Date().toISOString()}:{})}});
    } else {
      await api('/rest/v1/company_modules',{method:'POST',body:{company_id:companyId,module_code:code,is_enabled:next,enabled_by:session.user.id}});
    }
    await geiRefreshModuleNavigation();
    await geiRenderCompanyModuleSettings();
    if (!geiPageIsEnabled(currentPage)) await setPage('home');
  } catch (error) {
    alert('Não foi possível atualizar o módulo: ' + (error.message || 'erro desconhecido'));
    button.disabled = false;
  }
});


// Ação de convite vinculada à ficha existente do funcionário.
const geiBaseDrawEmployees = drawEmployees;
drawEmployees = function() {
  geiBaseDrawEmployees();
  if (!['owner','admin'].includes(companyRole)) return;
  for (const employee of employees) {
    if (!employee.email) continue;
    const edit = document.querySelector('[data-employee-edit="' + employee.id + '"]');
    const actions = edit?.parentElement;
    if (!actions || actions.querySelector('[data-employee-invite="' + employee.id + '"]')) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'alt small';
    button.dataset.employeeInvite = employee.id;
    button.textContent = 'Convidar acesso';
    actions.appendChild(button);
  }
};
const geiSetPageWithHealth=setPage;setPage=async function(page){if(page==='cash'){if(!geiPageIsEnabled('cash')){erpPageShell('Acesso não permitido','O módulo Frente de Caixa não está habilitado.','');return}document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='cash'));$('pageTitle').textContent='Caixa';return erpRenderCash()}if(page==='health'){if(!geiPageIsEnabled('finance')){erpPageShell('Acesso não permitido','O módulo Financeiro não está habilitado.','');return}return erpRenderHealth()}return geiSetPageWithHealth(page)};
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-employee-invite]');
  if (!button) return;
  if (!['owner','admin'].includes(companyRole)) {
    alert('Somente proprietário ou administrador pode convidar funcionários.');
    return;
  }
  const employee = employees.find(item => item.id === button.dataset.employeeInvite);
  if (!employee?.email) {
    alert('Cadastre um e-mail na ficha do funcionário antes de convidar.');
    return;
  }
  if (!confirm('Enviar convite de acesso para ' + employee.full_name + ' (' + employee.email + ') como funcionário desta empresa?')) return;
  button.disabled = true;
  try {
    const result = await api('/functions/v1/invite-company-member', {
      method: 'POST',
      body: { company_id: companyId, email: employee.email, full_name: employee.full_name }
    });
    alert(result.invitation_sent
      ? 'Convite enviado para ' + employee.email + '. A pessoa deverá aceitar o e-mail e entrar no G.E.I360.'
      : 'A conta existente foi vinculada à empresa. A pessoa já pode entrar com seu e-mail e senha.');
    await renderEmployees();
  } catch (error) {
    let detail = error.message;
    try { detail = JSON.parse(detail).error || detail; } catch (_) {}
    alert('Não foi possível convidar: ' + detail);
    button.disabled = false;
  }
});

/* DRE gerencial por empresa: classificação, centros de custo, alocação e rentabilidade. */
const GEI_DRE_GROUPS=[
 ['gross_revenue','Receita bruta','income'],['deductions','Deduções da receita','expense'],
 ['variable_cost','Custos variáveis / CMV','expense'],['personnel','Pessoal','expense'],
 ['occupancy','Ocupação','expense'],['administrative','Administrativas','expense'],
 ['sales_marketing','Vendas e marketing','expense'],['financial','Despesas financeiras','expense'],
 ['taxes','Impostos e taxas','expense'],['other_income','Outras receitas','income'],['other_expense','Outras despesas','expense']
];
const geiDreGroupLabel=group=>GEI_DRE_GROUPS.find(x=>x[0]===group)?.[1]||'Sem classificação';
const geiDreMoney=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const geiDreEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function geiDreGet(path){return api(path)}
async function geiDreRender(){
 if(geiDreAutoRefreshTimer){clearInterval(geiDreAutoRefreshTimer);geiDreAutoRefreshTimer=null}
 document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='dre'));
 $('pageTitle').textContent='DRE e rentabilidade';
 erpPageShell('DRE gerencial','Resultado por competência, classificação de receitas e despesas, centros de custo e rentabilidade.','<section class="card gei-dre-intro"><b>Visão gerencial da empresa</b><p class="muted">A DRE separa resultado econômico de movimentação de caixa. Cada empresa enxerga somente seus próprios dados.</p><p class="muted">Atualização automática a cada 30 segundos enquanto esta tela estiver aberta.</p><div class="toolbar"><label>De <input id="dreFrom" type="date"></label><label>Até <input id="dreTo" type="date"></label><button id="dreRefresh">Atualizar demonstrativo</button></div></section><div id="dreContent"><div class="card empty">Carregando demonstrativo...</div></div>');
 const now=new Date(),first=new Date(now.getFullYear(),now.getMonth(),1),fmt=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 $('dreFrom').value=fmt(first);$('dreTo').value=fmt(now);
 $('dreRefresh').onclick=()=>geiDreLoad();
 await geiDreLoad();
 geiDreAutoRefreshTimer=setInterval(()=>{if(!document.hidden&&$('dreContent'))geiDreLoad()},30000);
}
async function geiDreLoad(){
 const host=$('dreContent');if(!host||geiDreLoading)return;geiDreLoading=true;host.innerHTML='<div class="card empty">Atualizando dados...</div>';
 try{
  const cid=encodeURIComponent(companyId);
  const [entries,sales,items,cats,centers]=await Promise.all([
   geiDreGet('/rest/v1/financial_entries?select=*&company_id=eq.'+cid+'&order=due_date.asc&limit=5000'),
   geiDreGet('/rest/v1/sales?select=id,company_id,sale_date,status,subtotal,discount,total,created_at,cost_center_id&company_id=eq.'+cid+'&order=sale_date.asc&limit=5000'),
   geiDreGet('/rest/v1/sale_items?select=id,company_id,sale_id,quantity,unit_cost_snapshot,line_total&company_id=eq.'+cid+'&limit=10000'),
   geiDreGet('/rest/v1/dre_categories?select=*&company_id=eq.'+cid+'&is_active=eq.true&order=name.asc'),
   geiDreGet('/rest/v1/cost_centers?select=*&company_id=eq.'+cid+'&is_active=eq.true&order=name.asc')
  ]);
  const seed=[['Venda de produtos','income','gross_revenue'],['Serviços prestados','income','gross_revenue'],['Descontos e devoluções','expense','deductions'],['CMV / custo dos produtos','expense','variable_cost'],['Salários e encargos','expense','personnel'],['Aluguel e condomínio','expense','occupancy'],['Água, energia e internet','expense','occupancy'],['Material de escritório','expense','administrative'],['Marketing e divulgação','expense','sales_marketing'],['Juros e tarifas','expense','financial'],['Impostos','expense','taxes'],['Outras receitas','income','other_income'],['Outras despesas','expense','other_expense']];
  if(!cats.length){for(const [name,entry_type,dre_group] of seed)await api('/rest/v1/dre_categories',{method:'POST',body:{company_id:companyId,name,entry_type,dre_group,created_by:session.user.id}});return geiDreLoad()}
  const from=$('dreFrom').value,to=$('dreTo').value;
  if(!from||!to||from>to)throw Error('Informe um período válido.');
  const catMap=new Map(cats.map(x=>[x.id,x])),centerMap=new Map(centers.map(x=>[x.id,x]));
  const activeSales=sales.filter(s=>!['draft','cancelled','void'].includes(String(s.status).toLowerCase())&&String(s.sale_date||s.created_at?.slice(0,10)||'')>=from&&String(s.sale_date||s.created_at?.slice(0,10)||'')<=to);
  const saleIds=new Set(activeSales.map(s=>s.id));
  const periodItems=items.filter(x=>saleIds.has(x.sale_id));const missingCostRows=periodItems.filter(x=>x.unit_cost_snapshot===null||x.unit_cost_snapshot===undefined).length;const cogs=periodItems.reduce((a,x)=>a+Number(x.quantity||0)*Number(x.unit_cost_snapshot||0),0);
  const revenue=activeSales.reduce((a,s)=>a+Number(s.subtotal??s.total??0),0);
  const discounts=activeSales.reduce((a,s)=>a+Number(s.discount||0),0);
  const netRevenue=activeSales.reduce((a,s)=>a+Number(s.total||0),0);

  const manual=entries.filter(e=>!['sale','purchase'].includes(e.source_type||'')&&e.status!=='cancelled'&&String(e.competence_date||e.due_date||'')>=from&&String(e.competence_date||e.due_date||'')<=to);
  const manualGrossIncome=manual.filter(e=>e.entry_type==='income'&&catMap.get(e.dre_category_id)?.dre_group==='gross_revenue').reduce((a,e)=>a+Number(e.amount||0),0);
  const totals={};for(const [,label] of GEI_DRE_GROUPS)totals[label]=0;
  totals['Receita bruta']=revenue+manualGrossIncome;
  totals['Deduções da receita']=discounts;
  totals['Custos variáveis / CMV']=cogs;
  manual.forEach(e=>{const cat=catMap.get(e.dre_category_id);const group=cat?.dre_group||(e.entry_type==='income'?'other_income':'other_expense');if(group==='gross_revenue')return;const label=GEI_DRE_GROUPS.find(x=>x[0]===group)?.[1]||'Outras despesas';totals[label]+=Number(e.amount||0)});
  const expenseLabels=['Deduções da receita','Custos variáveis / CMV','Pessoal','Ocupação','Administrativas','Vendas e marketing','Despesas financeiras','Impostos e taxas','Outras despesas'];
  const manualDeductions=Math.max(0,Number(totals['Deduções da receita']||0)-discounts);
  const netRevenueDre=revenue+manualGrossIncome-discounts-manualDeductions,gross=netRevenueDre-cogs;
  const operatingLabels=['Pessoal','Ocupação','Administrativas','Vendas e marketing'];
  const operatingExpenses=operatingLabels.reduce((a,k)=>a+Number(totals[k]||0),0),operating=gross-operatingExpenses;
  const financialAndTaxes=Number(totals['Despesas financeiras']||0)+Number(totals['Impostos e taxas']||0);
  const net=operating-financialAndTaxes+Number(totals['Outras receitas']||0)-Number(totals['Outras despesas']||0);
  const span=Math.max(1,Math.round((new Date(to+'T12:00:00')-new Date(from+'T12:00:00'))/86400000)+1);
  const prevToDate=new Date(new Date(from+'T12:00:00').getTime()-86400000),prevFromDate=new Date(prevToDate.getTime()-(span-1)*86400000);
  const dateFmt=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const prevFrom=dateFmt(prevFromDate),prevTo=dateFmt(prevToDate);
  const prevSales=sales.filter(x=>!['draft','cancelled','void'].includes(String(x.status).toLowerCase())&&String(x.sale_date||x.created_at?.slice(0,10)||'')>=prevFrom&&String(x.sale_date||x.created_at?.slice(0,10)||'')<=prevTo);
  const prevIds=new Set(prevSales.map(x=>x.id)),prevRevenue=prevSales.reduce((a,x)=>a+Number(x.total||0),0);
  const prevCogs=items.filter(x=>prevIds.has(x.sale_id)).reduce((a,x)=>a+Number(x.quantity||0)*Number(x.unit_cost_snapshot||0),0);
  const prevManual=entries.filter(e=>!['sale','purchase'].includes(e.source_type||'')&&e.status!=='cancelled'&&String(e.competence_date||e.due_date||'')>=prevFrom&&String(e.competence_date||e.due_date||'')<=prevTo);
  const prevGrossManual=prevManual.filter(e=>e.entry_type==='income'&&catMap.get(e.dre_category_id)?.dre_group==='gross_revenue').reduce((a,e)=>a+Number(e.amount||0),0);
  const prevOtherIncome=prevManual.filter(e=>e.entry_type==='income'&&catMap.get(e.dre_category_id)?.dre_group!=='gross_revenue').reduce((a,e)=>a+Number(e.amount||0),0);
  const prevExpenses=prevManual.filter(e=>e.entry_type==='expense').reduce((a,e)=>a+Number(e.amount||0),0);
  const prevManualDeductions=prevManual.filter(e=>e.entry_type==='expense'&&catMap.get(e.dre_category_id)?.dre_group==='deductions').reduce((a,e)=>a+Number(e.amount||0),0);
  const prevNetRevenue=prevRevenue+prevGrossManual-prevManualDeductions;
  const prevNet=prevRevenue+prevGrossManual+prevOtherIncome-prevCogs-prevExpenses;
  const pct=(v,b)=>b?((v/b)*100).toFixed(1).replace('.',',')+'%':'—';
  const change=(v,old)=>old?((v-old)/Math.abs(old)*100).toFixed(1).replace('.',',')+'%':(v===0?'0,0%':'Sem base anterior');
  const moneyRows=[['Receita bruta',revenue+manualGrossIncome],['(-) Deduções da receita',discounts+manualDeductions],['Receita líquida',netRevenueDre],['(-) CMV / custos variáveis',cogs],['Lucro bruto',gross],['(-) Despesas operacionais',operatingExpenses],['Resultado operacional',operating],['(-) Despesas financeiras e impostos',financialAndTaxes],['(+) Outras receitas',Number(totals['Outras receitas']||0)],['(-) Outras despesas',Number(totals['Outras despesas']||0)],['Resultado líquido gerencial',net]];
  const unclassified=manual.filter(e=>!e.dre_category_id).length;
  const byCenter=centers.map(c=>{const finance=manual.filter(e=>e.cost_center_id===c.id).reduce((a,e)=>a+(e.entry_type==='income'?1:-1)*Number(e.amount||0),0);const centerSales=activeSales.filter(x=>x.cost_center_id===c.id);const saleRevenue=centerSales.reduce((a,x)=>a+Number(x.total||0),0);const saleCogs=items.filter(x=>centerSales.some(sale=>sale.id===x.sale_id)).reduce((a,x)=>a+Number(x.quantity||0)*Number(x.unit_cost_snapshot||0),0);return {id:c.id,name:c.name,total:finance+saleRevenue-saleCogs,sales:saleRevenue,cogs:saleCogs}});
  const costNote=missingCostRows?'<div class="notice"><b>CMV incompleto:</b> '+missingCostRows+' item(ns) vendido(s) não têm custo histórico salvo. Eles não foram considerados com custo zero; o lucro e a margem podem ficar acima do valor real até que esses custos sejam conferidos.</div>':'<small class="muted">CMV calculado pelo custo histórico gravado em cada item da venda.</small>';
  host.innerHTML='<div class="gei-dre-kpis"><div class="card"><small>Receita líquida</small><strong>'+geiDreMoney(netRevenueDre)+'</strong></div><div class="card"><small>Lucro bruto</small><strong>'+geiDreMoney(gross)+'</strong><em>Margem '+pct(gross,netRevenueDre)+'</em></div><div class="card"><small>Resultado operacional</small><strong>'+geiDreMoney(operating)+'</strong></div><div class="card"><small>Resultado líquido gerencial</small><strong>'+geiDreMoney(net)+'</strong><em>Margem líquida '+pct(net,netRevenueDre)+'</em></div></div><section class="card"><h3>Comparativo com o período anterior</h3><p class="muted">'+geiDreEsc(prevFrom)+' a '+geiDreEsc(prevTo)+' · mesmo número de dias</p><div class="gei-dre-compare"><div><small>Receita líquida</small><b>'+geiDreMoney(netRevenueDre)+'</b><em>'+geiDreEsc(change(netRevenueDre,prevNetRevenue))+' vs. período anterior</em></div><div><small>Resultado líquido gerencial</small><b>'+geiDreMoney(net)+'</b><em>'+geiDreEsc(change(net,prevNet))+' vs. período anterior</em></div><div><small>Margem líquida atual</small><b>'+geiDreEsc(pct(net,netRevenueDre))+'</b><em>Período anterior: '+geiDreEsc(pct(prevNet,prevNetRevenue))+'</em></div></div></section><section class="card"><h3>Demonstrativo do resultado</h3><div class="tablewrap"><table><thead><tr><th>Conta</th><th>Valor no período</th></tr></thead><tbody>'+moneyRows.map((r,i)=>'<tr class="'+([2,4,6,10].includes(i)?'gei-dre-total':'')+'"><td>'+r[0]+'</td><td>'+geiDreMoney(r[1])+'</td></tr>').join('')+'</tbody></table></div>'+costNote+'</section><section class="card"><h3>Classificação gerencial</h3><p class="muted">Classifique cada lançamento para que ele entre na linha correta da DRE.</p><div class="tablewrap"><table><thead><tr><th>Lançamento</th><th>Tipo / valor</th><th>Categoria gerencial</th><th>Centro de custo</th></tr></thead><tbody>'+manual.map(e=>'<tr><td>'+geiDreEsc(e.description)+'</td><td>'+geiDreEsc(e.entry_type==='income'?'Receita':'Despesa')+' · '+geiDreMoney(e.amount)+'</td><td><select data-dre-cat="'+e.id+'"><option value="">Sem classificação</option>'+cats.filter(c=>c.entry_type===e.entry_type).map(c=>'<option value="'+c.id+'" '+(e.dre_category_id===c.id?'selected':'')+'>'+geiDreEsc(c.name)+'</option>').join('')+'</select></td><td><select data-dre-center="'+e.id+'"><option value="">Sem centro</option>'+centers.map(c=>'<option value="'+c.id+'" '+(e.cost_center_id===c.id?'selected':'')+'>'+geiDreEsc(c.name)+'</option>').join('')+'</select></td></tr>').join('')+'</tbody></table></div><p class="muted">'+unclassified+' lançamento(s) sem categoria gerencial.</p></section><div class="gei-dre-two"><section class="card"><h3>Centros de custo</h3><form id="dreCenterForm" class="toolbar"><input name="name" placeholder="Novo centro (ex.: Loja, Delivery)" required><button>Adicionar</button></form><div>'+centers.map(c=>'<p>'+geiDreEsc(c.name)+'</p>').join('')+'</div></section><section class="card"><h3>Categorias gerenciais</h3><form id="dreCatForm" class="grid"><input name="name" placeholder="Nome da categoria" required><select name="entry_type"><option value="expense">Despesa</option><option value="income">Receita</option></select><select name="dre_group">'+GEI_DRE_GROUPS.map(g=>'<option value="'+g[0]+'">'+g[1]+'</option>').join('')+'</select><button>Adicionar categoria</button></form><div>'+cats.map(c=>'<p>'+geiDreEsc(c.name)+' · '+geiDreEsc(geiDreGroupLabel(c.dre_group))+'</p>').join('')+'</div></section></div><section class="card"><h3>Alocação de vendas por centro</h3><p class="muted">Associe cada venda a uma unidade, loja, setor ou canal.</p><div class="tablewrap"><table><thead><tr><th>Venda</th><th>Data</th><th>Valor</th><th>Centro de custo</th></tr></thead><tbody>'+activeSales.map(sale=>'<tr><td>#'+geiDreEsc(sale.id.slice(0,8))+'</td><td>'+geiDreEsc(sale.sale_date||'')+'</td><td>'+geiDreMoney(sale.total)+'</td><td><select data-dre-sale-center="'+sale.id+'"><option value="">Sem centro</option>'+centers.map(c=>'<option value="'+c.id+'" '+(sale.cost_center_id===c.id?'selected':'')+'>'+geiDreEsc(c.name)+'</option>').join('')+'</select></td></tr>').join('')+'</tbody></table></div></section><section class="card"><h3>Resultado por centro de custo</h3>'+ (byCenter.length?'<div class="tablewrap"><table><thead><tr><th>Centro</th><th>Receita</th><th>CMV</th><th>Resultado alocado*</th></tr></thead><tbody>'+byCenter.map(c=>'<tr><td>'+geiDreEsc(c.name)+'</td><td>'+geiDreMoney(c.sales)+'</td><td>'+geiDreMoney(c.cogs)+'</td><td>'+geiDreMoney(c.total)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Cadastre centros de custo e aloque os lançamentos para visualizar a distribuição.</p>')+'<small class="muted">*Resultado por centro soma vendas e CMV associados, além dos lançamentos financeiros manuais atribuídos. Despesas compartilhadas devem ser rateadas manualmente.</small></section>';
  host.innerHTML=host.innerHTML
   .replaceAll('${prevFrom}',geiDreEsc(prevFrom))
   .replaceAll('${prevTo}',geiDreEsc(prevTo))
   .replaceAll('${geiDreMoney(netRevenue+manualGrossIncome)}',geiDreMoney(netRevenue+manualGrossIncome))
   .replaceAll('${change(netRevenue+manualGrossIncome,prevRevenue+prevGrossManual)}',geiDreEsc(change(netRevenue+manualGrossIncome,prevRevenue+prevGrossManual)))
   .replaceAll('${geiDreMoney(net)}',geiDreMoney(net))
   .replaceAll('${change(net,prevNet)}',geiDreEsc(change(net,prevNet)))
   .replaceAll('${pct(net,netRevenue+manualGrossIncome)}',geiDreEsc(pct(net,netRevenue+manualGrossIncome)))
   .replaceAll('${pct(prevNet,prevRevenue+prevGrossManual)}',geiDreEsc(pct(prevNet,prevRevenue+prevGrossManual)));
  host.querySelectorAll('[data-dre-sale-center]').forEach(el=>el.onchange=async()=>{try{await api('/rest/v1/rpc/set_sale_cost_center',{method:'POST',body:{p_sale_id:el.dataset.dreSaleCenter,p_cost_center_id:el.value||null}});await geiDreLoad()}catch(e){alert('Falha ao alocar venda: '+e.message)}});
  host.querySelectorAll('[data-dre-cat]').forEach(el=>el.onchange=async()=>{try{await api('/rest/v1/financial_entries?id=eq.'+el.dataset.dreCat+'&company_id=eq.'+cid,{method:'PATCH',body:{dre_category_id:el.value||null}});await geiDreLoad()}catch(e){alert('Falha ao classificar: '+e.message)}});
  host.querySelectorAll('[data-dre-center]').forEach(el=>el.onchange=async()=>{try{await api('/rest/v1/financial_entries?id=eq.'+el.dataset.dreCenter+'&company_id=eq.'+cid,{method:'PATCH',body:{cost_center_id:el.value||null}});await geiDreLoad()}catch(e){alert('Falha ao alocar: '+e.message)}});
  $('dreCenterForm').onsubmit=async ev=>{ev.preventDefault();try{await api('/rest/v1/cost_centers',{method:'POST',body:{company_id:companyId,name:new FormData(ev.target).get('name'),created_by:session.user.id}});await geiDreLoad()}catch(e){alert('Falha ao criar centro: '+e.message)}};
  const dreCatType=$('dreCatForm').elements.entry_type,dreCatGroup=$('dreCatForm').elements.dre_group;const syncDreGroups=()=>{const allowed=GEI_DRE_GROUPS.filter(g=>g[2]===dreCatType.value);Array.from(dreCatGroup.options).forEach(o=>o.hidden=!allowed.some(g=>g[0]===o.value));if(!allowed.some(g=>g[0]===dreCatGroup.value))dreCatGroup.value=allowed[0]?.[0]||''};dreCatType.onchange=syncDreGroups;syncDreGroups();$('dreCatForm').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.target),group=GEI_DRE_GROUPS.find(g=>g[0]===f.get('dre_group'));if(!group||group[2]!==f.get('entry_type')){alert('Escolha uma classificação compatível com o tipo da categoria.');return}try{await api('/rest/v1/dre_categories',{method:'POST',body:{company_id:companyId,name:String(f.get('name')).trim(),entry_type:f.get('entry_type'),dre_group:f.get('dre_group'),created_by:session.user.id}});await geiDreLoad()}catch(e){alert('Falha ao criar categoria: '+e.message)}};
 }catch(e){host.innerHTML='<div class="card notice">Não foi possível montar a DRE: '+geiDreEsc(e.message)+'</div>'}finally{geiDreLoading=false}
}

const geiDreSetPageBase=setPage;
setPage=async function(page){if(page==='dre'){if(!geiPageIsEnabled('finance')){erpPageShell('Acesso não permitido','Habilite o módulo Financeiro para consultar a DRE.','');return}return geiDreRender()}return geiDreSetPageBase(page)};
