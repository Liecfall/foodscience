const storage = window.MeloralabStore || localStorage;


const T={
ru:{menuTitle:"Меню",menuProducts:"Продукты",menuProductsDesc:"Каталог и поиск",menuCalculator:"Калькулятор КБЖУ",menuCalculatorDesc:"Расчёт порции и дневник питания",menuLabels:"Как читать этикетку",menuLabelsDesc:"Состав и аллергены",menuCategories:"Категории",menuCategoriesDesc:"Группы продуктов",menuNotes:"Мой блокнот",menuNotesDesc:"Личные заметки на устройстве",menuAbout:"О проекте",menuAboutDesc:"Что такое MELORA",menuFoot:"MELORA · знания о продуктах",menuTea:"Спешл фор Настюша",menuTeaDesc:"Чайная коллекция и рекомендации",
navProducts:"Продукты",mobileHome:"Главная",mobileCatalog:"Каталог",mobileCalc:"КБЖУ",mobileTea:"Чай",diaryShort:"Дневник",navLabels:"Этикетки",navNutrition:"Пищевая ценность",navAbout:"О проекте",eyebrow:"Еда — понятнее, чем кажется",heroTitle:"Ты ешь.<br><em>Мы анализируем.</em>",heroLead:"Продукты без секретов и цифры без лишних вопросов.",homeSearch:"Поиск RU / DE",homeNutrition:"Расчёт КБЖУ",homeTea:"100 видов чая",heroCalculator:"Калькулятор КБЖУ",diaryTotal:"Всего в дневнике",dayToday:"Сегодня",dayYesterday:"Вчера",explore:"Открыть энциклопедию ↘",labelButton:"Как читать этикетку",promise:"Понятно. Практично. С опорой на источники.",intro:"Справочные данные — не замена этикетке конкретного продукта.",catalogTitle:"Энциклопедия продуктов",catalogDesc:"Ищи продукты по названию, категории или немецкому переводу. Открой карточку, чтобы увидеть подробности.",reset:"Сбросить",all:"Все продукты",dairy:"Молочные",meat:"Мясо и птица",fish:"Рыба",grain:"Зерновые",fruit:"Овощи и фрукты",other:"Другое",labelKicker:"Полезный навык",labelTitle:"Читай этикетку увереннее.",labelDesc:"Три пункта, которые помогут понять упаковку и сравнить похожие продукты.",label1:"Список ингредиентов",label1d:"Ингредиенты обычно перечислены по убыванию массы на момент использования при производстве.",label2:"Аллергены",label2d:"Проверь выделенные аллергены и предупреждения. Не полагайся только на один фрагмент упаковки.",label3:"Пищевая ценность",label3d:"Для сравнения смотри значения на 100 г или 100 мл, а не только на порцию.",nutritionTitle:"Пищевая ценность",nutritionDesc:"Выбери продукт и массу порции. Калькулятор пересчитает ориентировочные значения из карточки.",calcTitle:"Калькулятор порции",calcDesc:"Расчёт по справочным значениям на 100 г.",food:"Продукт",grams:"Масса порции, г",compareTitle:"Как сравнивать продукты?",compareDesc:"Сравнение корректно, когда показатели приведены к одной основе.",compare1:"Сравнивай похожие категории продуктов.",compare2:"Используй значения на 100 г или 100 мл.",compare3:"Учитывай способ приготовления: сырой и готовый продукт могут отличаться.",compare4:"Проверяй состав конкретной упаковки.",categoriesTitle:"Категории",categoriesDesc:"Выбери группу, чтобы отфильтровать каталог.",aboutTitle:"Знания о еде без лишнего шума.",aboutDesc:"MELORA — независимый образовательный проект о пищевых продуктах. Мы объясняем термины и помогаем ориентироваться в маркировке.",trustTitle:"Как мы работаем с данными",trust1:"Справочные значения обозначаются как ориентировочные.",trust2:"Данные конкретного бренда нужно сверять с его упаковкой.",trust3:"Информация о безопасности не заменяет официальные рекомендации и требования.",scopeTitle:"Что будет дальше",scopeDesc:"Будущие обновления расширят список продуктов, справочники и учебные материалы.",footer:"Знай, что ты ешь. Энциклопедия продуктов на русском и немецком.",aboutLink:"О проекте",labelLink:"Этикетки",protein:"Белки",fat:"Жиры",carbs:"Углеводы",energy:"Энергия",description:"Описание",allergens:"Аллергены и важные замечания",storage:"Хранение",production:"Как производят",sourceNote:"Пищевая ценность — ориентир на 100 г съедобной части. Значения могут различаться по сорту, бренду, рецептуре и обработке. Для точных данных проверяй упаковку или спецификацию производителя.",open:"Подробнее ↗",noResults:"Ничего не найдено. Попробуй другое название или категорию.",products:"продуктов",countLabel:"В каталоге",catDairy:"Молочные продукты",catMeat:"Мясо, птица и яйца",catFish:"Рыба и морепродукты",catGrain:"Зерновые и хлеб",catFruit:"Овощи и фрукты",catOther:"Прочие продукты",searchPlaceholder:"Овсянка, Milch, яблоко…",portionResult:"Пищевая ценность порции",kJ:"кДж",notebookTitle:"Мой блокнот",notebookDesc:"Записывай идеи, заметки и всё, что хочешь сохранить.",openNotebook:"Открыть блокнот ↗",notebookHint:"Пиши здесь всё, что захочешь. Текст автоматически сохраняется на этом устройстве.",clearFreeNotes:"Очистить текст",nutritionPanel:"Питание и КБЖУ",calcTab:"Калькулятор КБЖУ",accountLogin:"Аккаунт",accountAccess:"Войти или создать аккаунт",panelHint:"Выбери продукт и укажи массу порции — значения пересчитаются автоматически.",addDiary:"Добавить в дневник",diaryTitle:"Дневник питания",diaryEntries:"Записи по дням",diaryEmpty:"Пока нет сохранённых порций.",diarySaved:"Добавлено в дневник",panelOpen:"Открыть калькулятор КБЖУ",panelClose:"Закрыть панель",diaryClear:"Очистить дневник",diaryConfirm:"Очистить дневник питания?",legumes:"Бобовые, орехи и семена",oils:"Масла, соусы и специи",drinks:"Напитки",snacks:"Сладости и снеки",prepared:"Готовые блюда",favorites:"Избранное",addFavorite:"Добавить {product} в избранное",removeFavorite:"Удалить {product} из избранного",favoritesEmpty:"Здесь будут любимые продукты. Нажми на сердечко в карточке, чтобы сохранить продукт",favoriteStorageError:"Не удалось сохранить избранное в браузере. Изменения не сохранены.",favoriteIdError:"Этот продукт нельзя сохранить."},
de:{menuTitle:"Menü",menuProducts:"Lebensmittel",menuProductsDesc:"Katalog und Suche",menuCalculator:"Nährwertrechner",menuCalculatorDesc:"Portionsberechnung und Ernährungstagebuch",menuLabels:"Etiketten verstehen",menuLabelsDesc:"Zutaten und Allergene",menuCategories:"Kategorien",menuCategoriesDesc:"Lebensmittelgruppen",menuNotes:"Mein Notizbuch",menuNotesDesc:"Persönliche Notizen auf diesem Gerät",menuAbout:"Über das Projekt",menuAboutDesc:"Was ist MELORA?",menuFoot:"MELORA · Wissen über Lebensmittel",menuTea:"Special für Nastjuscha",menuTeaDesc:"Teesammlung und Empfehlungen",navProducts:"Produkte",mobileHome:"Start",mobileCatalog:"Katalog",mobileCalc:"Nährwerte",mobileTea:"Tee",diaryShort:"Tagebuch",navLabels:"Etiketten",navNutrition:"Nährwerte",navAbout:"Über MELORA",eyebrow:"Lebensmittel besser verstehen",heroTitle:"Du isst.<br><em>Wir analysieren.</em>",heroLead:"Lebensmittel ohne Geheimnisse und Zahlen ohne offene Fragen.",homeSearch:"Suche auf RU / DE",homeNutrition:"Nährwerte berechnen",homeTea:"100 Teesorten",heroCalculator:"Nährwertrechner",diaryTotal:"Tagebuch gesamt",dayToday:"Heute",dayYesterday:"Gestern",explore:"Enzyklopädie öffnen ↘",labelButton:"Etiketten verstehen",promise:"Verständlich. Praktisch. Quellenorientiert.",intro:"Richtwerte ersetzen nicht die Kennzeichnung eines konkreten Produkts.",catalogTitle:"Lebensmittel-Enzyklopädie",catalogDesc:"Suche nach Produktname, Kategorie oder russischer Bezeichnung. Öffne eine Karte für weitere Informationen.",reset:"Zurücksetzen",all:"Alle Produkte",dairy:"Milchprodukte",meat:"Fleisch & Geflügel",fish:"Fisch",grain:"Getreide",fruit:"Obst & Gemüse",other:"Weitere",labelKicker:"Alltagswissen",labelTitle:"Etiketten sicherer lesen.",labelDesc:"Drei Punkte helfen dir, Verpackungsangaben zu verstehen und ähnliche Produkte zu vergleichen.",label1:"Zutatenverzeichnis",label1d:"Zutaten werden üblicherweise nach abnehmendem Gewicht zum Zeitpunkt ihrer Verwendung aufgeführt.",label2:"Allergene",label2d:"Achte auf hervorgehobene Allergene und Warnhinweise. Verlasse dich nicht nur auf einen Ausschnitt der Verpackung.",label3:"Nährwertangaben",label3d:"Vergleiche Werte pro 100 g oder 100 ml und nicht nur pro Portion.",nutritionTitle:"Nährwerte",nutritionDesc:"Wähle ein Produkt und eine Portionsmenge. Der Rechner skaliert die Richtwerte aus dem Produktdatensatz.",calcTitle:"Portionsrechner",calcDesc:"Berechnung anhand von Richtwerten pro 100 g.",food:"Produkt",grams:"Portionsgewicht, g",compareTitle:"Lebensmittel vergleichen",compareDesc:"Ein Vergleich ist sinnvoll, wenn die Angaben auf derselben Grundlage beruhen.",compare1:"Vergleiche ähnliche Produktgruppen.",compare2:"Nutze Werte pro 100 g oder 100 ml.",compare3:"Berücksichtige die Zubereitung: rohe und gegarte Lebensmittel können sich unterscheiden.",compare4:"Prüfe die Angaben auf der konkreten Verpackung.",categoriesTitle:"Kategorien",categoriesDesc:"Wähle eine Gruppe, um den Katalog zu filtern.",aboutTitle:"Lebensmittelwissen ohne unnötige Komplexität.",aboutDesc:"MELORA ist ein unabhängiges Bildungsprojekt über Lebensmittel. Wir erklären Begriffe und helfen, Kennzeichnungen zu verstehen.",trustTitle:"Unser Umgang mit Daten",trust1:"Referenzwerte sind als Richtwerte gekennzeichnet.",trust2:"Markenspezifische Angaben müssen mit der Verpackung abgeglichen werden.",trust3:"Sicherheitsinformationen ersetzen keine offiziellen Empfehlungen oder Anforderungen.",scopeTitle:"Wie es weitergeht",scopeDesc:"Künftige Updates erweitern den Produktbestand und ergänzen die Nachschlagewerke und Lernmaterialien.",footer:"Wissen, was du isst. Lebensmittel-Enzyklopädie auf Russisch und Deutsch.",aboutLink:"Über MELORA",labelLink:"Etiketten",protein:"Eiweiß",fat:"Fett",carbs:"Kohlenhydrate",energy:"Energie",description:"Beschreibung",allergens:"Allergene und Hinweise",storage:"Lagerung",production:"Herstellung",sourceNote:"Nährwerte sind Richtwerte pro 100 g essbarem Anteil. Werte können je nach Sorte, Marke, Rezeptur und Verarbeitung variieren. Für genaue Angaben Verpackung oder Herstellerspezifikation prüfen.",open:"Details ↗",noResults:"Keine Treffer. Bitte ändere Suchbegriff oder Kategorie.",products:"Produkte",countLabel:"Im Katalog",catDairy:"Milchprodukte",catMeat:"Fleisch, Geflügel & Eier",catFish:"Fisch & Meeresfrüchte",catGrain:"Getreide & Brot",catFruit:"Obst & Gemüse",catOther:"Weitere Lebensmittel",searchPlaceholder:"Haferflocken, Milch, Apfel…",portionResult:"Nährwerte der Portion",kJ:"kJ",notebookTitle:"Mein Notizbuch",notebookDesc:"Schreibe Ideen, Notizen und alles auf, was du festhalten möchtest.",openNotebook:"Notizbuch öffnen ↗",notebookHint:"Schreibe hier, was du möchtest. Der Text wird automatisch auf diesem Gerät gespeichert.",clearFreeNotes:"Text löschen",nutritionPanel:"Ernährung & Nährwerte",calcTab:"Nährwertrechner",accountLogin:"Konto",accountAccess:"Anmelden oder Konto erstellen",panelHint:"Wähle ein Lebensmittel und gib die Portionsmenge ein — die Werte werden automatisch berechnet.",addDiary:"Zum Tagebuch hinzufügen",diaryTitle:"Ernährungstagebuch",diaryEntries:"Einträge nach Tagen",diaryEmpty:"Noch keine gespeicherten Portionen.",diarySaved:"Zum Tagebuch hinzugefügt",panelOpen:"Nährwertrechner öffnen",panelClose:"Panel schließen",diaryClear:"Tagebuch leeren",diaryConfirm:"Ernährungstagebuch leeren?",legumes:"Hülsenfrüchte, Nüsse & Samen",oils:"Öle, Soßen & Gewürze",drinks:"Getränke",snacks:"Süßes & Snacks",prepared:"Fertiggerichte",favorites:"Favoriten",addFavorite:"{product} zu den Favoriten hinzufügen",removeFavorite:"{product} aus den Favoriten entfernen",favoritesEmpty:"Hier findest du deine Lieblingsprodukte. Tippe auf das Herz auf einer Produktkarte, um ein Produkt zu speichern",favoriteStorageError:"Favoriten konnten nicht im Browser gespeichert werden. Die Änderung wurde nicht übernommen.",favoriteIdError:"Dieses Produkt kann nicht gespeichert werden."}
};
Object.assign(T.ru,{recentProducts:"Недавно добавленные",repeatPanel:"Повторить приём пищи",repeatSource:"День-источник",repeatTarget:"День назначения",diaryPrev:"Предыдущий день",diaryNext:"Следующий день",diaryToday:"Сегодня",diaryDate:"Дата",meal:"Приём пищи",mealChoose:"Выбери приём пищи",mealBreakfast:"Завтрак",mealLunch:"Обед",mealDinner:"Ужин",mealSnack:"Перекус",mealUnassigned:"Без категории",diaryWeek:"Неделя",weekPrev:"Предыдущая неделя",weekNext:"Следующая неделя",weekDaysWithEntries:"Дней с записями",weekNoEntries:"Нет записей",dayEmpty:"За этот день пока нет записей.",emptyAdd:"Добавить продукт",addProduct:"Добавить продукт",partial:"частично",unknown:"неизвестно",undated:"Записи без даты",edit:"Изменить",repeat:"Повторить",delete:"Удалить",save:"Сохранить",cancel:"Отмена",grams:"Масса порции, г",date:"Дата",massError:"Укажи массу больше 0 г. Подходит точка или запятая.",dateError:"Выбери корректную дату.",mealRequired:"Выбери приём пищи перед добавлением.",editNoBase:"У этой старой записи нет исходных показателей. Массу нельзя пересчитать; выбери продукт заново.",deleteConfirm:"Удалить эту запись?",saveError:"Не удалось сохранить. Изменения не сохранены.",storageError:"Дневник повреждён или недоступен. Исходные данные защищены от перезаписи.",unknownProduct:"Неизвестный продукт",recentEmpty:"Здесь появятся недавние продукты.",recentReselect:"Для старой записи не сохранились данные продукта. Выбери его в каталоге снова.",repeatConfirm:"Скопировать приём пищи",repeatDone:"Записи скопированы.",repeatNoEntries:"В выбранном приёме пищи нет записей.",repeatFields:"Укажи дату и приём пищи для источника и назначения.",repeatQuick:"Повторить вчерашний завтрак",goalNote:"Цель — общая настройка и не применяется задним числом.",goalTitle:"Цель калорий (необязательно)",goalLabel:"ккал в день",goalSave:"Сохранить цель",goalClear:"Убрать цель",goalValue:"Цель",goalUnset:"Цель не задана.",goalNoEntries:"Нет данных за этот день.",goalPartial:"Дневные данные неполные.",goalError:"Укажи цель от 1 до 100000 ккал."});Object.assign(T.de,{recentProducts:"Zuletzt hinzugefügt",repeatPanel:"Mahlzeit wiederholen",repeatSource:"Quelltag",repeatTarget:"Zieltag",diaryPrev:"Vorheriger Tag",diaryNext:"Nächster Tag",diaryToday:"Heute",diaryDate:"Datum",meal:"Mahlzeit",mealChoose:"Mahlzeit auswählen",mealBreakfast:"Frühstück",mealLunch:"Mittagessen",mealDinner:"Abendessen",mealSnack:"Snack",mealUnassigned:"Nicht zugeordnet",diaryWeek:"Woche",weekPrev:"Vorherige Woche",weekNext:"Nächste Woche",weekDaysWithEntries:"Tage mit Einträgen",weekNoEntries:"Keine Einträge",dayEmpty:"Für diesen Tag gibt es noch keine Einträge.",emptyAdd:"Lebensmittel hinzufügen",addProduct:"Lebensmittel hinzufügen",partial:"teilweise",unknown:"unbekannt",undated:"Einträge ohne Datum",edit:"Bearbeiten",repeat:"Wiederholen",delete:"Löschen",save:"Speichern",cancel:"Abbrechen",grams:"Portionsmenge, g",date:"Datum",massError:"Gib mehr als 0 g ein. Punkt oder Komma möglich.",dateError:"Wähle ein gültiges Datum.",mealRequired:"Wähle vor dem Hinzufügen eine Mahlzeit aus.",editNoBase:"Für diesen alten Eintrag fehlen Ausgangswerte. Die Menge kann nicht neu berechnet werden; wähle das Produkt erneut.",deleteConfirm:"Diesen Eintrag löschen?",saveError:"Speichern fehlgeschlagen; Änderung nicht übernommen.",storageError:"Tagebuch beschädigt oder nicht verfügbar. Quelldaten sind vor Überschreiben geschützt.",unknownProduct:"Unbekanntes Lebensmittel",recentEmpty:"Hier erscheinen zuletzt verwendete Produkte.",recentReselect:"Produktdaten des alten Eintrags fehlen. Bitte im Katalog erneut auswählen.",repeatConfirm:"Mahlzeit kopieren",repeatDone:"Einträge wurden kopiert.",repeatNoEntries:"Für diese Mahlzeit gibt es keine Einträge.",repeatFields:"Datum und Mahlzeit für Quelle und Ziel auswählen.",repeatQuick:"Frühstück von gestern wiederholen",goalNote:"Das Ziel ist eine allgemeine Einstellung und gilt nicht rückwirkend.",goalTitle:"Kalorienziel (optional)",goalLabel:"kcal pro Tag",goalSave:"Ziel speichern",goalClear:"Ziel entfernen",goalValue:"Ziel",goalUnset:"Kein Ziel festgelegt.",goalNoEntries:"Keine Tagesdaten.",goalPartial:"Tagesdaten sind unvollständig.",goalError:"Ziel zwischen 1 und 100000 kcal eingeben."});
Object.assign(T.ru,{more:"Ещё",moreTitle:"Ещё разделы",moreScience:"Наука о пище",moreTools:"Знания и инструменты",moreOther:"Дополнительно",moreTea:"Чайный уголок",moreNotebook:"Блокнот",moreAccount:"Аккаунт",moreHelp:"Как читать этикетку",moreAbout:"О проекте",portionCalculate:"Рассчитать порцию",portionHint:"Выбери массу — значения пересчитаются автоматически.",openDiary:"Открыть дневник",diaryIntro:"Записи за день, итоги и планирование питания в одном месте.",diaryFoot:"Расчёт ориентировочный. Для точных значений сверяйся с упаковкой продукта.",syncTitle:"Синхронизация",syncLocal:"Личные данные хранятся на этом устройстве.",syncAccount:"Войди в аккаунт, чтобы проверить статус синхронизации.",syncAccountConnected:"Аккаунт подключён.",syncWorking:"Синхронизация…",syncComplete:"Новые записи синхронизированы.",syncError:"Облачное сохранение не подтверждено.",noteSaved:"Сохранено на этом устройстве"});
Object.assign(T.ru,{overviewTitle:"Твой мир продуктов.",homePageTitle:"MELORA (MeloraLab) — энциклопедия продуктов и пищевой науки",overviewIntro:"MELORA — энциклопедия продуктов и пищевой науки на русском и немецком.",overviewSearch:"Найти продукт…",quickAccess:"Быстрый доступ",recentTitle:"Недавно просмотренные",clearHistory:"Очистить историю",allLink:"Все",allRecipes:"Все рецептуры",viewedEmpty:"Открой продукт, чтобы увидеть его здесь.",overviewFavoritesEmpty:"Добавь продукт в избранное — он появится здесь.",dishesEmpty:"Сохранённых блюд пока нет.",quickProducts:"Каталог продуктов",dishes:"Мои блюда",quickRecipesTitle:"Мои блюда",quickCalculatorTitle:"Калькулятор",quickDiary:"Открыть дневник",quickRecipes:"Создать или открыть",quickCalculator:"Рассчитать порцию",productsSuffix:"продуктов"});
Object.assign(T.de,{overviewTitle:"Deine Welt der Lebensmittel.",homePageTitle:"MELORA (MeloraLab) — Lebensmittellexikon",overviewIntro:"MELORA — Lexikon für Lebensmittel und Lebensmittelwissenschaft auf Deutsch und Russisch.",overviewSearch:"Lebensmittel suchen…",quickAccess:"Schnellzugriff",recentTitle:"Zuletzt angesehen",clearHistory:"Verlauf löschen",allLink:"Alle",allRecipes:"Alle Rezepte",viewedEmpty:"Öffne ein Produkt, um es hier zu sehen.",overviewFavoritesEmpty:"Füge ein Produkt zu den Favoriten hinzu.",dishesEmpty:"Noch keine gespeicherten Gerichte.",quickProducts:"Lebensmittelkatalog",dishes:"Meine Gerichte",quickRecipesTitle:"Meine Gerichte",quickCalculatorTitle:"Rechner",quickDiary:"Tagebuch öffnen",quickRecipes:"Erstellen oder öffnen",quickCalculator:"Portion berechnen",productsSuffix:"Produkte"});
Object.assign(T.ru,{panelOpened:"Открыт продукт: {name}",createDish:"Создать блюдо",backToCatalog:"Назад к каталогу",tabOverview:"Обзор",tabComposition:"Состав",tabTechnology:"Технология",tabStorage:"Хранение",tabSources:"Источники",aboutProduct:"О продукте",nutrition:"Пищевая ценность",kcalShort:"ккал",noExtraNutrients:"Дополнительных нутриентов в данных пока нет.",noData:"Нет данных",noExtraSources:"Подробные источники пока не указаны.",productNotFound:"Продукт не найден",productNotFoundHint:"Проверьте ссылку или вернитесь в каталог.",details:"Подробнее",tabsLabel:"Разделы продукта"});
Object.assign(T.de,{panelOpened:"Produkt geöffnet: {name}",createDish:"Gericht erstellen",backToCatalog:"Zurück zum Katalog",tabOverview:"Übersicht",tabComposition:"Zusammensetzung",tabTechnology:"Technologie",tabStorage:"Lagerung",tabSources:"Quellen",aboutProduct:"Über das Produkt",nutrition:"Nährwerte",kcalShort:"kcal",noExtraNutrients:"Weitere Nährstoffe liegen derzeit nicht vor.",noData:"Keine Angaben",noExtraSources:"Detaillierte Quellen sind noch nicht angegeben.",productNotFound:"Produkt nicht gefunden",productNotFoundHint:"Prüfe den Link oder kehre zum Katalog zurück.",details:"Details",tabsLabel:"Produktbereiche"});
Object.assign(T.ru,{tableComposition:"Состав",riNote:"Проценты: доля референсной суточной нормы ЕС для взрослых (Регламент 1169/2011). Это ориентир для этикеток, не личная потребность.",riTitle:"Доля референсной нормы ЕС",viewGrid:"Сетка",viewTable:"Таблица",catalogTableCaption:"Каталог продуктов MELORA — значения на 100 г",tableProduct:"Продукт",tableCategory:"Категория",tableEnergy:"Энергия, ккал",tableActions:"Действия",per100g:"на 100 г"});
Object.assign(T.de,{tableComposition:"Aufbau",riNote:"Prozentwerte: Anteil an der EU-Referenzmenge für Erwachsene (Verordnung 1169/2011). Das ist ein Richtwert für Etiketten, kein persönlicher Bedarf.",riTitle:"Anteil der EU-Referenzmenge",viewGrid:"Raster",viewTable:"Tabelle",catalogTableCaption:"MELORA-Lebensmittelkatalog — Werte pro 100 g",tableProduct:"Lebensmittel",tableCategory:"Kategorie",tableEnergy:"Energie, kcal",tableActions:"Aktionen",per100g:"pro 100 g"});
Object.assign(T.ru,{navScience:"Наука о пище",navFit:"Fit",navLab:"Lab · расчёты",navOverview:"Обзор",moreFavorites:"Избранное",moreCompare:"Сравнение",moreRecipes:"Мои блюда",moreLanguage:"Язык"});
Object.assign(T.de,{navScience:"Lebensmittelkunde",navFit:"Fit",navLab:"Lab · Rechner",navOverview:"Übersicht",moreFavorites:"Favoriten",moreCompare:"Vergleich",moreRecipes:"Meine Gerichte",moreLanguage:"Sprache"});
Object.assign(T.ru,{proteinShort:"Белки",fatShort:"Жиры",carbsShort:"Углеводы"});
Object.assign(T.de,{proteinShort:"Eiweiß",fatShort:"Fett",carbsShort:"KH"});
Object.assign(T.de,{more:"Mehr",moreTitle:"Weitere Bereiche",moreScience:"Lebensmittel\u00adkunde",moreTools:"Wissen & Werkzeuge",moreOther:"Weitere Angebote",moreTea:"Tee-Ecke",moreNotebook:"Notizbuch",moreAccount:"Konto",moreHelp:"Etiketten verstehen",moreAbout:"Über das Projekt",portionCalculate:"Portion berechnen",portionHint:"Wähle die Menge — die Werte werden automatisch berechnet.",openDiary:"Tagebuch öffnen",diaryIntro:"Tagebucheinträge, Tagesbilanz und Planung an einem Ort.",diaryFoot:"Die Berechnung ist ein Richtwert. Für genaue Werte bitte die Verpackung prüfen.",syncTitle:"Synchronisierung",syncLocal:"Persönliche Daten werden auf diesem Gerät gespeichert.",syncAccount:"Melde dich an, um den Synchronisierungsstatus zu prüfen.",syncAccountConnected:"Konto verbunden.",syncWorking:"Synchronisierung…",syncComplete:"Neue Einträge wurden synchronisiert.",syncError:"Cloud-Speicherung wurde nicht bestätigt.",noteSaved:"Auf diesem Gerät gespeichert"});
Object.assign(T.ru, {
  calculatorSearch: "Найти продукт…", calculatorEmpty: "Ничего не найдено. Попробуй другое название.",
  calculatorPer100: "На 100 г: {kcal}", calculatorSelected: "Выбрано: {product}",
  calculatorChooseProduct: "Выбери продукт из результатов поиска.",
  calculatorMassError: "Укажи массу больше 0 и не более 5000 г. Подходит точка или запятая.",
  calculatorNeedMass: "Укажи массу порции", calculatorNoDate: "Дата не выбрана",
  calculatorNoMeal: "Приём пищи не выбран", calculatorAddAnother: "Добавить ещё продукт",
  calculatorSaved: "Добавлено в дневник: {portion}.", massUnit: "г"
});
Object.assign(T.de, {
  calculatorSearch: "Lebensmittel suchen…", calculatorEmpty: "Keine Treffer. Versuche es mit einem anderen Namen.",
  calculatorPer100: "Pro 100 g: {kcal}", calculatorSelected: "Ausgewählt: {product}",
  calculatorChooseProduct: "Wähle ein Lebensmittel aus den Suchergebnissen.",
  calculatorMassError: "Gib mehr als 0 und höchstens 5000 g ein. Punkt oder Komma sind möglich.",
  calculatorNeedMass: "Portionsgewicht eingeben", calculatorNoDate: "Kein Datum ausgewählt",
  calculatorNoMeal: "Keine Mahlzeit ausgewählt", calculatorAddAnother: "Weiteres Lebensmittel hinzufügen",
  calculatorSaved: "Zum Tagebuch hinzugefügt: {portion}.", massUnit: "g"
});
Object.assign(T.ru, {
  heroFindFood: "Найти продукт", skipToCatalog: "Перейти к содержимому", compareStartHint: "Выбери 2–3 продукта кнопкой сравнения на карточках или в таблице.", catalogSearchIntro: "Ищи по названию, категории или описанию.",
  catalogSearchLabel: "Поиск продуктов", catalogClearSearch: "Очистить поиск",
  catalogOptionsTitle: "Фильтры и вид", catalogViewLabel: "Вид каталога", recipeFiles: "Импорт / экспорт", overviewSearchSubmit: "Найти",
  catalogAllCategories: "Все категории", catalogSort: "Сортировка", catalogSortName: "По названию",
  catalogSortAll: "Все", catalogSortPopular: "Популярные", catalogSortPopularHint: "Сначала — подборка базовых продуктов MELORA.",
  catalogSortCalories: "По калориям ↓ (на 100 г)", catalogSortProtein: "По белку ↓ (на 100 г)",
  catalogClearFilters: "Очистить фильтры", catalogRemoveCategory: "Убрать категорию",
  catalogRemoveCategoryName: "Убрать категорию «{name}»", catalogEmptyQuery: "По запросу «{query}» ничего не найдено.",
  catalogEmptyHint: "Попробуй другое название, категорию или слово из описания.", catalogEmptyFilters: "Нет продуктов с этими фильтрами.",
  catalogShowAll: "Искать также вне избранного", catalogFoundOne: "Найдено: {count} продукт",
  catalogFoundFew: "Найдено: {count} продукта", catalogFoundMany: "Найдено: {count} продуктов"
});
Object.assign(T.de, {
  heroFindFood: "Produkt finden", skipToCatalog: "Zum Inhalt springen", compareStartHint: "Wähle 2–3 Lebensmittel über die Vergleichsschaltfläche auf den Karten oder in der Tabelle.", catalogSearchIntro: "Suche nach Name, Kategorie oder Beschreibung.",
  catalogSearchLabel: "Produkte suchen", catalogClearSearch: "Suche leeren",
  catalogOptionsTitle: "Filter & Ansicht", catalogViewLabel: "Katalogansicht", recipeFiles: "Import / Export", overviewSearchSubmit: "Suchen",
  catalogAllCategories: "Alle Kategorien", catalogSort: "Sortierung", catalogSortName: "Nach Name",
  catalogSortAll: "Alle", catalogSortPopular: "Beliebte Produkte", catalogSortPopularHint: "Zuerst eine MELORA-Auswahl aus Grundnahrungsmitteln.",
  catalogSortCalories: "Nach Kalorien ↓ (pro 100 g)", catalogSortProtein: "Nach Eiweiß ↓ (pro 100 g)",
  catalogClearFilters: "Filter zurücksetzen", catalogRemoveCategory: "Kategorie entfernen",
  catalogRemoveCategoryName: "Kategorie „{name}“ entfernen", catalogEmptyQuery: "Keine Treffer für „{query}“.",
  catalogEmptyHint: "Versuche einen anderen Namen, eine Kategorie oder ein Wort aus der Beschreibung.", catalogEmptyFilters: "Keine Produkte für diese Filter.",
  catalogShowAll: "Auch außerhalb der Favoriten suchen", catalogFoundOne: "{count} Produkt gefunden",
  catalogFoundMany: "{count} Produkte gefunden"
});
Object.assign(T.ru, {
  productVideoOpen: "Смотреть обзор",
  productVideoTitle: "Обзор MELORA",
  productVideoError: "Не удалось загрузить видео."
});
Object.assign(T.de, {
  productVideoOpen: "Video ansehen",
  productVideoTitle: "MELORA im Überblick",
  productVideoError: "Das Video konnte nicht geladen werden."
});

