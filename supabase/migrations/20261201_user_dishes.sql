-- MELORA recipe sync — additive migration for staging only.
-- Do NOT apply to production without a separate approval and backup.
-- The table is created only if missing; nothing is dropped or rewritten.

create table if not exists public.user_dishes (
  user_id uuid not null references auth.users (id) on delete cascade,
  dish_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, dish_id),
  constraint user_dishes_dish_id_format check (dish_id ~ '^dish:[a-z0-9-]{1,80}$'),
  constraint user_dishes_id_match check (data ? 'id' and jsonb_typeof(data->'id') = 'string' and data->>'id' = dish_id),
  constraint user_dishes_data_object check (jsonb_typeof(data) = 'object'),
  constraint user_dishes_data_size check (pg_column_size(data) <= 65536)
);

create index if not exists user_dishes_user_updated_idx
  on public.user_dishes (user_id, updated_at desc);

create index if not exists user_dishes_active_idx
  on public.user_dishes (user_id)
  where deleted_at is null;

alter table public.user_dishes enable row level security;

-- Owners only. auth.uid() is evaluated by PostgreSQL, not by the client.
drop policy if exists user_dishes_select_own on public.user_dishes;
create policy user_dishes_select_own on public.user_dishes
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists user_dishes_insert_own on public.user_dishes;
create policy user_dishes_insert_own on public.user_dishes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists user_dishes_update_own on public.user_dishes;
create policy user_dishes_update_own on public.user_dishes
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists user_dishes_delete_own on public.user_dishes;
create policy user_dishes_delete_own on public.user_dishes
  for delete to authenticated using (auth.uid() = user_id);

-- Server-side revision. Clients send the revision they read; a stale write touches no rows.
create or replace function public.user_dishes_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := greatest(now(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;

drop trigger if exists user_dishes_touch on public.user_dishes;
create trigger user_dishes_touch
  before update on public.user_dishes
  for each row execute function public.user_dishes_touch_updated_at();

-- Data API access for signed-in users only.
grant select, insert, update, delete on public.user_dishes to authenticated;
revoke all on public.user_dishes from anon;
