-- MELORA Fit AI budget — additive migration for staging only.
-- Do NOT apply to production without a separate approval and backup.
-- Creates objects in the new schema fit_private and nothing else. Do NOT add that schema to
-- "Exposed schemas": the Edge Function reaches it over a direct Postgres connection
-- (SUPABASE_DB_URL), and a browser must have no way to it.
-- The coach stays off after this migration: kill_switch is true until the owner turns it off.
-- Money is kept in millionths of a US dollar.

begin;

create schema if not exists fit_private;
revoke all on schema fit_private from public, anon, authenticated;

create table if not exists fit_private.ai_config (
  id smallint primary key default 1 check (id = 1),
  kill_switch boolean not null default true,
  monthly_limit_micro bigint not null default 5000000 check (monthly_limit_micro between 0 and 50000000),
  per_user_daily integer not null default 10 check (per_user_daily >= 0),
  per_user_minute integer not null default 3 check (per_user_minute >= 0),
  concurrency integer not null default 3 check (concurrency >= 0)
);
insert into fit_private.ai_config (id) values (1) on conflict (id) do nothing;

-- Closed beta: only accounts listed here may ask anything.
create table if not exists fit_private.ai_beta_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

create table if not exists fit_private.ai_budget_month (
  month text primary key check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  reserved_micro bigint not null default 0 check (reserved_micro >= 0),
  spent_micro bigint not null default 0 check (spent_micro >= 0)
);

-- Counters only: no questions and no answers are stored.
create table if not exists fit_private.ai_requests (
  request_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null references fit_private.ai_budget_month (month),
  task text not null check (char_length(task) <= 40),
  status text not null default 'reserved' check (status in ('reserved', 'ok', 'failed', 'unknown', 'released')),
  reserved_micro bigint not null check (reserved_micro > 0),
  actual_micro bigint check (actual_micro >= 0),
  input_tokens integer,
  output_tokens integer,
  price_version text not null check (char_length(price_version) <= 60),
  latency_ms integer,
  error_code text check (char_length(error_code) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists ai_requests_user_time on fit_private.ai_requests (user_id, created_at);
create index if not exists ai_requests_open on fit_private.ai_requests (created_at) where status = 'reserved';

-- No policies: the tables are reached only by their owner, over the function's connection.
alter table fit_private.ai_config enable row level security;
alter table fit_private.ai_beta_users enable row level security;
alter table fit_private.ai_budget_month enable row level security;
alter table fit_private.ai_requests enable row level security;
revoke all on all tables in schema fit_private from public, anon, authenticated;

-- Books the worst possible cost of one request before the provider is called.
create or replace function fit_private.ai_reserve(
  p_user uuid, p_request uuid, p_task text, p_worst bigint, p_price_version text
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  cfg fit_private.ai_config;
  v_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  v_day timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  m fit_private.ai_budget_month;
begin
  select * into cfg from fit_private.ai_config where id = 1;
  if not found or cfg.kill_switch then return 'disabled'; end if;
  if not exists (select 1 from fit_private.ai_beta_users where user_id = p_user) then return 'not_allowed'; end if;
  if p_worst is null or p_worst <= 0 then return 'budget'; end if;

  insert into fit_private.ai_budget_month (month) values (v_month) on conflict (month) do nothing;
  -- Reservations take turns on this row, so every check below sees the ones made before it.
  select * into m from fit_private.ai_budget_month where month = v_month for update;

  if exists (select 1 from fit_private.ai_requests where request_id = p_request) then return 'duplicate'; end if;
  -- A request that never reported back keeps its money reserved until the owner checks the provider's balance.
  update fit_private.ai_requests set status = 'unknown', error_code = 'stale'
    where status = 'reserved' and created_at < now() - interval '10 minutes';

  if (select count(*) from fit_private.ai_requests
        where user_id = p_user and created_at > now() - interval '1 minute') >= cfg.per_user_minute
     or (select count(*) from fit_private.ai_requests
        where user_id = p_user and created_at >= v_day) >= cfg.per_user_daily
  then return 'rate_limited'; end if;
  if (select count(*) from fit_private.ai_requests
        where status = 'reserved' and created_at > now() - interval '2 minutes') >= cfg.concurrency
  then return 'busy'; end if;
  if m.reserved_micro + m.spent_micro + p_worst > cfg.monthly_limit_micro then return 'budget'; end if;

  insert into fit_private.ai_requests (request_id, user_id, month, task, reserved_micro, price_version)
    values (p_request, p_user, v_month, p_task, p_worst, p_price_version);
  update fit_private.ai_budget_month set reserved_micro = reserved_micro + p_worst where month = v_month;
  return 'ok';
end;
$$;

-- Closes a reservation once. 'ok' and 'failed' book the real cost, 'released' means the provider
-- refused before doing any work, 'unknown' keeps the reservation because it may have been billed.
create or replace function fit_private.ai_reconcile(
  p_request uuid, p_status text, p_actual bigint, p_in integer, p_out integer, p_latency integer, p_error text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_month text;
  r fit_private.ai_requests;
  v_cost bigint := case when p_status = 'released' then 0 else p_actual end;
begin
  if p_status is null or p_status not in ('ok', 'failed', 'unknown', 'released') then return false; end if;
  -- Month before request, the same order as ai_reserve, so the two cannot deadlock.
  select month into v_month from fit_private.ai_requests where request_id = p_request;
  if not found then return false; end if;
  perform 1 from fit_private.ai_budget_month where month = v_month for update;
  select * into r from fit_private.ai_requests where request_id = p_request for update;
  if not found or r.status not in ('reserved', 'unknown') then return false; end if;

  if p_status = 'unknown' then
    update fit_private.ai_requests set status = 'unknown', latency_ms = p_latency, error_code = p_error
      where request_id = p_request;
    return true;
  end if;
  if v_cost is null or v_cost < 0 then return false; end if;

  update fit_private.ai_requests
    set status = p_status, actual_micro = v_cost, input_tokens = p_in, output_tokens = p_out,
        latency_ms = p_latency, error_code = p_error
    where request_id = p_request;
  update fit_private.ai_budget_month
    set reserved_micro = reserved_micro - r.reserved_micro, spent_micro = spent_micro + v_cost
    where month = v_month;
  return true;
end;
$$;

revoke all on function fit_private.ai_reserve(uuid, uuid, text, bigint, text) from public, anon, authenticated;
revoke all on function fit_private.ai_reconcile(uuid, text, bigint, integer, integer, integer, text) from public, anon, authenticated;

commit;
