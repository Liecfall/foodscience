-- Run only against the approved staging target and roll back all changes.
-- After BEGIN, explicitly set local melora.revision_test_mode = 'baseline' or 'hardened'.
-- A synthetic note is created for one existing staging test user.
-- No existing note can be modified because the test refuses non-empty notes.
begin;
do $revision$
declare
  a uuid;
  v0 timestamptz;
  v1 timestamptz;
  v2 timestamptz;
  d0 timestamptz;
  d1 timestamptz;
  d2 timestamptz;
  k text := 'dish:revision-' || replace(gen_random_uuid()::text,'-','');
  mode text := current_setting('melora.revision_test_mode',true);
begin
  if current_setting('melora.audit_target', true) is distinct from 'mnexoodyzurttdglauuq' then
    raise exception 'REFUSED: missing explicit approved staging target';
  end if;
  if mode not in ('baseline','hardened') or mode is null then raise exception 'REFUSED: missing audit mode'; end if;
  if (select count(*) from auth.users) <> 2
     or (select count(distinct user_id) from public.user_dishes where deleted_at is null) <> 2
     or exists(select 1 from public.user_notes) then
    raise exception 'REFUSED: expected isolated two-account fixture';
  end if;
  select user_id into a from public.user_dishes order by user_id limit 1;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  if auth.uid() is distinct from a then raise exception 'FAIL: invalid test context'; end if;
  insert into public.user_notes(user_id,content) values(a,k) returning updated_at into v0;
  update public.user_notes set content=k||'-one' where user_id=a returning updated_at into v1;
  update public.user_notes set content=k||'-two' where user_id=a returning updated_at into v2;
  if mode='baseline' and not (v0=v1 and v1=v2) then
    raise exception 'FAIL: baseline revision defect did not reproduce';
  end if;
  if mode='hardened' and not (v0<v1 and v1<v2) then
    raise exception 'FAIL: proposed note revision is not strictly increasing';
  end if;
  insert into public.user_dishes(user_id,dish_id,data) values(a,k,jsonb_build_object('id',k)) returning updated_at into d0;
  update public.user_dishes set data=jsonb_build_object('id',k,'test',1) where user_id=a and dish_id=k returning updated_at into d1;
  update public.user_dishes set data=jsonb_build_object('id',k,'test',2) where user_id=a and dish_id=k returning updated_at into d2;
  if not (d0<d1 and d1<d2) then raise exception 'FAIL: recipe revision is not strictly increasing'; end if;
  execute 'reset role';
end
$revision$;
rollback;
