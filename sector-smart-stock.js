/* G.E.I360 | Estoque Inteligente por Ramo
 * Sugestões são referências de catálogo: nunca criam produtos, preços ou saldo automaticamente.
 * Categorias são preparadas de forma idempotente por empresa, sem apagar ou renomear cadastros existentes.
 */
(function(){
'use strict';
const CATEGORY_MAP={
 grocery:['Mercearia','Bebidas','Cervejas','Biscoitos','Salgadinhos','Frios','Laticínios','Hortifruti','Padaria','Congelados','Higiene e limpeza','Utilidades domésticas','Ovos'],
 restaurant:['Proteínas e carnes','Hortifruti','Mercearia e ingredientes','Bebidas','Congelados','Embalagens e descartáveis','Molhos e temperos','Limpeza','Lanches','Combos','Porções','Sobremesas'],
 bakery:['Farinhas e grãos','Fermentos e ingredientes','Laticínios','Recheios e coberturas','Embalagens','Pães','Bolos','Salgados','Doces','Confeitaria','Cafés e bebidas','Produtos para revenda'],
 retail:['Vestuário','Calçados','Acessórios','Eletrônicos','Casa e decoração','Utilidades domésticas','Papelaria','Beleza e cuidados pessoais','Presentes','Outros produtos'],
 services:['Materiais de consumo','Ferramentas e equipamentos','Peças e componentes','Produtos de apoio','Serviços oferecidos'],
 distributor:['Mercearia','Bebidas','Cervejas','Alimentos','Higiene e limpeza','Descartáveis','Congelados','Frios e laticínios','Embalagens','Atacado','Varejo'],
 ecommerce:['Novidades','Mais vendidos','Ofertas','Acessórios','Casa e decoração','Eletrônicos','Beleza e cuidados pessoais','Papelaria','Kits e combos','Embalagens','Outros produtos'],
 construction:['Cimento e argamassa','Areia e brita','Elétrica','Hidráulica','Ferramentas','Pintura','Acabamento','Madeiras','Equipamentos de proteção','Materiais de obra'],
 other:['Produtos','Materiais','Ferramentas e equipamentos','Serviços','Outros']
};
const PRODUCTS={
 'Mercearia':[['Arroz 5 kg','Pacote'],['Feijão 1 kg','Pacote'],['Açúcar 1 kg','Pacote'],['Óleo de soja 900 ml','Unidade'],['Macarrão 500 g','Pacote']],
 'Bebidas':[['Água mineral 500 ml','Unidade'],['Refrigerante 2 L','Unidade'],['Suco 1 L','Unidade'],['Água com gás 500 ml','Unidade'],['Energético 250 ml','Lata']],
 'Cervejas':[['Cerveja lata 350 ml','Lata'],['Cerveja long neck','Garrafa'],['Cerveja garrafa 600 ml','Garrafa']],
 'Biscoitos':[['Biscoito recheado','Pacote'],['Cream cracker','Pacote'],['Biscoito maisena','Pacote'],['Wafer','Pacote']],
 'Salgadinhos':[['Salgadinho de milho','Pacote'],['Batata chips','Pacote'],['Amendoim','Pacote']],
 'Frios':[['Presunto fatiado','Kg'],['Muçarela fatiada','Kg'],['Mortadela','Kg']],
 'Laticínios':[['Leite integral 1 L','Unidade'],['Creme de leite','Unidade'],['Leite condensado','Unidade'],['Iogurte','Unidade']],
 'Hortifruti':[['Banana','Kg'],['Tomate','Kg'],['Batata','Kg'],['Cebola','Kg'],['Alface','Unidade']],
 'Padaria':[['Pão francês','Kg'],['Pão de forma','Pacote'],['Pão de queijo','Pacote']],
 'Congelados':[['Batata congelada','Pacote'],['Polpa de fruta','Pacote'],['Hambúrguer congelado','Pacote']],
 'Higiene e limpeza':[['Detergente 500 ml','Unidade'],['Sabão em pó','Pacote'],['Água sanitária 1 L','Unidade'],['Papel higiênico','Pacote'],['Creme dental','Unidade']],
 'Utilidades domésticas':[['Esponja de limpeza','Unidade'],['Pano multiuso','Pacote'],['Saco para lixo','Pacote']],
 'Ovos':[['Ovos brancos','Dúzia'],['Ovos vermelhos','Dúzia']],
 'Proteínas e carnes':[['Peito de frango','Kg'],['Carne moída','Kg'],['Filé de frango','Kg'],['Linguiça','Kg']],
 'Mercearia e ingredientes':[['Arroz','Kg'],['Feijão','Kg'],['Farinha de trigo','Kg'],['Óleo de soja','Unidade'],['Macarrão','Pacote']],
 'Embalagens e descartáveis':[['Marmita descartável','Pacote'],['Copo descartável','Pacote'],['Embalagem para lanche','Pacote'],['Guardanapo','Pacote']],
 'Molhos e temperos':[['Ketchup','Unidade'],['Mostarda','Unidade'],['Maionese','Unidade'],['Tempero completo','Unidade']],
 'Limpeza':[['Detergente','Unidade'],['Desinfetante','Unidade'],['Papel toalha','Pacote']],
 'Lanches':[['Pão para hambúrguer','Pacote'],['Pão para hot dog','Pacote'],['Hambúrguer','Unidade'],['Salsicha','Kg']],
 'Combos':[['Combo lanche + bebida','Combo'],['Combo família','Combo'],['Combo café da manhã','Combo']],
 'Porções':[['Batata frita','Porção'],['Mandioca frita','Porção'],['Isca de frango','Porção']],
 'Sobremesas':[['Pudim','Unidade'],['Mousse','Unidade'],['Brownie','Unidade']],
 'Farinhas e grãos':[['Farinha de trigo 5 kg','Pacote'],['Polvilho','Pacote'],['Fubá','Pacote'],['Farinha de rosca','Pacote']],
 'Fermentos e ingredientes':[['Fermento biológico','Unidade'],['Fermento químico','Unidade'],['Açúcar','Kg'],['Sal','Kg']],
 'Recheios e coberturas':[['Chocolate em pó','Pacote'],['Leite condensado','Unidade'],['Doce de leite','Unidade'],['Granulado','Pacote']],
 'Embalagens':[['Caixa para bolo','Unidade'],['Saco para pão','Pacote'],['Forma descartável','Unidade']],
 'Pães':[['Pão francês','Kg'],['Pão de forma','Unidade'],['Pão integral','Unidade']],
 'Bolos':[['Bolo simples','Unidade'],['Bolo confeitado','Unidade'],['Bolo no pote','Unidade']],
 'Salgados':[['Coxinha','Unidade'],['Empada','Unidade'],['Esfirra','Unidade']],
 'Doces':[['Brigadeiro','Unidade'],['Beijinho','Unidade'],['Sonho','Unidade']],
 'Confeitaria':[['Cupcake','Unidade'],['Torta doce','Unidade'],['Pão de mel','Unidade']],
 'Cafés e bebidas':[['Café coado','Copo'],['Cappuccino','Copo'],['Suco natural','Copo']],
 'Produtos para revenda':[['Biscoito embalado','Pacote'],['Refrigerante lata','Lata'],['Água mineral','Unidade']],
 'Vestuário':[['Camiseta','Unidade'],['Calça','Unidade'],['Meia','Par']],
 'Calçados':[['Tênis','Par'],['Sandália','Par'],['Chinelo','Par']],
 'Acessórios':[['Boné','Unidade'],['Bolsa','Unidade'],['Cinto','Unidade']],
 'Eletrônicos':[['Carregador USB','Unidade'],['Cabo USB','Unidade'],['Fone de ouvido','Unidade']],
 'Casa e decoração':[['Almofada','Unidade'],['Vaso decorativo','Unidade'],['Luminária','Unidade']],
 'Utilidades domésticas':[['Pote plástico','Unidade'],['Copo','Unidade'],['Organizador','Unidade']],
 'Papelaria':[['Caderno','Unidade'],['Caneta','Unidade'],['Lápis','Unidade']],
 'Beleza e cuidados pessoais':[['Shampoo','Unidade'],['Condicionador','Unidade'],['Hidratante','Unidade']],
 'Presentes':[['Caneca','Unidade'],['Embalagem para presente','Unidade'],['Cartão','Unidade']],
 'Outros produtos':[['Produto diverso','Unidade']],
 'Materiais de consumo':[['Papel toalha','Pacote'],['Luvas descartáveis','Caixa'],['Álcool 70%','Unidade']],
 'Ferramentas e equipamentos':[['Kit de ferramentas','Kit'],['Furadeira','Unidade'],['Escada','Unidade']],
 'Peças e componentes':[['Parafuso','Unidade'],['Conector','Unidade'],['Peça de reposição','Unidade']],
 'Produtos de apoio':[['Material de proteção','Unidade'],['Produto de limpeza','Unidade']],
 'Produtos':[['Produto para revenda','Unidade']],
 'Materiais':[['Material de consumo','Unidade']],
 'Mercearia':[['Arroz 5 kg','Pacote'],['Feijão 1 kg','Pacote'],['Açúcar 1 kg','Pacote']],
 'Alimentos':[['Arroz 5 kg','Pacote'],['Feijão 1 kg','Pacote'],['Macarrão 500 g','Pacote']],
 'Descartáveis':[['Copo descartável','Pacote'],['Marmita descartável','Pacote'],['Guardanapo','Pacote']],
 'Frios e laticínios':[['Queijo','Kg'],['Presunto','Kg'],['Leite 1 L','Unidade']],
 'Atacado':[['Fardo de refrigerante','Fardo'],['Caixa de biscoito','Caixa'],['Fardo de água','Fardo']],
 'Varejo':[['Produto unitário','Unidade']],
 'Novidades':[['Produto novo','Unidade']],
 'Mais vendidos':[['Produto campeão de vendas','Unidade']],
 'Ofertas':[['Produto em promoção','Unidade']],
 'Categorias principais':[['Produto principal','Unidade']],
 'Kits e combos':[['Kit promocional','Kit'],['Combo de produtos','Combo']],
 'Cimento e argamassa':[['Cimento 50 kg','Saco'],['Argamassa 20 kg','Saco'],['Rejunte','Pacote']],
 'Areia e brita':[['Areia','m³'],['Brita','m³'],['Pedrisco','m³']],
 'Elétrica':[['Fio elétrico','Metro'],['Tomada','Unidade'],['Disjuntor','Unidade']],
 'Hidráulica':[['Tubo PVC','Barra'],['Joelho PVC','Unidade'],['Registro','Unidade']],
 'Ferramentas':[['Trena','Unidade'],['Martelo','Unidade'],['Chave de fenda','Unidade']],
 'Pintura':[['Tinta 18 L','Lata'],['Rolo de pintura','Unidade'],['Pincel','Unidade']],
 'Acabamento':[['Piso cerâmico','m²'],['Revestimento','m²'],['Rodapé','Metro']],
 'Madeiras':[['Caibro','Metro'],['Ripa','Metro'],['Compensado','Chapa']],
 'Equipamentos de proteção':[['Luva de proteção','Par'],['Óculos de proteção','Unidade'],['Capacete','Unidade']],
 'Materiais de obra':[['Material de construção','Unidade']]
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sectorFromProfile(profile){
 const type=profile?.business_type||'other',detail=String(profile?.business_activity_detail||'').toLocaleLowerCase('pt-BR');
 if(type==='restaurant'&&/(padaria|confeit|panifica)/.test(detail))return 'bakery';
 return CATEGORY_MAP[type]?type:'other';
}
async function loadProfile(){
 if(!companyId)return null;
 try{const rows=await api('/rest/v1/company_business_profiles?select=business_type,business_activity_detail&company_id=eq.'+encodeURIComponent(companyId)+'&limit=1');return rows?.[0]||null}catch(e){return null}
}
async function ensureCategories(profile){
 if(!profile||!companyId||!session?.user?.id)return {added:0,sector:null};
 const sector=sectorFromProfile(profile);
 if(!['owner','admin','manager'].includes(companyRole))return {added:0,sector};
 const names=CATEGORY_MAP[sector]||CATEGORY_MAP.other;
 const rows=await api('/rest/v1/product_categories?select=id,name&company_id=eq.'+encodeURIComponent(companyId)+'&limit=1000');
 const existing=new Set((rows||[]).map(x=>String(x.name||'').trim().toLocaleLowerCase('pt-BR')));
 let added=0;
 for(const name of names){
  if(existing.has(name.toLocaleLowerCase('pt-BR')))continue;
  try{
   await api('/rest/v1/product_categories',{method:'POST',body:{company_id:companyId,created_by:session.user.id,name,description:'Categoria inicial sugerida para '+sector,is_active:true}});
   existing.add(name.toLocaleLowerCase('pt-BR'));added++;
  }catch(error){
   if(!/23505|duplicate|unique/i.test(error.message||''))throw error;
  }
 }
 return {added,sector};
}
function renderSuggestions(){
 if(!document||!erpCategories||!erpCategories.length)return;
 const form=document.getElementById('erpForm');
 if(!form||!form.elements.name||!form.elements.unit||!form.elements.category_id)return;
 if(document.getElementById('geiProductSuggestions'))return;
 const card=document.createElement('section');card.id='geiProductSuggestions';card.className='card gei-product-suggestions';
 card.innerHTML='<div class="head"><div><h3>Catálogo de sugestões do meu ramo</h3><p class="muted">Escolha uma categoria para ver ideias de produtos. Nada é cadastrado nem entra no estoque até você preencher e salvar.</p></div></div><div class="field"><label for="geiSuggestionCategory">Categoria</label><select id="geiSuggestionCategory"><option value="">Selecione uma categoria...</option></select></div><div id="geiSuggestionItems" class="gei-suggestion-items"><span class="muted">Selecione uma categoria para visualizar sugestões.</span></div><small class="muted">As sugestões são exemplos editáveis. Confira unidade, código de barras, custo, preço e estoque antes de cadastrar.</small>';
 const formCard=form.closest('.card');if(formCard)formCard.parentNode.insertBefore(card,formCard);
 const select=card.querySelector('#geiSuggestionCategory'),host=card.querySelector('#geiSuggestionItems');
 erpCategories.filter(c=>c.is_active!==false).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).forEach(c=>{const opt=document.createElement('option');opt.value=c.id;opt.textContent=c.name;select.appendChild(opt)});
 const existingNames=new Set((erpRows||[]).map(p=>String(p.name||'').trim().toLocaleLowerCase('pt-BR')));
 function draw(){
  const category=erpCategories.find(c=>String(c.id)===select.value),items=category?(PRODUCTS[category.name]||[]):[];
  host.innerHTML=items.length?items.map(([name,unit])=>'<button type="button" class="alt small gei-suggestion-item" data-name="'+esc(name)+'" data-unit="'+esc(unit)+'" '+(existingNames.has(name.toLocaleLowerCase('pt-BR'))?'disabled':'')+'><b>'+esc(name)+'</b><span>'+esc(unit)+(existingNames.has(name.toLocaleLowerCase('pt-BR'))?' · já cadastrado':' · usar sugestão')+'</span></button>').join(''):'<span class="muted">'+(category?'Ainda não há sugestões para esta categoria. Você pode cadastrar um item livremente.':'Selecione uma categoria para visualizar sugestões.')+'</span>';
  host.querySelectorAll('[data-name]').forEach(btn=>btn.addEventListener('click',()=>{
   form.elements.name.value=btn.dataset.name;
   form.elements.unit.value=btn.dataset.unit;
   form.elements.category_id.value=select.value;
   form.elements.name.focus();
   form.scrollIntoView({behavior:'smooth',block:'start'});
  }));
 }
 select.addEventListener('change',draw);
}
async function runAfterProfileSave(){
 const profile=await loadProfile();if(!profile)return;
 const result=await ensureCategories(profile);
 const status=document.getElementById('geiProfileStatus');
 if(status&&result.added)status.textContent+=' '+result.added+' categorias iniciais do ramo foram preparadas no Estoque.';
}

function install(){
 if(!document.getElementById('geiStockSectionsStyles')){
  const style=document.createElement('style');style.id='geiStockSectionsStyles';
  style.textContent=`.gei-stock-category-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.gei-stock-category{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-height:112px;padding:13px;border:1px solid #dfe8e5;border-radius:12px;background:#fbfdfc;color:#172033;text-align:left}
.gei-stock-category:hover{border-color:#16866d;background:#f0f8f5}
.gei-stock-category-name{font-size:13px;font-weight:800}
.gei-stock-category strong{font-size:22px;color:#16866d;line-height:1}
.gei-stock-category small{font-size:10px;color:#718096}
.gei-stock-category-action{margin-top:auto;color:#16866d;font-size:11px;font-weight:800}
.gei-stock-more{margin-top:12px}
.gei-stock-more summary{cursor:pointer;color:#16866d;font-weight:750;font-size:12px;padding:8px 0}
.gei-stock-category-list{display:flex;flex-wrap:wrap;gap:7px;padding-top:8px}
@media(max-width:650px){.gei-stock-category-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gei-stock-category{min-height:106px;padding:11px}}`;
  document.head.appendChild(style);
 }
 if(typeof window.geiSaveBusinessProfile==='function'&&!window.geiSaveBusinessProfile.__geiSectorWrapped){
  const original=window.geiSaveBusinessProfile;
  const wrapped=async function(){await original.apply(this,arguments);try{await runAfterProfileSave()}catch(error){const status=document.getElementById('geiProfileStatus');if(status)status.textContent+=' Não foi possível preparar as categorias automaticamente: '+error.message}};
  wrapped.__geiSectorWrapped=true;window.geiSaveBusinessProfile=wrapped;
 }
 if(typeof erpRenderCrud==='function'&&!erpRenderCrud.__geiSectorWrapped){
  const original=erpRenderCrud;
  const wrapped=async function(page,options){await original.apply(this,arguments);if(page==='products'&&!options?.readOnly){try{const profile=await loadProfile();if(profile){await ensureCategories(profile);erpCategories=await erpLoad('product_categories')}renderSuggestions()}catch(error){console.warn('G.E.I360 catálogo por ramo:',error)}}};
  wrapped.__geiSectorWrapped=true;erpRenderCrud=wrapped;
 }
 if(typeof erpRenderStock==='function'&&!erpRenderStock.__geiSectorWrapped){
  const original=erpRenderStock;
  const wrapped=async function(options){const profile=await loadProfile();try{if(profile)await ensureCategories(profile)}catch(error){console.warn('G.E.I360 categorias do ramo:',error)}const result=await original.apply(this,arguments);try{const [categories,products]=await Promise.all([erpLoad('product_categories'),erpLoad('products')]);const host=document.getElementById('view');if(host){document.getElementById('geiStockSections')?.remove();const section=document.createElement('section');section.id='geiStockSections';section.className='card gei-stock-sections';const activeCategories=categories.filter(c=>c.is_active!==false);const sector=sectorFromProfile(profile);const preferred=(CATEGORY_MAP[sector]||[]).map(name=>activeCategories.find(c=>c.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))).filter(Boolean);const ordered=[...preferred,...activeCategories.filter(c=>!preferred.some(p=>p.id===c.id)).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))];const priorityNames=sector==='grocery'?['Bebidas','Mercearia','Laticínios','Frios','Higiene e limpeza','Congelados']:[];const primary=priorityNames.length?priorityNames.map(name=>activeCategories.find(c=>c.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))).filter(Boolean).concat(ordered.filter(c=>!priorityNames.some(name=>name.toLocaleLowerCase('pt-BR')===c.name.toLocaleLowerCase('pt-BR')))).slice(0,6):ordered.slice(0,6);section.innerHTML='<div class="head"><div><h3>Seções do seu ramo</h3><p class="muted">Toque em uma seção para cadastrar um produto diretamente nela.</p></div><button type="button" class="alt small" id="geiAddStockCategory">+ Categoria</button></div><div class="gei-stock-category-grid">'+primary.map(category=>{const count=products.filter(p=>String(p.category_id)===String(category.id)).length;return '<button type="button" class="gei-stock-category" data-gei-stock-category="'+esc(category.id)+'"><span class="gei-stock-category-name">'+esc(category.name)+'</span><strong>'+count+'</strong><small>'+ (count===1?'produto':'produtos')+'</small><span class="gei-stock-category-action">+ Cadastrar produto</span></button>'}).join('')+'</div>'+(ordered.length>primary.length?'<details class="gei-stock-more"><summary>Ver todas as '+ordered.length+' categorias</summary><div class="gei-stock-category-list">'+ordered.filter(category=>!primary.some(item=>String(item.id)===String(category.id))).map(category=>'<button type="button" class="alt small" data-gei-stock-category="'+esc(category.id)+'">'+esc(category.name)+' · '+products.filter(p=>String(p.category_id)===String(category.id)).length+'</button>').join('')+'</div></details>':'')+'<small class="muted">Os produtos existentes e os saldos são preservados. As categorias extras continuam disponíveis.</small>';/* Os departamentos ficam na página Estoque (Produtos), não em Movimentações. */section.querySelectorAll('[data-gei-stock-category]').forEach(button=>button.addEventListener('click',()=>window.geiOpenStockCategory(button.dataset.geiStockCategory)));document.getElementById('geiAddStockCategory').onclick=()=>setPage('categories')}}catch(error){console.warn('G.E.I360 seções do estoque:',error)}return result};
  wrapped.__geiSectorWrapped=true;erpRenderStock=wrapped;
 }
}


