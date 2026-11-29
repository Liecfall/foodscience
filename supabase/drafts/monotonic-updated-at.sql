-- Draft for review before migration.
-- Existing BEFORE UPDATE triggers call this function for all four account datasets.
create or replace function public.foodlab_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
