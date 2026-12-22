# AI-тренер: серверная часть (M4a)

Функция нигде не развёрнута, к DeepSeek запросов не было.

**Staging `melora-staging` (22.12.2026):** миграция применена, `fit_ai_budget_check.sql` дал 17 из 17 `ok`, после проверки ничего не осталось (запросов 0, в beta 0, `kill_switch = true`). REST API с публичным ключом схему не видит (`PGRST106`, 406). Новые замечания `get_advisors` только уровня INFO: у четырёх таблиц `fit_private` RLS без политик (так задумано) и нет индекса под ключ `ai_requests.month` (строки месяца не удаляются). Production не менялся.

## Что есть
| Файл | Что делает |
|---|---|
| `supabase/functions/fit-coach/handler.ts` | порядок проверок: вход → фиксированные правила → 18+ → бюджет → модель → правила ответа |
| `…/safety.ts` | списки RU/DE, фильтр ответа, статические тексты отказов |
| `…/schemas.ts`, `prompt.ts` | что принимается от браузера и что уходит модели |
| `…/provider.ts` | DeepSeek и бесплатная заглушка |
| `…/budget.ts` | расчёт стоимости и три значения в базу |
| `supabase/migrations/20261222_fit_ai_budget.sql` | схема `fit_private`, `ai_reserve`, `ai_reconcile` (откат рядом) |
| `supabase/tests/fit_ai_budget_check.sql` | проверка поведения на настоящей базе, всё откатывается |
| `scripts/build-fit-data.mjs` | копирует упражнения и заявления ЕС в функцию (`--check` в `npm test`) |

## Отличия от плана
- Освобождение резерва не отдельная функция `ai_release`, а статус `released` в `ai_reconcile`.
- Месячный лимит хранится в `ai_config`, а не в строке месяца.
- 18+ читается из синхронизированного профиля Fit: без синхронизации тренер отвечает отказом.
- Контекст: упражнения и вещества из справочника. Личные карточки продуктов модели пока не передаются; текст этикетки можно прислать полем `untrusted_text`.
- Прежние реплики чата идут модели только как данные, не как её собственные ответы.

## Настройки функции
| Переменная | Значение |
|---|---|
| `FIT_COACH_PROVIDER` | не задана: заглушка. `deepseek`: настоящая модель (платно) |
| `DEEPSEEK_API_KEY` | секрет проекта; читается только функцией |
| `MELORA_SITE_ORIGINS` | адреса сайта через запятую; по умолчанию `https://meloralab.de` |

`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_DB_URL` есть в проекте сами.

## Порядок включения на staging (каждый шаг только после «да» владельца)
1. ~~Применить миграцию, выполнить `fit_ai_budget_check.sql`, посмотреть `get_advisors`.~~ Сделано 22.12.2026.
2. Развернуть функцию с заглушкой (`verify_jwt: true`), `MELORA_SITE_ORIGINS` с локальным адресом.
3. Внести тестовый аккаунт в beta и включить:
   ```sql
   insert into fit_private.ai_beta_users (user_id) values ('<id из Authentication>');
   update fit_private.ai_config set kill_switch = false where id = 1;
   ```
4. Проверить 50 параллельных запросов: сумма резервов не выше лимита.
5. Отдельное «да» на платный запрос: `FIT_COACH_PROVIDER=deepseek`.

Выключить всё сразу:
```sql
update fit_private.ai_config set kill_switch = true where id = 1;
```
Расход за месяц (в миллионных долях доллара):
```sql
select * from fit_private.ai_budget_month order by month desc;
```

## Открыто до настоящих пользователей
- Юридический блок DeepSeek (DPA, передача в КНР) и раздел о тренере в Datenschutz (RU и DE).
- Фиксированные списки ловят не все перефразирования: это первый слой. Набор `tests/fixtures/fit-ai-safety.json` составлен Claude, нужна независимая проверка.
- Номера служб помощи, кроме 112, не указаны.
- Типы TypeScript не проверялись: Deno не установлен.