function geiStockRenderDepartmentHome(){
 const view=document.getElementById('view');if(!view||erpPage!=='products'||geiStockSelectedCategory)return;
 document.getElementById('geiStockDepartmentHome')?.remove();
 const active=(erpCategories||[]).filter(c=>c.is_active!==false);
 const priority=['Bebidas','Mercearia','Laticínios','Frios','Higiene e limpeza','Congelados'];
 const primary=priority.map(name=>active.find(c=>String(c.name).toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))).filter(Boolean);
 const ordered=[...primary,...active.filter(c=>!primary.some(p=>String(p.id)===String(c.id))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))];
 if(!ordered.length)return;
 const products=erpRows||[];
 const section=document.createElement('section');section.id='geiStockDepartmentHome';section.className='card gei-stock-sections';
 section.innerHTML='<div class="head"><div><h3>Departamentos do estoque</h3><p class="muted">Escolha uma seção para ver os produtos e cadastrar novos itens.</p></div></div><div class="gei-stock-category-grid">'+primary.map(c=>'<button type="button" class="gei-stock-category" data-gei-stock-category="'+esc(c.id)+'"><span class="gei-stock-category-name">'+(geiStockEmoji[c.name]||'📦')+' '+esc(c.name)+'</span><strong>'+products.filter(p=>String(p.category_id)===String(c.id)).length+'</strong><small>'+(products.filter(p=>String(p.category_id)===String(c.id)).length===1?'produto cadastrado':'produtos cadastrados')+'</small><span class="gei-stock-category-action">Abrir seção →</span></button>').join('')+'</div>'+(ordered.length>primary.length?'<details class="gei-stock-more"><summary>Ver todas as categorias</summary><div class="gei-stock-category-list">'+ordered.filter(c=>!primary.some(p=>String(p.id)===String(c.id))).map(c=>'<button type="button" class="alt small" data-gei-stock-category="'+esc(c.id)+'">'+esc(c.name)+' · '+products.filter(p=>String(p.category_id)===String(c.id)).length+'</button>').join('')+'</div></details>':'')+'<small class="muted">Cada empresa mantém suas próprias categorias e produtos.</small>';
 const form=document.getElementById('erpForm'),formCard=form?.closest('.card');if(formCard)formCard.style.display='none';
 document.getElementById('geiProductSuggestions')?.remove();
 view.querySelectorAll('.gei-bundle-manager').forEach(el=>el.remove());
 document.getElementById('tierSave')?.closest('.card')?.remove();
 const search=document.getElementById('erpSearch')?.closest('.toolbar');if(search)search.style.display='none';
 const table=document.getElementById('erpTable');if(table)table.style.display='none';
 view.querySelector('.head')?.after(section);
 section.querySelectorAll('[data-gei-stock-category]').forEach(button=>button.addEventListener('click',()=>window.geiOpenStockCategory(button.dataset.geiStockCategory)));
}

