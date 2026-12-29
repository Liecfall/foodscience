# Компоненты

Сначала переиспользовать. Единый вид кнопок и полей задают `style.css:1176-1215`.

## Кнопки

| Вид | Класс | Правило |
|---|---|---|
| Главная | `.btn` | заливка `--green`, текст `--paper`; одна главная на блок |
| Вторичная | `.btn.ghost` | фон `--paper`, рамка `--outline` |
| Значок | `.favorite-btn`, `.compare-mini`, `.close` | обязателен `aria-label`; переключатель с `aria-pressed` |
| Fit | `.fit-btn`, `.fit-btn-quiet` | `fit/fit.css`, минимум 44 px |

Радиус `--control-radius`, без теней. Тег по смыслу: переход это ссылка, действие это кнопка.

## Поиск

- Обзор: `.overview-search` (`role="search"`, высота 56 px, на телефоне 52 px). Главный вход на странице.
- Каталог: `.catalog-search-field .search`; число результатов `#count` с `role="status"`.
- Быстрый поиск: `<dialog class="palette">`, Ctrl/Cmd+K и «/» (`command-palette.js`, `command-palette.css`).
- Число должно иметь понятную область подсчёта (обзор 345 с алиасами, каталог 335; UX1-08).

## Карточки

- Продукт `#catalog .product`: изображение → категория (`.tag`) → название → бренд (`.sub`) и «Расширенные данные» (`.extended-badge`), если есть → КБЖУ (`.macros`). Вся карточка открывает продукт через `.product-open::after`; избранное и сравнение в `.prod-tools` лежат выше. Вложенных интерактивных элементов не создавать.
- Обзор: `.overview-card`, `.overview-knowledge-item`, `.overview-panel`, `.overview-daily`.
- Разделы: `.product-panel`, `.science-card`, `.lab-card`, `.fit-card`.
- Не вкладывать карточку в карточку: внутри отделять отступом или линией `--line`.

## Чипы и фильтры

`.chip`, `.category` (пилюля, активная залита `--green`), `.catalog-filter-token` для активных фильтров и общий сброс. Дополнительные инструменты в раскрывающихся `.melora-disclosure`.

## Формы

- Поле с видимой подписью `<label>`; `.field`, `.lab-field`, `.manual-field-grid`.
- Ошибка: `aria-invalid="true"` на поле и текст рядом (`.calculator-error`, `.diary-error`) с `role="alert"`, `role="status"`, `aria-live` или связью `aria-describedby` с полем. Текст называет поле и что исправить.
- Ширина колонки `minmax(0, 1fr)`, иначе поле раздвигает сетку (`science/lab/lab.css`).
- Долг: в Lab ошибка бывает за экраном и без названия поля (UX2-05).

## Меню и вкладки

- Нижняя панель `.mobile-journal-nav`: 5 разделов, значок и подпись, `aria-current`.
- «Ещё» `#mobileMoreMenu` (`role="dialog"`, две колонки, крестик 44 px).
- Сайдбар `#workspaceSidebar`: группы с подписями, активный пункт `aria-current`.
- Вкладки продукта `.product-tabs` / `.product-tab` (`aria-selected`, 44 px, горизонтальная прокрутка). В калькуляторе вкладок нет: стили `.drawer-tabs` остались в `style.css` без разметки.

## Диалоги и панели

- `#modal` быстрый просмотр: диалог; от 1024 px не модальная боковая панель `role="region"` (`script.js:273`).
- `#nutritionDrawer` калькулятор: всегда модальный.
- Нативные `<dialog>`: `#compareDialog`, `#accountDialog`, `#productVideoDialog`, `.palette`, `.fit-dialog`.
- Фокус: `MeloralabModalFocus.open/release` (`modal-focus.js`), Escape закрывает, фокус возвращается на открывшую кнопку.
- «Назад» закрывает только верхний слой (P1-05, `script.js`). Новый слой должен попасть в `openLayers()`.

## Пустые состояния и ошибки

- Всегда: что случилось и следующее действие. Примеры: `.catalog-empty` со снятием фильтров, блок блюд на обзоре (`dishesEmpty` с кнопкой «Создать блюдо»), `#dishEmpty` на странице блюд, `.diary-empty`, `.science-empty`, `.product-missing`.
- Долг: пустой поиск без действия (UX2-17), чужой текст в пустом «Недавно добавленные» (UX2-10), технический текст ошибки аккаунта (UX2-18), «Нужен вход» без кнопки (UX2-13).

## Загрузка и сообщения

- Спиннеров и скелетонов нет. Место резервируется: `.overview-quick:empty`, `.product-video-action-row`, `contain-intrinsic-block-size` у карточек (`workspace-modern.css:26-29,76,241-242`); `html.booting` прячет подвал.
- Общей системы тостов нет: статус в `role="status"` рядом с действием, отмена в `.diary-undo-notice`. Единственное всплывающее сообщение — после удаления аккаунта (`.account-notice`, 8 с, `account.js`).
- **Предлагается**: не вводить тосты и спиннеры без измеренной задержки.
