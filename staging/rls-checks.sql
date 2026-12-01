-- MELORA staging: воспроизводимая проверка RLS для user_dishes.
-- Только staging. Production-проект avgvvekorkdgwswrchxuf запрещён.
--
-- Запуск:
--   psql "$STAGING_DB_URL" -v staging_ref=... -v user_a=... -v user_b=... -f staging/rls-checks.sql
--
-- Требования: пользователи A и B существуют, у каждого есть хотя бы одна рецептура.
-- Все изменения выполняются в транзакции и откатываются.

\set ON_ERROR_STOP on

\if :{?staging_ref}
\else
  \echo 'FAIL: missing -v staging_ref=...'
  \quit 1
\endif
\if :{?user_a}
\else
  \echo 'FAIL: missing -v user_a=...'
  \quit 1
\endif
\if :{?user_b}
\else
  \echo 'FAIL: missing -v user_b=...'
  \quit 1
\endif

\if :'staging_ref' = 'avgvvekorkdgwswrchxuf'
  \echo 'REFUSED: staging_ref points to the production project'
  \quit 2
\endif

-- Пользователи обязаны существовать.
select count(*) = 2 as users_ok
from auth.users
where id in (:'user_a'::uuid, :'user_b'::uuid);
\gset
\if :users_ok
\else
  \echo 'FAIL: test users not found (create A and B, then retry)'
  \quit 3
\endif

-- У каждого должны быть рецептуры: иначе проверка изоляции бессмысленна.
select count(*) > 0 as a_rows, count(*) filter (where user_id = :'user_b'::uuid) > 0 as b_rows
from public.user_dishes
where user_id in (:'user_a'::uuid, :'user_b'::uuid);
\gset
\if :a_rows
\else
  \echo 'FAIL: user A has no dishes (preparation error)'
  \quit 4
\endif
\if :b_rows
\else
  \echo 'FAIL: user B has no dishes (preparation error)'
  \quit 4
\endif

begin;

set local role authenticated;

create function pg_temp.staging_assert_rls(a uuid, b uuid) returns void
language plpgsql
as $$
declare
  n integer;
  shared integer;
begin
  -- A: видит только свои строки
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.user_dishes where user_id <> a;
  if n <> 0 then raise exception 'FAIL: A sees % foreign rows', n; end if;
  select count(*) into n from public.user_dishes where user_id = a;
  if n = 0 then raise exception 'FAIL: A sees no own rows'; end if;

  -- B: не видит строки A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.user_dishes where user_id = a;
  if n <> 0 then raise exception 'FAIL: B sees % rows of A', n; end if;

  -- A: не может вставить запись B
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin
    insert into public.user_dishes(user_id, dish_id, data)
    values (b, 'dish:rls-cross', jsonb_build_object('id', 'dish:rls-cross'));
    raise exception 'FAIL: A inserted a row for B';
  exception
    when sqlstate 'P0001' then raise;
    when insufficient_privilege then null;
  end;

  -- A: update/delete строк B не затрагивают
  update public.user_dishes set deleted_at = now() where user_id = b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A updated % rows of B', n; end if;

  delete from public.user_dishes where user_id = b;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A deleted % rows of B', n; end if;

  -- Одинаковый dish_id у разных пользователей не конфликтует
  insert into public.user_dishes(user_id, dish_id, data)
  values (a, 'dish:rls-shared', jsonb_build_object('id', 'dish:rls-shared'))
  on conflict (user_id, dish_id) do nothing;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  insert into public.user_dishes(user_id, dish_id, data)
  values (b, 'dish:rls-shared', jsonb_build_object('id', 'dish:rls-shared'))
  on conflict (user_id, dish_id) do nothing;
  select count(*) into shared from public.user_dishes where dish_id = 'dish:rls-shared';
  if shared <> 2 then raise exception 'FAIL: shared dish_id created % rows, expected 2', shared; end if;

  -- Анонимный пользователь не читает и не пишет
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  select count(*) into n from public.user_dishes;
  if n <> 0 then raise exception 'FAIL: anon sees % rows', n; end if;
  begin
    insert into public.user_dishes(user_id, dish_id, data)
    values (a, 'dish:rls-anon', jsonb_build_object('id', 'dish:rls-anon'));
    raise exception 'FAIL: anon inserted a row';
  exception
    when sqlstate 'P0001' then raise;
    when insufficient_privilege then null;
  end;
end;
$$;

select pg_temp.staging_assert_rls(:'user_a'::uuid, :'user_b'::uuid);

rollback;

\echo 'RLS checks passed'
