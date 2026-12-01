# MELORA — Food Database 2.0: пилотный отчёт

Дата: 01.12.2026. Ветка `feature/food-database-v2`, база `77178e7`. Production, `main`, DNS и дизайн не менялись.

## 1. Итог

Пилот реализован на **20 существующих продуктах** с реальными значениями USDA FoodData Central. Создан расширяемый формат нутриентов, воспроизводимый импорт, новые разделы страницы продукта, RU/DE-локализация и тесты.

Дубли продуктов не создавались; идентификаторы `food-data.js` не менялись.

## 2. Источники и лицензии

| Источник | Использование |
|---|---|
| USDA FoodData Central, SR Legacy (2018-04) | используется; public domain (CC0 1.0) |
| BLS 4.0 (Bundeslebensmittelschlüssel, Max Rubner-Institut) | **используется с 01.12.2026**: CC BY 4.0, DOI 10.25826/Data20251217-134202-0 |

Данные не вымышлены: все значения взяты из официального датасета, `fdcId` и описание сохранены в каждом продукте.

## 3. Формат данных

`food-nutrients.js` (генерируется):

```js
window.MELORA_NUTRIENTS = {
  chicken: {
    source: { provider, fdcId, ndbNumber, description, dataType, license, retrievedAt },
    basis: { amount: 100, unit: "g" },
    groups: {
      vitamins: { vitaminA: { value, unit }, ... },
      minerals: { ... },
      aminoAcids: { ... },
      fattyAcids: { ... },
      other: { fiber, sugars, water }
    }
  }
};
```

Правила:

- отсутствующий нутриент не записывается (никаких нулей вместо данных);
- единицы: `g`, `mg`, `µg`;
- значения округлены по величине, пересчёт на 100 г;
- источник обязателен для каждой записи.

## 4. Повторяемый импорт

- `data/usda-mapping.json` — 20 продуктов, явные `fdcId`.
- `scripts/import-usda.mjs` — импорт из официального JSON-датасета (без API-лимитов) или из FDC API.
- `scripts/usda-match.mjs` — поиск кандидатов в SR Legacy.
- `reports/usda-import-report.json` — фактический отчёт импорта (20 imported, 0 skipped).

Команда:

```bash
node scripts/import-usda.mjs --dataset <FoodData_Central_sr_legacy_food_json_2018-04.json>
```

API-режим (`USDA_API_KEY=DEMO_KEY`) оставлен как fallback; DEMO_KEY ограничен по запросам.

## 5. Пилотные продукты

chicken, egg, salmon, milk, oats, rice, bread, apple, banana, broccoli, potato, tomato, carrot, orange, oliveoil, lentils, almond, sugar, butter, gouda.

Для каждого сохранены `fdcId` и точное описание USDA. Спорные соответствия отмечены в backlog (например, «куриная грудка» сопоставлена с обобщённой записью «Chicken, broilers or fryers, meat only, raw»).

## 6. Интерфейс

Страница продукта получила шесть разделов:

1. Обзор (описание, аллергены, хранение, производство).
2. Пищевая ценность (макросы + клетчатка, сахара, вода, натрий).
3. Витамины и минералы.
4. Аминокислоты.
5. Жирные кислоты.
6. Источники (USDA, fdcId, описание, лицензия, дата, ссылка).

Сохранены MELORA Workspace, Soft Vector, адаптивность и RU/DE. Для продуктов без данных показывается «Данные пока не добавлены» / «Noch keine Daten hinterlegt».

Скриншоты: `codex.work/shots/food-db-v2/` — `nutrition-ru.png`, `micronutrients-ru.png`, `aminoacids-ru.png`, `sources-ru.png`, `micronutrients-de.png`, `micronutrients-mobile.png`.

## 7. Тесты

| Проверка | Результат |
|---|---|
| Unit | **188 / 188** |
| Browser | **32 / 32** |
| Новые unit | `tests/food-nutrients.test.cjs` — 5 (структура, источники, единицы, отсутствие нулей) |
| Новые browser | `tests/food-database.browser.cjs` — 3 (разделы, DE, мобильный) |
| Существующие тесты | обновлены под новые разделы, не ослаблены |
| `git diff --check` | чисто |
| CI | https://github.com/Liecfall/foodscience/actions/runs/46702608103 |

Совместимость: избранное, дневник, сравнение и рецептуры используют прежние ID и поля; калькулятор и сравнение не изменялись.

## 8. Изменённые файлы

- `food-nutrients.js` (сгенерирован), `nutrient-labels.js`.
- `script.js` (разделы страницы продукта), `index.html` (подключение, версии), `style.css`.
- `data/usda-mapping.json`, `scripts/import-usda.mjs`, `scripts/usda-match.mjs`, `reports/usda-import-report.json`.
- `tests/food-nutrients.test.cjs`, `tests/food-database.browser.cjs`, `tests/workspace-ux-v2.browser.cjs`.

## 9. Ограничения и backlog

- Пилот 20 продуктов, не 50: дальнейшее расширение — отдельными партиями с проверкой соответствий.
- SR Legacy — датасет 2018 года; для актуальных значений нужен Foundation Foods/новый импорт.
- BLS 4.0 подключён в C2.2 (CC BY 4.0); см. `docs/data-sources.md`.
- Нет расчёта % от суточной нормы и фильтра по нутриентам — backlog.
- Совпадения «куриная грудка», «овсянка», «хлеб» обобщённые; нужна ручная сверка описаний.
- Значения не заменяют медицинскую консультацию; дисклеймер сохранён.

## 10. Коммит и CI

- Коммит: `6de047ca2136c8613bdf0357300c287d4c13d505`.
- CI: https://github.com/Liecfall/foodscience/actions/runs/46702608103 (success).

Пилот остановлен. Merge в `main` не выполнялся.
