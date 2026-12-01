# Источники данных MELORA Food Database

Обновлено: 01.12.2026.

## BLS 4.0 — Bundeslebensmittelschlüssel

| Параметр | Значение |
|---|---|
| Издатель | Max Rubner-Institut (MRI), Karlsruhe |
| Версия | BLS 4.0 (2025) |
| Лицензия | **CC BY 4.0** (Creative Commons Namensnennung 4.0 International) — свободное использование с указанием авторства |
| DOI | 10.25826/Data20251217-134202-0 |
| Загрузка | https://blsdb.de/download |
| Цитирование | Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank. Karlsruhe. DOI 10.25826/Data20251217-134202-0 |

Ранее в документации пилота ошибочно указывалась платная лицензия — исправлено.

## USDA FoodData Central

| Параметр | Значение |
|---|---|
| Набор | SR Legacy (2018-04) |
| Издатель | U.S. Department of Agriculture |
| Лицензия | Public domain (CC0 1.0) |
| Идентификаторы | `fdcId` сохраняется у каждого продукта |

## Формат

`food-nutrients.js`: для каждого продукта

```js
{
  source: {
    provider, database, version, license, citation, retrievedAt,
    fdcId | blsCode, description, descriptionEn, dataType
  },
  basis: { amount: 100, unit: "g" },
  groups: { vitamins, minerals, aminoAcids, fattyAcids, other }
}
```

Правила:

- отсутствующий нутриент не записывается;
- явный ноль хранится только вместе с `origin` (источником происхождения значения);
- единицы: `g`, `mg`, `µg`;
- 18:3 обозначается как «ALA (18:3 n-3)» в RU и DE.

## Воспроизводимый импорт

```bash
# 1. BLS: XLSX -> извлечение нутриентов (Python, openpyxl)
python scripts/extract-bls.py <BLS_4_0_..._DE> data/products-index.json data/bls-extract.json

# 2. слияние BLS и USDA
node scripts/merge-bls.mjs

# 3. проверки
node --test tests/food-nutrients.test.cjs
```

`data/products-index.json` создаётся `node scripts/export-products.mjs`.
Сопоставление BLS выполняется только по точному немецкому названию продукта;
неоднозначные продукты пропускаются, а не сопоставляются приблизительно.

## Текущее покрытие

- BLS: 28 продуктов (точные совпадения).
- USDA: 17 продуктов (оставшиеся из пилота).
- Всего: 45 продуктов.
- Цель C2.2 — 100 продуктов — **не достигнута**: для остальных 55 нужна ручная
  сверка названий BLS (приблизительное сопоставление даёт ложные совпадения,
  например «Quark» → «Roggenbrot mit Quark»).