let lang=window.MeloraLang==="de"?"de":"ru";
const FILTERS_KEY="foodlab-filters-v1";
let savedFilters={};try{savedFilters=JSON.parse(storage.getItem(FILTERS_KEY)||"{}")||{}}catch{}
function saveFilters(patch){savedFilters={...savedFilters,...patch};try{storage.setItem(FILTERS_KEY,JSON.stringify(savedFilters))}catch{}}
const validProductCats=["all","dairy","meat","fish","grain","fruit","other","legumes","oils","drinks","snacks","prepared"];
let activeCat=validProductCats.includes(savedFilters.productCategory)?savedFilters.productCategory:"all",favoritesOnly=savedFilters.favoritesOnly===true;const $=s=>document.querySelector(s),t=k=>T[lang][k]||k,esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const { listProducts, normalizeSortMode, readSortMode, saveSortMode } = window.MeloralabCatalogLogic;
let catalogSortMode = normalizeSortMode();
try { catalogSortMode = readSortMode(window.sessionStorage); } catch { /* Session storage can be unavailable. */ }

function setCatalogSort(mode) {
  catalogSortMode = normalizeSortMode(mode);
  try { saveSortMode(window.sessionStorage, catalogSortMode); } catch { /* Keep the choice in memory. */ }
}

function fobj(a){return{id:a[0],cat:a[1],emoji:a[2],ru:a[3],de:a[4],descRu:a[5],descDe:a[6],p:a[7],fat:a[8],carb:a[9],cal:a[10],allRu:a[11],allDe:a[12],storeRu:a[13],storeDe:a[14],procRu:a[15],procDe:a[16]}}
const data=(window.MELORALAB_FOODS||[]).map(fobj),catKey={dairy:"dairy",meat:"meat",fish:"fish",grain:"grain",fruit:"fruit",other:"other",legumes:"legumes",oils:"oils",drinks:"drinks",snacks:"snacks",prepared:"prepared"};
// Lists and pickers skip the second id of a food kept twice; lookups by id still use `data`.
const listed = data.filter(food => !window.MeloraAliases.isAlias(food.id));
const categoryNames = { ...catKey, dairy: "catDairy", meat: "catMeat", fish: "catFish", grain: "catGrain", fruit: "catFruit", other: "catOther" };

const searchCategoryLabels = Object.fromEntries(Object.entries(categoryNames).map(([id, key]) =>
  [id, [T.ru[key], T.de[key], T.ru[catKey[id]], T.de[catKey[id]]].join(" ")]
));

const FAVORITES_KEY="foodlab-favorites-v1";
function readFavorites(){try{const saved=JSON.parse(storage.getItem(FAVORITES_KEY)||"null");if(!saved||saved.version!==1||!Array.isArray(saved.items))return [];const seen=new Set(),items=[];for(const item of saved.items){if(item?.source!=="catalog"||typeof item.id!=="string"||!item.id.trim()||!data.some(f=>f.id===item.id.trim()))continue;const id=item.id.trim();if(!seen.has(id)){seen.add(id);items.push({source:"catalog",id})}}return items}catch{return []}}
let favoriteItems=readFavorites();
function setFavoritesStatus(key=""){const el=$("#favoritesStatus");if(el)el.textContent=key?t(key):""}
function favoriteKey(f){return "catalog:"+String(f?.id||"")}
function favoriteProducts(){
  const ids = new Set(favoriteItems.map(item => item.id));
  return data.filter(product => ids.has(product.id)).map(product => ({ ...product, _favoriteKey: favoriteKey(product) }));
}
function findProductByKey(key){const resolved=window.MeloraKeys?.resolve(key);if(resolved){const product=data.find(f=>f.id===resolved.id);if(product)return product}return (openProductRecord&&openProductKey===key)?openProductRecord:null}
function heartSvg(filled){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 4.9a5.1 5.1 0 0 0-7.2 0L12 5.9l-1-1a5.1 5.1 0 0 0-7.2 7.2l1 1L12 21l7.2-7.9 1-1a5.1 5.1 0 0 0 0-7.2Z"'+(filled?' fill="currentColor"':' fill="none"')+'></path></svg>'}
function favoriteButton(f,extra=""){const key=f._favoriteKey||favoriteKey(f),saved=favoriteItems.some(x=>favoriteKey(x)===(key)),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru),label=t(saved?"removeFavorite":"addFavorite").replace("{product}",name);return '<button type="button" class="favorite-btn '+extra+'" data-favorite-key="'+esc(key)+'" aria-pressed="'+saved+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+heartSvg(saved)+'</button>'}
function updateFavoritesToggle(){const button=$("#favoritesToggle");if(!button)return;const total=favoriteItems.length;button.classList.toggle("active",favoritesOnly);button.setAttribute("aria-pressed",String(favoritesOnly));button.innerHTML=heartSvg(favoritesOnly)+'<span>'+esc(t("favorites"))+'</span><span class="favorites-count" id="favoritesCount">'+total+'</span>'}
function commitFavorites(next){try{storage.setItem(FAVORITES_KEY,JSON.stringify({version:1,items:next}));favoriteItems=next;setFavoritesStatus();window.dispatchEvent(new Event('meloralab:favorites-changed'));return true}catch{setFavoritesStatus("favoriteStorageError");return false}}
function normalizeFavoriteEntry(entry){return typeof entry?.id==="string"&&data.some(f=>f.id===entry.id)?{source:"catalog",id:entry.id}:null}
function toggleFavoriteEntry(entry,focusIndex=0){const record=normalizeFavoriteEntry(entry);if(!record){setFavoritesStatus("favoriteIdError");return false}const key=favoriteKey(record),present=favoriteItems.some(x=>favoriteKey(x)===key),modalWasOpen=$("#modal").classList.contains("show");const next=present?favoriteItems.filter(x=>favoriteKey(x)!==key):[...favoriteItems,record];if(!commitFavorites(next))return false;render();if(modalWasOpen&&openProductKey){openProduct(openProductKey);$("#modalContent").querySelector(".modal-favorite")?.focus();return true}const buttons=[...document.querySelectorAll(".favorite-btn")].filter(b=>b.offsetParent!==null);const target=buttons.find(b=>b.dataset.favoriteKey===key);if(target){target.focus();return true}($("#favoritesToggle")||$("#catalogTitle"))?.focus();return true}

