-- MELORA: transient all-dataset RLS release check.
-- Run ONLY against the explicitly approved staging ref mnexoodyzurttdglauuq.
-- Requires exactly two confirmed staging fixture users with one recipe each,
-- and no persisted data in the other four account tables.
-- Never run against production. All test rows roll back, even on assertion failure.
begin;
do $audit$
declare
  a uuid;
  b uuid;
  n integer;
  t text;
  cols text;
  values_sql text;
  key_filter text;
  fixture_key text := 'dish:rls-' || replace(gen_random_uuid()::text, '-', '');
begin
  if current_setting('melora.audit_target', true) is distinct from 'mnexoodyzurttdglauuq' then
    raise exception 'REFUSED: missing explicit approved staging target';
  end if;
  if (select count(*) from auth.users) <> 2
     or (select count(*) from auth.users where email_confirmed_at is not null) <> 2
     or (select count(*) from public.user_dishes) <> 2
     or (select count(distinct user_id) from public.user_dishes where deleted_at is null) <> 2
     or exists(select 1 from public.diary_entries)
     or exists(select 1 from public.favorites)
     or exists(select 1 from public.user_notes)
     or exists(select 1 from public.user_settings) then
    raise exception 'REFUSED: expected isolated two-user staging fixture with no other data';
  end if;
  select user_id into a from public.user_dishes order by user_id limit 1;
  select user_id into b from public.user_dishes order by user_id desc limit 1;
  if a is null or b is null or a = b then raise exception 'REFUSED: fixture users unavailable'; end if;

  foreach t in array array['diary_entries','favorites','user_notes','user_settings','user_dishes'] loop
    case t
    when 'diary_entries' then
      cols := 'user_id,entry_id,data';
      values_sql := '$1,$2,jsonb_build_object(''id'',$2)';
      key_filter := 'entry_id = $1';
    when 'favorites' then
      cols := 'user_id,favorite_key,source,catalog_product_id';
      values_sql := '$1,$2,''catalog'',''rls-fixture''';
      key_filter := 'favorite_key = $1';
    when 'user_notes' then
      cols := 'user_id,content';
      values_sql := '$1,$2';
      key_filter := 'content = $1';
    when 'user_settings' then
      cols := 'user_id,goal';
      values_sql := '$1,2300 + length($2) * 0';
      key_filter := 'goal = 2300 and $1 is not null';
    when 'user_dishes' then
      cols := 'user_id,dish_id,data';
      values_sql := '$1,$2,jsonb_build_object(''id'',$2)';
      key_filter := 'dish_id = $1';
    end case;
    execute 'set local role authenticated';
    perform set_config('request.jwt.claim.sub', a::text, true);
    perform set_config('request.jwt.claims', jsonb_build_object('sub',a,'role','authenticated')::text,true);
    if current_user <> 'authenticated' or auth.uid() is distinct from a then
      raise exception 'FAIL: role or JWT simulation invalid';
    end if;
    -- Foreign INSERT must fail before B has a fixture; own INSERT must succeed.
    begin
      execute format('insert into public.%I (%s) values (%s)',t,cols,values_sql) using b,fixture_key;
      raise exception 'FAIL: % A inserted B row',t;
    exception when insufficient_privilege then null;
    end;
    execute format('insert into public.%I (%s) values (%s)',t,cols,values_sql) using a,fixture_key;
    perform set_config('request.jwt.claim.sub',b::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
    execute format('insert into public.%I (%s) values (%s)',t,cols,values_sql) using b,fixture_key;
    execute format('select count(*) from public.%I where %s',t,key_filter) into n using fixture_key;
    if n <> 1 then raise exception 'FAIL: % B cannot isolate own row (% rows)',t,n; end if;
    execute format('select count(*) from public.%I where user_id=$1',t) into n using a;
    if n <> 0 then raise exception 'FAIL: % B sees A data',t; end if;

    perform set_config('request.jwt.claim.sub',a::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
    execute format('select count(*) from public.%I where %s',t,key_filter) into n using fixture_key;
    if n <> 1 then raise exception 'FAIL: % A cannot isolate own row (% rows)',t,n; end if;
    execute format('select count(*) from public.%I where user_id=$1',t) into n using b;
    if n <> 0 then raise exception 'FAIL: % A sees B data',t; end if;
    execute format('update public.%I set updated_at=updated_at where user_id=$2 and %s',t,key_filter) using fixture_key,b;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: % A updated B row',t; end if;
    execute format('delete from public.%I where user_id=$2 and %s',t,key_filter) using fixture_key,b;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: % A deleted B row',t; end if;
    -- Test the owner-change check using a fresh user UUID, not a colliding PK.
    begin
      execute format('update public.%I set user_id=$2 where user_id=$3 and %s',t,key_filter)
        using fixture_key,gen_random_uuid(),a;
      raise exception 'FAIL: % update allowed ownership reassignment',t;
    exception when insufficient_privilege then null;
    end;
    execute format('update public.%I set updated_at=updated_at where user_id=$2 and %s',t,key_filter) using fixture_key,a;
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'FAIL: % own UPDATE did not write exactly one row',t; end if;

    -- With authenticated role but no user claim, access must also be denied.
    perform set_config('request.jwt.claim.sub','',true);
    perform set_config('request.jwt.claims','{"role":"authenticated"}',true);
    if auth.uid() is not null then raise exception 'FAIL: empty user claim not honored'; end if;
    execute format('select count(*) from public.%I where %s',t,key_filter) into n using fixture_key;
    if n <> 0 then raise exception 'FAIL: % no-subject read',t; end if;
    execute 'reset role';
    execute 'set local role anon';
    perform set_config('request.jwt.claims','{"role":"anon"}',true);
    if current_user <> 'anon' or auth.uid() is not null then raise exception 'FAIL: anon simulation invalid'; end if;
    begin
      execute format('select count(*) from public.%I where %s',t,key_filter) into n using fixture_key;
      if n <> 0 then raise exception 'FAIL: % anon SELECT',t; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      execute format('insert into public.%I (%s) values (%s)',t,cols,values_sql) using a,fixture_key || '-anon';
      raise exception 'FAIL: % anon INSERT',t;
    exception when insufficient_privilege then null;
    end;
    begin
      execute format('update public.%I set updated_at=updated_at where %s',t,key_filter) using fixture_key;
      get diagnostics n = row_count;
      if n <> 0 then raise exception 'FAIL: % anon UPDATE',t; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      execute format('delete from public.%I where %s',t,key_filter) using fixture_key;
      get diagnostics n = row_count;
      if n <> 0 then raise exception 'FAIL: % anon DELETE',t; end if;
    exception when insufficient_privilege then null;
    end;
    execute 'reset role';
    execute 'set local role authenticated';
    perform set_config('request.jwt.claim.sub',a::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
    execute format('delete from public.%I where user_id=$2 and %s',t,key_filter) using fixture_key,a;
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'FAIL: % own DELETE',t; end if;
    execute 'reset role';
    execute format('select count(*) from public.%I where user_id=$2 and %s',t,key_filter) into n using fixture_key,b;
    if n <> 1 then raise exception 'FAIL: % B fixture changed or removed',t; end if;
  end loop;
end
$audit$;
rollback;
select 'PASS' as result, 5 as datasets, 'all ownership and anonymous assertions passed; test transaction rolled back' as check;
