-- MELORA Fit records — additive migration for staging only.
-- Do NOT apply to production without a separate approval and backup.
-- Nothing existing is altered, dropped or rewritten.
-- One row per Fit record; kind 'meta' holds the wipe counter ("epoch") of an account.

create table if not exists public.fit_records (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  record_id text not null,
  data jsonb not null,
  epoch integer not null default 0,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, kind, record_id),
  constraint fit_records_kind check (kind in ('profile', 'template', 'session', 'personal_product', 'progress', 'meta')),
  constraint fit_records_id_format check (record_id ~ '^fit:[a-z0-9-]{8,64}$'),
  constraint fit_records_data_object check (jsonb_typeof(data) = 'object'),
  constraint fit_records_data_match check (coalesce(data->>'id' = record_id and data->>'kind' = kind, false)),
  -- Twice the client limit: jsonb prints with spaces, so what the client accepts is never refused here.
  constraint fit_records_data_size check (octet_length(data::text) <= case when kind = 'profile' then 16384 else 65536 end),
  -- A deleted record keeps only its identity: the content is gone at once, not after a purge.
  constraint fit_records_tombstone_empty check (deleted_at is null or data - 'id' - 'kind' = '{}'::jsonb),
  constraint fit_records_meta check (
    kind <> 'meta'
    or coalesce(record_id = 'fit:meta-state' and deleted_at is null and jsonb_typeof(data->'epoch') = 'number', false)
  )
);

alter table public.fit_records enable row level security;

-- Owners only. auth.uid() is evaluated by PostgreSQL, not by the client.
drop policy if exists fit_records_select_own on public.fit_records;
create policy fit_records_select_own on public.fit_records
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists fit_records_insert_own on public.fit_records;
create policy fit_records_insert_own on public.fit_records
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists fit_records_update_own on public.fit_records;
create policy fit_records_update_own on public.fit_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- The wipe counter cannot be deleted by a client, otherwise an old device could bring data back.
drop policy if exists fit_records_delete_own on public.fit_records;
create policy fit_records_delete_own on public.fit_records
  for delete to authenticated using ((select auth.uid()) = user_id and kind <> 'meta');

-- Server-side revision, and no write from before the last "delete all".
create or replace function public.fit_records_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_epoch integer;
begin
  if new.kind = 'meta' then
    -- Nested on purpose: OLD exists only for an update.
    if tg_op = 'UPDATE' then
      if (new.data->>'epoch')::integer < (old.data->>'epoch')::integer then
        raise exception 'fit_epoch_stale';
      end if;
    end if;
  else
    -- Shared between writes, exclusive against fit_wipe(): a stale row cannot slip in during a wipe.
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('fit_records:' || new.user_id::text, 0));
    select coalesce(max((r.data->>'epoch')::integer), 0) into current_epoch
      from public.fit_records r
      where r.user_id = new.user_id and r.kind = 'meta';
    if new.epoch < current_epoch then
      raise exception 'fit_epoch_stale';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := greatest(now(), old.updated_at + interval '1 microsecond');
  else
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists fit_records_guard on public.fit_records;
create trigger fit_records_guard
  before insert or update on public.fit_records
  for each row execute function public.fit_records_guard();

-- "Delete all Fit data": raise the counter and remove every record in one transaction.
create or replace function public.fit_wipe()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  next_epoch integer;
begin
  if owner_id is null then
    raise exception 'not signed in';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('fit_records:' || owner_id::text, 0));
  select coalesce(max((r.data->>'epoch')::integer), 0) + 1 into next_epoch
    from public.fit_records r
    where r.user_id = owner_id and r.kind = 'meta';
  insert into public.fit_records (user_id, kind, record_id, data, epoch)
    values (owner_id, 'meta', 'fit:meta-state',
      pg_catalog.jsonb_build_object('id', 'fit:meta-state', 'kind', 'meta', 'epoch', next_epoch), next_epoch)
    on conflict (user_id, kind, record_id) do update set data = excluded.data, epoch = excluded.epoch;
  delete from public.fit_records where user_id = owner_id and kind <> 'meta';
  return next_epoch;
end;
$$;

-- Data API access for signed-in users only. New functions are executable by everyone unless revoked.
-- Default privileges may include TRUNCATE, which ignores row security: start from nothing.
revoke all on public.fit_records from anon, authenticated;
grant select, insert, update, delete on public.fit_records to authenticated;
revoke all on function public.fit_records_guard() from public, anon, authenticated;
revoke all on function public.fit_wipe() from public, anon;
grant execute on function public.fit_wipe() to authenticated;
