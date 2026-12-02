# MELORA — изолированное staging-окружение для синхронизации рецептур

Подготовка. **Проект Supabase не создан** — нужен отдельный согласованный ресурс. Production, `main`, DNS не затрагиваются.

## 1. Жёсткие правила безопасности

1. Production-проект: `avgvvekorkdgswrchxuf.supabase.co` (см. `supabase-config.js`). staging обязан быть **другим** проектом.
2. Перед любой миграцией и записью данных:
   - открыть staging-проект в Supabase Dashboard и сверить `Project ref` с ожидаемым значением из `STAGING_REF`;
   - выполнить `select current_setting('request.headers', true);` — в staging он не должен содержать production-ref;
   - убедиться, что в браузере открыт URL staging-копии, а `supabase-config.js` указывает на staging-URL;
   - для скриптов проверки обязателен параметр `-v staging_ref=...`; при совпадении с production скрипт завершается с ошибкой.
3. Запрещено: применять миграцию в production, переносить production-данные, отправлять реальные письма, включать флаг по умолчанию.
4. Все изменяющие RLS-проверки выполняются в транзакции с `rollback`.

## 2. Порядок создания (после согласования)

1. Создать проект `melora-staging`, скопировать **Project ref** в `STAGING_REF`.
2. Проверить, что `STAGING_REF != avgvvekorkdgswrchxuf`. При совпадении — остановиться.
3. Применить миграцию `supabase/migrations/20261201_user_dishes.sql` **только в staging**.
4. Создать пользователей A и B (Authentication → Users → Add user, email подтверждён).
5. Войти A через staging-копию сайта, создать минимум одну рецептуру и синхронизировать (флаг включён только в этом браузере): `localStorage.setItem("melora-dishes-sync-v1","1")`.
6. Войти B, создать минимум одну рецептуру.
7. Выполнить RLS-проверки (`staging/rls-checks.sql`) с psql и параметрами пользователей.
8. Прогнать сценарии из раздела 4.
9. После проверки удалить тестовые записи и аккаунты staging, выключить флаг.

Проверки RLS запускаются **после** создания пользователей и хотя бы одной рецептуры у каждого; отсутствие пользователей или записей — ошибка подготовки, а не успех.

## 3. RLS-проверки

Нужен psql и строка подключения staging (Dashboard → Database → Connection string). Прямое подключение к базе — только staging.

```bash
psql "$STAGING_DB_URL" \
  -v staging_ref="$STAGING_REF" \
  -v user_a="$USER_A_UUID" \
  -v user_b="$USER_B_UUID" \
  -f staging/rls-checks.sql
```

Ожидаемый вывод: `RLS checks passed`. Любое исключение — провал проверки.

Что проверяется:

| Проверка | Ожидание |
|---|---|
| A видит свои рецептуры | > 0 строк, все `user_id = A` |
| B не видит рецептуры A | 0 строк A при контексте B |
| A не может вставить запись B | `insufficient_privilege` |
| A не может обновить/удалить записи B | 0 затронутых строк |
| Одинаковый `dish_id` у A и B | две независимые строки |
| Анонимный доступ | 0 строк и отказ на insert |
| Отсутствие тестовых данных | исключение «prep: ...» |

Проверки выполняются под ролью `authenticated` с `request.jwt.claims.sub`, а не под владельцем базы. Изменения откатываются `rollback`.

## 4. Сценарии синхронизации

Один аккаунт A на двух устройствах (два профиля браузера), аккаунт B — только RLS.

| № | Сценарий | Ожидание |
|---|---|---|
| 1 | Создание на A, вход на втором устройстве | рецептура появляется, состав и порции совпадают |
| 2 | Редактирование на A | изменение доезжает |
| 3 | Удаление на A | tombstone, на втором устройстве запись исчезает |
| 4 | Восстановление Undo | запись возвращается без дублей |
| 5 | Конфликт: изменения на двух устройствах | один конфликт на блюдо, выбор local/remote, повторного нет |
| 6 | Сетевой сбой | локальные данные целы, статус «Ожидает подключения» |
| 7 | Потеря ответа | повторный синк без дублей, намерение очищено |
| 8 | Сдвиг часов ±5 минут | восстановление работает |
| 9 | Таблица недоступна | рецептуры локальны, дневник/избранное синхронизируются |
| 10 | Аккаунт B с тем же `dish_id` | B не видит и не меняет запись A |

## 5. Артефакты

- `staging/rls-checks.sql` — воспроизводимые проверки RLS.
- `supabase/migrations/20261201_user_dishes.sql` — миграция staging.
- `docs/recipe-sync-staging-report.md` — итог подготовки.

## 6. Проверка staging-инструментов на локальном PostgreSQL

Инструменты проверены на локальном PostgreSQL 16.4 (portable, отдельный кластер), без Supabase и без production.

Подготовка:

```bash
createdb melora_staging
psql -d melora_staging -f staging/local-fixture.sql
```

Запуск (Windows PowerShell, обход ExecutionPolicy только для локального скрипта):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File staging/run-rls-checks.ps1 `
  -DatabaseUrl "postgresql://postgres@127.0.0.1:55432/melora_staging" `
  -UserA 11111111-1111-4111-8111-111111111111 `
  -UserB 22222222-2222-4222-8222-222222222222 `
  -AllowLocal `
  -PsqlPath "C:\...\pgsql\bin\psql.exe"
```

Фактические результаты:

