-- Restore the missing table-level privileges for authenticated users.
-- Row-level security policies remain responsible for company and role isolation.
GRANT INSERT, UPDATE ON TABLE public.products TO authenticated;
