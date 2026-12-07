# MELORA — реальная предрелизная проверка staging

02.12.2026. Продолжение [предыдущего отчёта](melora-staging-release-gates.md).
PR #6, branch `feature/melora-mobile-catalog-performance`, проверенный head перед этим отчётом
`0f847fe00d303a049bc7ea4307189dbc507e2a93`.
[CI #72](https://github.com/Liecfall/foodscience/actions/runs/46955708339): success.
Main baseline `3532cae7915f516370f70f01993774972100e4c1`.

## Область и изменения

С отдельного согласия владельца выполнены постоянные изменения только в
`melora-staging` (`mnexoodyzurttdglauuq`) и отправлены ровно два тестовых
письма на согласованный адрес. Production/FoodLab, main, DNS, production
auth/config и флаги не изменены. Merge и production deployment не выполнены.
Ни адрес, ни пароли, ни токены, ни идентификаторы тестового пользователя,
ни содержимое резервной копии не включены в репозиторий.

Применена staging-only миграция `20261202195237`
(`melora_staging_pre_release_rls_revision_hardening`): SQL из
`supabase/drafts/pre-release-rls-hardening.sql`, с явным target guard и
проверкой 20 оптимизированных политик и двух hardened функций.
Пакет уже установлен на staging; исторический draft не применять повторно.
RLS всех пяти таблиц и монотонные ревизии проверены на реально установленной
схеме, затем повторены после удаления нового тестового аккаунта.
`node staging/build-pre-release-check.cjs live mnexoodyzurttdglauuq`
генерирует повторную проверку без DDL, с rollback синтетических записей.
Последний live run: PASS. Advisors: performance 0, health 0, security 1
(leaked password protection — в текущем плане недоступна; платные
возможности не включались).

Edge Function `delete-account` deployed ACTIVE v1, verify_jwt=true.
Взяты действующие handler.ts и lockfile из репозитория, staging-only
entrypoint в `staging/delete-account-entrypoint.ts` ограничивает проект и
origin до `http://127.0.0.1:8777`. Отсутствующий JWT/anon JWT отклонены;
правильный CORS preflight 204, чужой origin 403.

## Реальные HTTP/Auth проверки

| Проверка | Итог |
|---|---|
| Anonymous REST SELECT всех 5 таблиц | 401 на всех |
| Неверный пароль | 400 invalid_credentials |
| Signup нового синтетического аккаунта | 200, без сессии до подтверждения |
| Confirmation email | письмо доставлено; при первом ручном HTTP-переходе ссылка уже использована (otp_expired), подтверждение пользователя и последующий password login успешны |
| Recovery email | доставлено; redirect 303 с кодом PKCE |
| PKCE exchange | 200, сессия того же пользователя |
| Password update | 200; старый пароль отклонён, новый даёт сессию |
| Две независимые Auth сессии | PASS (разные refresh tokens) |
| Дневник, избранное, заметки, настройки | создание в A, чтение одинаковых данных в B — PASS |
| Рецепт | создание A, чтение B, редактирование A, отбрасывание устаревшей версии B, чтение новой, tombstone B, видимость A, восстановление A, видимость B — PASS |
| Удаление тестового аккаунта | authenticated Edge Function HTTP 200 / deleted:true |
| Повторный login и user lookup после удаления | HTTP 400 / 403 |
| Все 5 таблиц после удаления, прежний JWT | пустые результаты HTTP 200 |
| Итог staging | 2 исходных пользователя и 2 исходные рецептуры; новый QA пользователь и все его данные отсутствуют; остальные 4 таблицы пусты |

Тест на HTTP уровне не доказывает полноценный UI sync, offline merge,
работу реальных браузерных профилей или мгновенное аннулирование всех
ранее выпущенных access JWT. Подтверждение регистрации через UI требует
отдельной проверки; причины уже использованной ссылки не установлены.
Не следует утверждать, что доставка почты через production настроена:
проверялся только staging.

## Backup / restore

Получена логическая JSON-копия пяти public-таблиц из staging с двумя
исходными синтетическими рецептами (локальный временный файл mode 0600,
без пользовательских credentials). Копия загружена в пять временных
таблиц со схемой LIKE INCLUDING ALL, проверено равенство строк/JSON,
затем rollback. PASS для public data. Это **не** полный backup
Postgres/Auth и не disaster recovery production; серверное восстановление,
Auth identities/sessions, Storage, настройки проекта и восстановление
целого проекта не тестировались. Тариф не менялся.

## Релизное решение

| Gate | Статус |
|---|---|
| CI приложения (предыдущий head #72) | PASS: 264 unit + 96 Chromium + 5 WebKit |
| Реальный staging hardening, RLS/revisions | PASS |
| Реальные Auth API, письма, password recovery | PASS с оговоркой по использованной confirmation ссылке |
| Data API между сессиями | PASS |
| Удаление аккаунта и каскадные данные | PASS |
| Логическая проверка backup/restore public данных | PASS, ограниченный объём |
| UI confirmation/recovery и 2 реальных browser contexts, offline sync | BLOCKED: нет работоспособного локального Chromium, а доступный hosted preview использует production config |
| Физические iOS / Android | BLOCKED: нет подключённых устройств |
| Полный production backup и restore | NOT TESTED |
| Main merge, production rollout | HOLD — оставшиеся ворота не подтверждены |

Перед релизом: локальная staging-копия с проверенным origin/config,
одноразовые тестовые аккаунты/разрешённая почта, запустить
`staging/two-profile-sync.cjs`; проверить реальный auth UI и физические
iOS/Android, определить подходящий production backup/restore и план
отката. Не включать флаг, не применять staging-only migration или функцию
к production автоматически. Не начинать новый release scope в PR #6.
