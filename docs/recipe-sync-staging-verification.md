# MELORA — проверка staging-инструментов (C1.2f)

Дата: 01.12.2026. Ветка `feature/recipe-sync`. База: `7cf3be2`.

## Итог

Staging-инструменты исправлены и **фактически выполнены** на локальном PostgreSQL 16.4. Production, `main`, DNS, дизайн и рабочий код сайта не менялись. Платные ресурсы не создавались.

## 1. Production ref извлекается динамически

`staging/run-rls-checks.ps1` читает `supabase-config.js` через Node (без ручного копирования ref) и передаёт его в SQL как `production_ref`. Фактический ref: `avgvvekorkdgwswrchxuf`.

## 2. Проверка реальной цели подключения

- Разбирается фактический `DATABASE_URL`: host, port, user, database.
- Допустимые цели: `db.<ref>.supabase.co`, `<ref>.supabase.co`, pooler `aws-*.pooler.supabase.com` с `postgres.<ref>`, а также `localhost/127.0.0.1` для локальных проверок.
- Неизвестные хосты отклоняются до подключения.
- Совпадение с production-ref → `REFUSED`, exit 2, psql не запускается.
- Пароль передаётся только через `PGPASSWORD` и не выводится.

## 3. psql-синтаксис и коды выхода

`\if` заменён на SQL-проверки в `DO`-блоках с `raise exception`; `\set ON_ERROR_STOP on`. Любая ошибка → ненулевой exit code. Предварительные условия и аномалии валят скрипт до `begin`.

## 4. Проверки RLS

- Отдельные условия: пользователи A и B существуют; у каждого есть активная рецептура.
- A видит только свои строки; B не видит строки A.
- A не может вставить запись B (ожидается `insufficient_privilege`), update/delete затрагивают 0 строк.
- Общий `dish_id`: под контекстом A видна ровно одна своя запись, под контекстом B — своя; отдельно под владельцем подтверждаются две независимые строки.
- Анонимная роль `anon`: SELECT/INSERT/UPDATE/DELETE запрещены (0 строк или `insufficient_privilege`).
- Все изменения — в одной транзакции; при любой ошибке выполняется откат.

## 5. Фактический запуск

Окружение: локальный PostgreSQL 16.4 (portable), отдельный кластер, порт 55432, БД `melora_staging`; fixture `staging/local-fixture.sql` (роли `authenticated`/`anon`, `auth.users`, `auth.uid()`, таблица и политики из миграции, два пользователя и по одной рецептуре).

| Проверка | Фактический результат |
|---|---|
| Исправные политики | `RLS checks passed`, exit **0** |
| Сломанная SELECT-политика (`using (true)`) | `FAIL: A sees 1 foreign rows`, exit **1** |
| Откат после ошибки | у A и B осталось по 1 строке, изменений нет |
| Production URL (`db.avgvvekorkdgwswrchxuf.supabase.co`) | `REFUSED: target is the production project`, exit **2**, psql не запускался |
| Неизвестный хост (`db.example.com`) | `REFUSED: unknown database target`, exit **1** |
| Пароль в выводе | отсутствует |

Команда локального прогона:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File staging/run-rls-checks.ps1 `
  -DatabaseUrl "postgresql://postgres@127.0.0.1:55432/melora_staging" `
  -UserA 11111111-1111-4111-8111-111111111111 `
  -UserB 22222222-2222-4222-8222-222222222222 `
  -PsqlPath "C:\...\pgsql\bin\psql.exe"
```

## 6. Тесты и CI

| Проверка | Результат |
|---|---|
| `npm test` | **183 / 183** |
| `npm run test:browser` | **29 / 29** |
| Всего | **212** |
| `git diff --check` | чисто |

- Коммит инструментов: `7f3095ba2f4e95597b063b47da7d1c421345b394`
- CI: https://github.com/Liecfall/foodscience/actions/runs/46679071494

## 7. Изменённые файлы

`staging/rls-checks.sql`, `staging/run-rls-checks.ps1`, `staging/local-fixture.sql`, `staging/README.md`.

## 8. Ограничения

- Проверка выполнена на локальном PostgreSQL с fixture, а не на живом Supabase staging; проект staging не создавался.
- Pooler-путь описан и защищён в guard, но живым подключением не проверялся.
- Локальный fixture повторяет целевую схему и RLS, но не полностью повторяет Supabase Auth.
- Настоящие письма, production и платные ресурсы не использовались.
