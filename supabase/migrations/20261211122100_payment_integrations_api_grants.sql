-- G.E.I360 | Corrige privilégios da integração de pagamentos no Data API.
-- A tabela já possui RLS e a policy payment_integrations_owner_admin,
-- que restringe as linhas a owner/admin da empresa.
-- O frontend precisa apenas consultar, inserir e atualizar a configuração.
-- Não concede DELETE, não altera policies e não modifica dados.
BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.payment_integrations FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON TABLE public.payment_integrations TO authenticated;

COMMIT;

-- Pós-verificação: authenticated deve ter SELECT/INSERT/UPDATE,
-- não deve ter DELETE; anon e PUBLIC não devem ter privilégios.
SELECT
  has_table_privilege('authenticated', 'public.payment_integrations', 'SELECT') AS authenticated_select,
  has_table_privilege('authenticated', 'public.payment_integrations', 'INSERT') AS authenticated_insert,
  has_table_privilege('authenticated', 'public.payment_integrations', 'UPDATE') AS authenticated_update,
  has_table_privilege('authenticated', 'public.payment_integrations', 'DELETE') AS authenticated_delete,
  has_table_privilege('anon', 'public.payment_integrations', 'SELECT') AS anon_select;
