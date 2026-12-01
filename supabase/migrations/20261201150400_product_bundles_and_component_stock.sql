-- G.E.I360 | Composição de combos e baixa de estoque dos componentes
-- Migração aditiva: não altera produtos existentes nem seus saldos.
begin;

alter table public.products add column if not exists is_bundle boolean not null default false;

create table if not exists public.product_bundle_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  parent_product_id uuid not null references public.products(id) on delete restrict,
  component_product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(14,3) not null check (quantity > 0),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint product_bundle_items_not_self check (parent_product_id <> component_product_id),
  constraint product_bundle_items_unique_component unique (company_id,parent_product_id,component_product_id)
);

create index if not exists product_bundle_items_company_parent_idx
  on public.product_bundle_items(company_id,parent_product_id);
create index if not exists product_bundle_items_company_component_idx
  on public.product_bundle_items(company_id,component_product_id);

alter table public.product_bundle_items enable row level security;

drop policy if exists gei360_bundle_member_read on public.product_bundle_items;
create policy gei360_bundle_member_read
on public.product_bundle_items for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists gei360_bundle_manager_insert on public.product_bundle_items;
create policy gei360_bundle_manager_insert
on public.product_bundle_items for insert to authenticated
with check (
  created_by=(select auth.uid())
  and public.has_company_role(company_id,array['owner','admin','manager']::text[])
  and private.is_company_module_enabled(company_id,'produtos_servicos')
  and private.is_company_module_enabled(company_id,'estoque')
);

drop policy if exists gei360_bundle_manager_delete on public.product_bundle_items;
create policy gei360_bundle_manager_delete
on public.product_bundle_items for delete to authenticated
using (public.has_company_role(company_id,array['owner','admin','manager']::text[]));

revoke all on public.product_bundle_items from public,anon,authenticated;
grant select,insert,delete on public.product_bundle_items to authenticated;

create or replace function private.validate_product_bundle_item()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_parent_company uuid;
  v_component_company uuid;
  v_parent_active boolean;
  v_component_active boolean;
  v_parent_is_bundle boolean;
  v_component_is_bundle boolean;
begin
  select company_id,active,is_bundle into v_parent_company,v_parent_active,v_parent_is_bundle
  from public.products where id=new.parent_product_id;
  select company_id,active,is_bundle into v_component_company,v_component_active,v_component_is_bundle
  from public.products where id=new.component_product_id;

  if v_parent_company is null or v_component_company is null
     or v_parent_company<>new.company_id or v_component_company<>new.company_id then
    raise exception 'Combo e componentes precisam pertencer à mesma empresa.';
  end if;
  if not coalesce(v_parent_active,false) or not coalesce(v_component_active,false) then
    raise exception 'O combo e seus componentes precisam estar ativos.';
  end if;
  if not coalesce(v_parent_is_bundle,false) or coalesce(v_component_is_bundle,false) then
    raise exception 'Marque o produto principal como combo e use produtos comuns como componentes.';
  end if;
  if exists (
    select 1 from public.product_bundle_items b
    where b.company_id=new.company_id
      and b.parent_product_id=new.component_product_id
      and b.id is distinct from new.id
  ) then
    raise exception 'Um combo não pode ser usado como componente de outro combo.';
  end if;
  if exists (
    select 1 from public.product_bundle_items b
    where b.company_id=new.company_id
      and b.component_product_id=new.parent_product_id
      and b.id is distinct from new.id
  ) then
    raise exception 'Um produto que já é componente não pode virar combo.';
  end if;
  return new;
end;
$function$;

revoke all on function private.validate_product_bundle_item() from public,anon,authenticated;
drop trigger if exists gei360_validate_bundle_item on public.product_bundle_items;
create trigger gei360_validate_bundle_item
before insert or update on public.product_bundle_items
for each row execute function private.validate_product_bundle_item();