| Проверка | Результат |
|---|---|
| Исправные политики | `RLS checks passed`, exit 0 |
| Намеренно сломанная SELECT-политика (`using (true)`) | `FAIL: A sees 1 foreign rows`, exit 1 |
| Откат после ошибки | строки A и B остались по 1, изменений нет |
| Production URL (`db.avgvvekorkdgswrchxuf.supabase.co`) | `REFUSED: target is the production project`, exit 2, подключение не выполнялось |
| Неизвестный хост (`db.example.com`) | `REFUSED: unknown database target`, exit 1 |
| Пароль в журнале | не выводится, передаётся через `PGPASSWORD` |

Локальный fixture повторяет колонки, ограничения, RLS-политики и роли `authenticated`/`anon`; он предназначен только для проверки инструментов.

## 7. Доверенная цель и согласование staging

Guard больше не берёт production-ref из рабочего `supabase-config.js` (его можно случайно переключить на staging). Источники цели зафиксированы отдельно:

| Файл | Назначение |
|---|---|
| `staging/production-target.json` | доверенный production-ref и host; заполнен из production-конфига и не меняется при staging-работах |
| `staging/staging-target.json` | согласованный staging-проект; создаётся только после разрешения владельца |
| `staging/staging-target.example.json` | шаблон для staging-target.json |

Правила guard:

- production-ref и host читаются только из `production-target.json`;
- подключение к production отклоняется до psql (exit 2);
- неизвестный хост отклоняется (exit 1);
- без `staging/staging-target.json` любой нелокальный запуск отклоняется (exit 5);
- если ref не совпадает с согласованным staging-ref — отказ (exit 6);
- локальный PostgreSQL разрешён только с явным `-AllowLocal` (exit 7 без флага);
- пароль передаётся через `PGPASSWORD` и не печатается.

### Порядок после согласования

1. Владелец создаёт staging-проект Supabase и сообщает `project ref`.
2. Записать ref/host в `staging/staging-target.json` (по шаблону), дату и согласовавшего.
3. Применить `supabase/migrations/20261201_user_dishes.sql` только в staging.
4. Создать пользователей A и B, у каждого — минимум одну рецептуру.
5. Запустить RLS-проверки:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File staging/run-rls-checks.ps1 `
  -DatabaseUrl "postgresql://postgres.<staging-ref>:<pass>@aws-0-<region>.pooler.supabase.com:6543/postgres" `
  -UserA <uuid> -UserB <uuid>
```

6. Проверить два браузерных профиля по сценариям раздела 4.
7. После проверки удалить тестовые записи и аккаунты.

Без `staging-target.json` скрипт откажется работать — это защита от случайного подключения не к тому проекту.

## 8. Автоматическая проверка двух браузерных профилей

Скрипт `staging/two-profile-sync.cjs` проверяет один аккаунт в двух независимых контекстах Playwright: создание, редактирование, offline-изменение, конфликт, удаление и восстановление.

Перед отправкой токенов скрипт:

1. читает доверенные `staging/production-target.json` и `staging/staging-target.json`;
2. отказывается работать без согласованного staging-target;
3. проверяет `supabase-config.js` тестового сайта — проект должен совпадать с согласованным staging и не быть production;
4. только после этого логинится и передаёт сессию в профили.

Требования: Playwright и Chrome, staging-проект, аккаунты A (и B для изоляции).

```powershell
$env:STAGING_URL="https://<staging-site>"
$env:SUPABASE_ANON_KEY="<staging-publishable-key>"
$env:EMAIL_A="<email-a>"; $env:PASSWORD_A="<password-a>"
$env:EMAIL_B="<email-b>"; $env:PASSWORD_B="<password-b>"
$env:NODE_PATH="C:\Users\chill zone\Desktop\codex.work\.tools\pw\node_modules"
node staging/two-profile-sync.cjs
```

Повторная синхронизация выполняется через существующий интерфейс: кнопка аккаунта `#accountBtn` → «Синхронизировать» `#accountSync`. Конфликт разрешается кнопкой в панели `#syncConflicts`. Offline моделируется `context.setOffline(true/false)`.

Пароли читаются из env и не печатаются. Production и неутверждённые проекты отклоняются до логина.

## 9. Предрелизная проверка от 02.12.2026

Согласованный проект staging уже существует. См. актуальный отчёт
[melora-staging-release-gates](../docs/melora-staging-release-gates.md).
Три SQL-проверки всех пяти таблиц, существующей ревизии и пробного hardening
прошли на реальном staging строго с откатом. Используй
`node staging/build-pre-release-check.cjs <rls|baseline|hardened> mnexoodyzurttdglauuq`
и выполни весь вывод одним запросом только в согласованном проекте.
Постоянные изменения не применены.

Для двухпрофильного runner теперь требуется локальная копия с
`STAGING_URL=http://127.0.0.1:8777/` (временно изменить конфигурацию
в отдельной локальной копии, не коммитить) и оба тестовых аккаунта.
Параметр CHROMIUM_PATH необязателен. Тест создаёт только две уникальные
синтетические рецептуры и никогда не очищает все рецептуры аккаунта.
Не использовать личные пароли или production. Live-логин и письмо
остаются предрелизными воротами. Старые примеры с hosted URL выше —
исторические; текущий runner их отклоняет.

## 10. Установленный staging hardening (02.12.2026)

После отдельного согласования миграция уже применена только в staging.
Для проверки существующих политик/функций используйте новый режим:

```sh
node staging/build-pre-release-check.cjs live mnexoodyzurttdglauuq
```

Весь SQL-вывод выполнить одним запросом в согласованном staging, не в
production. Режим live не применяет DDL и откатывает тестовые записи.
Не применять повторно исторический draft hardening. Реальный Auth/API,
письма, удаление и ограниченный backup/restore проверены; подробности и
открытые UI/device gates в [актуальном отчёте](../docs/melora-staging-live-verification.md).
`delete-account-entrypoint.ts` предназначен исключительно для staging
с существующими handler.ts и lockfile. Не использовать его на production.
