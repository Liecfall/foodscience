-- Draft for a future release. Apply only after the owner approves recipe synchronization.
create table public.user_dishes (
  user_id uuid not null references auth.users(id) on delete cascade,
  dish_id text not null check (dish_id ~ '^dish:[a-z0-9-]+$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and data->>'id' is not distinct from dish_id),
  updated_at timestamptz not null default clock_timestamp(),
  deleted_at timestamptz,
  primary key (user_id, dish_id)
);

alter table public.user_dishes enable row level security;

create policy user_dishes_own on public.user_dishes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index user_dishes_updated_idx on public.user_dishes (user_id, updated_at desc);

create function public.foodlab_set_dish_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;

create trigger user_dishes_updated_at before update on public.user_dishes
  for each row execute function public.foodlab_set_dish_updated_at();