const firstRoute = () => document.documentElement.classList.contains("first-route");
function productsCount(n){const f=lang==="de"?{one:"Produkt",other:"Produkte"}:{one:"продукт",few:"продукта",many:"продуктов"};return n+" "+(f[new Intl.PluralRules(lang).select(n)]||f.many||f.other)}
function portions(n){const f=lang==="de"?{one:"Portion",other:"Portionen"}:{one:"порция",few:"порции",many:"порций"};return n+" "+(f[new Intl.PluralRules(lang).select(n)]||f.many||f.other)}
const metricFormats={};function displayMetric(value,digits=1){return Number.isFinite(value)?(metricFormats[lang+digits]||=new Intl.NumberFormat(lang,{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:false})).format(value):"—"}function scaledMetric(value,m,digits=1){return Number.isFinite(value)?displayMetric(value*m,digits):"—"}
// A number with its unit in the page language; an unknown value is a dash without a unit.
function withUnit(value,unit,digits=1){return Number.isFinite(value)?displayMetric(value,digits)+" "+t(unit):"—"}
const productIllustrations={chicken:"../chicken.png",egg:"../egg.png",salmon:"../salmon.png"};
const foodIconGroups=[
 ["poultry.png",["🍗","🦃","🦆"]],["beef.png",["🥩"]],["processed-meat.png",["🥓","🍖","🌭"]],
 ["../egg.png",["🥚"]],
 ["salmon.png",["🐟"]],["fish-seafood.png",["🐠","🦐","🦪","🦀","🦞","🍣"]],
 ["dairy.png",["🥛","🥣","🧈"]],["cheese.png",["🧀"]],["bakery.png",["🍞","🥯","🥐","🥨","🍘"]],
 ["grains.png",["🌾","🍚","🍝"]],["apple-pear.png",["🍎","🍐","🍏","🍈","🍌","🥝","🥭","🍍","🍑","🍒"]],
 ["berries-citrus.png",["🍊","🍋","🍓","🫐","🍇","🍉"]],
 ["vegetables.png",["🥦","🥕","🥒","🍅","🧅","🥬","🍄","🧄","🌶️","🌿"]],
 ["legumes.png",["🫘","🫛","🧆"]],["nuts-seeds.png",["🌰","🥜","🌱","🎃","🌻","🟣","🟤","🟠","🟢","🔴","🟥"]],
 ["olive-oil.png",["🫒","🫗"]],["prepared.png",["🍟","🍕","🍿","🍲","🥙","🌮"]],
 ["coffee.png",["☕"]],["tea.png",["🍵"]],["juice.png",["🧃"]],["water.png",["🥤","🧊"]],
 ["honey.png",["🍯","🍁"]],["spices.png",["🥄"]],["pickles-sauce.png",["🥫","🫙"]],
 ["avocado-coconut.png",["🥑","🥥"]],["corn.png",["🌽"]],["peppers-eggplant.png",["🫑","🍆"]],
 ["potatoes.png",["🥔","🍠"]],["salad.png",["🥬"]],["dumplings-flatbread.png",["🥟"]],
 ["sushi.png",["🍣"]],["pancakes.png",["🥞"]],["ice-cream.png",["🍨"]],["prepared.png",["🍫","🍪","🍬"]]
];
const emojiIllustrations=Object.fromEntries(foodIconGroups.flatMap(([file,emojis])=>emojis.map(emoji=>[emoji,file])));
function productArt(f, priority = false) {
  const soft = window.MeloraImages?.product(f.id);
  const legacy = productIllustrations[f.id] || emojiIllustrations[f.emoji];
  const src = soft || (legacy ? `assets/meloralab-watercolor/icons/${legacy}` : "");
  if (!src) return `<span class="product-icon-fallback">${esc(f.emoji || "📦")}</span>`;
  const loading = priority ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<img class="product-art${soft ? " product-art--soft" : ""}" src="${src}" alt="" width="256" height="256" ${loading} decoding="${priority ? "sync" : "async"}">`;
}
function renderCatalogControls(query, count, filteredOf = null) {
  const categoryActive = activeCat !== "all";
  const allCategories = $("#catalogAllCategories");
  allCategories.classList.toggle("active", !categoryActive);
  allCategories.setAttribute("aria-pressed", String(!categoryActive));
  document.querySelectorAll(".category[data-jump]").forEach(button => {
    const active = button.dataset.jump === activeCat;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  updateFavoritesToggle();
  const sort = $("#catalogSort");
  sort.value = catalogSortMode;
  $("#catalogOptionsStatus").textContent = [catalogSortMode !== "all" ? sort.options[sort.selectedIndex]?.textContent : "", catalogView === "table" ? t("viewTable") : ""].filter(Boolean).join(" · ");
  const popular = catalogSortMode === "popular";
  $("#catalogSortHint").hidden = !popular;
  if (popular) sort.setAttribute("aria-describedby", "catalogSortHint");
  else sort.removeAttribute("aria-describedby");
  $("#catalogClearSearch").hidden = !$("#search").value;
  $("#catalogActiveFilters").hidden = !categoryActive && !favoritesOnly;
  $("#catalogCategoryToken").hidden = !categoryActive;
  $("#catalogFavoritesToken").hidden = !favoritesOnly;
  if (categoryActive) {
    const name = t(categoryNames[activeCat]);
    $("#catalogCategoryName").textContent = name;
    $("#catalogCategoryToken").setAttribute("aria-label", t("catalogRemoveCategoryName").replace("{name}", () => name));
  }

  const plural = new Intl.PluralRules(lang).select(count);
  const key = plural === "one" ? "catalogFoundOne" : plural === "few" ? "catalogFoundFew" : "catalogFoundMany";
  let countText = t(key).replace("{count}", count.toLocaleString(lang));
  // With a nutrient filter on: how many of the products that match the search and category it kept.
  if (filteredOf !== null) countText += " · " + t("macroCountFiltered").replace("{count}", count.toLocaleString(lang)).replace("{total}", filteredOf.toLocaleString(lang));
  if ($("#count").textContent !== countText) $("#count").textContent = countText;
  $("#catalogEmpty").hidden = count !== 0;
  if (count) return;
  const emptyFavorites = favoritesOnly && !favoriteItems.length;
  $("#catalogEmptyTitle").textContent = query ? t("catalogEmptyQuery").replace("{query}", () => query)
    : t(emptyFavorites ? "favoritesEmpty" : "catalogEmptyFilters");
  $("#catalogEmptyHint").hidden = !query;
  $("#catalogEmptyCategory").hidden = !categoryActive;
  $("#catalogEmptySearch").hidden = !query;
  $("#catalogEmptyFavorites").hidden = !favoritesOnly;
}

const comparison = createComparison({products: data, nameOf: food => food[lang], art: productArt, escape: esc,
 language: () => lang, calculate: (id, trigger) => window.MeloralabNavigation.openCalculator({productId:id, cardKey:"catalog:"+id, focusMass:true, trigger})});
const CATALOG_VIEW_KEY="melora-catalog-view-v1";
 function readCatalogView(){try{return localStorage.getItem(CATALOG_VIEW_KEY)==="table"?"table":"grid"}catch{return "grid"}}
 let catalogView=readCatalogView();
 function catalogTable(products){
  const rows=products.map(f=>{const key=f._favoriteKey||favoriteKey(f),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru),cat=t(catKey[f.cat]||"catOther");
   return '<tr data-product-key="'+esc(key)+'"><th scope="row"><button type="button" class="table-open" data-open-product><span class="table-art">'+productArt(f)+'</span><span class="table-name">'+esc(name)+'</span></button></th><td>'+esc(cat)+'</td><td>'+esc(displayMetric(f.cal,0))+'</td><td>'+esc(displayMetric(f.p,1))+'</td><td>'+esc(displayMetric(f.fat,1))+'</td><td>'+esc(displayMetric(f.carb,1))+'</td><td class="table-strip">'+(window.MeloralabRasterUI?window.MeloralabRasterUI.strip(f,window.MELORA_NUTRIENTS?.[f.id]):"")+'</td><td class="table-actions">'+favoriteButton(f)+comparison.compactButton(f)+'</td></tr>';}).join("");
  return (window.MeloralabRasterUI?'<div class="table-key">'+window.MeloralabRasterUI.keyLine(lang)+'</div>':'')+'<table class="catalog-table"><caption>'+esc(t("catalogTableCaption"))+'</caption><thead><tr><th scope="col">'+esc(t("tableProduct"))+'</th><th scope="col">'+esc(t("tableCategory"))+'</th><th scope="col">'+esc(t("tableEnergy"))+' <small>'+esc(t("per100g"))+'</small></th><th scope="col">'+esc(t("proteinShort"))+'</th><th scope="col">'+esc(t("fatShort"))+'</th><th scope="col">'+esc(t("carbsShort"))+'</th><th scope="col" class="table-strip">'+esc(t("tableComposition"))+'</th><th scope="col"><span class="visually-hidden">'+esc(t("tableActions"))+'</span></th></tr></thead><tbody>'+rows+'</tbody></table>';
 }
 function syncCatalogView(){const grid=$("#catalogViewGrid"),table=$("#catalogViewTable");if(grid)grid.setAttribute("aria-pressed",String(catalogView!=="table"));if(table)table.setAttribute("aria-pressed",String(catalogView==="table"));}
 function setCatalogView(mode){catalogView=mode==="table"?"table":"grid";try{localStorage.setItem(CATALOG_VIEW_KEY,catalogView)}catch{}syncCatalogView();render();}
let catalogDirty = true;
function render(){
 comparison.refresh();
 // The dashboard and other routes do not need hundreds of hidden product cards.
 if ($("#home").hidden) { catalogDirty = true; return; }
 catalogDirty = false;
 const query = $("#search").value.trim();
 const products = listProducts(favoritesOnly ? favoriteProducts() : listed, {
   query, category: activeCat, sortMode: catalogSortMode, language: lang, categoryLabels: searchCategoryLabels,
   macros: macroActive() ? macroState() : null
 });
 renderMacroControls();
 const withoutMacros = macroActive() ? listProducts(favoritesOnly ? favoriteProducts() : listed, {
   query, category: activeCat, sortMode: "all", language: lang, categoryLabels: searchCategoryLabels, macros: null
 }).length : null;
 renderCatalogControls(query, products.length, withoutMacros);
 renderLateBlocks();
 if (window.MeloraNutrientExplorer) {
   const nutrientNames = ((window.MELORA_NUTRIENT_LABELS || {})[lang] || {}).names || {};
   window.MeloraNutrientExplorer.refresh({ data: listed, lang, nameOf: key => nutrientNames[key] || key });
 }
  const cards=catalogView==="grid" ? products.map((f,index)=>{
  const key=f._favoriteKey||favoriteKey(f),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru);
   return `<article class="product" data-id="${esc(f.id)}" data-product-key="${esc(key)}" data-food-category="${esc(f.cat || "other")}"><div class="prod-top"><span class="emoji">${productArt(f, index < 2)}</span><span class="prod-tools">${favoriteButton(f)}${comparison.compactButton(f)}</span></div><span class="tag">${esc(t(catKey[f.cat]||"catOther"))}</span><h3><button type="button" class="product-open" data-open-product><span class="product-open-text">${esc(name)}</span></button></h3>${f.brand?`<div class="sub">${esc(f.brand)}</div>`:""}${window.MELORA_NUTRIENTS && window.MELORA_NUTRIENTS[f.id] ? '<span class="extended-badge">' + esc(((window.MELORA_NUTRIENT_LABELS || {})[lang] || {}).extended || "Расширенные данные") + '</span>' : ""}<div class="macros"><div class="macro"><strong>${withUnit(f.p,"massUnit")}</strong><span>${t("proteinShort")}</span></div><div class="macro"><strong>${withUnit(f.fat,"massUnit")}</strong><span>${t("fatShort")}</span></div><div class="macro"><strong>${withUnit(f.carb,"massUnit")}</strong><span>${t("carbsShort")}</span></div><div class="macro"><strong>${displayMetric(f.cal,0)}</strong><span>${t("diaryKcalUnit")}</span></div></div></article>`;
 }).join("") : "";
  const grid = $("#products");
  if (document.documentElement.classList.contains("catalog-start")) {
    // Reconcile the small static row with the current data, keeping loaded images in place.
    const template = document.createElement("template");
    template.innerHTML = cards;
    for (const card of Array.from(grid.children)) {
      if (card.isEqualNode(template.content.firstElementChild)) template.content.firstElementChild.remove();
      else card.remove();
    }
    grid.append(template.content);
    document.documentElement.classList.remove("catalog-start");
  } else grid.innerHTML=cards;
  $("#products").hidden=catalogView!=="grid";
  $("#productsTableWrap").innerHTML=catalogView==="table"?catalogTable(products):"";
  $("#productsTableWrap").hidden=catalogView!=="table";
  syncCatalogView();
 }
function renderSelect(){let s=$("#foodSelect"),old=s.value;s.innerHTML=listed.map(f=>`<option value="${f.id}">${esc(lang==="ru"?f.ru:f.de)}</option>`).join("");if(data.some(f=>f.id===old))s.value=old;calc();localizeCalculator()}
function calc(){let f=data.find(x=>x.id===$("#foodSelect").value)||data[0],g=Math.max(0,Math.min(5000,Number($("#grams").value)||0)),m=g/100;$("#result").innerHTML=`<small>${t("portionResult")} · ${g} ${t("massUnit")}</small><strong>${scaledMetric(f.cal,m,0)} ${t("diaryKcalUnit")}</strong><small>${scaledMetric(f.cal,m*4.184,0)} ${t("kJ")}</small><div class="macros"><div class="macro"><strong>${scaledMetric(f.p,m)} ${t("massUnit")}</strong><span>${t("protein")}</span></div><div class="macro"><strong>${scaledMetric(f.fat,m)} ${t("massUnit")}</strong><span>${t("fat")}</span></div><div class="macro"><strong>${scaledMetric(f.carb,m)} ${t("massUnit")}</strong><span>${t("carbs")}</span></div></div>`}
let openProductKey="",openProductRecord=null;
const modalFocus = window.MeloralabModalFocus;
function openProduct(key, trigger = document.activeElement){let f=findProductByKey(key)||(openProductRecord&&openProductKey===key?openProductRecord:null),ru=lang==="ru";if(!f)return;const switched=openProductKey!==key;openProductKey=key;openProductRecord=f;$("#modalContent").dataset.foodCategory=f.cat||"other";$("#modalContent").innerHTML=`<div class="kicker">${t(catKey[f.cat]||"catOther")}</div><div class="workspace-modal-art">${productArt(f)}</div><div class="modal-title-row"><h2 class="modal-title" id="modalTitle">${esc(ru?(f.ru||f.de):(f.de||f.ru))}</h2>${favoriteButton(f,"modal-favorite")}</div><div class="modal-sub">${esc(ru?(f.de||f.ru):(f.ru||f.de))}</div><div class="modal-cols"><div><h4>${t("description")}</h4><p>${esc(ru?(f.descRu||""):(f.descDe||""))}</p><h4>${t("allergens")}</h4><p>${esc(ru?(f.allRu||""):(f.allDe||""))}</p><h4>${t("storage")}</h4><p>${esc(ru?(f.storeRu||""):(f.storeDe||""))}</p></div><div><h4>${t("energy")} · 100 ${t("massUnit")}</h4><table class="nutri-table"><tr data-part="energy"><td>${t("energy")}</td><td>${withUnit(f.cal,"diaryKcalUnit",0)}</td></tr><tr data-part="protein"><td>${t("protein")}</td><td>${withUnit(f.p,"massUnit")}</td></tr><tr data-part="fat"><td>${t("fat")}</td><td>${withUnit(f.fat,"massUnit")}</td></tr><tr data-part="carb"><td>${t("carbs")}</td><td>${withUnit(f.carb,"massUnit")}</td></tr></table><h4 style="margin-top:18px">${t("production")}</h4><p>${esc(ru?(f.procRu||""):(f.procDe||""))}</p></div></div><div class="disclaimer">${esc(t("sourceNote"))}</div><div class="modal-actions">${comparison.cardButton(f)}<button type="button" class="btn" data-modal-portion>${t("portionCalculate")}</button><button type="button" class="btn ghost" data-modal-details>${t("details") || "Подробнее"}</button></div>`;
  const modal = $("#modal"), wasOpen = modal.classList.contains("show");
  document.querySelectorAll("[data-product-key]").forEach(card => card.classList.toggle("workspace-selected", card.dataset.productKey === key));
  window.MeloraOverview?.remember(key);
  if (wasOpen) {
    // Desktop: another card replaces the content in place. Focus stays where the user is; a screen reader hears the new name.
    if (switched) {
      modal.querySelector(".modal-box").scrollTop = 0;
      $("#productPanelStatus").textContent = t("panelOpened").replace("{name}", f[lang] || f.ru || f.de);
    }
    return;
  }
  panelTrigger = trigger;
  modal.removeAttribute("aria-hidden");
  modal.classList.add("show");
  setPanelMode();
  $("#closeModal").focus();
}
// At 1024 px and wider the panel is a side column next to a working catalog (region); below that it stays a modal dialog.
const panelDesktop = window.matchMedia("(min-width: 1024px)");
let panelTrigger = null;
function setPanelMode() {
  const modal = $("#modal"), desktop = panelDesktop.matches;
  modal.setAttribute("role", desktop ? "region" : "dialog");
  if (desktop) modal.removeAttribute("aria-modal"); else modal.setAttribute("aria-modal", "true");
  if (!modal.classList.contains("show")) return;
  document.body.classList.toggle("product-modal-open", !desktop);
  if (desktop) modalFocus.release(modal); else modalFocus.open(modal, panelTrigger);
}
panelDesktop.addEventListener("change", setPanelMode);
setPanelMode();
$("#modalContent").addEventListener("click", event => {
  const compare = event.target.closest("[data-compare-id]");
  if (compare) { comparison.change(compare.dataset.compareId); return; }
  const details = event.target.closest("[data-modal-details]");
  if (details) { const id = openProductRecord?.id || openProductKey; closeProduct(); if (id) window.MeloraProductPage?.open(id); return; }
  const portion = event.target.closest("[data-modal-portion]");
  if (!portion) return;
  const id = openProductRecord?.id || openProductKey;
  closeProduct();
  if (id) window.MeloralabNavigation.openCalculator({ productId: id, grams: 100, trigger: portion });
});
function closeProduct({ restoreFocus = true } = {}) {
  const modal = $("#modal");
  if (!modal.classList.contains("show")) return;
  const trigger = modalFocus.release(modal) || panelTrigger;
  panelTrigger = null;
  const card = [...document.querySelectorAll("[data-product-key]")].find(item => item.dataset.productKey === openProductKey)?.querySelector("[data-open-product]");
  // The desktop panel can switch products, so focus goes back to the card that is open now, not the first one.
  if (restoreFocus) modalFocus.focus(...(panelDesktop.matches ? [card, trigger] : [trigger, card]), $("#favoritesToggle"));
  $("#productPanelStatus").textContent = "";
  modal.classList.remove("show");
  document.querySelectorAll(".workspace-selected").forEach(card => card.classList.remove("workspace-selected"));
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("product-modal-open");
}
function categoryCards(){let cats=[["dairy","dairy.png","catDairy"],["meat","poultry.png","catMeat"],["fish","fish-seafood.png","catFish"],["grain","grains.png","catGrain"],["fruit","vegetables.png","catFruit"],["legumes","legumes.png","legumes"],["oils","olive-oil.png","oils"],["drinks","juice.png","drinks"],["snacks","ice-cream.png","snacks"],["prepared","prepared.png","prepared"],["other","honey.png","catOther"]];$("#categoryGrid").setAttribute("aria-label",lang==="ru"?"Категории продуктов":"Produktkategorien");$("#categoryGrid").innerHTML=cats.map(([c,icon,k])=>`<button type="button" class="category${activeCat===c?" active":""}" data-jump="${c}" aria-pressed="${activeCat===c}"><span class="category-art" aria-hidden="true"><img src="assets/meloralab-watercolor/icons/${icon}" alt="" loading="lazy"></span><strong><span class="catalog-check" aria-hidden="true">✓</span>${t(k)}</strong><span>${productsCount(listed.filter(f=>f.cat===c).length)}</span></button>`).join("")}
const defaultDescription = document.querySelector('meta[name="description"]').content;
function localizeMetadata() {
  const title = t("homePageTitle");
  const description = lang === "de"
    ? "MELORA (MeloraLab) – Lebensmittellexikon auf Deutsch und Russisch mit Nährwerten, Allergenen, Zusatzstoffen, Lebensmitteltechnologien und Rezepturen."
    : defaultDescription;
  document.title = title;
  document.querySelector('meta[name="description"]').content = description;
  document.querySelector('meta[property="og:title"]').content = title;
  document.querySelector('meta[property="og:description"]').content = description;
  document.querySelector('meta[property="og:locale"]').content = lang === "de" ? "de_DE" : "ru_RU";
}
function setLang(n){lang=n;try{storage.setItem("foodlab-lang",n)}catch{}document.documentElement.lang=n;$("#accountBtn").setAttribute("aria-label",t("accountAccess"));$("#accountBtn").setAttribute("title",t("accountAccess"));document.querySelectorAll("[data-t]").forEach(e=>{const value=t(e.dataset.t);if(e.textContent!==value)e.textContent=value});document.querySelectorAll("[data-html]").forEach(e=>e.innerHTML=t(e.dataset.html));document.querySelectorAll("[data-aria-label-"+n+"]").forEach(e=>e.setAttribute("aria-label",e.dataset["ariaLabel"+n[0].toUpperCase()+n.slice(1)]));$("#search").placeholder=t("searchPlaceholder");$("#freeNotes").placeholder=lang==="ru"?$("#freeNotes").dataset.placeholderRu:$("#freeNotes").dataset.placeholderDe;$("#langBtn").textContent=n==="ru"?"DE / RU":"RU / DE";localizeMetadata();categoryCards();render();renderSelect();localizeDiarySelects();drawDiary();window.dispatchEvent(new Event("meloralab:account-language"));if($("#modal").classList.contains("show")&&openProductKey)openProduct(openProductKey)}
function setCatalogFilters(category, favoriteFilter) {
  const same = activeCat === category && favoritesOnly === favoriteFilter;
  activeCat = category;
  favoritesOnly = favoriteFilter;
  saveFilters({ productCategory: activeCat, favoritesOnly });
  setFavoritesStatus();
  // The tab bar calls this on every tap of "Каталог"; rebuilding ~340 cards that already show this filter only costs time.
  if (same && !catalogDirty) return;
  render();
}

Object.assign(T.ru,{macroFilterTitle:"Фильтр по нутриентам (на 100 г)",macroProtein:"Белки, не меньше",macroFat:"Жиры, не больше",macroCarb:"Углеводы, не больше",macroReset:"Сбросить фильтр",macroOff:"Любые",macroCountFiltered:"по фильтру: {count} из {total}",macroActiveCount:"Активных фильтров: {count}"});
Object.assign(T.de,{macroFilterTitle:"Filter nach Nährstoffen (pro 100 g)",macroProtein:"Eiweiß, mindestens",macroFat:"Fett, höchstens",macroCarb:"Kohlenhydrate, höchstens",macroReset:"Filter zurücksetzen",macroOff:"Alle",macroCountFiltered:"nach Filter: {count} von {total}",macroActiveCount:"Aktive Filter: {count}"});
// Macro filter (per 100 g). Protein is a minimum (0 = off); fat and carbs are maximums (at the slider end = off).
const macroSliders = { protein: $("#macroProtein"), fat: $("#macroFat"), carb: $("#macroCarb") };
const macroSaved = savedFilters.macroFilter || {};
const macroLimit = {
  protein: Math.min(40, Math.max(0, Math.round(Number(macroSaved.minProtein) || 0))),
  fat: Number.isFinite(macroSaved.maxFat) ? Math.min(60, Math.max(0, Math.round(macroSaved.maxFat))) : 60,
  carb: Number.isFinite(macroSaved.maxCarb) ? Math.min(80, Math.max(0, Math.round(macroSaved.maxCarb))) : 80
};
macroSliders.protein.value = macroLimit.protein;
macroSliders.fat.value = macroLimit.fat;
macroSliders.carb.value = macroLimit.carb;
function macroState() {
  return {
    minProtein: macroLimit.protein,
    maxFat: macroLimit.fat >= 60 ? null : macroLimit.fat,
    maxCarb: macroLimit.carb >= 80 ? null : macroLimit.carb
  };
}
function macroActive() {
  const state = macroState();
  return state.minProtein > 0 || state.maxFat !== null || state.maxCarb !== null;
}
// A slider at its "off" end means no limit: 0 for the protein minimum, the maximum for fat and carbs.
function macroIsOff(key) {
  return key === "protein" ? macroLimit.protein <= 0 : macroLimit[key] >= Number(macroSliders[key].max);
}
function renderMacroControls() {
  const unit = t("massUnit");
  let activeCount = 0;
  for (const [key, outputId] of [["protein", "macroProteinOut"], ["fat", "macroFatOut"], ["carb", "macroCarbOut"]]) {
    const slider = macroSliders[key], off = macroIsOff(key);
    const text = off ? t("macroOff") : `${macroLimit[key]} ${unit}`;
    if (!off) activeCount++;
    $("#" + outputId).textContent = text;
    slider.setAttribute("aria-valuetext", text);
    const [min, max] = slider.closest(".macro-filter-item").querySelectorAll(".macro-scale span");
    min.textContent = `0 ${unit}`;
    max.textContent = `${slider.max} ${unit}`;
  }
  $("#macroReset").classList.toggle("is-idle", activeCount === 0);
  const badge = $("#catalogOptionsBadge"), [count, label] = badge.children;
  badge.hidden = activeCount === 0;
  count.textContent = String(activeCount);
  label.textContent = t("macroActiveCount").replace("{count}", activeCount);
}
function onMacroInput(key, value) {
  macroLimit[key] = Math.round(Number(value) || 0);
  saveFilters({ macroFilter: macroState() });
  renderMacroControls();
  render();
}
macroSliders.protein.addEventListener("input", event => onMacroInput("protein", event.target.value));
macroSliders.fat.addEventListener("input", event => onMacroInput("fat", event.target.value));
macroSliders.carb.addEventListener("input", event => onMacroInput("carb", event.target.value));
$("#macroReset").addEventListener("click", () => {
  macroLimit.protein = 0; macroLimit.fat = 60; macroLimit.carb = 80;
  macroSliders.protein.value = 0; macroSliders.fat.value = 60; macroSliders.carb.value = 80;
  saveFilters({ macroFilter: macroState() });
  renderMacroControls();
  render();
});
renderMacroControls();
$("#langBtn").onclick = () => setLang(lang === "ru" ? "de" : "ru");
$("#search").addEventListener("input", () => {
  saveFilters({ productQuery: $("#search").value });
  render();
});
$("#catalogSort").addEventListener("change", event => {
  setCatalogSort(event.target.value);
  render();
});
$("#favoritesToggle").addEventListener("click", () => setCatalogFilters(activeCat, !favoritesOnly));
$("#categoryGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-jump]");
  if (!button) return;
  setCatalogFilters(button.dataset.jump, favoritesOnly);
});
$("#catalog").addEventListener("click", event => {
  const action = event.target.closest("[data-catalog-action]")?.dataset.catalogAction;
  if (action === "search") {
    $("#search").value = "";
    saveFilters({ productQuery: "" });
    render();
    $("#search").focus({ preventScroll: true });
  } else if (action === "favorites") {
    setCatalogFilters(activeCat, false);
    $("#favoritesToggle").focus({ preventScroll: true });
  } else if (action === "category" || action === "filters") {
    setCatalogFilters("all", action === "category" && favoritesOnly);
    ($("#catalogOptions").open ? $("#catalogAllCategories") : $("#catalogOptions summary")).focus({ preventScroll: true });
  }
});
function catalogClick(e){const compare=e.target.closest("[data-compare-id]");if(compare){comparison.change(compare.dataset.compareId);return}let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const list=[...$("#products").querySelectorAll(".favorite-btn")],index=list.indexOf(fav),entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,index);return}if(e.target.closest("[data-calculate-product]"))return;let card=e.target.closest("[data-product-key]");if(card)openProduct(card.dataset.productKey,card.querySelector("[data-open-product]"))};// Touch fallback: iOS can swallow the first tap's click when the card has a :hover state; pointerup still arrives (a scroll ends in pointercancel).
{ let down = null;
  const touchOpen = event => {
    const card = event.target.closest?.("[data-product-key]");
    if (!card || !card.closest("#products, #productsTableWrap") || event.target.closest('[data-compare-id],[data-favorite-key],[data-calculate-product],a,input,select,textarea,button:not([data-open-product])')) return;
    const key = card.dataset.productKey, opener = card.querySelector("[data-open-product]");
    setTimeout(() => { if (openProductKey !== key || !$("#modal").classList.contains("show")) openProduct(key, opener); }, 60);
  };
  document.addEventListener("pointerdown", event => { down = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null; }, true);
  document.addEventListener("pointerup", event => {
    if (down && event.pointerType === "touch" && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 10 && event.timeStamp - down.at < 600) touchOpen(event);
    down = null;
  }, true); }
$("#products").onclick=catalogClick;$("#productsTableWrap").onclick=catalogClick;$("#catalogViewGrid").onclick=()=>setCatalogView("grid");$("#catalogViewTable").onclick=()=>setCatalogView("table");$("#modalContent").onclick=e=>{let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,0)}};$("#foodSelect").onchange=calc;$("#grams").oninput=calc;$("#closeModal").onclick=closeProduct;$("#modal").onclick=e=>{if(e.target===$("#modal"))closeProduct()};$("#year").textContent=new Date().getFullYear();
const FREE_NOTE_KEY="foodlab-free-notes-v1";
const freeNotes=$("#freeNotes");
let noteWriteFailed = false;
let notesScope = window.MeloralabAccountSync?.getState()?.scope ?? null;
function setNoteWriteFailure(failed) {
  if (noteWriteFailed === failed) return;
  noteWriteFailed = failed;
  window.dispatchEvent(new CustomEvent("meloralab:notes-write-state", { detail: { failed } }));
}
function saveFreeNotes() {
  try {
    storage.setItem(FREE_NOTE_KEY, freeNotes.value);
    setNoteWriteFailure(false);
  } catch {
    setNoteWriteFailure(true);
  }
}
function refreshFreeNotes(force = false) {
  if (noteWriteFailed && !force) return;
  if (force) setNoteWriteFailure(false);
  try {
    const saved = storage.getItem(FREE_NOTE_KEY) || "";
    if (freeNotes.value !== saved) freeNotes.value = saved;
    setNoteWriteFailure(false);
  } catch {
    if (force) freeNotes.value = "";
    setNoteWriteFailure(true);
  }
}
refreshFreeNotes();
window.addEventListener("meloralab:account-data-loaded", () => {
  const scope = window.MeloralabAccountSync?.getState()?.scope ?? null;
  refreshFreeNotes(scope !== notesScope);
  notesScope = scope;
  reloadFavorites();
});
window.addEventListener("storage", event => {
  if (event.key === null || event.key.endsWith(FREE_NOTE_KEY)) refreshFreeNotes();
  if (event.key === null || event.key.endsWith(FAVORITES_KEY)) reloadFavorites();
});
function reloadFavorites() {
  const nextFavorites = readFavorites();
  if (JSON.stringify(nextFavorites) !== JSON.stringify(favoriteItems)) {
    favoriteItems = nextFavorites;
    render();
    if ($("#modal").classList.contains("show") && openProductKey) openProduct(openProductKey);
  }
}
$("#clearFreeNotes").addEventListener("click",()=>{
 if(!freeNotes.value)return;
 if(confirm(lang==="ru"?"Очистить весь текст блокнота?":"Den gesamten Notiztext löschen?")){freeNotes.value="";saveFreeNotes();freeNotes.focus()}
});
freeNotes.addEventListener("input",saveFreeNotes);


Object.assign(T.ru, {
  diaryMacros: "Белки, жиры, углеводы", diaryKcalUnit: "ккал",
  diaryUndoAction: "Отменить", diaryDeletedOne: "Запись удалена.", diaryDeletedMany: "Записи удалены.",
  diaryDeleteConfirmed: "Удаление уже сохранено в аккаунте. Отмена восстановит запись на устройстве.",
  diaryDeleteBatchConfirmed: "Удаление одной или нескольких записей уже сохранено в аккаунте. Отмена восстановит их на устройстве.",
  diaryRestored: "Запись восстановлена.", diaryRestoredMany: "Записи восстановлены.",
  diaryEditChanged: "Эта запись изменилась, пока ты её редактировал. Нажми «Отмена» и открой запись заново."
});
Object.assign(T.de, {
  diaryMacros: "Eiweiß, Fett und Kohlenhydrate", diaryKcalUnit: "kcal",
  diaryUndoAction: "Rückgängig", diaryDeletedOne: "Eintrag gelöscht.", diaryDeletedMany: "Einträge gelöscht.",
  diaryDeleteConfirmed: "Die Löschung wurde bereits im Konto gespeichert. Rückgängig stellt den Eintrag auf diesem Gerät wieder her.",
  diaryDeleteBatchConfirmed: "Mindestens eine Löschung wurde bereits im Konto gespeichert. Rückgängig stellt die Einträge auf diesem Gerät wieder her.",
  diaryRestored: "Eintrag wiederhergestellt.", diaryRestoredMany: "Einträge wiederhergestellt.",
  diaryEditChanged: "Der Eintrag wurde während der Bearbeitung geändert. Brich ab und öffne den Eintrag erneut."
});
Object.assign(T.ru, {
  manualAdd: "Добавить вручную", manualTitle: "Запись вручную", manualBack: "Назад к калькулятору",
  manualMass: "Масса порции, г (необязательно)", manualName: "Название", manualEnergy: "Калории, ккал", manualOptional: "{label}, г (необязательно)",
  manualNameError: "Введи название длиной от 1 до 80 символов.",
  manualEnergyError: "Введи число больше 0 и не больше 10 000 ккал.",
  manualMacroError: "Введи число от 0 до 1 000 г или оставь поле пустым.",
  manualLabel: "Введено вручную", manualSaved: "В дневник добавлено: {name}.",
  diaryClearCount: "Удалить все записи из дневника ({count})? Удаление можно отменить.",
  weekDailyEnergy: "Калории по дням", weekKeyPartial: "калории указаны не у всех записей", weekKeyNone: "нет данных", macroScale: "Шкала 0–100 г", weekDate: "День", weekEntries: "Записи", weekSum: "Сумма за неделю", weekAverage: "Среднее за дни с записями",
  weekFrequent: "Частые продукты", weekHighest: "День с максимумом калорий", weekLowest: "День с минимумом калорий",
  weekGoalCount: "Дней в пределах цели", weekKnownEnergy: "Учитываются дни с полными данными о калориях.",
  weekUnknownEnergy: "Нет дней с полными данными о калориях."
});
Object.assign(T.de, {
  manualAdd: "Manuell hinzufügen", manualTitle: "Manueller Eintrag", manualBack: "Zurück zum Rechner",
  manualMass: "Portionsgewicht, g (optional)", manualName: "Bezeichnung", manualEnergy: "Kalorien, kcal", manualOptional: "{label}, g (optional)",
  manualNameError: "Gib eine Bezeichnung mit 1 bis 80 Zeichen ein.",
  manualEnergyError: "Gib einen Wert über 0 und bis zu 10.000 kcal ein.",
  manualMacroError: "Gib einen Wert zwischen 0 und 1.000 g ein oder lass das Feld leer.",
  manualLabel: "Manuell eingetragen", manualSaved: "Zum Tagebuch hinzugefügt: {name}.",
  diaryClearCount: "Alle Einträge im Tagebuch löschen ({count})? Du kannst die Löschung rückgängig machen.",
  weekDailyEnergy: "Kalorien pro Tag", weekKeyPartial: "nicht alle Einträge mit Kalorien", weekKeyNone: "keine Daten", macroScale: "Skala 0–100 g", weekDate: "Tag", weekEntries: "Einträge", weekSum: "Wochensumme", weekAverage: "Durchschnitt an Tagen mit Einträgen",
  weekFrequent: "Häufige Lebensmittel", weekHighest: "Tag mit den meisten Kalorien", weekLowest: "Tag mit den wenigsten Kalorien",
  weekGoalCount: "Tage im Zielbereich", weekKnownEnergy: "Berücksichtigt werden Tage mit vollständigen Kalorienangaben.",
  weekUnknownEnergy: "Keine Tage mit vollständigen Kalorienangaben."
});
const diaryStorage = window.MeloralabDiaryStorage;
const diaryUndo = window.MeloralabDiaryUndo;
const diaryEditBaselines = new WeakMap();
let diaryUndoFeedback = "";
let diaryScope = window.MeloralabAccountSync?.getState()?.scope ?? null;
const { searchProducts, massValue, validDiaryDate, validatePortion, calculatePortion } = window.MeloralabCalculatorLogic;
let diaryDay=localDayKey(),weekShift=0,diaryBlocked=false,diaryGoal=null,repeatBusy=false,lastRepeatKey="",lastRepeatAt=0;
function localDayKey(date=new Date()){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0")}
function legacyDate(x){if(validDiaryDate(x.day))return x.day;const m=String(x.date||"").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);if(!m)return null;const d=m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");return validDiaryDate(d)?d:null}
function diaryId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():"d-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
function diaryMigration() {
  try {
    diaryStorage.migrateDiary(storage, entry => ({
      ...entry,
      id: typeof entry.id === "string" && entry.id.trim() ? entry.id : diaryId(),
      day: legacyDate(entry),
      meal: diaryStorage.isMeal(entry.meal) ? entry.meal : null,
      source: entry.source || null
    }));
  } catch {
    diaryBlocked = true;
  }
}
function readDiary() {
  if (!diaryBlocked) {
    try { return diaryStorage.readDiary(storage); }
    catch { diaryBlocked = true; }
  }
  errMsg(t("storageError"));
  return [];
}
function saveDiary(entries) {
  if (diaryBlocked) return false;
  try { diaryStorage.writeDiary(storage, entries); return true; }
  catch { return false; }
}
function dayOf(x){return validDiaryDate(x.day)?x.day:legacyDate(x)}
function stepDay(day,n){const [y,m,d]=day.split("-").map(Number),x=new Date(y,m-1,d);x.setDate(x.getDate()+n);return localDayKey(x)}
function mealText(k){return t(({breakfast:"mealBreakfast",lunch:"mealLunch",dinner:"mealDinner",snack:"mealSnack",none:"mealUnassigned"})[k]||"mealUnassigned")}
function sourceFor(f){
  if (f.dishPer100) return { source: "dish", productId: f.id, per100: { ...f.dishPer100 } };
  return {source:"catalog",productId:String(f.id),per100:{kcal:Number.isFinite(f.cal)?f.cal:null,p:Number.isFinite(f.p)?f.p:null,fat:Number.isFinite(f.fat)?f.fat:null,carb:Number.isFinite(f.carb)?f.carb:null}}}
function recalcEntry(entry, grams) {
  const per100 = entry.source?.per100;
  return per100 ? calculatePortion(per100, grams) : null;
}
function diaryEntryAmount(entry) {
  const parts = [];
  if (Number.isFinite(entry.grams)) parts.push(formatMass(entry.grams));
  if (Number.isFinite(entry.kcal)) parts.push(entry.kcal.toLocaleString(lang, { maximumFractionDigits: 1 }) + " " + t("diaryKcalUnit"));
  return parts.join(" · ") || "—";
}

function entryMarkup(entry){
  const id = esc(entry.id);
  const name = esc(entry.name || t("unknownProduct"));
  const macros = diaryMetricLine(weekLogic.totals([entry]));
  return `<div class="diary-item">
    <div class="diary-item-heading"><strong>${name}</strong><small>${diaryEntryAmount(entry)}</small>${entry.source === "manual" ? `<small>${t("manualLabel")}</small>` : ""}</div>
    <details class="diary-item-macros"><summary>${t("diaryMacros")}</summary><small>${macros}</small></details>
    <div class="diary-item-actions">
      <button type="button" data-edit="${id}">${t("edit")}</button>
      ${diaryStorage.canRepeat(dayOf(entry), entry.meal) ? `<button type="button" data-copy-entry="${id}">${t("repeat")}</button>` : ""}
      <button type="button" data-delete="${id}">${t("delete")}</button>
    </div>
  </div>`;
}
const diaryMetrics = [["kcal", "energy"], ["p", "protein"], ["fat", "fat"], ["carb", "carbs"]];
const weekLogic = window.MeloralabWeekLogic;
const weekContainer = $("#diaryWeek");
let weekCacheKey = "", weekCacheMarkup = "";
let repeatDefaultDay = "";

function formatDiaryMetric(metric, unit) {
  const value = metric.value === null ? "—" : metric.value.toLocaleString(lang, { maximumFractionDigits: 1 });
  return value + (metric.value === null ? "" : " " + t(unit)) + (metric.partial ? " · " + t("partial") : "");
}

function diaryMetricLine(metrics, type) {
  return diaryMetrics.filter(([key]) => type === "all" || key !== "kcal")
    .map(([key, label]) => (key === "kcal" ? "" : t(label) + " ") +
      formatDiaryMetric(metrics[key], key === "kcal" ? "diaryKcalUnit" : "massUnit")).join(" · ");
}

function weekDateText(day) {
  return new Date(day + "T12:00:00").toLocaleDateString(lang, {
    weekday: "short", day: "numeric", month: "numeric"
  });
}

// Only the marks that are on the chart are explained.
function weekChartKey(week) {
  const items = [
    diaryGoal ? '<li><i class="week-key-goal"></i>' + esc(t("goalValue")) + "</li>" : "",
    week.days.some(day => day.totals.kcal.partial && day.totals.kcal.value !== null) ? '<li><i class="week-key-partial"></i>' + esc(t("weekKeyPartial")) + "</li>" : "",
    week.days.some(day => day.totals.kcal.value === null) ? "<li>— " + esc(t("weekKeyNone")) + "</li>" : ""
  ].join("");
  return items ? '<ul class="week-chart-key">' + items + "</ul>" : "";
}

function renderDiaryWeek(entries) {
  if (!weekContainer.closest("details").open) return;
  const dated = entries.flatMap(entry => {
    const day = dayOf(entry);
    return day ? [day === entry.day ? entry : { ...entry, day }] : [];
  });
  const key = JSON.stringify([lang, diaryDay, weekShift, diaryGoal, dated]);
  if (key === weekCacheKey) return;
  weekCacheKey = key;
  const week = weekLogic.summarizeWeek(dated, diaryDay, weekShift, diaryGoal);
  const range = weekDateText(week.days[0].day) + " – " + weekDateText(week.days[6].day);
  const nav = `<div class="week-head">
    <button id="weekPrev" type="button" aria-label="${esc(t("weekPrev"))}">‹</button>
    <strong>${esc(range)}</strong>
    <button id="weekNext" type="button" aria-label="${esc(t("weekNext"))}">›</button>
  </div><p>${t("weekDaysWithEntries")}: ${week.recorded}/7</p>`;
  let markup = nav;
  if (!week.recorded) {
    markup += `<p>${t("weekNoEntries")}</p><button class="btn ghost" type="button" data-week-add="${week.days.some(day => day.day === diaryDay) ? diaryDay : week.days[0].day}">${t("emptyAdd")}</button>`;
  } else {
    const headers = diaryMetrics.map(([metric, label]) => `<th scope="col">${t(metric === "kcal" ? "diaryKcalUnit" : label)}</th>`).join("");
    const rows = week.days.map(({ day, count, totals }) => `<tr>
      <th scope="row"><button type="button" data-week-date="${day}"${day === diaryDay ? ' aria-current="date"' : ""}>${esc(weekDateText(day))}</button></th>
      ${diaryMetrics.map(([metric]) => `<td>${formatDiaryMetric(totals[metric], metric === "kcal" ? "diaryKcalUnit" : "massUnit")}</td>`).join("")}
      <td>${count}</td></tr>`).join("");
    const chartMax = Math.max(diaryGoal || 0, ...week.days.map(day => day.totals.kcal.value ?? 0), 1);
    const chart = `<figure class="week-chart" aria-hidden="true">
      <figcaption>${t("weekDailyEnergy")}${diaryGoal ? " · " + t("goalValue") + " " + formatDiaryMetric({ value: diaryGoal }, "diaryKcalUnit") : ""}<span class="week-chart-scale">0–${esc(formatDiaryMetric({ value: chartMax }, "diaryKcalUnit"))}</span></figcaption>
      <div class="week-chart-plot">
        ${diaryGoal ? `<span class="week-chart-goal" style="--goal-position:${diaryGoal / chartMax * 100}%"></span>` : ""}
        ${week.days.map(({ day, totals }) => `<span class="week-chart-day">
          ${totals.kcal.value === null ? '<span class="week-chart-none">—</span>' : `<span class="week-chart-bar${totals.kcal.partial ? " partial" : ""}" style="--bar-height:${totals.kcal.value / chartMax * 100}%"></span>`}
          <span class="week-chart-date">${esc(weekDateText(day))}</span></span>`).join("")}
      </div>
      ${weekChartKey(week)}
    </figure>`;
    const top = week.top.length ? `<p><strong>${t("weekFrequent")}</strong></p><ol class="week-top">${week.top.map(product =>
      `<li>${esc(product.name)} · ${product.count} ×${product.grams > 0 ? " · " + formatMass(product.grams) : ""}</li>`).join("")}</ol>` : "";
    const extrema = (label, day) => `<p><strong>${t(label)}</strong> · ${esc(weekDateText(day.day))}
      · ${formatDiaryMetric(day.totals.kcal, "diaryKcalUnit")}</p>`;
    markup += `<div class="week-table-scroll" role="region" aria-label="${esc(t("diaryWeek"))}" tabindex="0">
      <table class="week-table"><thead><tr><th scope="col">${t("weekDate")}</th>${headers}<th scope="col">${t("weekEntries")}</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      ${chart}
      <p><strong>${t("weekSum")}</strong> · ${diaryMetricLine(week.total, "all")}</p>
      <p><strong>${t("weekAverage")}</strong> · ${diaryMetricLine(week.average, "all")}</p>
      ${week.max ? extrema("weekHighest", week.max) + extrema("weekLowest", week.min) : `<p>${t("weekUnknownEnergy")}</p>`}
      ${week.atGoal === null ? "" : `<p><strong>${t("weekGoalCount")}</strong> · ${week.atGoal}</p>`}
      ${week.incompleteEnergy && week.max ? `<small>${t("weekKnownEnergy")}</small>` : ""}
      ${top}`;
  }
  if (markup !== weekCacheMarkup) {
    weekCacheMarkup = markup;
    weekContainer.innerHTML = markup;
  }
  const status = $("#diaryWeekAnnouncement");
  if (status.textContent !== range) status.textContent = range;
}

function recentRows(entries) {
  const seen = new Set(), recent = [];
  for (const entry of entries) {
    const key = entry.source === "manual" ? "manual:" + String(entry.name ?? "").trim().toLocaleLowerCase()
      : entry.source?.productId ? "catalog:" + entry.source.productId : null;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    recent.push({ ...entry, _key: key });
    if (recent.length === 10) break;
  }
  return recent;
}

function drawDiary() {
  const entries = readDiary(), dayRows = entries.filter(entry => dayOf(entry) === diaryDay);
  const totals = weekLogic.totals(dayRows);
  renderDiaryUndo(entries);
  $("#diaryDate").value = diaryDay;
  if (repeatDefaultDay !== diaryDay) {
    if (!$("#repeatTargetDay").value || $("#repeatTargetDay").value === repeatDefaultDay) $("#repeatTargetDay").value = diaryDay;
    repeatDefaultDay = diaryDay;
  }
  $("#diaryStorageError").hidden = !diaryBlocked;
  const totalMarkup = `<strong>${t("diaryTotal")} · ${diaryDay.split("-").reverse().join(".")}</strong><span>${dayRows.length
    ? portions(dayRows.length) + " · " + diaryMetricLine(totals, "all") : t("dayEmpty")}</span>`;
  const metricCards = dayRows.length ? '<div class="diary-metric-grid" aria-hidden="true">' + diaryMetrics.map(([key,label]) =>
    '<div class="diary-metric-card"><span>' + esc(t(label)) + '</span><strong>' + esc(formatDiaryMetric(totals[key], key === "kcal" ? "diaryKcalUnit" : "massUnit")) + '</strong></div>'
  ).join('') + '</div>' : '';
  const totalWithCards = totalMarkup + metricCards;
  if ($("#diaryTotals").innerHTML !== totalWithCards) $("#diaryTotals").innerHTML = totalWithCards;
  // The list below already says the day is empty; keep this one for screen readers only.
  $("#diaryTotals").classList.toggle("visually-hidden", !dayRows.length);
  const meals = ["breakfast", "lunch", "dinner", "snack", "none"].map(meal => {
    const rows = dayRows.filter(entry => (entry.meal || "none") === meal);
    if (meal === "none" && !rows.length) return "";
    const metrics = weekLogic.totals(rows);
    return `<section class="diary-meal"><div class="diary-meal-head"><h4>${mealText(meal)}</h4>
      <strong>${rows.length ? formatDiaryMetric(metrics.kcal, "diaryKcalUnit") : ""}</strong>
      <button type="button" data-meal-add="${meal === "none" ? "" : meal}">${t("addProduct")}</button></div>
      ${rows.length ? `<small>${diaryMetricLine(metrics)}</small><div class="diary-day-items">${rows.map(entryMarkup).join("")}</div>` : ""}</section>`;
  }).join("");
  const add = `<button type="button" data-day-add class="btn">${t("emptyAdd")}</button>`;
  const undated = entries.filter(entry => !dayOf(entry));
  $("#diaryList").innerHTML = (dayRows.length ? meals + add : `<div class="diary-empty"><p>${t("dayEmpty")}</p>${add}</div>`)
    + (undated.length ? `<section class="diary-meal"><h4>${t("undated")}</h4>${undated.map(entryMarkup).join("")}</section>` : "");
  renderDiaryWeek(entries);
  window.MeloralabNeedsUI?.render($("#diaryNeeds"), lang);
  window.MeloralabDiaryGap?.render($("#diaryGap"), totals, dayRows.length > 0, diaryGoal, listed, lang, window.MeloralabNeedsUI?.proteinTarget());
  const recent = recentRows(entries);
  $("#diaryRecent").innerHTML = recent.length ? recent.map(entry => `<button class="recent-product" type="button"
    data-recent="${esc(entry._key)}">${esc(entry.name)} · ${diaryEntryAmount(entry)}</button>`).join("")
    : `<small>${t("recentEmpty")}</small>`;
  if (document.activeElement !== $("#diaryGoal")) $("#diaryGoal").value = diaryGoal || "";
  $("#diaryGoalStatus").innerHTML = diaryGoal ? `<span>${t("goalValue")}: ${diaryGoal} ${t("diaryKcalUnit")}</span>` +
    (dayRows.length && !totals.kcal.partial
      ? `<progress max="${diaryGoal}" value="${Math.min(totals.kcal.value, diaryGoal)}"></progress>`
      : `<small>${dayRows.length ? t("goalPartial") : t("goalNoEntries")}</small>`) : t("goalUnset");
}
function errMsg(message) {
  const alert = $("#diaryStorageError"), text = diaryBlocked ? t("storageError") : message;
  alert.hidden = false;
  if (alert.textContent !== text) alert.textContent = text;
}

function renderDiaryUndo(rows = readDiary()) {
  const notice = $("#diaryUndoNotice"), message = $("#diaryUndoText"), button = $("#diaryUndoButton");
  if (!notice || !message || !button) return;
  const entries = diaryBlocked ? [] : diaryUndo.pendingDeletion(storage, rows);
  const confirmed = entries.some(entry => window.MeloralabAccountSync?.isDiaryDeletionConfirmed?.(entry.id));
  const text = entries.length ? t(entries.length > 1 ? "diaryDeletedMany" : "diaryDeletedOne") : "";
  const cloud = confirmed ? t(entries.length > 1 ? "diaryDeleteBatchConfirmed" : "diaryDeleteConfirmed") : "";
  notice.hidden = !entries.length && !diaryUndoFeedback;
  button.hidden = !entries.length;
  const next = [diaryUndoFeedback && t(diaryUndoFeedback), text, cloud].filter(Boolean).join(" ");
  if (message.textContent !== next) message.textContent = next;
}

function deleteDiaryEntries(rows, ids) {
  if (!diaryUndo.saveDeletion(storage, rows, ids, saveDiary)) {
    errMsg(t("saveError"));
    return;
  }
  diaryUndoFeedback = "";
  drawDiary();
  $("#diaryUndoButton")?.focus();
}

function undoDiaryDeletion() {
  const result = diaryUndo.restoreDeletion(storage, readDiary(), saveDiary);
  if (result.status === "error") {
    errMsg(t("saveError"));
    return;
  }
  if (result.status !== "restored") return;
  diaryUndoFeedback = result.entries.length > 1 ? "diaryRestoredMany" : "diaryRestored";
  const entry = result.entries[0], day = dayOf(entry);
  if (day && day !== diaryDay) {
    diaryDay = day;
    weekShift = 0;
  }
  drawDiary();
  const edit = [...document.querySelectorAll("#diaryList button[data-edit]")].find(button => button.dataset.edit === entry.id);
  (edit || $("#diaryDate")).focus();
}
const manualLogic = window.MeloralabDiaryManual;
const calculatorManualButton = $("#calculatorManualButton");
const calculatorManualForm = $("#calculatorManualForm");

function manualFields(values, prefix) {
  const field = (name, label) => `<label for="${prefix}-${name}">${label}
    <input id="${prefix}-${name}" name="${name}" ${name === "name" ? 'maxlength="80" required' : 'inputmode="decimal"'}
      value="${esc(values[name] ?? "")}" aria-describedby="${prefix}-${name}-error">
    <small class="calculator-error" id="${prefix}-${name}-error"></small></label>`;
  const optional = label => t("manualOptional").replace("{label}", () => t(label));
  return field("name", t("manualName")) + field("kcal", t("manualEnergy")) +
    field("p", optional("protein")) + field("fat", optional("fat")) + field("carb", optional("carbs")) +
    field("grams", t("manualMass"));
}

function diaryContextFields(values, prefix) {
  return `<label for="${prefix}-day">${t("date")}
    <input id="${prefix}-day" name="day" type="date" value="${esc(values.day || "")}" aria-describedby="${prefix}-day-error">
    <small class="calculator-error" id="${prefix}-day-error"></small></label>
    <label for="${prefix}-meal">${t("meal")}
    <select id="${prefix}-meal" name="meal" aria-describedby="${prefix}-meal-error">
      <option value="">${t("mealChoose")}</option>
      ${["breakfast", "lunch", "dinner", "snack"].map(key =>
        `<option value="${key}"${values.meal === key ? " selected" : ""}>${mealText(key)}</option>`).join("")}
    </select><small class="calculator-error" id="${prefix}-meal-error"></small></label>`;
}

function validateManualForm(form) {
  const { values, errors } = manualLogic.validate(Object.fromEntries(new FormData(form)));
  for (const input of form.querySelectorAll("input, select")) {
    const error = errors[input.name];
    input.setAttribute("aria-invalid", String(Boolean(error)));
    $("#" + input.id + "-error").textContent = error ? t(error) : "";
  }
  const first = Object.keys(errors)[0];
  if (first) {
    form.elements[first].focus();
    return null;
  }
  return values;
}

function openManualForm(entry) {
  const values = {
    ...entry, name: String(entry?.name ?? calculatorFood.value).trim().slice(0, 80),
    day: calculatorDay.value, meal: entry?.meal ?? calculatorMeal.value
  };
  $("#calculatorForm").hidden = true;
  calculatorManualForm.hidden = false;
  calculatorManualForm.innerHTML = `<h3>${t("manualTitle")}</h3>
    <div class="manual-field-grid">${manualFields(values, "manual-add")}${diaryContextFields(values, "manual-add")}</div>
    <p class="calculator-error" role="alert"></p><p data-manual-status role="status"></p>
    <div class="calculator-actions"><button class="btn" type="submit">${t("addDiary")}</button>
      <button class="btn ghost" type="button" data-manual-back>${t("manualBack")}</button>
      <button class="btn ghost" type="button" data-manual-diary hidden>${t("openDiary")}</button></div>`;
  calculatorManualForm.elements.name.focus();
}

function closeManualForm() {
  calculatorManualForm.hidden = true;
  calculatorManualForm.replaceChildren();
  $("#calculatorForm").hidden = false;
}

calculatorManualButton.addEventListener("click", () => openManualForm());
calculatorManualForm.addEventListener("click", event => {
  if (event.target.closest("[data-manual-diary]")) {
    closeManualForm();
    window.MeloralabNavigation.openDiary({ day: calculatorDay.value });
  } else if (event.target.closest("[data-manual-back]")) {
    closeManualForm();
    calculatorFood.focus();
  }
});
calculatorManualForm.addEventListener("submit", event => {
  event.preventDefault();
  const values = validateManualForm(calculatorManualForm);
  const error = calculatorManualForm.querySelector('[role="alert"]');
  error.textContent = "";
  if (!values) return;
  const entry = { ...values, id: diaryId(), date: new Date().toLocaleString(lang) };
  if (!saveDiary([entry, ...readDiary()])) {
    error.textContent = t("saveError");
    return;
  }
  calculatorDay.value = entry.day;
  calculatorMeal.value = entry.meal;
  rememberCalculatorContext();
  calculatorManualForm.querySelector("[data-manual-status]").textContent = t("manualSaved").replace("{name}", () => entry.name);
  calculatorManualForm.querySelector("[data-manual-diary]").hidden = false;
  for (const field of ["name", "kcal", "p", "fat", "carb", "grams"]) calculatorManualForm.elements[field].value = "";
  calculatorManualForm.elements.name.focus();
  renderCalculatorSummary();
  drawDiary();
});

// Fit writes portions through the diary's own checks and storage, so the diary keeps one writer.
window.MeloralabDiary = {
  add(fields) {
    const { values, errors } = manualLogic.validate(fields);
    if (Object.keys(errors).length) return false;
    const entry = { ...values, id: diaryId(), date: new Date().toLocaleString(lang) };
    if (fields.fitProductId) entry.fitProductId = fields.fitProductId;
    if (!saveDiary([entry, ...readDiary()])) return false;
    renderCalculatorSummary();
    drawDiary();
    return true;
  },
  // A catalog food the person confirmed in Fit: the same entry the calculator writes.
  addFood(productId, amount, day, meal) {
    const product = data.find(food => food.id === productId);
    const { grams, errors } = validatePortion({ product, query: "", mass: amount, day, meal });
    if (Object.keys(errors).length) return false;
    const source = sourceFor(product);
    const entry = {
      id: diaryId(), name: product[lang], productId: source.productId, source,
      ...recalcEntry({ source }, grams), day, meal, date: new Date().toLocaleString(lang)
    };
    if (!saveDiary([entry, ...readDiary()])) return false;
    renderCalculatorSummary();
    drawDiary();
    return true;
  }
};

const calculatorFood = $("#drawerFoodSearch");
const calculatorPicker = $("#calculatorPicker");
const calculatorOptions = $("#calculatorOptions");
const calculatorMass = $("#drawerGrams");
const calculatorDay = $("#calculatorDay");
const calculatorMeal = $("#calculatorMeal");
const calculatorSubmit = $("#addDiary");
const calculatorAddAnother = $("#calculatorAddAnother");
const massPresets = [...$("#calculatorPresets").querySelectorAll("button")];
const calculatorFields = {
  food: [calculatorFood, $("#calculatorFoodError")],
  mass: [calculatorMass, $("#calculatorMassError")],
  day: [calculatorDay, $("#calculatorDayError")],
  meal: [calculatorMeal, $("#calculatorMealError")]
};
let calculatorProduct = data[0] ?? null;
let dishUI;
function calculatorProducts() {
  return dishUI ? [...data, ...dishUI.calculatorProducts()] : data;
}
let calculatorMatches = [], calculatorActiveIndex = -1, calculatorSearchOpen = false;
let calculatorPreset = null, savedPortion = null;
let calculatorErrors = {}, calculatorSaveFailed = false;

function formatMass(grams) {
  return grams.toLocaleString(lang, { maximumSignificantDigits: 16 }) + " " + t("massUnit");
}

function portionText(product, grams) {
  return product[lang] + " · " + formatMass(grams);
}

function calculatorDateText(day) {
  if (!validDiaryDate(day)) return t("calculatorNoDate");
  if (day === localDayKey()) return t("dayToday");
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(lang, { dateStyle: "medium" });
}

function renderCalculatorSummary() {
  const grams = massValue(calculatorMass.value);
  const product = !calculatorFood.value.trim() ? calculatorProduct : null;
  $("#calculatorSelected").textContent = calculatorProduct
    ? t("calculatorSelected").replace("{product}", () => calculatorProduct[lang]) : "";
  $("#calculatorSummaryPortion").textContent = product
    ? product[lang] + " · " + (grams === null ? t("calculatorNeedMass") : formatMass(grams))
    : t("calculatorChooseProduct");
  const meal = calculatorMeal.value ? mealText(calculatorMeal.value) : t("calculatorNoMeal");
  $("#calculatorSummaryContext").textContent = calculatorDateText(calculatorDay.value) + " · " + meal;
  for (const button of massPresets) {
    button.textContent = formatMass(Number(button.dataset.grams));
    button.setAttribute("aria-pressed", String(grams === Number(button.dataset.grams)));
  }
  for (const [name, [input, message]] of Object.entries(calculatorFields)) {
    const error = calculatorErrors[name];
    input.setAttribute("aria-invalid", String(Boolean(error)));
    message.textContent = error ? t(error) : "";
  }
  $("#calculatorSaveError").textContent = calculatorSaveFailed ? t("saveError") : "";
  $("#calculatorConfirmation").textContent = savedPortion
    ? t("calculatorSaved").replace("{portion}", () => portionText(savedPortion.product, savedPortion.grams)) : "";
  calculatorSubmit.hidden = Boolean(savedPortion);
  calculatorAddAnother.hidden = !savedPortion;
}

function calcDrawer() {
  const result = $("#drawerResult");
  const grams = massValue(calculatorMass.value);
  const product = calculatorProduct;
  result.hidden = !product || grams === null || Boolean(calculatorFood.value.trim());
  if (result.hidden) {
    result.textContent = "";
    return;
  }
  const portion = calculatePortion(sourceFor(product).per100, grams);
  const macros = [["protein", portion.p], ["fat", portion.fat], ["carbs", portion.carb]];
  result.innerHTML = `<span class="energy">${displayMetric(portion.kcal, 0)}
    <small>${t("diaryKcalUnit")} · ${scaledMetric(product.cal, grams / 100 * 4.184, 0)} ${t("kJ")}</small></span>
    <div class="drawer-macros">${macros.map(([key, value]) =>
      `<div data-part="${key === "carbs" ? "carb" : key}"><strong>${displayMetric(value)} ${t("massUnit")}</strong><span>${t(key)}</span></div>`
    ).join("")}</div>`;
}

function setCalculatorActiveOption(index) {
  calculatorActiveIndex = index;
  for (const [position, option] of [...calculatorOptions.children].entries()) {
    option.setAttribute("aria-selected", String(position === index));
  }
  const option = calculatorOptions.children[index];
  if (option) {
    calculatorFood.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  } else calculatorFood.removeAttribute("aria-activedescendant");
}

function renderCalculatorOptions() {
  calculatorMatches = calculatorSearchOpen ? searchProducts(calculatorProducts().filter(product => !window.MeloraAliases.isAlias(product.id)), calculatorFood.value, lang) : [];
  const expanded = calculatorSearchOpen && calculatorMatches.length > 0;
  calculatorFood.removeAttribute("aria-activedescendant");
  calculatorOptions.innerHTML = calculatorMatches.map((product, index) => {
    const energy = withUnit(product.cal, "diaryKcalUnit", 0);
    return `<li id="calculator-option-${index}" role="option" data-index="${index}" aria-selected="false">
      <strong>${esc(product[lang])}</strong><small>${product.dishPer100 ? esc(window.MeloralabDishUI.label("own", lang)) + " · " : ""}${esc(t("calculatorPer100").replace("{kcal}", energy))}</small>
    </li>`;
  }).join("");
  calculatorOptions.hidden = !expanded;
  calculatorFood.setAttribute("aria-expanded", String(expanded));
  calculatorActiveIndex = -1;
  $("#calculatorSearchStatus").textContent = calculatorSearchOpen && !expanded ? t("calculatorEmpty") : "";
  calculatorManualButton.hidden = !(calculatorSearchOpen && !expanded && calculatorFood.value.trim());
}

function closeCalculatorOptions() {
  if (!calculatorSearchOpen) return;
  calculatorSearchOpen = false;
  renderCalculatorOptions();
}

function localizeCalculator() {
  calculatorFood.placeholder = t("calculatorSearch");
  renderCalculatorOptions();
  renderCalculatorSummary();
  calcDrawer();
}

function changeCalculatorField(name) {
  delete calculatorErrors[name];
  savedPortion = null;
  calculatorSaveFailed = false;
  renderCalculatorSummary();
  if (name === "food" || name === "mass") calcDrawer();
}

function selectCalculatorProduct(product) {
  if (!product) return;
  calculatorProduct = product;
  if (product.portionGrams) {
    calculatorMass.value = product.portionGrams;
    calculatorPreset = null;
  }
  calculatorFood.value = "";
  closeCalculatorOptions();
  changeCalculatorField("food");
  calculatorMass.focus();
}

calculatorFood.addEventListener("focus", () => {
  calculatorSearchOpen = true;
  renderCalculatorOptions();
});
calculatorFood.addEventListener("click", () => {
  if (calculatorSearchOpen) return;
  calculatorSearchOpen = true;
  renderCalculatorOptions();
});
calculatorFood.addEventListener("input", () => {
  calculatorSearchOpen = true;
  renderCalculatorOptions();
  changeCalculatorField("food");
});
calculatorFood.addEventListener("keydown", event => {
  if (event.isComposing) return;
  if (event.key === "Tab") closeCalculatorOptions();
  if (event.key === "Escape" && (calculatorSearchOpen || calculatorFood.value)) {
    event.preventDefault();
    event.stopPropagation();
    calculatorFood.value = "";
    closeCalculatorOptions();
    changeCalculatorField("food");
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!calculatorSearchOpen) {
      calculatorSearchOpen = true;
      renderCalculatorOptions();
    }
    const count = calculatorMatches.length;
    if (!count) return;
    const next = event.key === "ArrowDown"
      ? (calculatorActiveIndex + 1) % count
      : (calculatorActiveIndex <= 0 ? count - 1 : calculatorActiveIndex - 1);
    setCalculatorActiveOption(next);
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const index = calculatorActiveIndex >= 0 ? calculatorActiveIndex : (calculatorFood.value.trim() ? 0 : -1);
    selectCalculatorProduct(calculatorMatches[index]);
  }
});
calculatorOptions.addEventListener("mousedown", event => event.preventDefault());
calculatorOptions.addEventListener("click", event => {
  const option = event.target.closest("[data-index]");
  if (option) selectCalculatorProduct(calculatorMatches[Number(option.dataset.index)]);
});
document.addEventListener("click", event => {
  if (!calculatorPicker.contains(event.target) && !calculatorAddAnother.contains(event.target)) closeCalculatorOptions();
});

$("#calculatorPresets").addEventListener("click", event => {
  const preset = event.target.closest("[data-grams]");
  if (!preset) return;
  calculatorPreset = preset.dataset.grams;
  calculatorMass.value = calculatorPreset;
  changeCalculatorField("mass");
});
calculatorMass.addEventListener("input", () => {
  calculatorPreset = null;
  changeCalculatorField("mass");
});
function rememberCalculatorContext() {
  try { window.MeloralabCalculatorLogic.saveContext(window.sessionStorage, diaryScope, calculatorDay.value, calculatorMeal.value); } catch { /* Browser policy can disable storage. */ }
}
calculatorDay.addEventListener("input", () => { rememberCalculatorContext(); changeCalculatorField("day"); });
calculatorMeal.addEventListener("change", () => { rememberCalculatorContext(); changeCalculatorField("meal"); });

$("#calculatorForm").addEventListener("submit", event => {
  event.preventDefault();
  if (savedPortion) return;
  const day = calculatorDay.value;
  const meal = calculatorMeal.value;
  const { grams, errors } = validatePortion({
    product: calculatorProduct, query: calculatorFood.value, mass: calculatorMass.value, day, meal
  });
  calculatorErrors = errors;
  const firstError = Object.keys(errors)[0];
  if (firstError) {
    renderCalculatorSummary();
    calculatorFields[firstError][0].focus();
    return;
  }
  const source = sourceFor(calculatorProduct);
  const entry = {
    id: diaryId(), name: calculatorProduct[lang], productId: source.productId, source,
    ...recalcEntry({ source }, grams), day, meal,
    date: new Date().toLocaleString(lang === "ru" ? "ru-RU" : "de-DE")
  };
  calculatorSaveFailed = !saveDiary([entry, ...readDiary()]);
  if (!calculatorSaveFailed) {
    savedPortion = { product: calculatorProduct, grams, day };
    drawDiary();
  }
  renderCalculatorSummary();
  if (savedPortion) calculatorAddAnother.focus();
});

calculatorAddAnother.addEventListener("click", () => {
  calculatorProduct = null;
  calculatorFood.value = "";
  calculatorMass.value = "";
  calculatorPreset = null;
  changeCalculatorField("food");
  calculatorFood.focus();
});

function prepareCalculator(options) {
  closeManualForm();
  savedPortion = null;
  calculatorErrors = {};
  calculatorSaveFailed = false;
  calculatorFood.value = "";
  closeCalculatorOptions();
  const chosen = options.productId ? calculatorProducts().find(product => product.id === String(options.productId)) : null;
  if (chosen) calculatorProduct = chosen;
  else if (calculatorProduct?.dishPer100) {
    calculatorProduct = calculatorProducts().find(product => product.id === calculatorProduct.id) || null;
  }
  const grams = options.grams || chosen?.portionGrams;
  if (grams) {
    calculatorMass.value = grams;
    calculatorPreset = null;
  }
  if (options.returnTo === "diary") {
    calculatorDay.value = validDiaryDate(options.day) ? options.day : diaryDay;
    if (options.meal) calculatorMeal.value = options.meal;
    rememberCalculatorContext();
  }
  renderCalculatorSummary();
  calcDrawer();
}

function openDiaryProductForm(meal = "", day = diaryDay) {
  window.MeloralabNavigation.openCalculator({ meal, day, returnTo: "diary" });
}
function focusDiaryEntry(id) {
  const edit = [...$("#diaryList").querySelectorAll("button[data-edit]")].find(button => button.dataset.edit === id);
  (edit || $("#diaryDate")).focus();
}

function editDiary(id, button) {
  if ($("#diaryList form[data-edit-entry]")) drawDiary();
  const entry = readDiary().find(record => record.id === id);
  if (!entry) return;
  const currentButton = [...$("#diaryList").querySelectorAll("button[data-edit]")].find(item => item.dataset.edit === id);
  const row = (currentButton || button).closest(".diary-item"), isManual = entry.source === "manual";
  const values = { ...entry, day: dayOf(entry) };
  const hasBase = Boolean(entry.source?.per100);
  const field = isManual ? manualFields(values, "manual-edit") : `<label>${t("grams")}
    <input name="grams" inputmode="decimal" value="${esc(entry.grams ?? "")}" ${hasBase ? "" : "readonly"}></label>`;
  row.innerHTML = `<form data-edit-entry="${esc(id)}" novalidate>
    <div class="manual-field-grid">${field}${diaryContextFields(values, "diary-edit")}</div>
    ${isManual || hasBase ? "" : `<small>${t("editNoBase")}</small>`}
    <small class="edit-error" role="alert"></small>
    <div class="diary-item-actions"><button class="btn" type="submit">${t("save")}</button>
    <button type="button" data-cancel>${t("cancel")}</button></div></form>`;
  const form = row.querySelector("form");
  diaryEditBaselines.set(form, entry);
  (form.elements.name || (hasBase ? form.elements.grams : form.elements.day)).focus();
}

function commitEdit(form) {
  const rows = readDiary(), index = rows.findIndex(entry => entry.id === form.dataset.editEntry);
  const entry = rows[index], baseline = diaryEditBaselines.get(form), error = form.querySelector(".edit-error");
  const sameVersion = entry && baseline && (window.MeloralabSync?.equal?.(entry, baseline) ??
    JSON.stringify(entry) === JSON.stringify(baseline));
  if (!sameVersion) { error.textContent = t("diaryEditChanged"); return; }
  let updated;
  if (entry.source === "manual") {
    const values = validateManualForm(form);
    if (!values) return;
    updated = { ...entry, ...values };
  } else {
    const day = form.elements.day.value, meal = form.elements.meal.value || null;
    if (!validDiaryDate(day)) { error.textContent = t("dateError"); return; }
    if (meal !== null && !diaryStorage.isMeal(meal)) { error.textContent = t("mealRequired"); return; }
    updated = { ...entry, day, meal };
    if (entry.source?.per100) {
      const grams = massValue(form.elements.grams.value);
      if (grams === null) { error.textContent = t("massError"); return; }
      if (grams !== entry.grams) Object.assign(updated, recalcEntry(entry, grams));
    }
  }
  rows[index] = updated;
  if (!saveDiary(rows)) { error.textContent = t("saveError"); return; }
  if (updated.day !== diaryDay) weekShift = 0;
  diaryDay = updated.day;
  drawDiary();
  focusDiaryEntry(entry.id);
}
function repeatMeal(sd,sm,td,tm){const guard=[sd,sm,td,tm].join("|"),now=Date.now();if(repeatBusy||(guard===lastRepeatKey&&now-lastRepeatAt<900))return;const all=readDiary(),src=all.filter(x=>dayOf(x)===sd&&x.meal===sm);if(!src.length){$("#repeatMessage").textContent=t("repeatNoEntries");return}if(!confirm(t("repeatConfirm")+" ("+portions(src.length)+")?"))return;lastRepeatKey=guard;lastRepeatAt=now;repeatBusy=true;$("#repeatConfirm").disabled=true;const copies=src.map(x=>({...x,id:diaryId(),day:td,meal:tm,date:new Date().toLocaleString()})),ok=saveDiary(copies.concat(all));repeatBusy=false;$("#repeatConfirm").disabled=false;if(!ok){$("#repeatMessage").textContent=t("saveError");return}diaryDay=td;$("#repeatMessage").textContent=t("repeatDone");drawDiary()}
function showRepeatPreview(){const a=readDiary().filter(x=>dayOf(x)===$("#repeatSourceDay").value&&x.meal===$("#repeatSourceMeal").value);$("#repeatPreview").innerHTML=a.length?a.map(x=>"<div>"+esc(x.name)+" · "+diaryEntryAmount(x)+"</div>").join(""):"<small>"+t("repeatNoEntries")+"</small>"}
function localizeDiarySelects(){const meals=["breakfast","lunch","dinner","snack"],keys=["mealBreakfast","mealLunch","mealDinner","mealSnack"];for(const id of ["repeatTargetMeal"]){const el=$("#"+id),old=el.value;el.innerHTML='<option value="">'+t("mealChoose")+'</option>'+meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");el.value=old}const src=$("#repeatSourceMeal"),v=src.value;src.innerHTML=meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");src.value=v||"breakfast"}
function readDiarySettings() {
  try {
    const settings = JSON.parse(storage.getItem(diaryStorage.goalsKey) || "{}");
    diaryGoal = Number.isFinite(settings.goal) && settings.goal > 0 ? settings.goal : null;
  } catch { diaryGoal = null; }
}
function initDiary() {
  diaryBlocked = false;
  diaryMigration();
  readDiarySettings();
  $("#diaryDate").value = diaryDay;
  let context = { day: diaryDay, meal: "" };
  try { context = window.MeloralabCalculatorLogic.readContext(window.sessionStorage, diaryScope, diaryDay); } catch { /* Use today's form defaults. */ }
  calculatorDay.value = context.day;
  calculatorMeal.value = context.meal;
  $("#repeatSourceDay").value = diaryDay;
  $("#repeatTargetDay").value = diaryDay;
  showRepeatPreview();
}
$("#diaryDate").addEventListener("change",()=>{if(validDiaryDate($("#diaryDate").value)){diaryDay=$("#diaryDate").value;weekShift=0;drawDiary()}});
$("#diaryPrev").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,-1);weekShift=0;drawDiary()});$("#diaryNext").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,1);weekShift=0;drawDiary()});$("#diaryToday").addEventListener("click",()=>{diaryDay=localDayKey();weekShift=0;drawDiary()});
$("#clearDiary").addEventListener("click", () => {
  const rows = readDiary();
  if (rows.length && confirm(t("diaryClearCount").replace("{count}", rows.length.toLocaleString(lang)))) deleteDiaryEntries(rows, new Set(rows.map(entry => entry.id)));
});
$("#diaryUndoButton")?.addEventListener("click", undoDiaryDeletion);
window.addEventListener("meloralab:sync-state", () => renderDiaryUndo());
window.addEventListener("meloralab:account-data-loaded", () => {
  const scope = window.MeloralabAccountSync?.getState()?.scope ?? null;
  const changedScope = diaryScope !== scope;
  diaryScope = scope;
  if (changedScope) {
    diaryUndoFeedback = "";
    closeManualForm();
    diaryDay = localDayKey();
    weekShift = 0;
    initDiary();
  } else readDiarySettings();
  if (!changedScope && $("#diaryList form[data-edit-entry]")) { renderDiaryUndo(); return; }
  drawDiary();
  showRepeatPreview();
});
function saveDiaryGoal(goal) {
  try { diaryGoal = diaryStorage.writeGoal(storage, goal); }
  catch { errMsg(t("saveError")); return; }
  drawDiary();
}
$("#diaryGoalSave").addEventListener("click", () => {
  const value = $("#diaryGoal").value.trim();
  const goal = value ? Number(value) : null;
  if (value && (!Number.isFinite(goal) || goal < 1 || goal > 100000)) { errMsg(t("goalError")); return; }
  saveDiaryGoal(goal);
});
$("#diaryGoalClear").addEventListener("click", () => saveDiaryGoal(null));
function renderLateBlocks() {
  window.MeloralabEnergyUI?.renderBuilder(document.getElementById('energyBuilder'), lang);
  window.MeloralabMethodology?.render(document.getElementById('methodologyCard'), lang, data.length, window.MELORA_NUTRIENTS, ((window.MELORA_NUTRIENT_LABELS || {})[lang] || {}).names);
}
// Modules the first screen does not need load after it, so they do not compete with it for bandwidth. Order matters: logic before ui.
(function loadLateModules() {
  const styles = ['swap.css?v=4', 'command-palette.css?v=3'];
  const scripts = ['energy-logic.js?v=1', 'energy-ui.js?v=3', 'methodology-ui.js?v=1', 'needs-logic.js?v=1', 'needs-ui.js?v=2', 'diary-gap-logic.js?v=1', 'diary-gap-ui.js?v=1', 'swap-logic.js?v=1', 'swap-ui.js?v=2', 'command-palette.js?v=3'];
  let pending = scripts.length;
  const finish = () => {
    if (--pending) return;
    window.MeloralabNeedsUI?.init($("#diaryNeeds"), { onApply: saveDiaryGoal, refresh: drawDiary, lang: () => lang });
    renderLateBlocks();
    drawDiary();
    window.MeloralabLateReady = true;
    window.dispatchEvent(new Event('melora:late-ready'));
  };
  const start = () => {
    styles.forEach(href => document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href })));
    scripts.forEach(src => {
      const node = Object.assign(document.createElement('script'), { src, async: false });
      node.onload = node.onerror = finish;
      document.head.appendChild(node);
    });
  };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
})();
weekContainer.closest("details").addEventListener("toggle", () => renderDiaryWeek(readDiary()));
weekContainer.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.weekAdd) { openDiaryProductForm("", button.dataset.weekAdd); return; }
  const day = button.dataset.weekDate;
  if (button.id === "weekPrev") weekShift--;
  else if (button.id === "weekNext") weekShift++;
  else if (day) { diaryDay = day; weekShift = 0; }
  else return;
  drawDiary();
  const replacement = day ? weekContainer.querySelector('[data-week-date="' + day + '"]') : $("#" + button.id);
  (replacement || $("#diaryDate")).focus();
});
$("#diaryList").addEventListener("click", event => {
  const edit = event.target.closest("button[data-edit]");
  if (edit) { editDiary(edit.dataset.edit, edit); return; }
  const remove = event.target.closest("[data-delete]");
  if (remove) { deleteDiaryEntries(readDiary(), new Set([remove.dataset.delete])); return; }
  const repeat = event.target.closest("[data-copy-entry]");
  if (repeat) {
    const entry = readDiary().find(row => row.id === repeat.dataset.copyEntry);
    const day = entry && dayOf(entry);
    if (diaryStorage.canRepeat(day, entry?.meal)) {
      $("#repeatSourceDay").value = day;
      $("#repeatSourceMeal").value = entry.meal;
      $("#repeatTargetDay").value = diaryDay;
      $("#repeatTargetMeal").value = entry.meal;
      $("#repeatPreview").closest("details").open = true;
      showRepeatPreview();
      $("#repeatTargetDay").focus();
    }
    return;
  }
  const add = event.target.closest("[data-meal-add]");
  if (add) { openDiaryProductForm(add.dataset.mealAdd || ""); return; }
  if (event.target.closest("[data-day-add]")) { openDiaryProductForm(); return; }
  const cancel = event.target.closest("[data-cancel]");
  if (cancel) {
    const id = cancel.closest("form").dataset.editEntry;
    drawDiary();
    focusDiaryEntry(id);
  }
});
$("#diaryList").addEventListener("submit",e=>{const f=e.target.closest("form[data-edit-entry]");if(f){e.preventDefault();commitEdit(f)}});
$("#repeatSourceDay").addEventListener("change",showRepeatPreview);$("#repeatSourceMeal").addEventListener("change",showRepeatPreview);$("#repeatConfirm").addEventListener("click",()=>{const sd=$("#repeatSourceDay").value,sm=$("#repeatSourceMeal").value,td=$("#repeatTargetDay").value,tm=$("#repeatTargetMeal").value;if(validDiaryDate(sd)&&validDiaryDate(td)&&sm&&tm)repeatMeal(sd,sm,td,tm);else $("#repeatMessage").textContent=t("repeatFields")});
$("#repeatQuick").addEventListener("click",()=>repeatMeal(stepDay(diaryDay,-1),"breakfast",diaryDay,"breakfast"));
$("#diaryRecent").addEventListener("click", event => {
  const button = event.target.closest("[data-recent]");
  if (!button) return;
  const entry = recentRows(readDiary()).find(item => item._key === button.dataset.recent);
  if (!entry) return;
  if (entry.source === "manual") {
    window.MeloralabNavigation.openCalculator({ manualEntry: entry, returnTo: "diary", trigger: button });
    return;
  }
  const product = entry.source?.productId && calculatorProducts().find(item => String(item.id) === String(entry.source.productId));
  if (!product) { errMsg(t("recentReselect")); return; }
  window.MeloralabNavigation.openCalculator({ productId: product.id, grams: entry.grams || 150, returnTo: "diary", focusMass: true, trigger: button });
});
initDiary();drawDiary();
$("#search").value=typeof savedFilters.productQuery==="string"?savedFilters.productQuery:"";setLang(lang);
(function(){
 const TEAS=window.MELORALAB_TEAS||[];
 const page=document.getElementById('teaPage');
 if(!page) return;
 const $id=id=>document.getElementById(id);
 const ru=()=>document.documentElement.lang!=='de';
 const tr=(r,d)=>ru()?r:d;
 const category=$id('teaCategory'),search=$id('teaSearch'),grid=$id('teaGrid');
 const cats=[...new Set(TEAS.map(x=>x[0]))];
 const findTea=window.MeloralabTeaLogic.createTeaFinder(TEAS);
 let searchTimer;
 function saveTeaFilters(){saveFilters({teaQuery:search.value,teaCategory:category.value==="all"?"all":cats[Number(category.value)]||"all"})}
 function initCategories(){
  const labels=cats.map(cat=>{const row=TEAS.find(x=>x[0]===cat);return ru()?cat:row?.[1]||cat});
  category.innerHTML='<option value="all">'+tr('Все виды','Alle Sorten')+'</option>'+labels.map((c,i)=>'<option value="'+i+'">'+c+'</option>').join('');
  search.value=typeof savedFilters.teaQuery==="string"?savedFilters.teaQuery:"";
  search.placeholder=tr('Найти чай, вкус или аромат…','Tee, Geschmack oder Aroma suchen…');
  search.setAttribute('aria-label',tr('Поиск чая','Teesuche'));
  category.setAttribute('aria-label',tr('Категория чая','Teekategorie'));
  $id('teaEmpty').textContent=tr('Ничего не найдено. Попробуй другое название.','Keine Treffer. Probiere einen anderen Suchbegriff.');
  for (const element of page.querySelectorAll('[data-ru][data-de]')) {
    element.textContent=ru()?element.dataset.ru:element.dataset.de;
  }
  const savedCategory=cats.indexOf(savedFilters.teaCategory);
  category.value=savedCategory<0?"all":String(savedCategory);
 }
 function teaArt(row){
  const src=window.MeloraImages?.tea(TEAS.indexOf(row));
  return src?`<img class="tea-art" src="${src}" alt="" width="256" height="256" loading="lazy" decoding="async">`:`<span aria-hidden="true">🍵</span>`;
 }
 function render(){
  const selected=category.value==='all'?'all':cats[Number(category.value)];
  const list=findTea(search.value,selected);
  grid.innerHTML=list.map(x=>`<article class="tea-card"><div class="tea-card-top"><div><div class="tea-group">${ru()?x[0]:x[1]}</div><h3>${ru()?x[2]:x[3]}</h3><div class="tea-de" lang="${ru()?"de":"ru"}">${ru()?x[3]:x[2]}</div></div>${teaArt(x)}</div><p>${ru()?x[4]:x[6]}</p><div class="tea-rec"><b>${tr('Рекомендация:','Empfehlung:')}</b> <span>${ru()?x[5]:x[7]}</span></div></article>`).join('');
  $id('teaCount').textContent=tr(list.length+' из '+TEAS.length+' чаёв',list.length+' von '+TEAS.length+' Tees');
  $id('teaEmpty').hidden=!!list.length;
 }
 function refreshTea() {
  clearTimeout(searchTimer);
  initCategories();
  render();
 }
 document.addEventListener('meloralab:tea-open',refreshTea);
 search.addEventListener('input',()=>{saveFilters({teaQuery:search.value});clearTimeout(searchTimer);searchTimer=setTimeout(render,90)});category.addEventListener('change',()=>{saveTeaFilters();render()});
 window.addEventListener('meloralab:account-language',()=>{if(!page.hidden)refreshTea();});
})();





/* Navigation keeps calculator, diary, tea, and catalog return state in one place. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const nutrition = $('nutritionDrawer'), nutritionBackdrop = $('drawerBackdrop');
  const productModal = $('modal'), teaPage = $('teaPage'), diaryPage = $('diaryPage'), recipesPage = $('recipesPage'), overviewPage = $('overviewPage');
  const main = document.querySelector('main'), footer = document.querySelector('footer.footer'), sciencePage = $('sciencePage'), fitPage = $('fitPage');
  const moreButton = $('mobileMoreBtn'), moreMenu = $('mobileMoreMenu');
  let teaReturn = 'catalog', catalogReturnMemory = null;
  if (!nutrition || !nutritionBackdrop || !diaryPage) return;

  function setDrawer(open, trigger) {
    if (open) {
      closeProduct({ restoreFocus: false });
      nutrition.classList.add('open');
      nutritionBackdrop.classList.add('show');
      nutrition.removeAttribute('aria-hidden');
      document.body.classList.add('drawer-open');
      // On phones the bottom tab bar stays above the calculator, so it must stay reachable: it is not made inert.
      const bar = window.matchMedia('(max-width: 560px)').matches ? document.querySelector('.mobile-journal-nav') : null;
      modalFocus.open(nutrition, trigger, bar ? [nutritionBackdrop, bar] : [nutritionBackdrop]);
      return;
    }
    if (!nutrition.classList.contains('open')) return;
    const opener = modalFocus.release(nutrition);
    const fallback = !main.hidden ? $('catalogTitle') : !diaryPage.hidden ? $('diaryPageTitle') : !recipesPage?.hidden ? $('recipesPageTitle') : $('teaBack');
    if (!modalFocus.focus(opener, fallback) && nutrition.contains(document.activeElement)) document.activeElement.blur();
    nutrition.classList.remove('open');
    nutritionBackdrop.classList.remove('show');
    nutrition.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    closeCalculatorOptions();
  }
  function toggleMore(open = moreMenu.hidden) {
    if (moreMenu.hidden === !open) return;
    const hadFocus = moreMenu.contains(document.activeElement);
    if (!open) modalFocus.release(moreMenu);
    moreMenu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
    if (open) {
      (moreMenu.querySelector('.mobile-more-scroll') || moreMenu).scrollTop = 0;
      modalFocus.open(moreMenu, moreButton, [moreButton.closest("nav")]);
      modalFocus.focus(moreMenu.querySelector(".mobile-more-entry"));
    } else if (hadFocus) {
      modalFocus.focus(moreButton, document.querySelector('#workspaceSidebar [aria-current="page"]'));
    }
  }
  window.matchMedia("(min-width: 900px)").addEventListener("change", event => {
    if (event.matches && !moreMenu.hidden) toggleMore(false);
  });
  function saveCatalogState(cardKey = '') {
    if (main.hidden || diaryPage.hidden === false || !window.MeloralabCatalogReturnState) return;
    const card = cardKey ? [...document.querySelectorAll('[data-product-key]')].find(item => item.dataset.productKey === cardKey) : null;
    const focusedProduct = document.activeElement.closest?.('[data-product-key]');
    const visibleProduct = [...document.querySelectorAll('[data-product-key]')].find(item => {
      const bounds = item.getBoundingClientRect();
      return bounds.bottom > 72 && bounds.top < window.innerHeight;
    });
    const state = {
      query: $('search').value,
      category: activeCat,
      favoritesOnly,
      sortMode: catalogSortMode,
      scrollY: window.scrollY,
      cardKey: cardKey || card?.dataset.productKey || focusedProduct?.dataset.productKey || catalogReturnMemory?.cardKey || visibleProduct?.dataset.productKey || ''
    };
    catalogReturnMemory = state;
    try {
      window.MeloralabCatalogReturnState.save(window.sessionStorage, state);
    } catch { /* Returning to the catalog remains optional if session storage is blocked. */ }
  }
  function restoreCatalogState() {
    let state = catalogReturnMemory;
    try { state = window.MeloralabCatalogReturnState?.take(window.sessionStorage) || state; } catch { /* Use the in-memory snapshot. */ }
    if (!state) return false;
    catalogReturnMemory = null;
    const category = validProductCats.includes(state.category) ? state.category : 'all';
    // Coming back to the same filters, search and sort: the grid on the page is already right, so it is not rebuilt.
    const same = !catalogDirty && $('search').value === state.query && activeCat === category
      && favoritesOnly === state.favoritesOnly && (!state.sortMode || state.sortMode === catalogSortMode);
    $('search').value = state.query;
    activeCat = category;
    favoritesOnly = state.favoritesOnly;
    saveFilters({ productQuery: state.query, productCategory: activeCat, favoritesOnly });
    if (state.sortMode) setCatalogSort(state.sortMode);
    if (!same) render();
    requestAnimationFrame(() => {
      if (main.hidden || nutrition.classList.contains('open')) return;
      const card = [...document.querySelectorAll('[data-product-key]')].find(item => item.dataset.productKey === state.cardKey);
      window.scrollTo({ top: state.scrollY, behavior: 'instant' });
      if (card) requestAnimationFrame(() => {
        if (main.hidden || nutrition.classList.contains('open')) return;
        const button = card.querySelector('[data-open-product], .product-open');
        if (!button) return;
        button.focus({ preventScroll: true });
        // A rebuilt grid may use estimated heights for rows above the saved product.
        const bounds = button.getBoundingClientRect();
        if (bounds.top < 72 || bounds.bottom > window.innerHeight - 72) {
          button.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      });
    });
    return true;
  }
  function clearCatalogReturnState() {
    catalogReturnMemory = null;
    try { window.MeloralabCatalogReturnState?.clear(window.sessionStorage); } catch { /* Ignore blocked session storage. */ }
  }
  function routeSection(hash) { return /^#fit(?:\/|$)/.test(hash) && window.MeloraFit?.enabled() ? 'fit' : /^#lab(?:\/|$)/.test(hash) ? 'lab' : /^#science(?:\/|$)/.test(hash) ? 'science' : hash === '#diary' ? 'diary' : hash === '#recipes' ? 'recipes' : hash === '#tea' ? 'tea' : hash === '#home' || !hash ? 'overview' : 'products'; }
  function announceRoute(hash) { window.dispatchEvent(new CustomEvent('meloralab:route', { detail: routeSection(hash) })); }
  /* "Back" closes only the top overlay. Every open layer (quick view, calculator, "More", any dialog) holds one history
     entry with the same address; closing a layer by hand gives its entry back, so no dead step is left behind. */
  let layers = [], layerHash = location.hash, layerTraversal = false, layerPass = false, lateRoute = '', layerTimer = 0, layerFocus = null, layerBack = '', lateTimer = 0;
  function layerDepth() { return history.state?.meloraLayer || 0; }
  function setRoute(hash){
    if (location.hash !== hash) {
      if (layerTraversal) lateRoute = hash; // A closed layer's entry is still being given back, under this change.
      try {
        // A screen opened from inside a layer takes over the layer's history entry instead of stacking on it.
        if (layerDepth()) { history.replaceState(null, "", hash); history.scrollRestoration = 'auto'; }
        else history.pushState(null, "", hash);
      } catch { location.hash = hash; }
      queueLayerSync();
    }
    announceRoute(hash);
  }
  function openLayers() {
    return [
      productModal?.classList.contains('show') && productModal,
      nutrition.classList.contains('open') && nutrition,
      moreMenu && !moreMenu.hidden && moreMenu,
      ...document.querySelectorAll('dialog[open]')
    ].filter(Boolean);
  }
  function closeLayer(layer) {
    if (layer === productModal) closeProduct();
    else if (layer === nutrition) closeDrawer();
    else if (layer === moreMenu) toggleMore(false);
    else {
      // The dialog's own Escape path returns the focus; a dialog without one is simply closed.
      layer.dispatchEvent(new Event('cancel', { cancelable: true }));
      if (layer.open) layer.close();
    }
  }
  // Runs after the current task, so "close one layer, then open another or navigate" reuses the entry.
  function queueLayerSync() { if (!layerTimer) layerTimer = setTimeout(syncLayers); }
  function syncLayers() {
    layerTimer = 0;
    const open = openLayers();
    layers = layers.filter(layer => open.includes(layer)).concat(open.filter(layer => !layers.includes(layer)));
    layerHash = location.hash;
    if (layerTraversal) return;
    let depth = layerDepth();
    if (depth > layers.length) { layerTraversal = true; layerFocus = document.activeElement; layerBack = location.hash; history.go(layers.length - depth); return; }
    while (depth < layers.length) {
      history.scrollRestoration = 'manual'; // The entry left behind: Back to it must not move the page under the layer.
      if (depth) history.replaceState({ ...history.state, meloraUnder: true }, ''); // Another layer lies on this one.
      history.pushState({ meloraLayer: ++depth }, '');
    }
    history.scrollRestoration = 'auto'; // The current entry: a reload restores its scroll.
  }
  const layerWatch = new MutationObserver(queueLayerSync);
  layerWatch.observe(document.body, { subtree: true, attributeFilter: ['open'] });
  for (const layer of [productModal, nutrition, moreMenu]) if (layer) layerWatch.observe(layer, { attributeFilter: ['class', 'hidden'] });
  // Safari does not restore the scroll of a layer entry after a reload, so the offset travels in the entry's state.
  let reloadY = history.state?.meloraY;
  window.addEventListener('pagehide', () => { if (layerDepth()) history.replaceState({ ...history.state, meloraY: window.scrollY }, ''); });
  // Capture: a Back that only closes a layer is not a navigation, so other popstate listeners do not see it.
  window.addEventListener('popstate', event => {
    const moved = location.hash !== layerHash, own = layerTraversal, passing = layerPass, late = own ? lateRoute : '';
    // A page chosen by its hash while the entry is still being given back (the scanner does that when a dialog closes):
    // WebKit delivers that page first and the traversal after it, Chrome may drop the traversal. Wait for it a moment.
    if (own && !passing && location.hash !== layerBack) {
      lateRoute = layerHash = location.hash;
      clearTimeout(lateTimer);
      lateTimer = setTimeout(() => { layerTraversal = false; lateRoute = ''; queueLayerSync(); }, 500);
      return;
    }
    clearTimeout(lateTimer);
    // Firefox and Safari drop the focus to the page when they travel through history, Chrome keeps it.
    const held = own ? layerFocus : null;
    layerFocus = null;
    if (held && held !== document.body) setTimeout(() => { if (document.activeElement === document.body && held.isConnected) held.focus({ preventScroll: true }); });
    if (own && reloadY) window.scrollTo({ top: reloadY, behavior: 'instant' });
    reloadY = 0;
    layerHash = location.hash;
    layerTraversal = layerPass = false;
    lateRoute = '';
    if (late) {
      // The traversal landed under a screen that was chosen meanwhile: put that screen on top again.
      event.stopImmediatePropagation();
      setRoute(late);
      layerHash = location.hash;
      queueLayerSync();
      return;
    }
    if (moved) {
      // A page was opened above this layer entry without setRoute (the palette does): mark it, forward passes it too.
      if (!own && layerDepth() > layers.length) history.replaceState({ ...history.state, meloraSkip: true }, '');
      return; // The hashchange listeners route the new address.
    }
    // A leftover entry with a page above it (marked, or under the marked one): "forward" goes on to that page.
    const leftover = history.state?.meloraSkip || (history.state?.meloraUnder && layerDepth() > layers.length);
    if (leftover && (!own || passing)) { layerTraversal = layerPass = true; history.forward(); }
    else if (own) event.stopImmediatePropagation();
    else if (layerDepth() < layers.length) {
      event.stopImmediatePropagation();
      while (layers.length > layerDepth()) closeLayer(layers.pop());
    }
    queueLayerSync();
  }, true);
  queueLayerSync(); // A reload can land on the entry of a layer that is gone.
  // One owner for route visibility: every screen (including Science/Lab) is exclusive.
  let screenShown = false;
  function activateScreen(screen, hasFooter = false) {
    const changed = screen && screen.hidden;
    if (changed) closeProduct({ restoreFocus: false });
    for (const page of [main, overviewPage, productPage, recipesPage, diaryPage, teaPage, sciencePage, fitPage]) {
      if (page) page.hidden = page !== screen;
    }
    // Soft fade for the screen that appears (CSS runs it only without reduced motion); not on first load.
    if (screen && changed && screenShown) {
      screen.classList.remove('screen-enter');
      screen.onanimationend = event => { if (event.target === screen) screen.classList.remove('screen-enter'); };
      // Restart the fade in the next frame: reading offsetWidth here forced a layout of the whole new screen inside the tap.
      requestAnimationFrame(() => { if (!screen.hidden) screen.classList.add('screen-enter'); });
    }
    screenShown = true;
    footer.hidden = !hasFooter;
    document.body.classList.toggle('science-mode', screen === sciencePage);
    document.body.classList.toggle('fit-mode', screen === fitPage);
    if (screen !== sciencePage) document.title = t('homePageTitle');
    toggleMore(false);
  }
  // Coming back from a card to its list lands where the reader left it.
  const knowledgeScroll = {};
  let knowledgeAt = '';
  function showKnowledge(hash) {
    if (!sciencePage) return;
    if (!main.hidden) saveCatalogState();
    if (knowledgeAt && !sciencePage.hidden) knowledgeScroll[knowledgeAt] = window.scrollY;
    const backTo = knowledgeAt.startsWith(hash + '/') ? knowledgeScroll[hash] : 0;
    knowledgeAt = hash;
    setDrawer(false);
    activateScreen(sciencePage, true);
    setRoute(hash);
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.MeloraScience?.render();
    if (backTo) requestAnimationFrame(() => window.scrollTo({ top: backTo, behavior: 'instant' }));
  }
  // Fit is a flag-gated section: without the flag every #fit address falls through to the overview like any unknown hash.
  function showFit(hash = '#fit') {
    if (!fitPage || !window.MeloraFit?.enabled()) return;
    if (!main.hidden) saveCatalogState();
    setDrawer(false);
    activateScreen(fitPage, true);
    setRoute(hash);
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.MeloraFit.render(hash);
  }
  function showCatalog(restore = true) {
    setDrawer(false);
    activateScreen(main, true);
    document.body.dataset.workspaceView = 'products';
    const restored = restore && restoreCatalogState();
    if (!restored && catalogDirty) render();
    return restored;
  }
  function showProducts() {
    $("compareStartHint").hidden = true;
    clearCatalogReturnState();
    setCatalogFilters('all', false);
    showCatalog(false);
    setRoute('#catalog');
    $('catalog').scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function openCatalog(focusId) {
    if (focusId) clearCatalogReturnState();
    const restored = showCatalog(!focusId);
    if (!restored) {
      $('catalog').scrollIntoView({ block: 'start', behavior: 'instant' });
      $(focusId || 'catalogTitle').focus({ preventScroll: true });
    }
    setRoute('#catalog');
  }
  function showRecipes() {
    if (recipesPage.hidden && !main.hidden) saveCatalogState();
    setDrawer(false);
    activateScreen(recipesPage);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!firstRoute()) $('recipesPageTitle').focus({ preventScroll: true });
    setRoute('#recipes');
  }
  function showDiary(options = {}) {
    if (diaryPage.hidden && !main.hidden) saveCatalogState();
    setDrawer(false);
    activateScreen(diaryPage);
    if (validDiaryDate(options.day) && options.day !== diaryDay) {
      diaryDay = options.day;
      weekShift = 0;
    }
    drawDiary();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (options.notebook) requestAnimationFrame(() => {
      const title = $('diaryNotebookTitle');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      $('diaryNotebook').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    else if (!firstRoute()) $('diaryPageTitle').focus({ preventScroll: true });
    setRoute('#diary');
  }
  function closeDrawer() {
    setDrawer(false);
    if (!main.hidden) clearCatalogReturnState();
  }
  function openCalculator(options = {}) {
    toggleMore(false);
    if (main && !main.hidden && diaryPage.hidden) saveCatalogState(options.cardKey || '');
    $('drawerTitle').textContent = t('nutritionPanel');
    $('drawerHint').textContent = t(options.productId ? 'portionHint' : 'panelHint');
    prepareCalculator(options);
    setDrawer(true, options.trigger || document.activeElement);
    nutrition.scrollTop = 0;
    requestAnimationFrame(() => {
      if (!nutrition.classList.contains('open')) return;
      if (options.manualEntry) openManualForm(options.manualEntry);
      else (options.focusMass ? $('drawerGrams') : $('drawerClose')).focus();
    });
  }
  function openDiary(options = {}) {
    showDiary(options);
  }
  function openTea() {
    if (!diaryPage.hidden) teaReturn = 'diary';
    else { saveCatalogState(); teaReturn = 'catalog'; }
    setDrawer(false);
    activateScreen(teaPage);
    window.scrollTo({ top: 0, behavior: 'instant' });
    setRoute('#tea');
    document.dispatchEvent(new CustomEvent('meloralab:tea-open'));
  }
  function closeTea() {
    if (!teaPage) return;
    teaPage.hidden = true;
    if (teaReturn === 'diary') showDiary();
    else { showCatalog(); setRoute('#catalog'); }
  }


  const RECENT_KEY = 'melora-recent-views-v1';

  function readRecent() {
    try {
      const list = JSON.parse(sessionStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? [...new Set(list.map(id => window.MeloraKeys?.resolve(id)?.key).filter(key => key && findProductByKey(key)))].slice(0, 12) : [];
    } catch { return []; }
  }
  function rememberRecent(key) {
    try {
      syncOverviewScope();
      const canonical = window.MeloraKeys?.resolve(key)?.key;
      if (!canonical || !findProductByKey(canonical)) return;
      const list = readRecent().filter(id => id !== canonical);
      list.unshift(canonical);
      sessionStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12)));
    } catch { /* history is optional */ }
  }
  function overviewQuickCard(kind, title, desc, count) {
    return '<button type="button" class="overview-card" data-nav="' + kind + '"><span class="overview-card-icon" aria-hidden="true">' + '<i class="bi ' + (kind === 'products' ? 'bi-apple' : kind === 'diary' ? 'bi-journal-text' : kind === 'recipes' ? 'bi-list-ul' : 'bi-calculator') + '"></i>' + '</span>'
      + '<span class="overview-card-body"><strong>' + esc(title) + '</strong><small>' + esc(count || desc) + '</small></span><span class="overview-card-arrow" aria-hidden="true">›</span></button>';
  }
  function currentScope() {
    try { return window.MeloralabAccountSync?.getState?.().scope || 'guest'; } catch { return 'guest'; }
  }
  let overviewScope = currentScope();
  function syncOverviewScope() {
    const scope = currentScope();
    if (scope !== overviewScope) {
      try { sessionStorage.removeItem(RECENT_KEY); } catch { /* optional */ }
    }
    overviewScope = scope;
  }
  function renderOverview() {
    if (!overviewPage) return;
    syncOverviewScope();
    const favorites = favoriteProducts();
    let dishes = [];
    try { dishes = dishUI?.listRecipes?.() || []; } catch { dishes = []; }
    $('overviewQuick').innerHTML = overviewQuickCard('products', t('navProducts'), '', productsCount(listed.length))
      + overviewQuickCard('diary', t('diaryShort'), t('quickDiary'), '')
      + overviewQuickCard('recipes', t('quickRecipesTitle'), t('quickRecipes'), '')
      + overviewQuickCard('calculator', t('quickCalculatorTitle'), t('quickCalculator'), '');
    const dailyNode = $('overviewDaily');
    if (dailyNode && window.MeloralabRasterUI) dailyNode.innerHTML = window.MeloralabRasterUI.daily(listed, window.MELORA_NUTRIENTS || {}, lang, Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5));
    const recent = readRecent().slice(0, 6);
    $('overviewRecent').innerHTML = recent.length
      ? recent.map(key => { const f = findProductByKey(key); if (!f) return ''; const name = lang === 'ru' ? (f.ru || f.de) : (f.de || f.ru);
          return '<button type="button" class="overview-tile" data-recent-key="' + esc(key) + '"><span class="overview-tile-art">' + productArt(f) + '</span><span class="overview-tile-name">' + esc(name) + '</span></button>'; }).join('')
      : '<p class="overview-empty">' + esc(t('viewedEmpty')) + '</p>';
    $('overviewHistory').hidden = !recent.length;
    $('overviewClearRecent').hidden = !recent.length;
    $('overviewFavorites').innerHTML = favorites.length
      ? favorites.slice(0, 4).map(f => { const name = lang === 'ru' ? (f.ru || f.de) : (f.de || f.ru);
          return '<button type="button" class="overview-chip" data-recent-key="' + esc(favoriteKey(f)) + '">' + esc(name) + '</button>'; }).join('')
      : '<p class="overview-empty">' + esc(t('overviewFavoritesEmpty')) + '</p>';
    $('overviewDishes').innerHTML = dishes.length
      ? dishes.slice(0, 3).map(dish => '<p class="overview-dish">' + esc(lang === 'ru' ? (dish.ru || dish.de) : (dish.de || dish.ru)) + '</p>').join('')
      : '<p class="overview-empty">' + esc(t('dishesEmpty')) + '</p><button type="button" class="btn" data-create-dish>' + esc(t('createDish')) + '</button>';
    const search = $('overviewSearch');
    if (search) { search.placeholder = t('overviewSearch'); search.setAttribute('aria-label', t('overviewSearch')); }
  }
  function showOverview(options = {}) {
    if (!overviewPage) return showProducts();
    setDrawer(false);
    activateScreen(overviewPage);
    document.body.dataset.workspaceView = 'overview';
    renderOverview();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!options.keepHash) setRoute('#home');
    if (options.focusTitle !== false) $('overviewTitle').focus({ preventScroll: true });
  }
  function overviewSearchSubmit(event) {
    event.preventDefault();
    const query = $('overviewSearch').value.trim();
    // showProducts resets the category and favorites filters for a global dashboard search.
    $('search').value = query;
    saveFilters({ productQuery: query });
    $('catalogOptions').open = false;
    showProducts();
  }
  if (overviewPage) {
    $('overviewSearchForm').removeAttribute('inert');
    $('overviewSearchForm').addEventListener('submit', overviewSearchSubmit);
    $('overviewClearRecent').addEventListener('click', () => { try { sessionStorage.removeItem(RECENT_KEY); } catch {} renderOverview(); if ($('overviewHistory').hidden) $('overviewSearch').focus({ preventScroll: true }); });
    $('overviewAllFavorites').dataset.nav = 'favorites';
    $('overviewAllDishes').dataset.nav = 'recipes';
    overviewPage.addEventListener('click', event => {
      const create = event.target.closest('[data-create-dish]');
      if (create) { dishUI?.create(create); return; }
      const tile = event.target.closest('[data-recent-key]');
      if (tile) openProduct(tile.dataset.recentKey, tile);
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !overviewPage.hidden) {
        event.preventDefault();
        $('overviewSearch').focus();
      }
    });
    window.addEventListener('meloralab:account-language', () => {
      if (!overviewPage.hidden) renderOverview();
      if (productPage && !productPage.hidden) renderProductPage(location.hash.slice('#product/'.length), { focusTitle: false });
    });
    window.addEventListener('meloralab:account-data-loaded', () => {
      syncOverviewScope();
      if (productPage && !productPage.hidden) renderProductPage(location.hash.slice('#product/'.length), { focusTitle: false });
      if (!overviewPage.hidden) renderOverview();
    });
    window.addEventListener('meloralab:sync-state', event => {
      const node = $('dishSyncStatus');
      if (!node) return;
      const mode = event.detail?.datasets?.dishes;
      if (!mode) { node.hidden = true; node.textContent = ''; return; }
      const labels = lang === 'de'
        ? { local: 'Auf diesem Gerät gespeichert', pending: 'Wird synchronisiert', synced: 'Im Konto gespeichert', unavailable: 'Cloud-Speicher nicht verfügbar', error: 'Synchronisierung fehlgeschlagen', conflict: 'Konflikt auflösen' }
        : { local: 'Сохранено на устройстве', pending: 'Синхронизация', synced: 'Сохранено в аккаунте', unavailable: 'Облачное хранилище недоступно', error: 'Не удалось синхронизировать', conflict: 'Требуется разрешить конфликт' };
      node.hidden = false;
      node.dataset.status = mode;
      node.textContent = labels[mode] || labels.local;
    });
    for (const event of ['meloralab:favorites-changed', 'meloralab:dishes-changed']) {
      window.addEventListener(event, () => { if (!overviewPage.hidden) renderOverview(); });
    }
  }

  const productPage = $('productDetailPage');
  let productPageKey = '';
  let productLateMissing = false;
  // A product opened before the late modules arrived is drawn once more, keeping its tab, without moving focus.
  window.addEventListener('melora:late-ready', () => { if (productLateMissing && productPageKey && productPage && !productPage.hidden) renderProductPage(productPageKey, { focusTitle: false }); });

  function scrollToSection(id) {
    const f = findProductByKey(productPageKey);
    if (!f) return;
    $('productPageBody').innerHTML = '';
  }
  function productPageMarkup(f) {
    const isRu = lang === 'ru';
    const name = isRu ? (f.ru || f.de) : (f.de || f.ru);
    const alt = isRu ? (f.de || '') : (f.ru || '');
    const category = t(catKey[f.cat] || 'catOther');
    const desc = isRu ? (f.descRu || '') : (f.descDe || '');
    const proc = isRu ? (f.procRu || '') : (f.procDe || '');
    const store = isRu ? (f.storeRu || '') : (f.storeDe || '');
    const allergens = isRu ? (f.allRu || '') : (f.allDe || '');
    const nutrients = window.MELORA_NUTRIENTS?.[f.id] || null;
    const labels = (window.MELORA_NUTRIENT_LABELS || {})[lang] || {};
    const tabLabel = key => (labels.tabs && labels.tabs[key]) || key;
    const nutrientName = key => (labels.names && labels.names[key]) || key;
    const formatNutrient = item => esc(Number(item.value).toLocaleString(isRu ? 'ru-RU' : 'de-DE', { maximumFractionDigits: 3 })) + ' ' + esc(window.MELORA_NUTRIENT_LABELS?.[isRu ? 'ru' : 'de']?.units?.[item.unit] || item.unit);
    const groupPanel = (group, title) => {
      const rows = nutrients?.groups?.[group];
      if (!rows || !Object.keys(rows).length) return '<div class="product-panel"><h2>' + esc(title) + '</h2><p class="product-note">' + esc(labels.missing || t('noData')) + '</p></div>';
      const share = item => { const text = window.MeloralabRI ? window.MeloralabRI.label(window.MeloralabRI.percent(rowKey, item.value, item.unit), isRu ? 'ru-RU' : 'de-DE') : ''; return text ? ' <span class="nutrient-ri" title="' + esc(t('riTitle')) + '">' + esc(text) + '</span>' : ''; };
      let rowKey = '', anyShare = false;
      const list = Object.entries(rows).map(([key, item]) => { rowKey = key; const part = share(item); anyShare = anyShare || !!part; return '<dt>' + esc(nutrientName(key)) + '</dt><dd>' + formatNutrient(item) + part + '</dd>'; }).join('');
      return '<div class="product-panel"><h2>' + esc(title) + '</h2><p class="product-note">' + esc(t('per100g')) + '</p><dl class="nutrient-list">' + list + '</dl>' + (anyShare ? '<p class="product-note nutrient-ri-note">' + esc(t('riNote')) + '</p>' : '') + '</div>';
    };
    const tabs = [
      ['overview', tabLabel('overview')],
      ['nutrition', tabLabel('nutrition')],
      ['micronutrients', tabLabel('micronutrients')],
      ['aminoAcids', tabLabel('aminoAcids')],
      ['fattyAcids', tabLabel('fattyAcids')],
      ['sources', tabLabel('sources')]
    ];
    const other = nutrients?.groups?.other || {};
    const sodium = nutrients?.groups?.minerals?.sodium;
    const extra = [['fiber', other.fiber], ['sugars', other.sugars], ['water', other.water], ['sodium', sodium]].filter(([, value]) => value);
    // Show mass per 100 g, not relative calorie shares; unknown values stay unknown.
    const macroVisual = '<div class="macro-visual" aria-hidden="true"><small>' + esc(t('macroScale')) + '</small>' + [['proteinShort',f.p],['fatShort',f.fat],['carbsShort',f.carb]].map(([key,raw]) => {
      const known = typeof raw === 'number' && Number.isFinite(raw) && raw >= 0;
      return '<div class="macro-visual-row"><span>' + esc(t(key)) + '</span><strong>' + esc(displayMetric(raw, 1)) + (known ? ' ' + esc(t('massUnit')) : '') + '</strong>' + (known ? '<span class="macro-track"><span style="--amount:' + Math.min(raw,100) + '%"></span></span>' : '') + '</div>';
    }).join('') + '</div>';
    const nutrition = '<div class="product-panel product-nutrition"><h2>' + esc(t('nutrition')) + '</h2><p>' + esc(t('per100g')) + '</p><span class="big">' + esc(displayMetric(f.cal, 0)) + ' ' + esc(t('diaryKcalUnit')) + '</span>' + macroVisual + (window.MeloralabEnergyUI ? window.MeloralabEnergyUI.sources(f, lang) : '') + '<dl class="nutrient-list"><dt>' + esc(t('proteinShort')) + '</dt><dd>' + esc(withUnit(f.p, 'massUnit')) + '</dd><dt>' + esc(t('fatShort')) + '</dt><dd>' + esc(withUnit(f.fat, 'massUnit')) + '</dd><dt>' + esc(t('carbsShort')) + '</dt><dd>' + esc(withUnit(f.carb, 'massUnit')) + '</dd>' + extra.map(([key, item]) => '<dt>' + esc(nutrientName(key)) + '</dt><dd>' + formatNutrient(item) + '</dd>').join('') + '</dl><p class="product-note">' + esc(t('sourceNote')) + '</p></div>';
    const source = nutrients?.source;
    const sourceField = key => (labels.fields && labels.fields[key]) || key;
    // ISO dates read as DD.MM.YYYY in both German and Russian.
    const sourceValue = (key, value) => '<dt>' + esc(sourceField(key)) + '</dt><dd>' + esc(key === 'retrieved' ? String(value).replace(/^(\d{4})-(\d\d)-(\d\d).*/, '$3.$2.$1') : value) + '</dd>';
    const sourceRows = source ? [
      ['provider', source.provider],
      ['database', [source.database, source.version].filter(Boolean).join(' ')],
      ['description', source.description],
      ['identifier', source.fdcId ? ('FDC ' + source.fdcId) : (source.blsCode || '')],
      ['license', source.license],
      ['citation', source.citation],
      ['retrieved', source.retrievedAt]
    ].filter(([, value]) => value) : [];
    const sourcePanel = '<div class="product-panel"><h2>' + esc(labels.sourceTitle || t('tabSources')) + '</h2>' + (source ? '<dl class="nutrient-list source-list">' + sourceRows.map(([key, value]) => sourceValue(key, value)).join('') + '</dl>' + (source.fdcId ? '<p><a href="https://fdc.nal.usda.gov/fdc-app.html#/food-details/' + encodeURIComponent(source.fdcId) + '/nutrients" target="_blank" rel="noopener noreferrer">' + esc(labels.openSource) + '</a></p>' : '') : '<p class="product-note">' + esc(labels.missing || t('noData')) + '</p>') + '<p class="product-note">' + esc(labels.sourceNote || t('sourceNote')) + '</p></div>';
    const panels = {
      overview: '<div class="product-panel"><h2>' + esc(t('aboutProduct')) + '</h2><p>' + esc(desc) + '</p>' + (allergens ? '<h2>' + esc(t('allergens')) + '</h2><p>' + esc(allergens) + '</p>' : '') + '<h2>' + esc(t('storage')) + '</h2><p>' + esc(store) + '</p><h2>' + esc(t('production')) + '</h2><p>' + esc(proc) + '</p></div>',
      nutrition: nutrition,
      micronutrients: groupPanel('vitamins', labels.groups.vitamins) + groupPanel('minerals', labels.groups.minerals),
      aminoAcids: groupPanel('aminoAcids', labels.groups.aminoAcids),
      fattyAcids: groupPanel('fattyAcids', labels.groups.fattyAcids),
      sources: sourcePanel
    };
    return '<div class="product-hero"><div class="product-hero-art">' + productArt(f) + '</div><div class="product-hero-copy"><div class="kicker">' + esc(category) + '</div><h1 tabindex="-1" id="productPageTitle">' + esc(name) + '</h1>' + (alt ? '<div class="product-alt" lang="' + (isRu ? 'de' : 'ru') + '">' + esc(alt) + '</div>' : '') + '<p>' + esc(desc) + '</p><div class="product-actions">' + favoriteButton(f) + comparison.cardButton(f) + '<button type="button" class="btn" data-product-portion>' + esc(t('portionCalculate')) + '</button></div></div>' + (window.MeloralabRasterUI ? window.MeloralabRasterUI.render(f, nutrients, lang) : '') + '</div>'
      + '<div class="product-tabs" role="tablist" aria-label="' + esc(t('tabsLabel') || (isRu ? 'Разделы' : 'Bereiche')) + '">' + tabs.map(([id, label], index) => '<button type="button" class="product-tab" role="tab" id="ptab-' + id + '" aria-controls="ppanel-' + id + '" aria-selected="' + (index === 0) + '" tabindex="' + (index === 0 ? 0 : -1) + '" data-tab="' + id + '">' + esc(label) + '</button>').join('') + '</div>'
      + '<div class="product-panels">' + tabs.map(([id], index) => '<div class="product-panels-inner" role="tabpanel" id="ppanel-' + id + '" aria-labelledby="ptab-' + id + '" data-panel="' + id + '"' + (index === 0 ? '' : ' hidden') + '>' + panels[id] + '</div>').join('') + '</div>'
      + (window.MeloralabSwapUI ? window.MeloralabSwapUI.render(f, listed.filter(food => food.id !== window.MeloraAliases.canonical(f.id)), lang) : '');
  }
  function selectProductTab(id) {
    for (const tab of productPage.querySelectorAll('.product-tab')) {
      const active = tab.dataset.tab === id;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const panel of productPage.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== id;
  }
  function renderProductPage(key, options = {}) {
    if (!productPage) return false;
    const resolved = window.MeloraKeys?.resolve(key);
    const f = resolved ? data.find(item => item.id === resolved.id) : null;
    const body = $('productPageBody');
    if (!f) {
      productPageKey = '';
      body.innerHTML = '<div class="product-missing"><h1 tabindex="-1" id="productPageTitle">' + esc(t('productNotFound') || 'Продукт не найден') + '</h1><p>' + esc(t('productNotFoundHint') || 'Проверьте ссылку или вернитесь в каталог.') + '</p><button type="button" class="btn" data-page-catalog>' + esc(t('backToCatalog')) + '</button></div>';
      if (options.focusTitle !== false) body.querySelector('#productPageTitle')?.focus({ preventScroll: true });
      return false;
    }
    const previousTab = options.tab || productPage.querySelector('.product-tab[aria-selected="true"]')?.dataset.tab || 'overview';
    productPageKey = resolved.key;
    productLateMissing = !window.MeloralabSwapUI;
    body.innerHTML = productPageMarkup(f);
    if (previousTab !== 'overview') selectProductTab(previousTab);
    if (options.focus) productPage.querySelector(options.focus)?.focus({ preventScroll: true });
    else if (options.focusTitle !== false && !firstRoute()) productPage.querySelector('#productPageTitle')?.focus({ preventScroll: true });
    return true;
  }
  function openProductPage(key, options = {}) {
    if (!productPage) return;
    const resolvedKey = window.MeloraKeys?.resolve(key);
    if (!options.keepHash && (!resolvedKey || !data.some(item => item.id === resolvedKey.id))) return;
    const canonicalKey = resolvedKey ? resolvedKey.key : key;
    if (!main.hidden) { try { saveCatalogState(canonicalKey); } catch {} }
    setDrawer(false);
    activateScreen(productPage);
    document.body.dataset.workspaceView = 'product';
    if (renderProductPage(canonicalKey) && resolvedKey) window.MeloraOverview?.remember(canonicalKey);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!options.keepHash) setRoute('#product/' + encodeURIComponent(canonicalKey));
    else announceRoute('#product/' + encodeURIComponent(canonicalKey));
  }
  function closeProductPage() {
    productPage.hidden = true;
    if (typeof openCatalog === 'function') openCatalog();
    else showProducts();
  }
  if (productPage) {
    productPage.addEventListener('click', event => {
      if (event.target.closest('[data-page-catalog]')) { closeProductPage(); return; }
      const tab = event.target.closest('[data-tab]');
      if (tab) { selectProductTab(tab.dataset.tab); tab.focus(); return; }
      const fav = event.target.closest('[data-favorite-key]');
      if (fav) { event.preventDefault(); const f = findProductByKey(productPageKey); if (f) toggleFavoriteEntry(f); renderProductPage(productPageKey, { focus: '.product-actions [data-favorite-key]' }); return; }
      const cmp = event.target.closest('[data-compare-id]');
      if (cmp) { comparison.change(cmp.dataset.compareId); renderProductPage(productPageKey, { focus: '.product-actions [data-compare-id]' }); return; }
      if (event.target.closest('[data-product-portion]')) { const f = findProductByKey(productPageKey); if (f) openCalculator({ productId: f.id, grams: 100, trigger: event.target }); }
    });
    productPage.addEventListener('keydown', event => {
      const tab = event.target.closest('[data-tab]');
      if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...productPage.querySelectorAll('.product-tab')];
      const index = tabs.indexOf(tab);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selectProductTab(tabs[next].dataset.tab);
      tabs[next].focus();
    });
    $('productBack').addEventListener('click', closeProductPage);
  }
  function routeFromHash(options = {}) {
    const hash = location.hash || '';
    if (routeSection(hash) === 'science' || routeSection(hash) === 'lab') { showKnowledge(hash); return; }
    if (routeSection(hash) === 'fit') { showFit(hash); return; }
    if (hash.startsWith('#product/')) {
      announceRoute(hash);
      let key = '';
      try { key = decodeURIComponent(hash.slice('#product/'.length)); } catch { key = ''; }
      if (!productPage) return;
      const resolved = window.MeloraKeys?.resolve(key);
      const exists = resolved && data.some(item => item.id === resolved.id);
      // history.state is kept: it may mark the entry of an overlay.
      if (exists && !productPage.hidden && productPageKey === resolved.key) {
        history.replaceState(history.state, '', '#product/' + encodeURIComponent(resolved.key));
        return;
      }
      if (productPage.hidden) openProductPage(key, { keepHash: true });
      else renderProductPage(key);
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (exists) history.replaceState(history.state, '', '#product/' + encodeURIComponent(resolved.key));
      return;
    }
    const knownRoute = hash === '#catalog' || hash === '#label' || hash === '#about' || hash === '#diary' || hash === '#recipes' || hash === '#tea' || hash === '#home' || hash === '';
    if (!knownRoute) {
      if ([main, overviewPage, productPage, recipesPage, diaryPage, teaPage, sciencePage, fitPage].every(page => !page || page.hidden)) showOverview({ keepHash: true, focusTitle: !options.initial });
      return;
    }
    announceRoute(hash);
    if (productPage) productPage.hidden = true;
    if (hash === '#catalog' || hash === '#label' || hash === '#about') {
      if (main.hidden) showCatalog();
      if (hash !== '#catalog') requestAnimationFrame(() => $(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' }));
      return;
    }
    if (hash === '#diary') { if (diaryPage.hidden) openDiary(); return; }
    if (hash === '#recipes') { if (recipesPage.hidden) showRecipes(); return; }
    if (hash === '#tea') { if (teaPage.hidden) openTea(); return; }
    if (!hash || hash === '#home') { if (overviewPage && (options.initial || overviewPage.hidden)) showOverview({ keepHash: true, focusTitle: !options.initial }); }
  }
  window.addEventListener('hashchange', routeFromHash);
  window.addEventListener('hashchange', () => { layerHash = location.hash; queueLayerSync(); }); // After routing.
  window.MeloraProductPage = { open: openProductPage, close: closeProductPage, route: routeFromHash };
  window.MeloraOverview = { show: showOverview, render: renderOverview, remember: rememberRecent };
  window.MeloralabNavigation = { openCalculator, openDiary, showCatalog, showProducts, showRecipes, showOverview, closeDrawer, openCatalog, openProductPage, showKnowledge, showFit, closeMore: () => toggleMore(false) };
  document.addEventListener('meloralab:open-calculator', event => openCalculator(event.detail || {}));
  document.addEventListener('meloralab:open-diary', event => openDiary(event.detail || {}));
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (moreMenu && !target.closest('#mobileMoreMenu') && !target.closest('#mobileMoreBtn')) toggleMore(false);
    if (target.closest('.catalog-skip-link')) {
      event.preventDefault();
      const screen = [main, overviewPage, productPage, recipesPage, diaryPage, teaPage, sciencePage, fitPage].find(page => page && !page.hidden);
      const anchor = screen === main ? $('catalogTitle') : screen?.querySelector('h1, h2') || screen;
      if (anchor) { anchor.setAttribute('tabindex', '-1'); anchor.focus(); anchor.scrollIntoView({ block: 'start' }); }
      return;
    }
    if (target.closest('#mobileMoreBtn')) { event.preventDefault(); if (nutrition.classList.contains('open')) closeDrawer(); toggleMore(); return; }
    if (target.closest('#mobileMoreClose')) { event.preventDefault(); toggleMore(false); return; }
    if (target.closest('#navFavorites')) { event.preventDefault(); showCatalog(); if (!favoritesOnly) setCatalogFilters(activeCat, true); $('catalog').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); setRoute('#catalog'); return; }
    if (target.closest('.brand[href="#home"]')) { event.preventDefault(); clearCatalogReturnState(); showOverview(); return; }
    if (target.closest('[data-open-notebook]')) { event.preventDefault(); openDiary({ notebook: true }); return; }
    if (target.closest('#calculatorOpenDiary')) { event.preventDefault(); openDiary({ day: savedPortion?.day }); return; }
    if (target.closest('[data-open-diary]')) { event.preventDefault(); openDiary(); return; }
    const calculator = target.closest('[data-open-nutrition]');
    if (calculator) {
      event.preventDefault();
      // Tapping the calculator tab while it is open keeps what was entered and returns focus to the dialog.
      if (nutrition.classList.contains('open')) { $('drawerClose').focus(); return; }
      openCalculator({ trigger: calculator });
      return;
    }
    if (target.closest('#drawerClose') || target === nutritionBackdrop) { event.preventDefault(); closeDrawer(); return; }
    const portion = target.closest('[data-calculate-product]');
    if (portion) { event.preventDefault(); event.stopPropagation(); const key = portion.dataset.calculateProduct, food = findProductByKey(key); if (food) openCalculator({ productId: food.id, cardKey: key, focusMass: true, trigger: portion }); return; }
    const catalogLink = target.closest('#catalogNav, #mobileCatalogNav, [data-catalog-jump]');
    if (catalogLink && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      const jump = catalogLink.dataset.catalogJump;
      openCatalog(jump === 'search' ? 'search' : jump === 'heading' ? 'catalogTitle' : undefined);
      return;
    }
    const helpLink = target.closest('#mobileMoreMenu [data-show-catalog]');
    if (helpLink) {
      event.preventDefault();
      showCatalog(false);
      const hash = helpLink.getAttribute('href');
      setRoute(hash);
      const section = $(hash.slice(1));
      const heading = section?.querySelector('h2');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      section?.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    if (target.closest('[data-show-catalog]')) { showCatalog(false); return; }
    if (target.closest('[data-open-tea]')) { event.preventDefault(); openTea(); return; }
    if (target.closest('#teaBack')) { event.preventDefault(); closeTea(); return; }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || $('accountDialog')?.open) return;
    if (productModal?.classList.contains('show')) { closeProduct(); return; }
    if (nutrition.classList.contains('open')) { closeDrawer(); return; }
    if (!moreMenu?.hidden) { toggleMore(false); moreButton.focus(); return; }
    if (teaPage && !teaPage.hidden) closeTea();
  });
})();

dishUI = window.MeloralabDishUI.mount({
  storage, products: data, searchProducts, getLanguage: () => lang, escape: esc,
  getScope: () => window.MeloralabAccountSync?.getState().scope,
  openCalculator: options => window.MeloralabNavigation.openCalculator(options),
  drawer: $("#nutritionDrawer")
});
window.addEventListener("meloralab:account-language", dishUI.localize);
document.getElementById("catalog").inert = false;
document.getElementById("firstExplorer")?.remove();
document.getElementById("catalogRow")?.remove();
const initialGrid = document.getElementById("products");
if (location.hash === "#catalog" && document.documentElement.classList.contains("catalog-start")) {
  for (const card of Array.from(initialGrid.children)) {
    if (card.lang !== lang) card.remove();
    else card.removeAttribute("lang");
  }
} else {
  initialGrid.replaceChildren();
  document.documentElement.classList.remove("catalog-start");
}
if (document.documentElement.classList.contains("pending-route")) {
  document.getElementById("overviewPage").hidden = true;
  document.documentElement.classList.remove("pending-route");
}
// A page opened from a link starts at the top: a heading focused there would only draw a frame around itself.
document.documentElement.classList.add("first-route");
for (const type of ["pointerdown", "keydown", "click", "hashchange", "popstate"]) {
  addEventListener(type, () => document.documentElement.classList.remove("first-route"), { capture: true, once: true });
}
window.MeloraProductPage?.route({ initial: true });
// A hash naming a hidden element (the old #home) would start Tab from there, past the whole screen.
// The browser jumps to the fragment around the load event, so the start is moved after it.
addEventListener("load", () => setTimeout(() => {
  if (location.hash.length < 2 || document.activeElement !== document.body || !document.getElementById(location.hash.slice(1))?.closest("[hidden]")) return;
  document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); document.body.blur(); document.body.removeAttribute("tabindex");
}), { once: true });
// A short pulse confirms a favourite or comparison switch, and only when the state really changed.
document.addEventListener("click", event => {
  const button = event.target.closest?.("[data-favorite-key], [data-compare-id]");
  if (!button) return;
  const attribute = button.hasAttribute("data-favorite-key") ? "data-favorite-key" : "data-compare-id";
  const selector = "[" + attribute + '="' + CSS.escape(button.getAttribute(attribute)) + '"]';
  const before = button.getAttribute("aria-pressed");
  setTimeout(() => document.querySelectorAll(selector).forEach(control => {
    control.classList.remove("just-toggled");
    if (control.getAttribute("aria-pressed") === before || !control.offsetParent) return;
    void control.offsetWidth;
    control.classList.add("just-toggled");
  }));
}, true);
// The overview picture settles in once per visit; search and text never wait for it.
const heroArt = document.querySelector(".overview-welcome-art img");
if (heroArt) {
  const settle = () => { heroArt.classList.add("hero-intro"); heroArt.addEventListener("animationend", () => heroArt.classList.remove("hero-intro"), { once: true }); };
  if (heroArt.complete) settle(); else heroArt.addEventListener("load", settle, { once: true });
}
// Safari on iPhone applies :active styles only when the page listens for touches.
document.addEventListener("touchstart", () => {}, { passive: true });
window.addEventListener("meloralab:account-data-loaded", () => {
  if (!dishUI.onScopeChange() || !calculatorProduct?.dishPer100) return;
  calculatorProduct = null;
  savedPortion = null;
  localizeCalculator();
});
