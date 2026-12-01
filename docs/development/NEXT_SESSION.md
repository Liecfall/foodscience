# NEXT_SESSION

## Состояние
- Ветка: feature/food-technology
- C3.1: завершён (нутриенты, DE-локализация, UI, тесты).
- C3.2: следующий этап (Allergen Explorer).
- C3.3: не начинать до завершения C3.2.

## Проверки
- unit: 199
- browser: 43
- CI: после push C3.1

## Файлы C3.1
- scripts/import-usda.mjs, scripts/import-bls.py, food-nutrients.js
- science/science-data.js, science/science.js, index.html
- tests/food-nutrients.test.cjs, tests/science-data.test.cjs, tests/science.browser.cjs

## Следующие шаги C3.2
1. science/allergens/allergen-data.js (14 групп ЕС, RU/DE, источники).
2. UI-маршруты #science/allergens и #science/allergens/{id}.
3. Unit + browser тесты, отчёт docs/allergen-explorer-report.md, скриншоты.
