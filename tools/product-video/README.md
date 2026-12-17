# Обзор MELORA · RU / DE

Проект монтажа для Windows 11. Сайт использует только файлы из `assets/video/` и собственный плеер. Для просмотра не нужны Node, Python, Remotion или сторонний хостинг.

## Установка на новой машине

Понадобятся Node 22 LTS, Python 3.12 x64, FFmpeg и FFprobe с libx264, AAC и WebP. Версии и лицензии указаны в [отчёте о среде](../../docs/product-video-environment.md). Для отсутствующего FFmpeg подойдёт `winget install -e --id Gyan.FFmpeg --scope user`. После установки откройте новый PowerShell. Команды ниже выполняются из корня репозитория.

```powershell
npm.cmd ci
npx.cmd playwright install --no-shell chromium firefox webkit
Set-Location tools/product-video
npm.cmd ci
npx.cmd remotion browser ensure
$venv = "$env:LOCALAPPDATA\melora-video\piper"
if (!(Test-Path "$venv\Scripts\python.exe")) { py -3.12 -m venv $venv }
$env:Path = "$venv\Scripts;$env:Path"
$env:PYTHONUTF8 = "1"
python -m pip install --only-binary=:all: -r requirements.txt
ffmpeg -version
ffprobe -version
```

Переменные выше действуют в текущем окне. При новом запуске верните путь к Python этого окружения. Скрипт проверяет SHA-256 моделей и конфигураций, скачивает отсутствующие файлы в `%LOCALAPPDATA%\melora-video`. Можно задать `MELORA_VOICES` для другого каталога. Не подменяйте голос без проверки лицензии и произношения. Каталог голосов Piper лежит в `scripts/narration/voice.py` (`VOICES`). Выбор: `$env:MELORA_VOICE_RU = "ru-irina"` или `$env:MELORA_VOICE_DE = "de-thorsten-neutral"` перед `npm.cmd run narrate`; пробные записи всех вариантов можно синтезировать так же, как в `tmp/voice-samples/`. После озвучки `narrate` запускает `timing.py`: субтитры заканчиваются сразу после речи, а не в конце слота.

## Повторный монтаж

В каталоге `tools/product-video` выполните по порядку

```powershell
npm.cmd run smoke
npm.cmd run capture
npm.cmd run prepareAssets
npm.cmd run narrate
npm.cmd run poster
npm.cmd run render:ru
npm.cmd run render:de
npm.cmd run verify
```

- Версия 3 — анимационный фильм на иллюстрациях бренда (`assets/melora-soft-vector/products`, копируются в `public/food` командой `prepareAssets`). Живой интерфейс виден только в финале: окно браузера с `public/<язык>/home.png`, его делает `npm.cmd run capture`. Если интерфейс главной не менялся, `capture` можно пропустить.
- `scripts/narration/script.json` содержит начало, конец и обе реплики (21 реплика, необязательный пятый элемент — множитель темпа по языкам). `scripts/narration/make_timeline.py` пишет `timeline.json`: старты сцен, именованные моменты анимации (их читает `src/Overview.jsx`) и список звуковых эффектов (их читает `sfx.py`). Меняя реплику, сверьте с ней моменты в `make_timeline.py`. `narrate` собирает всё по порядку: таймлайн, голос Piper, `timing.py` (конец речи для субтитров и момент каждой плашки финала в `public/<язык>-pills.json`), музыку, эффекты и сведение с приглушением музыки под голосом. Если текст не укладывается в интервал, сократите реплику. Проверьте слухом имена и числа. Небольшие различия синтеза при повторном запуске возможны.
- В `src/Overview.jsx` восемь сцен: вопрос, MELORA и поиск, калории, порция, сравнение, блюдо, добавка E330, финал. Все числа считаются из данных сайта на 100 г (`FOOD` в начале файла). Для просмотра обеих композиций выполните `npm.cmd run studio`. Постер без языка рисует композиция `Poster`.
- Рендер создаёт немой мастер в `tmp/`, затем подставляет WAV и кодирует MP4 с Fast Start. При замене только звука или настроек сжатия используйте `npm.cmd run optimize:ru` и `npm.cmd run optimize:de`. Для новой озвучки сначала повторите `prepareAssets` и `narrate`. Выходные файлы в `../../assets/video/` перезаписываются. Проверка считывает весь поток и пишет [media.json](../../docs/product-video/media.json).
- Кэш, модели, зависимости, WAV, исходные кадры и контрольные записи в коммит не включаются.

## Проверка главной страницы

Из корня репозитория в чистом каталоге сравнения

```powershell
git archive --format=zip -o tools/product-video/tmp/base.zip 93511d0
Expand-Archive -LiteralPath tools/product-video/tmp/base.zip -DestinationPath tools/product-video/tmp/base
node tools/product-video/scripts/qa.cjs
npm.cmd run check
npm.cmd test
npm.cmd run test:browser
```

Для повторной проверки с тем же эталоном достаточно последних четырёх команд. Для CI без Google Chrome задайте `$env:CHROMIUM_PATH = node -p "require('playwright').chromium.executablePath()"`. Если Git на Windows заменил LF на CRLF в статическом справочнике, выполняйте проверки в свежем checkout с `git -c core.autocrlf=false clone ...`. Генератор сверяет файлы побайтно.

QA использует временный сервер на 127.0.0.1 с HTTP Range. Результаты, снимки до и после и открытые диалоги лежат в [docs/product-video](../../docs/product-video/). Для проверки макета без медиаданных доступен флаг `--layout-only`. Для ручной проверки поднимите сайт из корня через `python -m http.server 8777 --bind 127.0.0.1` и откройте http://127.0.0.1:8777/. На главной выберите «Смотреть обзор», затем ▶. Проверьте CC, громкость и Escape. Переключите язык и откройте «Video ansehen».
