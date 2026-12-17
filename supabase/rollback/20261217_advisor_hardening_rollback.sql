-- Rollback for 20261217_advisor_hardening.sql: restores the previous grants and setting.
-- Only after owner approval. Skips a function that does not exist.

begin;

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    grant execute on function public.rls_auto_enable() to public, anon, authenticated;
  end if;
  if to_regprocedure('public.foodlab_set_updated_at()') is not null then
    alter function public.foodlab_set_updated_at() reset search_path;
  end if;
end
$$;

commit;
