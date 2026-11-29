do $cash$
declare
  v_definition text;
  v_old text := 'array[''owner'',''admin'',''manager'']::text[]';
  v_new text := 'case when private.is_company_module_enabled(p_company_id,''pdv'') then array[''owner'',''admin'',''manager'',''employee'']::text[] else array[''owner'',''admin'',''manager'']::text[] end';
begin
  v_definition := pg_get_functiondef('private.create_sale_cart(uuid,uuid,jsonb,numeric,text)'::regprocedure);
  if strpos(v_definition,v_old) = 0 then
    raise exception 'Não foi possível localizar a regra de papéis esperada em private.create_sale_cart; nenhuma alteração foi feita.';
  end if;
  v_definition := replace(v_definition,v_old,v_new);
  execute v_definition;
end;
$cash$;
