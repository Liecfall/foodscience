# Черновик: раздел Datenschutz про AI-тренера

**Не опубликован.** Составлен Claude по коду 22.12.2026, юристом не проверен. На страницу `datenschutz/` переносится только после решения пунктов из конца файла.

## Deutsch

### MELORA Fit: KI-Coach (Beta, freiwillig)

Den KI-Coach kannst du nur angemeldet und als volljährige Person nutzen, und erst nach deiner gesonderten Einwilligung im Chat.

Wenn du eine Nachricht sendest, gehen an unsere Serverfunktion bei Supabase: deine Nachricht, bis zu sechs vorherige Zeilen des Chats, das heutige Datum und die Sprache. Die Funktion ergänzt aus deinem Fit-Profil Trainingserfahrung und Ausstattung und schickt diese Angaben zusammen mit deinem Text an den KI-Anbieter DeepSeek in China. Name, E-Mail-Adresse, Konto-ID, Ernährungstagebuch und Körpermaße aus der App werden nicht an DeepSeek übertragen. Was du selbst in den Chat schreibst, wird übertragen. Schreib deshalb keine Namen, Kontaktdaten oder Gesundheitsangaben.

Manche Anfragen, zum Beispiel zu Dosierungen, Medikamenten oder Essstörungen, beantwortet unser Server selbst, ohne sie an DeepSeek weiterzugeben.

China ist ein Drittland ohne Angemessenheitsbeschluss der EU. Dort ist kein dem europäischen Recht gleichwertiger Datenschutz sichergestellt, und Behörden können unter Umständen auf Daten zugreifen. Rechtsgrundlage ist deine ausdrückliche Einwilligung (Art. 6 Abs. 1 lit. a und Art. 49 Abs. 1 lit. a DSGVO). Du kannst sie im Fit-Profil jederzeit mit Wirkung für die Zukunft widerrufen.

Der Chatverlauf liegt nur im Arbeitsspeicher der geöffneten Seite und ist nach dem Neuladen weg. Auf unserem Server speichern wir zu jeder Anfrage an das Modell Zeitpunkt, Art der Anfrage, Anzahl der Tokens, Kosten, Dauer und gegebenenfalls einen Fehlercode, aber keinen Text. Diese Angaben begrenzen die Kosten und werden gelöscht, wenn du dein Konto löschst.

Der Coach schlägt Einträge nur vor. Ins Tagebuch oder ins Training wird erst geschrieben, wenn du den Knopf drückst. Antworten können falsch sein und sind kein medizinischer Rat.

## Русский (перевод)

### MELORA Fit: AI-тренер (бета, по желанию)

AI-тренером можно пользоваться только после входа в аккаунт, взрослым и после отдельного согласия в чате.

Когда вы отправляете сообщение, в нашу серверную функцию у Supabase уходят: само сообщение, до шести предыдущих реплик чата, сегодняшняя дата и язык. Функция добавляет из профиля Fit опыт тренировок и инвентарь и передаёт это вместе с вашим текстом провайдеру ИИ DeepSeek в Китае. Имя, адрес почты, номер аккаунта, дневник питания и замеры тела из приложения в DeepSeek не передаются. То, что вы сами пишете в чат, передаётся. Поэтому не пишите имена, контакты и сведения о здоровье.

На часть вопросов, например о дозах, лекарствах или расстройствах пищевого поведения, наш сервер отвечает сам и не передаёт их в DeepSeek.

Китай не признан ЕС страной с достаточным уровнем защиты данных. Защита, равная европейской, там не гарантирована, и власти при определённых условиях могут получить доступ к данным. Основание: ваше явное согласие (ст. 6 п. 1 (a) и ст. 49 п. 1 (a) GDPR). Отозвать его на будущее можно в любой момент в профиле Fit.

Переписка живёт только в памяти открытой страницы и после перезагрузки исчезает. На сервере по каждому запросу к модели хранятся время, вид запроса, число токенов, стоимость, длительность и, если была, код ошибки. Текст не хранится. Эти сведения нужны для ограничения расходов и удаляются вместе с аккаунтом.

Тренер только предлагает записи. В дневник и тренировки ничего не попадает, пока вы не нажмёте кнопку. Ответы могут быть неверными и не являются медицинским советом.

## Открыто до публикации

| Вопрос | Почему важно |
|---|---|
| Есть ли у DeepSeek договор обработки (ст. 28) и стандартные условия передачи | в их открытых документах не найдены |
| Годится ли согласие по ст. 49 как основание для передачи | это исключение задумано для разовых передач, для постоянной работы сервиса оно спорно; решает юрист |
| Сколько DeepSeek хранит тексты и учится ли на них | нужно узнать и дописать в текст, со ссылкой на их политику |
| Срок хранения записей о запросах | сейчас до удаления аккаунта; возможно, нужен срок короче |
| Оператор данных и контакт | берутся из остальной страницы Datenschutz |
