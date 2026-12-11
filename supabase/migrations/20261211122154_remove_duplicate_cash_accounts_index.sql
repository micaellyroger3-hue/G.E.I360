-- G.E.I360 | Remove índice redundante de cash_accounts.
-- cash_accounts_company_id_id_key continua garantindo a unicidade
-- e atendendo às chaves estrangeiras compostas. O índice _idx duplicado
-- não sustenta constraint e pode ser removido sem alterar registros.
DROP INDEX IF EXISTS public.cash_accounts_company_id_id_idx;
