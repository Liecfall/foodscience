-- MELORA: fixes for the Supabase security advisor warnings seen on 2026-12-17.
-- Checked on staging (see notes). Production only after a separate approval.
-- Nothing is dropped or rewritten: two function grants and one function setting change.
-- Each step is skipped when its function does not exist, so the file also runs on staging,
-- which has no rls_auto_enable().

begin;

do $$
begin
  -- 1) rls_auto_enable() is the body of the event trigger "ensure_rls" (it turns on RLS for new
  --    tables in public). The database runs it by itself; nobody needs to call it through
  --    /rest/v1/rpc, so take that right away from the API roles. service_role keeps it.
  --    Staging probe 2026-12-17: with these rights revoked an equivalent event trigger still
  --    enabled RLS on a new table.
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;

  -- 2) Pin the search path of the updated_at trigger function. Its body only uses now(),
  --    which lives in pg_catalog and is always searched.
  if to_regprocedure('public.foodlab_set_updated_at()') is not null then
    alter function public.foodlab_set_updated_at() set search_path = '';
  end if;
end
$$;

commit;

-- Still manual (Dashboard > Authentication > Passwords): turn on "Prevent use of leaked passwords".
