-- Rollback for the additive user_dishes migration.
-- Only staging or an approved production rollout. Does not touch existing tables.
-- Run only after a confirmed backup and owner approval.

begin;

drop policy if exists user_dishes_select_own on public.user_dishes;
drop policy if exists user_dishes_insert_own on public.user_dishes;
drop policy if exists user_dishes_update_own on public.user_dishes;
drop policy if exists user_dishes_delete_own on public.user_dishes;

drop trigger if exists user_dishes_touch on public.user_dishes;
drop table if exists public.user_dishes;
drop function if exists public.user_dishes_touch_updated_at();

commit;

\echo 'Rollback finished: user_dishes removed; other tables untouched.'
