-- MELORA staging: RLS checks for user_dishes.
-- Run only against an isolated staging database. Never production.
--
-- psql "$DATABASE_URL" \
--   -v staging_ref="$STAGING_REF" -v production_ref="$PRODUCTION_REF" \
--   -v user_a="$USER_A" -v user_b="$USER_B" -f staging/rls-checks.sql
--
-- Preconditions: users A and B exist and each owns at least one dish.
-- All writes happen inside one transaction and are rolled back.

\set ON_ERROR_STOP on

set staging.ref = :'staging_ref';
set staging.production_ref = :'production_ref';
set staging.user_a = :'user_a';
set staging.user_b = :'user_b';

-- ---------- preparation guards ----------
do $$
declare
  sr text := coalesce(current_setting('staging.ref', true), '');
  pr text := coalesce(current_setting('staging.production_ref', true), '');
  a uuid := current_setting('staging.user_a', true)::uuid;
  b uuid := current_setting('staging.user_b', true)::uuid;
  n integer;
begin
  if sr = '' then raise exception 'FAIL: staging_ref is empty'; end if;
  if pr = '' then raise exception 'FAIL: production_ref is empty'; end if;
  if sr = pr then raise exception 'REFUSED: staging_ref equals production project ref'; end if;
  if a = b then raise exception 'FAIL: user_a and user_b must differ'; end if;

  select count(*) into n from auth.users where id = a;
  if n <> 1 then raise exception 'FAIL: user A not found (prepare accounts first)'; end if;
  select count(*) into n from auth.users where id = b;
  if n <> 1 then raise exception 'FAIL: user B not found (prepare accounts first)'; end if;

  select count(*) into n from public.user_dishes where user_id = a;
  if n = 0 then raise exception 'FAIL: user A has no dishes (preparation error)'; end if;
  select count(*) into n from public.user_dishes where user_id = b;
  if n = 0 then raise exception 'FAIL: user B has no dishes (preparation error)'; end if;

  select count(*) into n from public.user_dishes where user_id = a and deleted_at is null;
  if n = 0 then raise exception 'FAIL: user A has no active dishes'; end if;
  select count(*) into n from public.user_dishes where user_id = b and deleted_at is null;
  if n = 0 then raise exception 'FAIL: user B has no active dishes'; end if;
end;
$$;

begin;

do $$
declare
  a uuid := current_setting('staging.user_a', true)::uuid;
  b uuid := current_setting('staging.user_b', true)::uuid;
  n integer;
  shared integer;
begin
  execute 'set local role authenticated';

  -- A sees only own rows
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.user_dishes where user_id <> a;
  if n <> 0 then raise exception 'FAIL: A sees % foreign rows', n; end if;
  select count(*) into n from public.user_dishes where user_id = a;
  if n = 0 then raise exception 'FAIL: A sees no own rows'; end if;

  -- B does not see A rows
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.user_dishes where user_id = a;
  if n <> 0 then raise exception 'FAIL: B sees % rows of A', n; end if;

  -- A cannot insert a row for B
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin
    insert into public.user_dishes (user_id, dish_id, data)
    values (b, 'dish:rls-cross', jsonb_build_object('id', 'dish:rls-cross'));
    raise exception 'FAIL: A inserted a row for B';
  exception
    when sqlstate 'P0001' then raise;
    when insufficient_privilege then null;
  end;

  -- A cannot update or delete B rows
  update public.user_dishes set deleted_at = now() where user_id = b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A updated % rows of B', n; end if;

  delete from public.user_dishes where user_id = b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A deleted % rows of B', n; end if;

  -- Shared dish_id: each user sees exactly one own row
  insert into public.user_dishes (user_id, dish_id, data)
  values (a, 'dish:rls-shared', jsonb_build_object('id', 'dish:rls-shared'))
  on conflict (user_id, dish_id) do nothing;
  select count(*) into n from public.user_dishes where dish_id = 'dish:rls-shared' and user_id = a;
  if n <> 1 then raise exception 'FAIL: A sees % shared rows, expected 1', n; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  insert into public.user_dishes (user_id, dish_id, data)
  values (b, 'dish:rls-shared', jsonb_build_object('id', 'dish:rls-shared'))
  on conflict (user_id, dish_id) do nothing;
  select count(*) into n from public.user_dishes where dish_id = 'dish:rls-shared' and user_id = b;
  if n <> 1 then raise exception 'FAIL: B sees % shared rows, expected 1', n; end if;

  -- Two independent rows exist (owner view bypasses RLS only inside this check)
  execute 'reset role';
  select count(*) into shared from public.user_dishes where dish_id = 'dish:rls-shared';
  if shared <> 2 then raise exception 'FAIL: shared dish_id created % rows, expected 2', shared; end if;

  -- Anonymous role: no read and no writes
  execute 'set local role anon';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);

  begin
    select count(*) into n from public.user_dishes;
    if n <> 0 then raise exception 'FAIL: anon sees % rows', n; end if;
  exception
    when insufficient_privilege then null;
  end;

  begin
    insert into public.user_dishes (user_id, dish_id, data)
    values (a, 'dish:rls-anon', jsonb_build_object('id', 'dish:rls-anon'));
    raise exception 'FAIL: anon inserted a row';
  exception
    when sqlstate 'P0001' then raise;
    when insufficient_privilege then null;
  end;

  begin
    update public.user_dishes set deleted_at = now();
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: anon updated % rows', n; end if;
  exception
    when insufficient_privilege then null;
  end;

  begin
    delete from public.user_dishes;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: anon deleted % rows', n; end if;
  exception
    when insufficient_privilege then null;
  end;

  execute 'reset role';
end;
$$;

rollback;

\echo 'RLS checks passed'
