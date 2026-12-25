create or replace function public.set_sale_cost_center(p_sale_id uuid,p_cost_center_id uuid)
returns void language plpgsql security definer set search_path=public,private,pg_temp as $$
declare v_company uuid;
begin
 select company_id into v_company from public.sales where id=p_sale_id;
 if v_company is null then raise exception 'Venda não encontrada'; end if;
 if not private.has_company_role(v_company,array['owner','admin','manager']) or not private.is_company_module_enabled(v_company,'financeiro') then
  raise exception 'Sem permissão para alocar esta venda';
 end if;
 if p_cost_center_id is not null and not exists(select 1 from public.cost_centers c where c.id=p_cost_center_id and c.company_id=v_company and c.is_active) then
  raise exception 'Centro de custo inválido para esta empresa';
 end if;
 update public.sales set cost_center_id=p_cost_center_id where id=p_sale_id and company_id=v_company;
end $$;
revoke all on function public.set_sale_cost_center(uuid,uuid) from public,anon;
grant execute on function public.set_sale_cost_center(uuid,uuid) to authenticated;
