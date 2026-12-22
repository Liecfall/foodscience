-- Rollback for the additive fit_records migration.
-- Deletes all Fit cloud data. Only staging or an approved production rollout,
-- and only after a confirmed backup and owner approval. Does not touch existing tables.

begin;

drop table if exists public.fit_records;
drop function if exists public.fit_records_guard();
drop function if exists public.fit_wipe();

commit;
