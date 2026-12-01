# MELORA — C1.3: готовность к интеграционному тестированию

Дата: 01.12.2026. Ветка `feature/recipe-sync`. Блокер: **staging-проект Supabase ещё не создан**, требуется согласие владельца.

## Статус

| Пункт | Состояние |
|---|---|
| 1. Изолированное окружение | подготовлено локально, Supabase staging **не создан** |
| 2. Защита цели подключения | реализована и проверена на локальной БД |
| 3. Команды запуска | обновлены в `staging/README.md` |
| 4. Миграция в staging | ожидает согласования |
| 5–9. Пользователи, два профиля, CRUD/конфликты/offline, RLS | ожидают staging |
| 10. Отчёт о готовности | этот документ |

Production, `main`, DNS и дизайн не менялись; платные ресурсы не создавались; синхронизация по умолчанию выключена.

## 1. Защита подключения

Guard больше не использует рабочий `supabase-config.js` как источник production-ref. Источники цели зафиксированы отдельно:

- `staging/production-target.json` — доверенный production-ref/host, сгенерирован из production-конфига (ref `avgvvekorkdgswrchxuf`, 20 символов) и закоммичен;
- `staging/staging-target.json` — согласованный staging-проект; **создаётся только после разрешения владельца** (шаблон: `staging/staging-target.example.json`);
- `staging/run-rls-checks.ps1` — guard.

Правила:

- production запрещён до подключения (exit 2);
- неизвестный хост запрещён (exit 1);
- без `staging-target.json` нелокальный запуск запрещён (exit 5);
- несовпадение с согласованным staging-ref запрещено (exit 6);
- локальная БД только с `-AllowLocal` (exit 7 без флага);
- пароль передаётся через `PGPASSWORD`, в журнал не попадает.

## 2. Проверка guard на локальном PostgreSQL 16.4

| Сценарий | Результат |
|---|---|
| Локальная БД с `-AllowLocal` | `RLS checks passed`, exit 0 |
| Локальная БД без флага | `REFUSED: local target requires -AllowLocal`, exit 7 |
| Production URL | `REFUSED: target is the production project`, exit 2, psql не запускался |
| Несогласованный staging-ref | `REFUSED: no approved staging target`, exit 5 |
| Неизвестный хост | `REFUSED: unknown database target`, exit 1 |

Ранее подтверждено: исправные политики проходят, сломанная SELECT-политика ловится (`FAIL: A sees 1 foreign rows`, exit 1), изменения откатываются.

## 3. Что нужно от владельца

1. Разрешение создать отдельный проект Supabase `melora-staging` (или указать существующий, не production).
2. Сообщить `project ref` и регион.
3. Разрешение применить `supabase/migrations/20261201_user_dishes.sql` только в staging.
4. Два тестовых email для аккаунтов A и B (письма можно отключить/использовать тестовый ящик).

После этого:

1. Записать ref/host в `staging/staging-target.json`.
2. Применить миграцию в staging.
3. Создать A и B, по одной рецептуре каждому.
4. Прогнать `staging/run-rls-checks.ps1` против staging.
5. Пройти сценарии: создание, изменение, удаление, восстановление, конфликт, offline/повторная синхронизация, два браузерных профиля.
6. Проверить изоляцию B от данных A и отсутствие доступа anon.
7. Подготовить финальный отчёт о готовности к публикации.

## 4. Ограничения

- Все реальные Supabase-проверки заблокированы отсутствием staging.
- Локальный fixture повторяет схему/RLS, но не Auth Supabase.
- Пуллер-путь guard покрыт логикой, но не живым подключением.

## 5. Проверки

- `npm test`: 183/183.
- `npm run test:browser`: 29/29.
- `git diff --check`: чисто.
