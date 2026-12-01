-- Local fixture for staging/rls-checks.sql (NOT for Supabase production or staging).
-- Creates the minimum schema needed to execute the checks against a local PostgreSQL.
-- Usage:
--   createdb melora_staging
--   psql -d melora_staging -f staging/local-fixture.sql

\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
end;
$$;

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key,
  email text
);

create or replace function auth.uid() returns uuid
language sql stable
as $$
  select case
    when current_setting('request.jwt.claims', true) is null then null
    else nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
  end
$$;

drop table if exists public.user_dishes;

create table public.user_dishes (
  user_id uuid not null references auth.users (id) on delete cascade,
  dish_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, dish_id),
  constraint user_dishes_dish_id_format check (dish_id ~ '^dish:[a-z0-9-]{1,80}$'),
  constraint user_dishes_data_object check (jsonb_typeof(data) = 'object'),
  constraint user_dishes_data_size check (pg_column_size(data) <= 65536),
  constraint user_dishes_id_match check (data ? 'id' and jsonb_typeof(data->'id') = 'string' and data->>'id' = dish_id)
);

alter table public.user_dishes enable row level security;

drop policy if exists user_dishes_select_own on public.user_dishes;
create policy user_dishes_select_own on public.user_dishes
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists user_dishes_insert_own on public.user_dishes;
create policy user_dishes_insert_own on public.user_dishes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists user_dishes_update_own on public.user_dishes;
create policy user_dishes_update_own on public.user_dishes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists user_dishes_delete_own on public.user_dishes;
create policy user_dishes_delete_own on public.user_dishes
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_dishes to authenticated;
revoke all on public.user_dishes from anon;

delete from auth.users where id in (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222'
);

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'melora-a@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'melora-b@example.test');

insert into public.user_dishes (user_id, dish_id, data) values
  ('11111111-1111-4111-8111-111111111111', 'dish:a-own',
    jsonb_build_object('id', 'dish:a-own', 'name', 'A dish', 'ingredients', jsonb_build_array(jsonb_build_object('foodId', 'chicken', 'grams', 100)))),
  ('22222222-2222-4222-8222-222222222222', 'dish:b-own',
    jsonb_build_object('id', 'dish:b-own', 'name', 'B dish', 'ingredients', jsonb_build_array(jsonb_build_object('foodId', 'egg', 'grams', 50))));

\echo 'Local fixture ready: user A=11111111-1111-4111-8111-111111111111 user B=22222222-2222-4222-8222-222222222222'
