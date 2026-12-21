-- Behaviour check of public.fit_records with two throwaway users. Run it after the migration.
-- It always ends with the error "FIT_CHECK (rolled back)": that message is the report, every line
-- must start with "ok", and nothing (users, rows) is kept because the error rolls the block back.
do $check$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n integer;
  e integer;
  rev1 timestamptz;
  rev2 timestamptz;
  log text := '';
  profile jsonb := '{"id":"fit:profile-main","kind":"profile","days":4}';
  stone jsonb := '{"id":"fit:profile-main","kind":"profile"}';
begin
  insert into auth.users (id, email) values (a, 'fit-check-a@example.invalid'), (b, 'fit-check-b@example.invalid');

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  log := log || case when auth.uid() = a and current_user = 'authenticated' then 'ok ' else 'FAIL ' end || 'acting as A' || E'\n';
  insert into public.fit_records (user_id, kind, record_id, data) values (a, 'profile', 'fit:profile-main', profile) returning updated_at into rev1;
  select count(*) into n from public.fit_records;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'A inserts and reads own row' || E'\n';
  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (b, 'template', 'fit:template-spoof', '{"id":"fit:template-spoof","kind":"template"}');
    log := log || E'FAIL A inserted a row as B\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'A cannot insert as B ' || sqlstate || E'\n';
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.fit_records;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'B cannot select A rows' || E'\n';
  update public.fit_records set data = data || '{"days":1}' where user_id = a;
  get diagnostics n = row_count;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'B cannot update A rows' || E'\n';
  delete from public.fit_records where user_id = a;
  get diagnostics n = row_count;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'B cannot delete A rows' || E'\n';
  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (a, 'template', 'fit:template-spoof', '{"id":"fit:template-spoof","kind":"template"}');
    log := log || E'FAIL B inserted a row as A\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'B cannot insert as A ' || sqlstate || E'\n';
  end;
  insert into public.fit_records (user_id, kind, record_id, data) values (b, 'template', 'fit:template-bbbb', '{"id":"fit:template-bbbb","kind":"template"}');
  begin
    update public.fit_records set user_id = a where user_id = b;
    log := log || E'FAIL B moved own row to A\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'B cannot move a row to A ' || sqlstate || E'\n';
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.fit_records where (data->>'days')::integer = 4;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'A row unchanged after B' || E'\n';
  update public.fit_records set data = data || '{"days":5}' where kind = 'profile' and updated_at = rev1 returning updated_at into rev2;
  log := log || case when rev2 > rev1 then 'ok ' else 'FAIL ' end || 'revision moves forward on update' || E'\n';
  update public.fit_records set data = data || '{"days":6}' where kind = 'profile' and updated_at = rev1;
  get diagnostics n = row_count;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'stale revision updates nothing' || E'\n';

  begin
    update public.fit_records set deleted_at = now() where kind = 'profile';
    log := log || E'FAIL tombstone kept content\n';
  exception when others then
    log := log || case when sqlstate = '23514' then 'ok ' else 'FAIL ' end || 'tombstone with content refused ' || sqlstate || E'\n';
  end;
  update public.fit_records set deleted_at = now(), data = stone where kind = 'profile';
  get diagnostics n = row_count;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'empty tombstone accepted' || E'\n';
  update public.fit_records set deleted_at = null, data = profile where kind = 'profile';
  get diagnostics n = row_count;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'record can be created again' || E'\n';

  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (a, 'template', 'dish:abcdefgh', '{"id":"dish:abcdefgh","kind":"template"}');
    log := log || E'FAIL bad id accepted\n';
  exception when others then
    log := log || case when sqlstate = '23514' then 'ok ' else 'FAIL ' end || 'bad id refused ' || sqlstate || E'\n';
  end;
  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (a, 'other', 'fit:other-0001', '{"id":"fit:other-0001","kind":"other"}');
    log := log || E'FAIL unknown kind accepted\n';
  exception when others then
    log := log || case when sqlstate = '23514' then 'ok ' else 'FAIL ' end || 'unknown kind refused ' || sqlstate || E'\n';
  end;
  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (a, 'template', 'fit:template-0001', '{"id":"fit:template-0002","kind":"template"}');
    log := log || E'FAIL mismatching id accepted\n';
  exception when others then
    log := log || case when sqlstate = '23514' then 'ok ' else 'FAIL ' end || 'data id must match ' || sqlstate || E'\n';
  end;
  insert into public.fit_records (user_id, kind, record_id, data) values (a, 'session', 'fit:session-0001', jsonb_build_object('id', 'fit:session-0001', 'kind', 'session', 'note', repeat('x', 32600)));
  log := log || E'ok record at the client size limit accepted\n';
  begin
    insert into public.fit_records (user_id, kind, record_id, data) values (a, 'session', 'fit:session-0002', jsonb_build_object('id', 'fit:session-0002', 'kind', 'session', 'note', repeat('x', 66000)));
    log := log || E'FAIL oversized record accepted\n';
  exception when others then
    log := log || case when sqlstate = '23514' then 'ok ' else 'FAIL ' end || 'oversized record refused ' || sqlstate || E'\n';
  end;

  select public.fit_wipe() into e;
  select count(*) into n from public.fit_records;
  log := log || case when e = 1 and n = 1 then 'ok ' else 'FAIL ' end || 'wipe leaves only the counter, epoch ' || e || E'\n';
  delete from public.fit_records where kind = 'meta';
  get diagnostics n = row_count;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'client cannot delete the counter' || E'\n';
  begin
    insert into public.fit_records (user_id, kind, record_id, data, epoch) values (a, 'profile', 'fit:profile-main', profile, 0);
    log := log || E'FAIL write from before the wipe accepted\n';
  exception when others then
    log := log || case when sqlerrm = 'fit_epoch_stale' then 'ok ' else 'FAIL ' end || 'old epoch refused: ' || sqlerrm || E'\n';
  end;
  insert into public.fit_records (user_id, kind, record_id, data, epoch) values (a, 'profile', 'fit:profile-main', profile, 1);
  log := log || E'ok write with the current epoch accepted\n';
  begin
    update public.fit_records set data = jsonb_set(data, '{epoch}', '0') where kind = 'meta';
    log := log || E'FAIL counter lowered\n';
  exception when others then
    log := log || case when sqlerrm = 'fit_epoch_stale' then 'ok ' else 'FAIL ' end || 'counter cannot go back: ' || sqlerrm || E'\n';
  end;
  select public.fit_wipe() into e;
  select count(*) into n from public.fit_records;
  log := log || case when e = 2 and n = 1 then 'ok ' else 'FAIL ' end || 'second wipe, epoch ' || e || E'\n';

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.fit_records;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'B data untouched by A wipes' || E'\n';
  begin
    truncate public.fit_records;
    log := log || E'FAIL signed-in user truncated the table\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'truncate refused ' || sqlstate || E'\n';
  end;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  begin
    select count(*) into n from public.fit_records;
    log := log || E'FAIL anon can select\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'anon cannot select ' || sqlstate || E'\n';
  end;
  begin
    perform public.fit_wipe();
    log := log || E'FAIL anon can call fit_wipe\n';
  exception when others then
    log := log || case when sqlstate = '42501' then 'ok ' else 'FAIL ' end || 'anon cannot call fit_wipe ' || sqlstate || E'\n';
  end;

  reset role;
  delete from auth.users where id = a;
  select count(*) into n from public.fit_records where user_id = a;
  log := log || case when n = 0 then 'ok ' else 'FAIL ' end || 'account deletion removes all rows' || E'\n';
  select count(*) into n from public.fit_records where user_id = b;
  log := log || case when n = 1 then 'ok ' else 'FAIL ' end || 'other account keeps its rows' || E'\n';

  raise exception using message = E'FIT_CHECK (rolled back)\n' || log;
end;
$check$;
