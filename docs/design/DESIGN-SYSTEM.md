# Дизайн-система: где что задано

## Порядок стилей

`index.html:81-93`: Inter и иконки → `tokens.css` → `style.css` → `account.css`, `dish.css` → `science/science.css`, `science/lab/lab.css` → `recipe-intelligence.css`, `product-video.css` → `workspace-modern.css` → `raster.css` → `screen-motion.css`. По требованию: `swap.css`, `command-palette.css` (`script.js:1314`), `fit/fit.css` (`fit/fit-loader.js:7`).

Каскад слоистый: поздние блоки перекрывают ранние. Перед правкой найдите **все** правила селектора.

## Токены `tokens.css`

| Группа | Токены и значения |
|---|---|
| Цвета | см. [BRAND.md](BRAND.md), `--sub-*` в [DATA-VISUALIZATION.md](DATA-VISUALIZATION.md) |
| Отступы | `--space-1..8`: 4, 8, 12, 16, 24, 32, 48, 64 px |
| Радиусы | `--control-radius` 8, `--card-radius` 12, `--panel-radius` 16 px |
| Тени | `--shadow: 0 2px 6px #2027230c`, `--panel-shadow: 0 16px 48px #2027231f` |
| Шрифт | `--workspace-font` |
| Ширины | `--workspace-sidebar` 232 px, `--workspace-context` 360 px |
| База | `color-scheme: only light`, `accent-color: var(--green2)` |

## Токены вне `tokens.css`

| Токен | Где | Назначение |
|---|---|---|
| `--page-title` `clamp(1.6rem,3vw,2.4rem)` | `workspace-modern.css:203` | один размер заголовка страницы |
| `--food-tile`, `--food-chip`, `--food-ink` | `workspace-modern.css:163-178` | категорийные цвета |
| `--mobile-nav-h` = 64 px + safe-area | `style.css:2312`, до 899 px | высота нижней панели |
| `--diary-*` | `style.css:1398` | алиасы дневника на общие токены |
| `--glass-*` | блок «Liquid Glass» в `style.css` | стекло таббара, шапки телефона и меню «Ещё»; значения в MOTION.md |

Типографика (семейство, размеры, веса, переносы): [TYPOGRAPHY.md](TYPOGRAPHY.md).

## Сетки и ширины

| Что | Правило | Где |
|---|---|---|
| Оболочка | сайдбар от 900 px, свёрнутый 72 px | `style.css:1237-1273` |
| Контейнер `#home > .wrap` | `min(1440px, 100% - clamp(28px,5vw,64px))` | `style.css:1228` |
| Каталог | `auto-fit`, минимум 220 px и не больше 4 колонок, `gap` 16 px | `style.css:1317` |
| Каталог до 700 px | 2 колонки, `gap` 10 px; до 360 px одна колонка | `style.css`, блок Mobile UI fixes |
| Обзор, hero | `1.6fr / 1fr`; до 900 px `1fr / .65fr`; до 600 px одна колонка | `workspace-modern.css:6,117,121` |
| Страница продукта | `min(1180px, …)`; hero `320px / 1fr`, с полем 100 г ещё `240px` | `style.css:1860,1863`, `raster.css` |
| Science / Lab | `.science-wrap` 1080 px, `.lab-wrap` 980 px | `science/science.css`, `science/lab/lab.css` |
| Панель продукта | от 1024 px 390 px, от 1280 px 460 px | `style.css:2214,2251` |

## Слои z-index

Сайдбар 20 → шапка 70 (`style.css:266`) и нижняя панель 69 → «Ещё» 72 → подложка калькулятора 82 → калькулятор 83 → таббар при открытом калькуляторе до 560 px 84 → `.modal` 100, её крестик 101 → skip link 120. Нативные `<dialog>` живут в top layer. Новый слой вписывать в эту лестницу, не брать «с запасом».

## Состояния

| Состояние | Как выглядит | Где |
|---|---|---|
| hover | кнопка `.ghost`: фон `--sage`, рамка `--green`; главная: `--green2` | `style.css:1192-1200` |
| hover карточки каталога | рамка `#9bb39e` и слабая тень (перекрывает `--outline` из `style.css:1327`) | `workspace-modern.css:192` |
| pressed, выбрано | `[aria-pressed=true]`: `--sage`; активная категория и пресет массы: заливка `--green` | `style.css:1201`, `raster.css` |
| текущий раздел | `[aria-current]`: в сайдбаре фон `#e4eee6` и полоса 3 px, в нижней панели `#e0ede2` (свои hex, близкие к `--sage`); при включённом стекле выбор показывает линза, а пункт сайдбара получает объём (блик, рамка, тень) | `workspace-modern.css:65-69` |
| focus | кольцо `--green`, offset 3 px | `style.css:1185` |
| disabled | `opacity .6`, `not-allowed` | `style.css:1205` |
| ошибка | `[aria-invalid=true]`: рамка `--rust`, текст `--rust` | `style.css:1213-1214` |

## Долг

- Много жёстко заданных hex: около 560 в `style.css`, 80 в `workspace-modern.css`, свои копии палитры в `science/*.css` (`#DDE3DD`, `#244B3C`, `#5b645e` вместо токенов).
- `!important`: 80 в `style.css`, 9 в `workspace-modern.css`.
- Радиусы 9, 10, 11, 14, 15 px и «рваные» радиусы тёплой темы вне шкалы 8/12/16.
- `scroll-padding-top` переопределён многократно (`tokens.css:6`, `style.css` много раз); новое значение не добавлять поверх.
- В `raster.css` блок `.composition-strip` продублирован дословно.

**Предлагается**: новые правила пишут только через токены; замену старых hex делать отдельной задачей со снимком вычисленных стилей до и после (`../workspace-refinement.md`, этап 3).