/* Navegação por departamento: categoria -> catálogo filtrado -> cadastro */
let geiStockSelectedCategory=null;
const geiStockEmoji={'Bebidas':'🥤','Mercearia':'🛒','Laticínios':'🥛','Frios':'🧀','Higiene e limpeza':'🧴','Congelados':'❄️'};
function geiStockCategoryName(id){return (erpCategories||[]).find(c=>String(c.id)===String(id))?.name||'Categoria'}
function geiStockApplyCategoryView(){
 const id=geiStockSelectedCategory;if(!id||erpPage!=='products')return;
 const category=(erpCategories||[]).find(c=>String(c.id)===String(id));if(!category){geiStockSelectedCategory=null;return}
 const view=document.getElementById('view'),form=document.getElementById('erpForm'),formCard=form?.closest('.card');
 if(!view||!form||!formCard)return;
 document.getElementById('geiStockCategoryHeader')?.remove();
 const header=document.createElement('section');header.id='geiStockCategoryHeader';header.className='card gei-stock-category-header';
 header.innerHTML='<div class="gei-stock-category-top"><button type="button" class="alt small" id="geiStockBack">← Voltar às seções</button><span class="gei-stock-dept-icon">'+(geiStockEmoji[category.name]||'📦')+'</span></div><h2>'+esc(category.name)+'</h2><p class="muted">Produtos cadastrados nesta seção. O cadastro já ficará vinculado a '+esc(category.name)+'.</p><button type="button" id="geiStockNewProduct">+ Cadastrar novo produto</button>';
 view.prepend(header);
 const field=form.elements.category_id,fieldWrap=field?.closest('.field');
 if(field){field.value=String(id);field.dispatchEvent(new Event('change',{bubbles:true}));}
 if(fieldWrap)fieldWrap.classList.add('gei-stock-category-fixed');
 formCard.style.display='none';
 header.querySelector('#geiStockBack').onclick=()=>{geiStockSelectedCategory=null;setPage('products')};
 header.querySelector('#geiStockNewProduct').onclick=()=>{formCard.style.display='block';if(field){field.value=String(id)}const name=form.elements.name;if(name)name.focus();formCard.scrollIntoView({behavior:'smooth',block:'start'})};
 document.getElementById('geiProductSuggestions')?.remove();
 view.querySelectorAll('.gei-bundle-manager').forEach(el=>el.remove());
 const tier=view.querySelector('#tierSave')?.closest('.card');tier?.remove();
 const search=document.getElementById('erpSearch')?.closest('.toolbar');if(search)search.classList.add('gei-stock-category-search');
 const table=document.getElementById('erpTable');if(table)table.classList.add('gei-stock-category-table');
}
window.geiOpenStockCategory=async function(categoryId){
 geiStockSelectedCategory=String(categoryId);
 await setPage('products');
 geiStockApplyCategoryView();
};
if(typeof erpDraw==='function'&&!erpDraw.__geiCategoryFilter){
 const originalDraw=erpDraw;
 const wrappedDraw=function(){
  if(geiStockSelectedCategory&&erpPage==='products'){
   const all=erpRows,selected=all.filter(p=>String(p.category_id)===String(geiStockSelectedCategory));
   erpRows=selected;try{return originalDraw.apply(this,arguments)}finally{erpRows=all}
  }
  return originalDraw.apply(this,arguments);
 };
 wrappedDraw.__geiCategoryFilter=true;erpDraw=wrappedDraw;
}
if(typeof erpRenderCrud==='function'&&!erpRenderCrud.__geiCategoryView){
 const originalCrud=erpRenderCrud;
 const wrappedCrud=async function(page,options){
  if(page!=='products')geiStockSelectedCategory=null;
  const result=await originalCrud.apply(this,arguments);
  if(page==='products'&&!geiStockSelectedCategory){geiStockRenderDepartmentHome();}
  if(page==='products'&&geiStockSelectedCategory){
   geiStockApplyCategoryView();
   const form=document.getElementById('erpForm'),field=form?.elements?.category_id;
   if(field){field.value=String(geiStockSelectedCategory);const wrap=field.closest('.field');if(wrap)wrap.classList.add('gei-stock-category-fixed')}
   if(typeof erpDraw==='function')erpDraw();
  }
  return result;
 };
 wrappedCrud.__geiCategoryView=true;erpRenderCrud=wrappedCrud;
}
if(typeof erpEdit==='function'&&!erpEdit.__geiCategoryEdit){
 const originalEdit=erpEdit;
 const wrappedEdit=function(id){const card=document.getElementById('erpForm')?.closest('.card');if(card)card.style.display='block';const result=originalEdit.apply(this,arguments);const field=document.getElementById('erpForm')?.elements?.category_id;if(field&&geiStockSelectedCategory)field.value=String(geiStockSelectedCategory);return result};
 wrappedEdit.__geiCategoryEdit=true;erpEdit=wrappedEdit;
}
if(!document.getElementById('geiStockCategoryViewStyles')){
 const style=document.createElement('style');style.id='geiStockCategoryViewStyles';
 style.textContent=`.gei-stock-category-header{margin-bottom:12px}.gei-stock-category-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.gei-stock-dept-icon{font-size:30px}.gei-stock-category-header h2{margin:8px 0 4px;font-size:22px}.gei-stock-category-fixed{display:none!important}.gei-stock-category-search{margin-top:12px}.gei-stock-category-table .empty{padding:22px;text-align:center}.gei-stock-category-grid .gei-stock-category{align-items:center;text-align:center;justify-content:center;gap:8px}.gei-stock-category-grid .gei-stock-category-name{font-size:13px}.gei-stock-category-grid .gei-stock-category-action{margin-top:4px}`;
 document.head.appendChild(style);
}

install();
})();