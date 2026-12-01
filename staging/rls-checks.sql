-- MELORA staging: проверка таблицы user_dishes и изоляции.
-- Выполнять только в отдельном staging-проекте.

-- 1. Таблица и колонки
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'user_dishes'
order by ordinal_position;

-- 2. Ограничения
select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.user_dishes'::regclass
order by conname;

-- 3. RLS включён
select relname, relrowsecurity, relforcerowsecurity
from pg_class where oid = 'public.user_dishes'::regclass;

-- 4. Политики
select policyname, cmd, roles, qual, with_check
from pg_policies where schemaname = 'public' and tablename = 'user_dishes'
order by policyname;

-- 5. Права ролей
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'user_dishes'
order by grantee, privilege_type;

-- 6. Индексы
select indexname, indexdef from pg_indexes
where schemaname = 'public' and tablename = 'user_dishes';

-- 7. Триггер ревизии
select tgname, pg_get_triggerdef(oid) from pg_trigger
where tgrelid = 'public.user_dishes'::regclass and not tgisinternal;

-- 8. Проверка данных: должны быть только строки владельца (выполнять под пользователем)
select auth.uid() as current_user_id, count(*) as visible_rows
from public.user_dishes;

select count(*) as foreign_rows
from public.user_dishes
where user_id <> auth.uid();

-- 9. Изоляция: попытка обновить чужую строку должна вернуть 0 строк
update public.user_dishes
set deleted_at = now()
where user_id <> auth.uid()
returning dish_id;

-- 10. Каскад при удалении пользователя (структурная проверка)
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.user_dishes'::regclass and contype = 'f';
