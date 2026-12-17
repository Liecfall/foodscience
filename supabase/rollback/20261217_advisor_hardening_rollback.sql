-- Rollback for 20261217_advisor_hardening.sql: restores the previous grants and setting.
-- Only after owner approval.

begin;

grant execute on function public.rls_auto_enable() to public, anon, authenticated;
alter function public.foodlab_set_updated_at() reset search_path;

commit;
