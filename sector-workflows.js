/* G.E.I360 — fluxos operacionais por ramo.
   Registros isolados por company_id em gei_records; não altera vendas, estoque ou financeiro. */
(() => {
  const flows = {
    grocery: {
      title:'Mercado, mercearia e hortifruti',
      desc:'Contagem, validade, perdas e ofertas. Registros operacionais; ajustes reais de estoque devem ser feitos no módulo Estoque.',
      types:[
        {id:'grocery_stock_count',label:'Contagem / conferência de estoque',fields:[['date','Data da contagem','date',true],['product','Produto','text',true],['sku','Código / EAN','text'],['location','Setor / local','text'],['system_quantity','Quantidade no sistema','number'],['counted_quantity','Quantidade contada','number',true],['unit','Unidade','text'],['notes','Divergência / observações','textarea']]},
        {id:'grocery_expiry_loss',label:'Validade / perda / quebra',fields:[['product','Produto','text',true],['lot','Lote','text'],['expiry','Validade','date'],['quantity','Quantidade','number',true],['reason','Motivo','select',true,['Vencimento','Avaria','Quebra','Consumo interno','Outro']],['action','Providência','select',true,['Separado','Descartado','Em análise']],['notes','Observações','textarea']]},
        {id:'grocery_promotion',label:'Oferta / campanha',fields:[['product','Produto','text',true],['regular_price','Preço normal (R$)','number',true],['promo_price','Preço promocional (R$)','number',true],['start','Início','date'],['end','Fim','date'],['channel','Canal','select',false,['Loja física','WhatsApp','Entrega própria','Outro']],['notes','Condições / observações','textarea']]}
      ]
    },
    restaurant: {
      title:'Lanchonete e restaurante',
      desc:'Ficha do pedido, tamanhos, adicionais e acompanhamento de preparo.',
      types:[
        {id:'food_order',label:'Pedido / ficha de preparo',fields:[['order','Número do pedido','text',true],['product','Lanche ou prato','text',true],['size','Tamanho','select',true,['P','M','G','Único']],['price','Preço combinado (R$)','number'],['addons','Adicionais','textarea'],['drink','Bebida','text'],['quantity','Quantidade','number'],['status','Etapa','select',true,['Recebido','Em preparo','Pronto','Entregue','Cancelado']],['notes','Observações','textarea']]}
      ]
    },
    bakery: {
      title:'Padaria',
      desc:'Ficha de receita, lote de produção, rendimento e consumo planejado de ingredientes.',
      types:[
        {id:'bakery_recipe',label:'Receita / ficha técnica',fields:[['product','Produto','text',true],['ingredients','Ingredientes e quantidades','textarea',true],['yield','Rendimento da receita','number'],['unit','Unidade do rendimento','text'],['cost','Custo estimado (R$)','number'],['notes','Modo de preparo / observações','textarea']]},
        {id:'bakery_batch',label:'Ordem de produção',fields:[['product','Produto a produzir','text',true],['quantity','Quantidade do lote','number',true],['date','Data de produção','date',true],['responsible','Responsável','text'],['ingredients','Ingredientes separados','textarea'],['status','Situação','select',true,['Planejada','Em produção','Concluída','Cancelada']]]}
      ]
    },
    retail: {
      title:'Loja e comércio em geral',
      desc:'Reservas e pedidos, trocas e devoluções. Os registros não alteram automaticamente vendas, caixa ou estoque.',
      types:[
        {id:'retail_order',label:'Pedido / reserva de produto',fields:[['number','Número do pedido','text'],['customer','Cliente','text'],['items','Produtos e quantidades','textarea',true],['value','Valor combinado (R$)','number'],['channel','Canal','select',false,['Loja física','WhatsApp','Instagram','Telefone','Outro']],['status','Situação','select',true,['Solicitado','Aguardando pagamento','Separando','Pronto para retirada','Entregue','Cancelado']],['deadline','Prazo / retirada','date'],['notes','Observações','textarea']]},
        {id:'retail_exchange',label:'Troca / devolução — registro',fields:[['sale_ref','Referência da venda','text'],['product','Produto','text',true],['quantity','Quantidade','number',true],['reason','Motivo','select',true,['Defeito','Tamanho / modelo','Desistência','Outro']],['status','Tratativa','select',true,['Solicitada','Em análise','Aprovada','Recusada','Concluída']],['notes','Observações','textarea']]}
      ]
    },
    services: {
      title:'Serviços',
      desc:'Ordens de serviço, responsável, execução, prazo e controle do recebimento.',
      types:[
        {id:'service_order',label:'Ordem de serviço',fields:[['number','Número / referência','text'],['customer','Cliente','text',true],['service','Serviço contratado','text',true],['description','Descrição do serviço','textarea'],['responsible','Responsável / equipe','text'],['scheduled','Data agendada','date'],['value','Valor combinado (R$)','number'],['status','Execução','select',true,['Orçamento','Aprovado','Em execução','Concluído','Cancelado']],['payment','Pagamento','select',true,['Não recebido','Parcial','Recebido']],['notes','Observações','textarea']]}
      ]
    },
    distributor: {
      title:'Distribuidora',
      desc:'Pedidos de atacado/varejo, separação, expedição e entrega.',
      types:[
        {id:'distribution_order',label:'Pedido de distribuição',fields:[['number','Número do pedido','text'],['customer','Cliente / comércio','text',true],['items','Itens e quantidades','textarea',true],['total','Valor total (R$)','number'],['channel','Canal','select',false,['Atacado','Varejo','Telefone','WhatsApp']],['status','Separação','select',true,['Recebido','Separando','Conferido','Expedido','Entregue','Cancelado']],['delivery','Entrega / transportador','text'],['date','Data prevista','date'],['notes','Observações','textarea']]}
      ]
    },
    ecommerce: {
      title:'E-commerce',
      desc:'Pedidos por canal, separação, despacho, entrega e acompanhamento.',
      types:[
        {id:'ecommerce_order',label:'Pedido on-line',fields:[['number','Número do pedido','text',true],['channel','Loja / marketplace','text'],['customer','Cliente','text',true],['items','Itens e quantidades','textarea',true],['total','Valor (R$)','number'],['payment','Pagamento','select',true,['Pendente','Aprovado','Estornado']],['status','Pedido','select',true,['Recebido','Separando','Pronto para envio','Enviado','Entregue','Cancelado']],['tracking','Código de rastreio','text'],['deadline','Prazo de envio','date'],['notes','Observações','textarea']]}
      ]
    },
    construction: {
      title:'Construção',
      desc:'Obras e projetos, etapas, equipes, materiais e despesas registradas.',
      types:[
        {id:'construction_project',label:'Projeto / obra',fields:[['project','Nome da obra','text',true],['customer','Cliente / contratante','text'],['address','Local da obra','text'],['start','Início','date'],['deadline','Previsão de término','date'],['team','Equipe / responsáveis','textarea'],['status','Situação','select',true,['Planejada','Em andamento','Pausada','Concluída']]]},
        {id:'construction_log',label:'Diário de obra / materiais / despesas',fields:[['project','Obra / projeto','text',true],['stage','Etapa executada','text'],['date','Data','date',true],['team','Equipe presente','textarea'],['materials','Materiais e quantidades','textarea'],['expense','Despesa (R$)','number'],['description','Serviço executado / ocorrência','textarea']]}
      ]
    },
    other:{title:'Operação do ramo',desc:'Registros operacionais da empresa.',types:[{id:'operation_note',label:'Registro operacional',fields:[['title','Assunto','text',true],['description','Detalhes','textarea']]}]}
  };
  const fieldHtml = ([key,label,type,required,choices]) => {
    const req = required ? 'required' : '';
    if(type==='textarea') return '<div class="field"><label>'+esc(label)+'</label><textarea name="'+key+'" '+req+' rows="3" style="width:100%;padding:11px;border:1px solid #dce3ec;border-radius:9px"></textarea></div>';
    if(type==='select') return '<div class="field"><label>'+esc(label)+'</label><select name="'+key+'" '+req+'>'+choices.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select></div>';
    return '<div class="field"><label>'+esc(label)+'</label><input name="'+key+'" type="'+type+'" '+req+' '+(type==='number'?'min="0" step="0.01"':'')+'></div>';
  };
  window.erpRenderSectorOperations = async function(options={}) {
    const readOnly=!!options.readOnly;
    try {
      const profile=await api('/rest/v1/company_business_profiles?select=business_type&company_id=eq.'+encodeURIComponent(companyId)+'&limit=1');
      const type=options.forceType||profile?.[0]?.business_type||'other';
      const cfg=flows[type]||flows.other;
      const records=await api('/rest/v1/gei_records?select=id,record_type,payload,created_at&company_id=eq.'+encodeURIComponent(companyId)+'&module_code=eq.sector_ops&order=created_at.desc&limit=200');
      const branchRecords=records.filter(record=>cfg.types.some(type=>type.id===record.record_type));
      const optionsHtml=cfg.types.map((t,i)=>'<option value="'+i+'">'+esc(t.label)+'</option>').join('');
      erpPageShell(cfg.title,cfg.desc,
        '<section class="card"><div class="head"><div><b>'+esc(cfg.title)+'</b><p class="muted">'+esc(cfg.desc)+'</p></div><span class="gei-panel-tag">'+esc(type.toUpperCase())+'</span></div>'+(readOnly?'':'<div class="field"><label>Ramo / operação</label><select id="geiFlowBranch">'+Object.entries(flows).map(([k,v])=>'<option value="'+k+'" '+(k===type?'selected':'')+'>'+esc(v.title.replace(/^Operação · /,''))+'</option>').join('')+'</select></div>')+
        (readOnly?'<div class="notice">Acesso de consulta. Peça ao administrador para registrar operações.</div>':
        '<form id="geiFlowForm"><div class="field"><label>O que deseja registrar?</label><select id="geiFlowType">'+optionsHtml+'</select></div><div id="geiFlowFields" class="grid"></div><button id="geiFlowSave">Salvar registro</button></form>')+
        '</section><section class="card"><div class="head"><div><b>Histórico operacional</b><p class="muted">Registros desta empresa, mais recentes primeiro.</p></div><span class="gei-count">'+branchRecords.length+'</span></div><input id="geiFlowSearch" class="search" placeholder="Pesquisar registros..."><div id="geiFlowHistory"></div></section>'+
        '<p class="muted" style="font-size:12px">Os registros ficam vinculados à empresa selecionada. Eles organizam a operação, mas não lançam automaticamente vendas, baixas de estoque, contas financeiras ou integrações externas.</p>');
      if(!readOnly){
        const branchSelect=$('geiFlowBranch');
        if(branchSelect) branchSelect.onchange=()=>window.erpRenderSectorOperations({...options,forceType:branchSelect.value});
      }
      const renderFields=()=>{const t=cfg.types[Number($('geiFlowType').value)||0];$('geiFlowFields').innerHTML=t.fields.map(fieldHtml).join('')};
      if(!readOnly){
        renderFields();$('geiFlowType').onchange=renderFields;
        $('geiFlowForm').onsubmit=async e=>{
          e.preventDefault();const t=cfg.types[Number($('geiFlowType').value)||0],data=new FormData(e.currentTarget),payload={};
          for(const [key,label,kind] of t.fields){const v=data.get(key);payload[key]=kind==='number'?(v===''?null:Number(v)):(String(v||'').trim()||null)}
          const btn=$('geiFlowSave');btn.disabled=true;btn.textContent='Salvando...';
          try{await api('/rest/v1/gei_records',{method:'POST',body:{company_id:companyId,module_code:'sector_ops',record_type:t.id,payload,created_by:session.user.id}});await window.erpRenderSectorOperations(options)}
          catch(err){message($('view'),'Não foi possível salvar: '+err.message);btn.disabled=false;btn.textContent='Salvar registro'}
        };
      }
      const draw=()=>{
        const q=($('geiFlowSearch')?.value||'').toLocaleLowerCase('pt-BR');
        const rows=branchRecords.filter(r=>{const t=cfg.types.find(x=>x.id===r.record_type);return (t?.label+' '+JSON.stringify(r.payload||{})).toLocaleLowerCase('pt-BR').includes(q)});
        $('geiFlowHistory').innerHTML=rows.length?'<div class="tablewrap"><table><thead><tr><th>Registro</th><th>Informações</th><th>Data</th></tr></thead><tbody>'+rows.map(r=>{
          const t=cfg.types.find(x=>x.id===r.record_type),summary=Object.entries(r.payload||{}).filter(([,v])=>v!==null&&v!=='').map(([k,v])=>'<div><b>'+esc(k.replaceAll('_',' '))+':</b> '+esc(v)+'</div>').join('');
          return '<tr><td>'+esc(t?.label||r.record_type)+'</td><td>'+summary+'</td><td>'+new Date(r.created_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</td></tr>';
        }).join('')+'</tbody></table></div>':'<div class="empty">Nenhum registro encontrado.</div>';
      };
      $('geiFlowSearch').oninput=draw;draw();
    } catch(err) { erpPageShell('Operação do ramo','Fluxos operacionais','<div class="err">Não foi possível abrir: '+esc(err.message)+'</div>'); }
  };
})();