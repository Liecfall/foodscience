# MELORA

Статическая энциклопедия продуктов питания: каталог на 304 позиции, чайный справочник на 100 сортов, дневник питания, рецептуры, сравнение и избранное. Работает без сборщика, данные синхронизируются через Supabase.

- Сайт: https://liecfall.github.io/foodscience/
- Репозиторий: https://github.com/Liecfall/foodscience
- Языки: русский, немецкий (RU/DE)

## Структура

| Путь | Назначение |
|---|---|
| `index.html` | единственная точка входа, все разделы и маршруты (`#home`, `#catalog`, `#product/...`, `#diary`, `#recipes`, `#tea`) |
| `script.js` | каталог, поиск, сравнение, калькулятор, дневник, чай, маршрутизация, страница продукта |
| `product-key.js` | канонизация ID продукта для маршрутов и LocalStorage |
| `melora-images.js` | карта 404 иллюстраций Soft Vector |
| `dish-ui.js`, `dish-logic.js` | рецептуры: список, редактор, хранение, импорт/экспорт |
| `account.js`, `sync-engine.js`, `account-sync-ui.js` | вход, сессии, синхронизация с Supabase |
| `*‑logic.js` | чистые функции расчётов, покрытые unit-тестами |
| `tokens.css`, `style.css`, `account.css`, `dish.css` | дизайн-токены и стили |
| `assets/melora-soft-vector/` | 304 SVG продуктов и 100 SVG чая |
| `tests/` | Node-тесты логики и Playwright-тесты интерфейса |

## Локальный запуск

```
python -m http.server 8777 --bind 127.0.0.1
```

Открыть `http://127.0.0.1:8777/`.

## Тесты

```
npm ci               # воспроизводимая установка по package-lock.json
npx playwright install chromium # локальный Chromium для браузерных тестов
npm test             # unit-тесты логики
npm run test:browser # Playwright + установленный Chrome
npm run check        # синтаксис JS
```

Unit-тесты не требуют браузера. Браузерные тесты используют канал `chrome`; для Chromium из Playwright задайте `CHROMIUM_PATH` на путь, возвращаемый `node -p "require('playwright').chromium.executablePath()"`.

## Данные и совместимость

- Ключи LocalStorage (`foodlab-*`) и ID продуктов не переименовываются: старые данные должны читаться.
- Схема Supabase и RLS описаны в `supabase/schema.sql`; клиент использует только публикуемый ключ.
- Рецептуры пока не синхронизируются с Supabase: они хранятся локально и входят в экспорт данных аккаунта.

## Публикация

GitHub Pages публикует ветку `main` из корня репозитория. Перед публикацией обязательны зелёные тесты и проверка страницы в браузере.

Подробности процесса — в `docs/development/` и `docs/workspace-ux-v2-report.md`.

Стабилизация Workspace описана в [итоговом аудите](docs/final-stability-audit.md).

## Синхронизация рецептур

По умолчанию выключена. Включается явно в консоли браузера: `localStorage.setItem("melora-dishes-sync-v1", "1")`. Требует применённой миграции `supabase/migrations/20261201_user_dishes.sql`. Подробности и порядок безопасного включения — [docs/recipe-sync-report.md](docs/recipe-sync-report.md).
