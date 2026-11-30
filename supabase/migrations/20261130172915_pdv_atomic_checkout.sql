-- Checkout do PDV em uma única transação: venda, estoque, caixa e financeiro.
-- A chave do checkout evita duplicar uma venda quando a resposta da rede se perde.
alter table public.sales
  add column if not exists checkout_key uuid;

create unique index if not exists sales_company_checkout_key_uidx
  on public.sales(company_id, checkout_key)
  where checkout_key is not null;

create or replace function private.create_sale_cart_checkout(
  p_company_id uuid,
  p_customer_id uuid,
  p_items jsonb,
  p_discount numeric,
  p_notes text,
  p_checkout_key uuid,
  p_payment_method text,
  p_cash_account_id uuid,
  p_cash_session_id uuid,
  p_cash_received numeric
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_sale jsonb;
  v_sale_id uuid;
  v_sale_number bigint;
  v_total numeric(14,2);
  v_entry_id uuid;
  v_payment_label text;
begin
  if v_user is null then
    raise exception 'Faça login novamente.';
  end if;
  if p_checkout_key is null then
    raise exception 'Identificador do checkout ausente. Atualize a tela e tente novamente.';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash','pix','debit','credit','transfer','other') then
    raise exception 'Forma de pagamento inválida.';
  end if;
  if not public.has_company_role(
    p_company_id,
    case when private.is_company_module_enabled(p_company_id,'pdv')
      then array['owner','admin','manager','employee']::text[]
      else array['owner','admin','manager']::text[]
    end
  ) then
    raise exception 'Você não tem permissão para consultar ou concluir este checkout.';
  end if;
  if not private.is_company_module_enabled(p_company_id,'vendas')
     or not private.is_company_module_enabled(p_company_id,'produtos_servicos')
     or not private.is_company_module_enabled(p_company_id,'estoque') then
    raise exception 'Os módulos Vendas, Produtos e Serviços e Estoque precisam estar habilitados.';
  end if;

  select id, sale_number, total
    into v_sale_id, v_sale_number, v_total
  from public.sales
  where company_id = p_company_id
    and checkout_key = p_checkout_key;

  if found then
    return jsonb_build_object(
      'id',v_sale_id,'sale_number',v_sale_number,'total',v_total,'already_processed',true
    );
  end if;

  v_sale := private.create_sale_cart(p_company_id,p_customer_id,p_items,p_discount,p_notes);
  v_sale_id := (v_sale->>'id')::uuid;
  v_sale_number := (v_sale->>'sale_number')::bigint;
  v_total := (v_sale->>'total')::numeric;

  if v_total is null or v_total <= 0 then
    raise exception 'O total da venda precisa ser maior que zero para concluir o recebimento no PDV.';
  end if;

  update public.sales
     set checkout_key = p_checkout_key
   where id = v_sale_id and company_id = p_company_id;

  select id into v_entry_id
  from public.financial_entries
  where company_id = p_company_id and source_type = 'sale' and source_id = v_sale_id;

  if v_entry_id is null then
    raise exception 'O lançamento financeiro da venda não foi criado. A operação foi cancelada.';
  end if;

  v_payment_label := case p_payment_method
    when 'cash' then 'Dinheiro'
    when 'pix' then 'Pix'
    when 'debit' then 'Cartão de débito'
    when 'credit' then 'Cartão de crédito'
    when 'transfer' then 'Transferência'
    else 'Outro'
  end;

  if p_payment_method = 'credit' then
    update public.financial_entries
       set payment_method = v_payment_label,
           notes = 'Venda no cartão de crédito; aguarda liquidação da operadora.'
     where id = v_entry_id and company_id = p_company_id and status = 'pending';
    if not found then
      raise exception 'Não foi possível classificar o recebimento pendente.';
    end if;
  else
    if p_cash_account_id is null or p_cash_session_id is null then
      raise exception 'Selecione uma conta e mantenha o caixa aberto antes de finalizar a venda.';
    end if;
    if p_payment_method = 'cash'
       and (p_cash_received is null or p_cash_received < v_total) then
      raise exception 'O valor recebido em dinheiro precisa cobrir o total da venda.';
    end if;
    if not exists (
      select 1
      from public.cash_accounts a
      join public.cash_sessions s
        on s.company_id = a.company_id and s.account_id = a.id
      where a.id = p_cash_account_id and a.company_id = p_company_id
        and a.is_active = true and s.id = p_cash_session_id and s.status = 'open'
    ) then
      raise exception 'A conta selecionada não possui um caixa aberto válido.';
    end if;

    insert into public.cash_transactions(
      company_id,account_id,session_id,financial_entry_id,
      direction,transaction_type,amount,description,payment_method,
      source_type,source_id,created_by
    ) values (
      p_company_id,p_cash_account_id,p_cash_session_id,v_entry_id,
      'in','sale',v_total,'Venda #'||v_sale_number,v_payment_label,
      'sale',v_sale_id,v_user
    );
  end if;

  return jsonb_build_object(
    'id',v_sale_id,'sale_number',v_sale_number,'total',v_total,
    'payment_method',p_payment_method,'already_processed',false
  );
end;
$$;

revoke all on function private.create_sale_cart_checkout(uuid,uuid,jsonb,numeric,text,uuid,text,uuid,uuid,numeric) from public, anon;
grant execute on function private.create_sale_cart_checkout(uuid,uuid,jsonb,numeric,text,uuid,text,uuid,uuid,numeric) to authenticated;

create or replace function public.create_sale_cart_checkout(
  p_company_id uuid,
  p_customer_id uuid,
  p_items jsonb,
  p_discount numeric,
  p_notes text,
  p_checkout_key uuid,
  p_payment_method text,
  p_cash_account_id uuid,
  p_cash_session_id uuid,
  p_cash_received numeric
) returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.create_sale_cart_checkout(
    p_company_id,p_customer_id,p_items,p_discount,p_notes,
    p_checkout_key,p_payment_method,p_cash_account_id,p_cash_session_id,p_cash_received
  );
$$;

revoke all on function public.create_sale_cart_checkout(uuid,uuid,jsonb,numeric,text,uuid,text,uuid,uuid,numeric) from public, anon;
grant execute on function public.create_sale_cart_checkout(uuid,uuid,jsonb,numeric,text,uuid,text,uuid,uuid,numeric) to authenticated;
