-- Behaviour check of the AI budget with two throwaway users. Run it after the migration.
-- It always ends with the error "FIT_AI_CHECK (rolled back)": that message is the report, every line
-- must start with "ok", and nothing (users, settings, counters) is kept because the error rolls it back.
-- One session cannot show the race between parallel requests: that needs the deployed function.
do $check$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  r1 uuid := gen_random_uuid();
  r2 uuid := gen_random_uuid();
  r3 uuid := gen_random_uuid();
  reserved0 bigint;
  spent0 bigint;
  reserved1 bigint;
  spent1 bigint;
  v_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  res text;
  closed boolean;
  log text := '';
begin
  insert into auth.users (id, email) values (a, 'fit-ai-a@example.invalid'), (b, 'fit-ai-b@example.invalid');
  log := log || case when (select column_default from information_schema.columns
      where table_schema = 'fit_private' and table_name = 'ai_config' and column_name = 'kill_switch') = 'true'
    then 'ok ' else 'FAIL ' end || 'the coach is off by default' || E'\n';

  update fit_private.ai_config set kill_switch = true, monthly_limit_micro = 50000000,
    per_user_daily = 100, per_user_minute = 100, concurrency = 100;
  res := fit_private.ai_reserve(a, r1, 'explain_product', 1000, 'check');
  log := log || case when res = 'disabled' then 'ok ' else 'FAIL ' end || 'kill switch stops a request: ' || res || E'\n';

  update fit_private.ai_config set kill_switch = false;
  res := fit_private.ai_reserve(a, r1, 'explain_product', 1000, 'check');
  log := log || case when res = 'not_allowed' then 'ok ' else 'FAIL ' end || 'not in the beta list: ' || res || E'\n';

  insert into fit_private.ai_beta_users (user_id) values (a), (b);
  insert into fit_private.ai_budget_month (month) values (v_month) on conflict (month) do nothing;
  select reserved_micro, spent_micro into reserved0, spent0 from fit_private.ai_budget_month where month = v_month;
  res := fit_private.ai_reserve(a, r1, 'explain_product', 1000, 'check');
  select reserved_micro into reserved1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when res = 'ok' and reserved1 = reserved0 + 1000 then 'ok ' else 'FAIL ' end || 'a request reserves its worst cost: ' || res || E'\n';

  res := fit_private.ai_reserve(a, r1, 'explain_product', 1000, 'check');
  select reserved_micro into reserved1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when res = 'duplicate' and reserved1 = reserved0 + 1000 then 'ok ' else 'FAIL ' end || 'the same request id books nothing twice: ' || res || E'\n';

  update fit_private.ai_config set monthly_limit_micro = least(reserved1 + spent0 + 500, 50000000);
  res := fit_private.ai_reserve(a, r2, 'explain_product', 1000, 'check');
  log := log || case when res = 'budget' then 'ok ' else 'FAIL ' end || 'the monthly limit holds: ' || res || E'\n';
  update fit_private.ai_config set monthly_limit_micro = 50000000, per_user_minute = 1;
  res := fit_private.ai_reserve(a, r2, 'explain_product', 1000, 'check');
  log := log || case when res = 'rate_limited' then 'ok ' else 'FAIL ' end || 'the minute limit holds: ' || res || E'\n';
  update fit_private.ai_config set per_user_minute = 100, per_user_daily = 1;
  res := fit_private.ai_reserve(a, r2, 'explain_product', 1000, 'check');
  log := log || case when res = 'rate_limited' then 'ok ' else 'FAIL ' end || 'the daily limit holds: ' || res || E'\n';
  update fit_private.ai_config set per_user_daily = 100, concurrency = 1;
  res := fit_private.ai_reserve(b, r2, 'explain_product', 1000, 'check');
  log := log || case when res = 'busy' then 'ok ' else 'FAIL ' end || 'parallel requests are limited: ' || res || E'\n';
  update fit_private.ai_config set concurrency = 100;

  closed := fit_private.ai_reconcile(r1, 'ok', 300, 100, 50, 900, null);
  select reserved_micro, spent_micro into reserved1, spent1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when closed and reserved1 = reserved0 and spent1 = spent0 + 300 then 'ok ' else 'FAIL ' end || 'the real cost replaces the reservation' || E'\n';
  closed := fit_private.ai_reconcile(r1, 'ok', 300, 100, 50, 900, null);
  select spent_micro into spent1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when not closed and spent1 = spent0 + 300 then 'ok ' else 'FAIL ' end || 'a second reconcile changes nothing' || E'\n';

  res := fit_private.ai_reserve(b, r2, 'explain_product', 1000, 'check');
  closed := fit_private.ai_reconcile(r2, 'released', null, null, null, 10, 'http_429');
  select reserved_micro, spent_micro into reserved1, spent1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when closed and reserved1 = reserved0 and spent1 = spent0 + 300 then 'ok ' else 'FAIL ' end || 'a refused call frees the reservation' || E'\n';

  res := fit_private.ai_reserve(b, r3, 'explain_product', 1000, 'check');
  closed := fit_private.ai_reconcile(r3, 'unknown', null, null, null, 20000, 'timeout');
  select reserved_micro into reserved1 from fit_private.ai_budget_month where month = v_month;
  log := log || case when closed and reserved1 = reserved0 + 1000 then 'ok ' else 'FAIL ' end || 'an unclear outcome keeps the reservation' || E'\n';
  closed := fit_private.ai_reconcile(r3, 'paid', 1, 0, 0, 0, null);
  log := log || case when not closed then 'ok ' else 'FAIL ' end || 'an unknown status is refused' || E'\n';

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    perform count(*) from fit_private.ai_config;
    log := log || E'FAIL a signed-in browser read the settings\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'authenticated cannot read ' || sqlstate || E'\n';
  end;
  begin
    perform fit_private.ai_reserve(a, gen_random_uuid(), 'explain_product', 1, 'check');
    log := log || E'FAIL a signed-in browser reserved\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'authenticated cannot reserve ' || sqlstate || E'\n';
  end;
  perform set_config('role', 'anon', true);
  begin
    perform fit_private.ai_reconcile(r3, 'released', 0, 0, 0, 0, null);
    log := log || E'FAIL an anonymous visitor reconciled\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'anon cannot reconcile ' || sqlstate || E'\n';
  end;

  raise exception E'FIT_AI_CHECK (rolled back)\n%', log;
end
$check$;