create or replace function private.validate_product_bundle_flag()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.is_bundle is distinct from old.is_bundle then
    if not new.is_bundle and exists (
      select 1 from public.product_bundle_items b
      where b.company_id=new.company_id and b.parent_product_id=new.id
    ) then
      raise exception 'Remova os componentes da composição antes de transformar este combo em produto comum.';
    end if;
    if new.is_bundle and exists (
      select 1 from public.product_bundle_items b
      where b.company_id=new.company_id and b.component_product_id=new.id
    ) then
      raise exception 'Um produto que compõe outro combo não pode ser convertido em combo.';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.validate_product_bundle_flag() from public,anon,authenticated;
drop trigger if exists gei360_validate_product_bundle_flag on public.products;
create trigger gei360_validate_product_bundle_flag
before update of is_bundle on public.products
for each row execute function private.validate_product_bundle_flag();

create or replace function private.create_sale_cart(
  p_company_id uuid,
  p_customer_id uuid,
  p_items jsonb,
  p_discount numeric default 0,
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_sale public.sales%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_component public.products%rowtype;
  v_product_id uuid;
  v_quantity numeric(14,3);
  v_component_quantity numeric(14,3);
  v_subtotal numeric(14,2) := 0;
  v_total numeric(14,2);
  v_seen uuid[] := array[]::uuid[];
  v_items_count integer := 0;
  v_required record;
begin
  if v_user is null then
    raise exception 'Faça login novamente.';
  end if;

  if not public.has_company_role(
    p_company_id,
    case when private.is_company_module_enabled(p_company_id,'pdv')
      then array['owner','admin','manager','employee']::text[]
      else array['owner','admin','manager']::text[]
    end
  ) then
    raise exception 'Você não tem permissão para registrar vendas.';
  end if;

  if not private.is_company_module_enabled(p_company_id,'vendas')
     or not private.is_company_module_enabled(p_company_id,'produtos_servicos')
     or not private.is_company_module_enabled(p_company_id,'estoque') then
    raise exception 'Os módulos Vendas, Produtos e Serviços e Estoque precisam estar habilitados.';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items)=0 then
    raise exception 'Adicione pelo menos um produto ao carrinho.';
  end if;
  if p_discount is null or p_discount<0 then
    raise exception 'Desconto inválido.';
  end if;
  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id=p_customer_id and company_id=p_company_id
  ) then
    raise exception 'Cliente não pertence a esta empresa.';
  end if;

  -- Valida IDs/quantidades e impede linhas duplicadas antes de bloquear o estoque.
  for v_item in
    select value from jsonb_array_elements(p_items) order by (value->>'product_id')
  loop
    begin
      v_product_id := (v_item->>'product_id')::uuid;
      v_quantity := (v_item->>'quantity')::numeric;
    exception when others then
      raise exception 'Produto ou quantidade inválida no carrinho.';
    end;
    if v_product_id=any(v_seen) then
      raise exception 'Há produto repetido no carrinho.';
    end if;
    v_seen := array_append(v_seen,v_product_id);
    if v_quantity is null or v_quantity<=0 then
      raise exception 'Quantidade inválida no carrinho.';
    end if;
  end loop;

  -- Bloqueia todos os produtos envolvidos em ordem global para evitar deadlocks
  -- quando dois combos diferentes compartilham o mesmo componente.
  perform p.id
  from public.products p
  where p.company_id=p_company_id
    and p.id in (
      select (x.value->>'product_id')::uuid
      from jsonb_array_elements(p_items) x
      union
      select b.component_product_id
      from public.product_bundle_items b
      where b.company_id=p_company_id
        and b.parent_product_id in (
          select (x.value->>'product_id')::uuid
          from jsonb_array_elements(p_items) x
        )
    )
  order by p.id
  for update;

  -- Calcula o preço de venda pelo produto principal e valida todos os itens ativos.
  for v_item in
    select value from jsonb_array_elements(p_items) order by (value->>'product_id')
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::numeric;
    select * into v_product
    from public.products
    where id=v_product_id and company_id=p_company_id and active=true;
    if not found then
      raise exception 'Produto não encontrado ou inativo nesta empresa.';
    end if;

    if v_product.is_bundle and not exists (
      select 1 from public.product_bundle_items b
      where b.company_id=p_company_id and b.parent_product_id=v_product_id
    ) then
      raise exception 'Este combo ainda não possui componentes cadastrados.';
    end if;

    v_subtotal := v_subtotal + round(v_quantity*v_product.sale_price,2);
    v_items_count := v_items_count+1;
  end loop;

  -- Valida estoque consolidado: soma componentes de combos e vendas avulsas.
  for v_required in
    with cart as (
      select (x.value->>'product_id')::uuid as product_id,
             (x.value->>'quantity')::numeric(14,3) as quantity
      from jsonb_array_elements(p_items) x
    ),
    required_stock as (
      select c.product_id,c.quantity
      from cart c
      join public.products p on p.id=c.product_id and p.company_id=p_company_id
      where p.is_bundle=false
      union all
      select b.component_product_id,c.quantity*b.quantity
      from cart c
      join public.product_bundle_items b
        on b.company_id=p_company_id and b.parent_product_id=c.product_id
    )
    select product_id,sum(quantity)::numeric(14,3) as quantity
    from required_stock
    group by product_id
    order by product_id
  loop
    select * into v_component
    from public.products
    where id=v_required.product_id
      and company_id=p_company_id
      and active=true;
    if not found then
      raise exception 'Um componente do combo não foi encontrado ou está inativo.';
    end if;
    if v_component.stock_quantity<v_required.quantity then
      raise exception 'Estoque insuficiente para %. Necessário: %, disponível: %.',
        v_component.name,v_required.quantity,v_component.stock_quantity;
    end if;
  end loop;

  v_total := v_subtotal-p_discount;
  if v_total<0 then
    raise exception 'O desconto não pode superar o subtotal.';
  end if;

  insert into public.sales(
    company_id,customer_id,status,subtotal,discount,total,notes,created_by
  ) values (
    p_company_id,p_customer_id,'confirmed',v_subtotal,p_discount,v_total,p_notes,v_user
  ) returning * into v_sale;

  -- Registra uma linha comercial pelo combo e movimenta somente o estoque real dos componentes.
  for v_item in
    select value from jsonb_array_elements(p_items) order by (value->>'product_id')
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::numeric;
    select * into v_product
    from public.products
    where id=v_product_id and company_id=p_company_id;

    insert into public.sale_items(
      company_id,sale_id,product_id,description,quantity,unit_price,created_by
    ) values (
      p_company_id,v_sale.id,v_product.id,v_product.name,v_quantity,v_product.sale_price,v_user
    );

    if v_product.is_bundle then
      for v_required in
        select b.component_product_id,b.quantity
        from public.product_bundle_items b
        where b.company_id=p_company_id and b.parent_product_id=v_product_id
        order by b.component_product_id
      loop
        v_component_quantity := v_quantity*v_required.quantity;
        insert into public.stock_movements(
          company_id,product_id,movement_type,quantity,note,created_by
        ) values (
          p_company_id,v_required.component_product_id,'out',v_component_quantity,
          'Venda #'||v_sale.sale_number||' — composição do combo '||v_product.name,v_user
        );
      end loop;
    else
      insert into public.stock_movements(
        company_id,product_id,movement_type,quantity,note,created_by
      ) values (
        p_company_id,v_product.id,'out',v_quantity,
        'Venda #'||v_sale.sale_number,v_user
      );
    end if;
  end loop;

  return jsonb_build_object(
    'id',v_sale.id,'sale_number',v_sale.sale_number,'items_count',v_items_count,
    'subtotal',v_subtotal,'discount',p_discount,'total',v_total
  );
end;
$function$;

revoke all on function private.create_sale_cart(uuid,uuid,jsonb,numeric,text) from public,anon;
grant execute on function private.create_sale_cart(uuid,uuid,jsonb,numeric,text) to authenticated;

commit;
