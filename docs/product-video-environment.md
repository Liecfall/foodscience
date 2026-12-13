# Среда для видео MELORA

Аудит и локальные проверки 13 декабря 2026 года. Windows 11 x64, PowerShell, Git 2.56.1.windows.1. Исходная точка отдельного worktree — `93511d0350acf84d34ffc42c5bf8359f98f293d4` из origin/main. Основной рабочий каталог со своим main и незавершённой папкой domain-cutover не использовался для монтажа. Публичная главная [meloralab.de](https://meloralab.de/) ответила по HTTPS с кодом 200. Заголовок, описание и версия основного CSS соответствовали исходной главной.

## Что использовано

| Компонент | Версия | Действие |
|---|---|---|
| Node.js / npm | 22.23.5 / 10.9.9 | Уже установлены. Команды через npm.cmd и npx.cmd |
| Playwright | 1.65.1 | Восстановлен в отдельном worktree по корневому lock-файлу |
| Chromium / Firefox / WebKit | 159.0.8154.6 / 159.0 / 27.2 | Chromium и WebKit из локального кэша, дополнительно установлен Firefox |
| Remotion / CLI | 4.0.549 | Установлены в tools/product-video, отдельный Headless Shell 158.0.8127.2 для рендера |
| React / React DOM | 19.3.1 | Только в проекте ролика |
| Inter Variable / axe-core / Prettier | 5.3.2 / 4.14.1 / 3.10.2 | Локальные зависимости инструментов |
| FFmpeg / FFprobe | 9.1 full build | Установлены через WinGet, пакет Gyan.FFmpeg для текущего пользователя, хеш пакета проверен WinGet |
| Python | 3.14.10 и 3.12.10 | Уже установлены. Для TTS выбран отдельный venv Python 3.12 |
| Piper TTS / ONNX Runtime / NumPy | 1.9.1 / 1.32.0 / 2.5.5 | Виртуальное окружение в %LOCALAPPDATA%\melora-video\piper |
| ElevenLabs | Внешний сервис | Проверена документация. Без регистрации, API-запросов, подписок и расходов. Работоспособность учётной записи не проверялась |

Версии закреплены в [package-lock.json](../tools/product-video/package-lock.json), [requirements.txt](../tools/product-video/requirements.txt) и корневом lock-файле. Политика выполнения PowerShell не менялась.

## Навыки и документация

Новых навыков и плагинов не устанавливали. Для монтажа применялся уже установленный remotion-best-practices 4.0.547, для регрессий и доступности — browser-qa и accessibility. Они покрывают нужные задачи вместе с Playwright, axe и FFmpeg. Изучены каталоги [Remotion Skills](https://github.com/remotion-dev/skills) и [OpenAI Skills](https://github.com/openai/skills). Дубли не добавлялись, настройки AGENTS.md не менялись.

Использовались официальные руководства по [Remotion](https://www.remotion.dev/docs/), [параметрам рендера](https://www.remotion.dev/docs/cli/render), [Playwright](https://playwright.dev/docs/intro), [записи браузера](https://playwright.dev/docs/videos), [FFmpeg](https://ffmpeg.org/documentation.html), [Piper](https://github.com/OHF-Voice/piper1-gpl) и [ElevenLabs](https://elevenlabs.io/docs/).

## Права на материалы и инструменты

- Логотип, акварельная иллюстрация и изображение яблока взяты из assets проекта MELORA. Использованы в рамках задачи владельца. Отдельная проверка цепочки прав на старые материалы не проводилась.
- Музыку генерирует [music.py](../tools/product-video/scripts/narration/music.py). Мелодия и синтез написаны для обзора, сторонних семплов нет. Inter распространяется по SIL OFL 1.1.
- Озвучку синтезирует локальный [Piper GPL-3.0](https://github.com/OHF-Voice/piper1-gpl). Карточки [Denis medium](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/denis/medium/MODEL_CARD) и [Thorsten high](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/high/MODEL_CARD) указывают CC0 для наборов данных. Это обозначение относится к данным обучения. Сами модели и движок в репозитории и на странице не распространяются. Контрольные суммы моделей и конфигураций проверяет voice.py.
- [Условия Remotion](https://www.remotion.dev/pricing) предусматривают бесплатное использование для индивидуальных авторов и компаний до трёх человек. Если проект ведёт более крупная организация, владельцу необходимо проверить применимость лицензии. Размер команды не подтверждён. Платных лицензий не приобретали.
- React — MIT, Playwright — Apache-2.0. Команды используют локальную сборку FFmpeg с libx264. Бинарные файлы монтажных инструментов в поставку сайта не входят.

## Пробный прогон

- `npm.cmd run smoke` собрал тестовую композицию Test в MP4 1920×1080, 30 кадров за секунду, длительность 1 с. FFmpeg переместил метаданные в начало копии файла. Chromium открыл MP4 и выполнил play().
- В Remotion Studio проверена загрузка проекта и композиции Melora-ru. Сценарий Playwright записал две контрольные WebM 1280×800 и по 16 кадров 2560×1600 на язык. Обе записи открыты в Chromium.
- Синтезированы и проверены на слух примеры обеих дорожек с названием бренда, яблоком, лимонной кислотой и массовой долей. Для немецкого вступления скорректирована фонетика MELORA. Полная техническая проверка роликов приведена в [media.json](product-video/media.json).
- `npm.cmd audit` в корне и в инструментальном проекте не выявил уязвимостей. `python -m pip check` не выявил конфликтов установленных пакетов.
