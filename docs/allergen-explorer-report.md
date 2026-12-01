# MELORA Science — Allergen Explorer (C3.2)

Дата: 01.12.2026. Ветка `feature/food-technology`.

## 1. Что реализовано

- Справочник **14 групп аллергенов** Приложения II Регламента (ЕС) 1169/2011.
- Полноценные RU/DE тексты: названия, синонимы, описание, примеры продуктов, пример маркировки.
- Маршруты: `#science/allergens`, `#science/allergens/{id}`.
- Поиск по RU/DE названиям и синонимам (например, «молоко», «лактоза», «Sesam»).
- Карточки, подробная страница, источники и дата проверки, пустое состояние поиска.
- Интеграция в Science: карточка на главной, активный пункт меню, мобильный доступ.
- Адаптивная версия 390×844 без горизонтальной прокрутки.
- Переключение RU/DE без перезагрузки (через существующий механизм Science).

## 2. Источники

- Regulation (EU) No 1169/2011, Annex II — EUR-Lex CELEX 32011R1169.
- European Commission — Food allergens (labelling guidance).

Заявления об отсутствии аллергенов и безопасности продуктов не публикуются. Примеры маркировки нейтральны и не заменяют законодательные требования.

## 3. Архитектура

```
science/allergens/allergen-data.js  — 14 групп, RU/DE, источники
science/allergens/allergen-ui.js    — маршруты, поиск, карточки, детальная страница
science/science.js                  — делегирование маршрутов allergens
science/science.css                 — общие стили Science + allergen-card
index.html                           — подключение скриптов и пункт меню
```

Данные отделены от UI, глобальные стили не добавлялись.

## 4. Тесты

| Проверка | Результат |
|---|---|
| Unit | **202 / 202** |
| Browser | **46 / 46** |
| Новые unit | 3: 14 групп, уникальные номера, обязательные поля, DE без кириллицы, источники |
| Новые browser | 3: список/поиск/деталь/источники, немецкий синоним, неизвестный ID, мобильная версия |

## 5. Скриншоты

- `docs/screenshots/allergens-list.png`
- `docs/screenshots/allergen-milk.png`
- `docs/screenshots/allergens-de.png`
- `docs/screenshots/allergens-mobile.png`

## 6. Изменённые файлы

`science/allergens/allergen-data.js`, `science/allergens/allergen-ui.js`, `science/science.js`, `science/science.css`, `index.html`, `tests/allergens.test.cjs`, `tests/allergens.browser.cjs`, отчёт и скриншоты.

## 7. Ограничения

- Данные ограничены официальным текстом Регламента 1169/2011 и guidance Еврокомиссии; отдельные EFSA-мнения не загружались.
- Нет автоматической связи аллергенов с карточками продуктов — состав продуктов не подтверждён.
- Нет sitemap/robots; индексируемость не подтверждена.
- Остался C3.3 Food Technology — по заданию не начинался.

## 8. Откат

1. Удалить `science/allergens/` и тесты аллергенов.
2. Убрать делегирование в `science/science.js` и скрипты из `index.html`.
3. Revert коммита C3.2.
4. Данные пользователей, Supabase и production не затрагивались.
