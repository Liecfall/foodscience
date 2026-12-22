-- Rollback for the additive fit_ai_budget migration.
-- Deletes the coach's limits, beta list and usage counters. Only staging or an approved production
-- rollout, after a backup and the owner's approval. Does not touch any other schema.

begin;

drop function if exists fit_private.ai_reserve(uuid, uuid, text, bigint, text);
drop function if exists fit_private.ai_reconcile(uuid, text, bigint, integer, integer, integer, text);
drop table if exists fit_private.ai_requests;
drop table if exists fit_private.ai_budget_month;
drop table if exists fit_private.ai_beta_users;
drop table if exists fit_private.ai_config;
-- No cascade: if anything else was put into the schema later, this stops instead of deleting it.
drop schema if exists fit_private;

commit;
