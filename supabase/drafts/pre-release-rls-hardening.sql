-- PROPOSAL ONLY. Test in approved staging with a surrounding transaction and ROLLBACK.
-- Do not apply to production or as a standalone migration without release approval.
-- Preserves existing role, operation and ownership predicates.
do $policy$
declare
  table_name text;
  prefix text;
  policy_name text;
  operation text;
  row_policy record;
begin
  if current_setting('melora.audit_target', true) is distinct from 'mnexoodyzurttdglauuq' then
    raise exception 'REFUSED: missing explicit approved staging target';
  end if;
  for table_name, prefix in
    select * from (values
      ('diary_entries','diary'),
      ('favorites','favorites'),
      ('user_notes','notes'),
      ('user_settings','settings'),
      ('user_dishes','user_dishes')
    ) as targets(t,p)
  loop
    foreach operation in array array['select','insert','update','delete'] loop
      policy_name := prefix || '_' || operation || '_own';
      select * into row_policy from pg_policies
      where schemaname='public' and tablename=table_name and policyname=policy_name;
      if not found or row_policy.cmd <> upper(operation)
         or row_policy.roles <> array['authenticated']::name[]
         or (operation in ('select','update','delete') and row_policy.qual is distinct from '(auth.uid() = user_id)')
         or (operation in ('insert','update') and row_policy.with_check is distinct from '(auth.uid() = user_id)') then
        raise exception 'REFUSED: unexpected policy %.%',table_name,policy_name;
      end if;
      if operation='insert' then
        execute format('alter policy %I on public.%I with check ((select auth.uid()) = user_id)',policy_name,table_name);
      elsif operation='update' then
        execute format('alter policy %I on public.%I using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',policy_name,table_name);
      else
        execute format('alter policy %I on public.%I using ((select auth.uid()) = user_id)',policy_name,table_name);
      end if;
    end loop;
  end loop;
end
$policy$;

-- Same trigger semantics, except that every update has a strictly newer revision.
-- The four original datasets used transaction-stable now().
create or replace function public.foodlab_set_updated_at()
returns trigger language plpgsql
security invoker
set search_path = ''
as $revision$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end
$revision$;

-- Existing recipe trigger already guarantees monotonic revisions.
alter function public.user_dishes_touch_updated_at() set search_path = '';
