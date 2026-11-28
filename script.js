const storage = window.MeloralabStore || localStorage;


const T={
ru:{menuTitle:"Меню",menuProducts:"Продукты",menuProductsDesc:"Каталог и поиск",menuCalculator:"Калькулятор КБЖУ",menuCalculatorDesc:"Расчёт порции и дневник питания",menuLabels:"Как читать этикетку",menuLabelsDesc:"Состав и аллергены",menuCategories:"Категории",menuCategoriesDesc:"Группы продуктов",menuNotes:"Мой блокнот",menuNotesDesc:"Личные заметки на устройстве",menuAbout:"О проекте",menuAboutDesc:"Что такое MELORA",menuFoot:"MELORA · знания о продуктах",menuTea:"Спешл фор Настюша",menuTeaDesc:"Чайная коллекция и рекомендации",
navProducts:"Продукты",mobileHome:"Главная",mobileCatalog:"Каталог",mobileCalc:"КБЖУ",mobileTea:"Чай",diaryShort:"Дневник",navLabels:"Этикетки",navNutrition:"Пищевая ценность",navAbout:"О проекте",eyebrow:"Еда — понятнее, чем кажется",heroTitle:"Ты ешь.<br><em>Мы анализируем.</em>",heroLead:"Продукты без секретов и цифры без лишних вопросов.",homeSearch:"Поиск RU / DE",homeNutrition:"Расчёт КБЖУ",homeTea:"100 видов чая",heroCalculator:"Калькулятор КБЖУ",diaryTotal:"Всего в дневнике",dayToday:"Сегодня",dayYesterday:"Вчера",portionCount:"порций",explore:"Открыть энциклопедию ↘",labelButton:"Как читать этикетку",promise:"Понятно. Практично. С опорой на источники.",intro:"Справочные данные — не замена этикетке конкретного продукта.",catalogTitle:"Энциклопедия продуктов",catalogDesc:"Ищи продукты по названию, категории или немецкому переводу. Открой карточку, чтобы увидеть подробности.",reset:"Сбросить",all:"Все продукты",dairy:"Молочные",meat:"Мясо и птица",fish:"Рыба",grain:"Зерновые",fruit:"Овощи и фрукты",other:"Другое",labelKicker:"Полезный навык",labelTitle:"Читай этикетку увереннее.",labelDesc:"Три пункта, которые помогут понять упаковку и сравнить похожие продукты.",label1:"Список ингредиентов",label1d:"Ингредиенты обычно перечислены по убыванию массы на момент использования при производстве.",label2:"Аллергены",label2d:"Проверь выделенные аллергены и предупреждения. Не полагайся только на один фрагмент упаковки.",label3:"Пищевая ценность",label3d:"Для сравнения смотри значения на 100 г или 100 мл, а не только на порцию.",nutritionTitle:"Пищевая ценность",nutritionDesc:"Выбери продукт и массу порции. Калькулятор пересчитает ориентировочные значения из карточки.",calcTitle:"Калькулятор порции",calcDesc:"Расчёт по справочным значениям на 100 г.",food:"Продукт",grams:"Масса порции, г",compareTitle:"Как сравнивать продукты?",compareDesc:"Сравнение корректно, когда показатели приведены к одной основе.",compare1:"Сравнивай похожие категории продуктов.",compare2:"Используй значения на 100 г или 100 мл.",compare3:"Учитывай способ приготовления: сырой и готовый продукт могут отличаться.",compare4:"Проверяй состав конкретной упаковки.",categoriesTitle:"Категории",categoriesDesc:"Выбери группу, чтобы отфильтровать каталог.",aboutTitle:"Знания о еде без лишнего шума.",aboutDesc:"MELORA — независимый образовательный проект о пищевых продуктах. Мы объясняем термины и помогаем ориентироваться в маркировке.",trustTitle:"Как мы работаем с данными",trust1:"Справочные значения обозначаются как ориентировочные.",trust2:"Данные конкретного бренда нужно сверять с его упаковкой.",trust3:"Информация о безопасности не заменяет официальные рекомендации и требования.",scopeTitle:"Что будет дальше",scopeDesc:"Следующие обновления расширят базу продуктов, добавят справочник пищевых добавок, объяснения аллергенов и больше материалов о хранении.",footer:"Знай, что ты ешь. Энциклопедия продуктов на русском и немецком.",aboutLink:"О проекте",labelLink:"Этикетки",protein:"Белки",fat:"Жиры",carbs:"Углеводы",energy:"Энергия",description:"Описание",allergens:"Аллергены и важные замечания",storage:"Хранение",production:"Как производят",sourceNote:"Пищевая ценность — ориентир на 100 г съедобной части. Значения могут различаться по сорту, бренду, рецептуре и обработке. Для точных данных проверяй упаковку или спецификацию производителя.",open:"Подробнее ↗",noResults:"Ничего не найдено. Попробуй другое название или категорию.",products:"продуктов",countLabel:"В каталоге",catDairy:"Молочные продукты",catMeat:"Мясо, птица и яйца",catFish:"Рыба и морепродукты",catGrain:"Зерновые и хлеб",catFruit:"Овощи и фрукты",catOther:"Прочие продукты",searchPlaceholder:"Например: овсянка, Milch, яблоко…",portionResult:"Пищевая ценность порции",kJ:"кДж",notebookTitle:"Мой блокнот",notebookDesc:"Записывай идеи, заметки и всё, что хочешь сохранить.",openNotebook:"Открыть блокнот ↗",notebookHint:"Пиши здесь всё, что захочешь. Текст автоматически сохраняется на этом устройстве.",clearFreeNotes:"Очистить текст",nutritionPanel:"Питание и КБЖУ",calcTab:"Калькулятор КБЖУ",accountLogin:"Аккаунт",accountAccess:"Войти или создать аккаунт",panelHint:"Выбери продукт и укажи массу порции — значения пересчитаются автоматически.",addDiary:"Добавить в дневник",diaryTitle:"Дневник питания",diaryEntries:"Записи по дням",diaryEmpty:"Пока нет сохранённых порций.",diarySaved:"Добавлено в дневник",panelOpen:"Открыть калькулятор КБЖУ",panelClose:"Закрыть панель",diaryClear:"Очистить дневник",diaryConfirm:"Очистить дневник питания?",legumes:"Бобовые, орехи и семена",oils:"Масла, соусы и специи",drinks:"Напитки",snacks:"Сладости и снеки",prepared:"Готовые блюда",favorites:"Избранное",addFavorite:"Добавить {product} в избранное",removeFavorite:"Удалить {product} из избранного",favoritesEmpty:"Здесь будут любимые продукты. Нажми на сердечко в карточке, чтобы сохранить продукт",favoriteStorageError:"Не удалось сохранить избранное в браузере. Изменения не сохранены.",favoriteIdError:"Этот продукт нельзя сохранить."},
de:{menuTitle:"Menü",menuProducts:"Lebensmittel",menuProductsDesc:"Katalog und Suche",menuCalculator:"Nährwertrechner",menuCalculatorDesc:"Portionsberechnung und Ernährungstagebuch",menuLabels:"Etiketten verstehen",menuLabelsDesc:"Zutaten und Allergene",menuCategories:"Kategorien",menuCategoriesDesc:"Lebensmittelgruppen",menuNotes:"Mein Notizbuch",menuNotesDesc:"Persönliche Notizen auf diesem Gerät",menuAbout:"Über das Projekt",menuAboutDesc:"Was ist MELORA?",menuFoot:"MELORA · Wissen über Lebensmittel",menuTea:"Special für Nastjuscha",menuTeaDesc:"Teesammlung und Empfehlungen",navProducts:"Produkte",mobileHome:"Start",mobileCatalog:"Katalog",mobileCalc:"Nährwerte",mobileTea:"Tee",diaryShort:"Tagebuch",navLabels:"Etiketten",navNutrition:"Nährwerte",navAbout:"Über MELORA",eyebrow:"Lebensmittel besser verstehen",heroTitle:"Du isst.<br><em>Wir analysieren.</em>",heroLead:"Lebensmittel ohne Geheimnisse und Zahlen ohne offene Fragen.",homeSearch:"Suche auf RU / DE",homeNutrition:"Nährwerte berechnen",homeTea:"100 Teesorten",heroCalculator:"Nährwertrechner",diaryTotal:"Tagebuch gesamt",dayToday:"Heute",dayYesterday:"Gestern",portionCount:"Portionen",explore:"Enzyklopädie öffnen ↘",labelButton:"Etiketten verstehen",promise:"Verständlich. Praktisch. Quellenorientiert.",intro:"Richtwerte ersetzen nicht die Kennzeichnung eines konkreten Produkts.",catalogTitle:"Lebensmittel-Enzyklopädie",catalogDesc:"Suche nach Produktname, Kategorie oder russischer Bezeichnung. Öffne eine Karte für weitere Informationen.",reset:"Zurücksetzen",all:"Alle Produkte",dairy:"Milchprodukte",meat:"Fleisch & Geflügel",fish:"Fisch",grain:"Getreide",fruit:"Obst & Gemüse",other:"Weitere",labelKicker:"Alltagswissen",labelTitle:"Etiketten sicherer lesen.",labelDesc:"Drei Punkte helfen dir, Verpackungsangaben zu verstehen und ähnliche Produkte zu vergleichen.",label1:"Zutatenverzeichnis",label1d:"Zutaten werden üblicherweise nach abnehmendem Gewicht zum Zeitpunkt ihrer Verwendung aufgeführt.",label2:"Allergene",label2d:"Achte auf hervorgehobene Allergene und Warnhinweise. Verlasse dich nicht nur auf einen Ausschnitt der Verpackung.",label3:"Nährwertangaben",label3d:"Vergleiche Werte pro 100 g oder 100 ml und nicht nur pro Portion.",nutritionTitle:"Nährwerte",nutritionDesc:"Wähle ein Produkt und eine Portionsmenge. Der Rechner skaliert die Richtwerte aus dem Produktdatensatz.",calcTitle:"Portionsrechner",calcDesc:"Berechnung anhand von Richtwerten pro 100 g.",food:"Produkt",grams:"Portionsgewicht, g",compareTitle:"Lebensmittel vergleichen",compareDesc:"Ein Vergleich ist sinnvoll, wenn die Angaben auf derselben Grundlage beruhen.",compare1:"Vergleiche ähnliche Produktgruppen.",compare2:"Nutze Werte pro 100 g oder 100 ml.",compare3:"Berücksichtige die Zubereitung: rohe und gegarte Lebensmittel können sich unterscheiden.",compare4:"Prüfe die Angaben auf der konkreten Verpackung.",categoriesTitle:"Kategorien",categoriesDesc:"Wähle eine Gruppe, um den Katalog zu filtern.",aboutTitle:"Lebensmittelwissen ohne unnötige Komplexität.",aboutDesc:"MELORA ist ein unabhängiges Bildungsprojekt über Lebensmittel. Wir erklären Begriffe und helfen, Kennzeichnungen zu verstehen.",trustTitle:"Unser Umgang mit Daten",trust1:"Referenzwerte sind als Richtwerte gekennzeichnet.",trust2:"Markenspezifische Angaben müssen mit der Verpackung abgeglichen werden.",trust3:"Sicherheitsinformationen ersetzen keine offiziellen Empfehlungen oder Anforderungen.",scopeTitle:"Wie es weitergeht",scopeDesc:"Künftige Updates erweitern den Produktbestand und ergänzen einen Zusatzstoffführer, Allergen-Erklärungen und weitere Lagerungshinweise.",footer:"Wissen, was du isst. Lebensmittel-Enzyklopädie auf Russisch und Deutsch.",aboutLink:"Über MELORA",labelLink:"Etiketten",protein:"Eiweiß",fat:"Fett",carbs:"Kohlenhydrate",energy:"Energie",description:"Beschreibung",allergens:"Allergene und Hinweise",storage:"Lagerung",production:"Herstellung",sourceNote:"Nährwerte sind Richtwerte pro 100 g essbarem Anteil. Werte können je nach Sorte, Marke, Rezeptur und Verarbeitung variieren. Für genaue Angaben Verpackung oder Herstellerspezifikation prüfen.",open:"Details ↗",noResults:"Keine Treffer. Bitte ändere Suchbegriff oder Kategorie.",products:"Produkte",countLabel:"Im Katalog",catDairy:"Milchprodukte",catMeat:"Fleisch, Geflügel & Eier",catFish:"Fisch & Meeresfrüchte",catGrain:"Getreide & Brot",catFruit:"Obst & Gemüse",catOther:"Weitere Lebensmittel",searchPlaceholder:"Zum Beispiel: Haferflocken, Milch, Apfel…",portionResult:"Nährwerte der Portion",kJ:"kJ",notebookTitle:"Mein Notizbuch",notebookDesc:"Schreibe Ideen, Notizen und alles auf, was du festhalten möchtest.",openNotebook:"Notizbuch öffnen ↗",notebookHint:"Schreibe hier, was du möchtest. Der Text wird automatisch auf diesem Gerät gespeichert.",clearFreeNotes:"Text löschen",nutritionPanel:"Ernährung & Nährwerte",calcTab:"Nährwertrechner",accountLogin:"Konto",accountAccess:"Anmelden oder Konto erstellen",panelHint:"Wähle ein Lebensmittel und gib die Portionsmenge ein — die Werte werden automatisch berechnet.",addDiary:"Zum Tagebuch hinzufügen",diaryTitle:"Ernährungstagebuch",diaryEntries:"Einträge nach Tagen",diaryEmpty:"Noch keine gespeicherten Portionen.",diarySaved:"Zum Tagebuch hinzugefügt",panelOpen:"Nährwertrechner öffnen",panelClose:"Panel schließen",diaryClear:"Tagebuch leeren",diaryConfirm:"Ernährungstagebuch leeren?",legumes:"Hülsenfrüchte, Nüsse & Samen",oils:"Öle, Soßen & Gewürze",drinks:"Getränke",snacks:"Süßes & Snacks",prepared:"Fertiggerichte",favorites:"Favoriten",addFavorite:"{product} zu den Favoriten hinzufügen",removeFavorite:"{product} aus den Favoriten entfernen",favoritesEmpty:"Hier findest du deine Lieblingsprodukte. Tippe auf das Herz auf einer Produktkarte, um ein Produkt zu speichern",favoriteStorageError:"Favoriten konnten nicht im Browser gespeichert werden. Die Änderung wurde nicht übernommen.",favoriteIdError:"Dieses Produkt kann nicht gespeichert werden."}
};
Object.assign(T.ru,{recentProducts:"Недавно добавленные",repeatPanel:"Повторить приём пищи",repeatSource:"День-источник",repeatTarget:"День назначения",diaryPrev:"Предыдущий день",diaryNext:"Следующий день",diaryToday:"Сегодня",diaryDate:"Дата",meal:"Приём пищи",mealChoose:"Выбери приём пищи",mealBreakfast:"Завтрак",mealLunch:"Обед",mealDinner:"Ужин",mealSnack:"Перекус",mealUnassigned:"Без категории",diaryWeek:"Неделя",weekPrev:"Предыдущая неделя",weekNext:"Следующая неделя",weekDaysWithEntries:"Дней с записями",weekNoEntries:"Нет записей",dayEmpty:"За этот день пока нет записей.",emptyAdd:"Добавить продукт",addProduct:"Добавить продукт",partial:"частично",unknown:"неизвестно",undated:"Записи без даты",edit:"Изменить",repeat:"Повторить",delete:"Удалить",save:"Сохранить",cancel:"Отмена",grams:"Масса порции, г",date:"Дата",massError:"Укажи массу больше 0 г. Подходит точка или запятая.",dateError:"Выбери корректную дату.",mealRequired:"Выбери приём пищи перед добавлением.",editNoBase:"У этой старой записи нет исходных показателей. Массу нельзя пересчитать; выбери продукт заново.",deleteConfirm:"Удалить эту запись?",saveError:"Не удалось сохранить. Изменения не сохранены.",storageError:"Дневник повреждён или недоступен. Исходные данные защищены от перезаписи.",unknownProduct:"Неизвестный продукт",recentEmpty:"Здесь появятся недавние продукты.",recentReselect:"Для старой записи не сохранились данные продукта. Выбери его в каталоге снова.",repeatConfirm:"Скопировать приём пищи",repeatDone:"Записи скопированы.",repeatNoEntries:"В выбранном приёме пищи нет записей.",repeatFields:"Укажи дату и приём пищи для источника и назначения.",repeatQuick:"Повторить вчерашний завтрак",goalNote:"Цель — общая настройка и не применяется задним числом.",goalTitle:"Цель калорий (необязательно)",goalLabel:"ккал в день",goalSave:"Сохранить цель",goalClear:"Убрать цель",goalValue:"Цель",goalUnset:"Цель не задана.",goalNoEntries:"Нет данных за этот день.",goalPartial:"Дневные данные неполные.",goalError:"Укажи цель от 1 до 100000 ккал."});Object.assign(T.de,{recentProducts:"Zuletzt hinzugefügt",repeatPanel:"Mahlzeit wiederholen",repeatSource:"Quelltag",repeatTarget:"Zieltag",diaryPrev:"Vorheriger Tag",diaryNext:"Nächster Tag",diaryToday:"Heute",diaryDate:"Datum",meal:"Mahlzeit",mealChoose:"Mahlzeit auswählen",mealBreakfast:"Frühstück",mealLunch:"Mittagessen",mealDinner:"Abendessen",mealSnack:"Snack",mealUnassigned:"Nicht zugeordnet",diaryWeek:"Woche",weekPrev:"Vorherige Woche",weekNext:"Nächste Woche",weekDaysWithEntries:"Tage mit Einträgen",weekNoEntries:"Keine Einträge",dayEmpty:"Für diesen Tag gibt es noch keine Einträge.",emptyAdd:"Lebensmittel hinzufügen",addProduct:"Lebensmittel hinzufügen",partial:"teilweise",unknown:"unbekannt",undated:"Einträge ohne Datum",edit:"Bearbeiten",repeat:"Wiederholen",delete:"Löschen",save:"Speichern",cancel:"Abbrechen",grams:"Portionsmenge, g",date:"Datum",massError:"Gib mehr als 0 g ein. Punkt oder Komma möglich.",dateError:"Wähle ein gültiges Datum.",mealRequired:"Wähle vor dem Hinzufügen eine Mahlzeit aus.",editNoBase:"Für diesen alten Eintrag fehlen Ausgangswerte. Die Menge kann nicht neu berechnet werden; wähle das Produkt erneut.",deleteConfirm:"Diesen Eintrag löschen?",saveError:"Speichern fehlgeschlagen; Änderung nicht übernommen.",storageError:"Tagebuch beschädigt oder nicht verfügbar. Quelldaten sind vor Überschreiben geschützt.",unknownProduct:"Unbekanntes Lebensmittel",recentEmpty:"Hier erscheinen zuletzt verwendete Produkte.",recentReselect:"Produktdaten des alten Eintrags fehlen. Bitte im Katalog erneut auswählen.",repeatConfirm:"Mahlzeit kopieren",repeatDone:"Einträge wurden kopiert.",repeatNoEntries:"Für diese Mahlzeit gibt es keine Einträge.",repeatFields:"Datum und Mahlzeit für Quelle und Ziel auswählen.",repeatQuick:"Frühstück von gestern wiederholen",goalNote:"Das Ziel ist eine allgemeine Einstellung und gilt nicht rückwirkend.",goalTitle:"Kalorienziel (optional)",goalLabel:"kcal pro Tag",goalSave:"Ziel speichern",goalClear:"Ziel entfernen",goalValue:"Ziel",goalUnset:"Kein Ziel festgelegt.",goalNoEntries:"Keine Tagesdaten.",goalPartial:"Tagesdaten sind unvollständig.",goalError:"Ziel zwischen 1 und 100000 kcal eingeben."});
Object.assign(T.ru,{more:"Ещё",moreTea:"Чайный уголок",moreNotebook:"Блокнот",moreAccount:"Аккаунт",moreHelp:"Как читать этикетку",moreAbout:"О проекте",portionCalculate:"Рассчитать порцию",portionHint:"Выбери массу — значения пересчитаются автоматически.",openDiary:"Открыть дневник",diaryIntro:"Записи за день, итоги и планирование питания в одном месте.",diaryFoot:"Расчёт ориентировочный. Для точных значений сверяйся с упаковкой продукта.",syncTitle:"Синхронизация",syncLocal:"Личные данные хранятся на этом устройстве.",syncAccount:"Войди в аккаунт, чтобы проверить статус синхронизации.",syncAccountConnected:"Аккаунт подключён.",syncWorking:"Синхронизация…",syncComplete:"Новые записи синхронизированы.",syncError:"Облачное сохранение не подтверждено.",noteSaved:"Сохранено на этом устройстве"});
Object.assign(T.de,{more:"Mehr",moreTea:"Tee-Ecke",moreNotebook:"Notizbuch",moreAccount:"Konto",moreHelp:"Etiketten verstehen",moreAbout:"Über das Projekt",portionCalculate:"Portion berechnen",portionHint:"Wähle die Menge — die Werte werden automatisch berechnet.",openDiary:"Tagebuch öffnen",diaryIntro:"Tagebucheinträge, Tagesbilanz und Planung an einem Ort.",diaryFoot:"Die Berechnung ist ein Richtwert. Für genaue Werte bitte die Verpackung prüfen.",syncTitle:"Synchronisierung",syncLocal:"Persönliche Daten werden auf diesem Gerät gespeichert.",syncAccount:"Melde dich an, um den Synchronisierungsstatus zu prüfen.",syncAccountConnected:"Konto verbunden.",syncWorking:"Synchronisierung…",syncComplete:"Neue Einträge wurden synchronisiert.",syncError:"Cloud-Speicherung wurde nicht bestätigt.",noteSaved:"Auf diesem Gerät gespeichert"});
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
  heroFindFood: "Найти продукт", skipToCatalog: "Перейти к каталогу", catalogSearchIntro: "Ищи по русскому или немецкому названию.",
  catalogSearchLabel: "Поиск продуктов", catalogClearSearch: "Очистить поиск",
  catalogAllCategories: "Все категории", catalogSort: "Сортировка", catalogSortName: "По названию",
  catalogSortAll: "Все", catalogSortPopular: "Популярные", catalogSortPopularHint: "Сначала — подборка базовых продуктов MELORA.",
  catalogSortCalories: "По калориям ↓ (на 100 г)", catalogSortProtein: "По белку ↓ (на 100 г)",
  catalogClearFilters: "Очистить фильтры", catalogRemoveCategory: "Убрать категорию",
  catalogRemoveCategoryName: "Убрать категорию «{name}»", catalogEmptyQuery: "По запросу «{query}» ничего не найдено.",
  catalogEmptyHint: "Попробуй русское или немецкое название.", catalogEmptyFilters: "Нет продуктов с этими фильтрами.",
  catalogShowAll: "Искать также вне избранного", catalogFoundOne: "Найдено: {count} продукт",
  catalogFoundFew: "Найдено: {count} продукта", catalogFoundMany: "Найдено: {count} продуктов"
});
Object.assign(T.de, {
  heroFindFood: "Produkt finden", skipToCatalog: "Zum Katalog springen", catalogSearchIntro: "Suche nach dem deutschen oder russischen Namen.",
  catalogSearchLabel: "Produkte suchen", catalogClearSearch: "Suche leeren",
  catalogAllCategories: "Alle Kategorien", catalogSort: "Sortierung", catalogSortName: "Nach Name",
  catalogSortAll: "Alle", catalogSortPopular: "Beliebte Produkte", catalogSortPopularHint: "Zuerst eine MELORA-Auswahl aus Grundnahrungsmitteln.",
  catalogSortCalories: "Nach Kalorien ↓ (pro 100 g)", catalogSortProtein: "Nach Eiweiß ↓ (pro 100 g)",
  catalogClearFilters: "Filter zurücksetzen", catalogRemoveCategory: "Kategorie entfernen",
  catalogRemoveCategoryName: "Kategorie „{name}“ entfernen", catalogEmptyQuery: "Keine Treffer für „{query}“.",
  catalogEmptyHint: "Versuche es mit einem deutschen oder russischen Namen.", catalogEmptyFilters: "Keine Produkte für diese Filter.",
  catalogShowAll: "Auch außerhalb der Favoriten suchen", catalogFoundOne: "{count} Produkt gefunden",
  catalogFoundMany: "{count} Produkte gefunden"
});
let lang="ru";try{lang=storage.getItem("foodlab-lang")==="de"?"de":"ru"}catch{}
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
const categoryNames = { ...catKey, dairy: "catDairy", meat: "catMeat", fish: "catFish", grain: "catGrain", fruit: "catFruit", other: "catOther" };

const FAVORITES_KEY="foodlab-favorites-v1";
function readFavorites(){try{const saved=JSON.parse(storage.getItem(FAVORITES_KEY)||"null");if(!saved||saved.version!==1||!Array.isArray(saved.items))return [];const seen=new Set(),items=[];for(const item of saved.items){if(item?.source!=="catalog"||typeof item.id!=="string"||!item.id.trim()||!data.some(f=>f.id===item.id.trim()))continue;const id=item.id.trim();if(!seen.has(id)){seen.add(id);items.push({source:"catalog",id})}}return items}catch{return []}}
let favoriteItems=readFavorites();
function setFavoritesStatus(key=""){const el=$("#favoritesStatus");if(el)el.textContent=key?t(key):""}
function favoriteKey(f){return "catalog:"+String(f?.id||"")}
function favoriteProducts(){
  const ids = new Set(favoriteItems.map(item => item.id));
  return data.filter(product => ids.has(product.id)).map(product => ({ ...product, _favoriteKey: favoriteKey(product) }));
}
function findProductByKey(key){if(!key)return null;return data.find(f=>"catalog:"+f.id===key)||favoriteProducts().find(f=>f._favoriteKey===key)||null}
function heartSvg(filled){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 4.9a5.1 5.1 0 0 0-7.2 0L12 5.9l-1-1a5.1 5.1 0 0 0-7.2 7.2l1 1L12 21l7.2-7.9 1-1a5.1 5.1 0 0 0 0-7.2Z"'+(filled?' fill="currentColor"':' fill="none"')+'></path></svg>'}
function favoriteButton(f,extra=""){const key=f._favoriteKey||favoriteKey(f),saved=favoriteItems.some(x=>favoriteKey(x)===(key)),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru),label=t(saved?"removeFavorite":"addFavorite").replace("{product}",name);return '<button type="button" class="favorite-btn '+extra+'" data-favorite-key="'+esc(key)+'" aria-pressed="'+saved+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+heartSvg(saved)+'</button>'}
function updateFavoritesToggle(){const button=$("#favoritesToggle");if(!button)return;const total=favoriteItems.length;button.classList.toggle("active",favoritesOnly);button.setAttribute("aria-pressed",String(favoritesOnly));button.innerHTML=heartSvg(favoritesOnly)+'<span>'+esc(t("favorites"))+'</span><span class="favorites-count" id="favoritesCount">'+total+'</span>'}
function commitFavorites(next){try{storage.setItem(FAVORITES_KEY,JSON.stringify({version:1,items:next}));favoriteItems=next;setFavoritesStatus();return true}catch{setFavoritesStatus("favoriteStorageError");return false}}
function normalizeFavoriteEntry(entry){return typeof entry?.id==="string"&&data.some(f=>f.id===entry.id)?{source:"catalog",id:entry.id}:null}
function toggleFavoriteEntry(entry,focusIndex=0){const record=normalizeFavoriteEntry(entry);if(!record){setFavoritesStatus("favoriteIdError");return false}const key=favoriteKey(record),present=favoriteItems.some(x=>favoriteKey(x)===key),modalWasOpen=$("#modal").classList.contains("show");const next=present?favoriteItems.filter(x=>favoriteKey(x)!==key):[...favoriteItems,record];if(!commitFavorites(next))return false;render();if(modalWasOpen&&openProductKey){openProduct(openProductKey);$("#modalContent").querySelector(".modal-favorite")?.focus();return true}const buttons=[...$("#products").querySelectorAll(".favorite-btn")];if(present&&favoritesOnly){(buttons[Math.min(focusIndex,buttons.length-1)]||$("#favoritesToggle")).focus()}else{const target=buttons.find(b=>b.dataset.favoriteKey===key);(target||$("#favoritesToggle")).focus()}return true}

function displayMetric(value,digits=1){return Number.isFinite(value)?value.toFixed(digits):"—"}function scaledMetric(value,m,digits=1){return Number.isFinite(value)?(value*m).toFixed(digits):"—"}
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
function productArt(f){const src=productIllustrations[f.id]||emojiIllustrations[f.emoji];return src?`<img class="product-art" src="assets/meloralab-watercolor/icons/${src}" alt="" loading="lazy" decoding="async">`:`<span class="product-icon-fallback">${esc(f.emoji||"📦")}</span>`}
function renderCatalogControls(query, count) {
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
  const countText = t(key).replace("{count}", count.toLocaleString(lang));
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

function render(){
 const query = $("#search").value.trim();
 const products = listProducts(favoritesOnly ? favoriteProducts() : data, {
   query, category: activeCat, sortMode: catalogSortMode, language: lang
 });
 renderCatalogControls(query, products.length);
 $("#products").innerHTML=products.map(f=>{
  const key=f._favoriteKey||favoriteKey(f),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru);
   return `<article class="product" data-id="${esc(f.id)}" data-product-key="${esc(key)}"><div class="prod-top"><span class="emoji">${productArt(f)}</span><span class="prod-actions"><span class="tag">${esc(t(catKey[f.cat]||"catOther"))}</span>${favoriteButton(f)}</span></div><h3>${esc(name)}</h3><div class="sub">${f.brand?esc(f.brand)+" · ":""}${esc(lang==="ru"?(f.de||f.ru):(f.ru||f.de))}</div><p class="desc">${esc(lang==="ru"?(f.descRu||""):(f.descDe||""))}</p><div class="macros"><div class="macro"><strong>${displayMetric(f.p,1)} g</strong><span>${t("protein")}</span></div><div class="macro"><strong>${displayMetric(f.fat,1)} g</strong><span>${t("fat")}</span></div><div class="macro"><strong>${displayMetric(f.carb,1)} g</strong><span>${t("carbs")}</span></div><div class="macro"><strong>${displayMetric(f.cal,0)}</strong><span>kcal</span></div></div><div class="product-card-actions"><button type="button" class="portion-action" data-calculate-product="${esc(key)}">${t("portionCalculate")}</button><button type="button" class="open-label" data-open-product>${t("open")}</button></div></article>`;
 }).join("");
}
function renderSelect(){let s=$("#foodSelect"),old=s.value;s.innerHTML=data.map(f=>`<option value="${f.id}">${esc(lang==="ru"?f.ru:f.de)}</option>`).join("");if(data.some(f=>f.id===old))s.value=old;calc();localizeCalculator()}
function calc(){let f=data.find(x=>x.id===$("#foodSelect").value)||data[0],g=Math.max(0,Math.min(5000,Number($("#grams").value)||0)),m=g/100;$("#result").innerHTML=`<small>${t("portionResult")} · ${g} g</small><strong>${scaledMetric(f.cal,m,0)} kcal</strong><small>${scaledMetric(f.cal,m*4.184,0)} ${t("kJ")}</small><div class="macros"><div class="macro"><strong>${scaledMetric(f.p,m)} g</strong><span>${t("protein")}</span></div><div class="macro"><strong>${scaledMetric(f.fat,m)} g</strong><span>${t("fat")}</span></div><div class="macro"><strong>${scaledMetric(f.carb,m)} g</strong><span>${t("carbs")}</span></div></div>`}
let openProductKey="",openProductRecord=null;
function openProduct(key){let f=findProductByKey(key)||(openProductRecord&&openProductKey===key?openProductRecord:null),ru=lang==="ru";if(!f)return;openProductKey=key;openProductRecord=f;$("#modalContent").innerHTML=`<div class="kicker">${t(catKey[f.cat]||"catOther")}</div><div style="font-size:42px;margin-top:8px">${esc(f.emoji||"📦")}</div><div class="modal-title-row"><h2 class="modal-title" id="modalTitle">${esc(ru?(f.ru||f.de):(f.de||f.ru))}</h2>${favoriteButton(f,"modal-favorite")}</div><div class="modal-sub">${esc(ru?(f.de||f.ru):(f.ru||f.de))}</div><div class="modal-cols"><div><h4>${t("description")}</h4><p>${esc(ru?(f.descRu||""):(f.descDe||""))}</p><h4>${t("allergens")}</h4><p>${esc(ru?(f.allRu||""):(f.allDe||""))}</p><h4>${t("storage")}</h4><p>${esc(ru?(f.storeRu||""):(f.storeDe||""))}</p></div><div><h4>${t("energy")} · 100 g</h4><table class="nutri-table"><tr><td>${t("energy")}</td><td>${displayMetric(f.cal,0)} kcal</td></tr><tr><td>${t("protein")}</td><td>${displayMetric(f.p,1)} g</td></tr><tr><td>${t("fat")}</td><td>${displayMetric(f.fat,1)} g</td></tr><tr><td>${t("carbs")}</td><td>${displayMetric(f.carb,1)} g</td></tr></table><h4 style="margin-top:18px">${t("production")}</h4><p>${esc(ru?(f.procRu||""):(f.procDe||""))}</p></div></div><div class="disclaimer">${esc(t("sourceNote"))}</div>`;$("#modal").classList.add("show");$("#closeModal").focus()}
function categoryCards(){let cats=[["dairy","dairy.png","catDairy"],["meat","poultry.png","catMeat"],["fish","fish-seafood.png","catFish"],["grain","grains.png","catGrain"],["fruit","vegetables.png","catFruit"],["legumes","legumes.png","legumes"],["oils","olive-oil.png","oils"],["drinks","juice.png","drinks"],["snacks","ice-cream.png","snacks"],["prepared","prepared.png","prepared"],["other","honey.png","catOther"]];$("#categoryGrid").setAttribute("aria-label",lang==="ru"?"Категории продуктов — прокрутите по горизонтали":"Produktkategorien – horizontal scrollen");$("#categoryGrid").innerHTML=cats.map(([c,icon,k])=>`<button type="button" class="category${activeCat===c?" active":""}" data-jump="${c}" aria-pressed="${activeCat===c}"><span class="category-art" aria-hidden="true"><img src="assets/meloralab-watercolor/icons/${icon}" alt="" loading="lazy"></span><strong><span class="catalog-check" aria-hidden="true">✓</span>${t(k)}</strong><span>${data.filter(f=>f.cat===c).length} ${t("products")}</span></button>`).join("")}
function setLang(n){lang=n;try{storage.setItem("foodlab-lang",n)}catch{}document.documentElement.lang=n;$("#accountBtn").setAttribute("aria-label",t("accountAccess"));$("#accountBtn").setAttribute("title",t("accountAccess"));document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));document.querySelectorAll("[data-html]").forEach(e=>e.innerHTML=t(e.dataset.html));document.querySelectorAll("[data-aria-label-"+n+"]").forEach(e=>e.setAttribute("aria-label",e.dataset["ariaLabel"+n[0].toUpperCase()+n.slice(1)]));$("#search").placeholder=t("searchPlaceholder");$("#freeNotes").placeholder=lang==="ru"?$("#freeNotes").dataset.placeholderRu:$("#freeNotes").dataset.placeholderDe;$("#langBtn").textContent=n==="ru"?"DE / RU":"RU / DE";document.title=n==="ru"?"MELORA — энциклопедия продуктов":"MELORA — Lebensmittel-Enzyklopädie";categoryCards();render();renderSelect();localizeDiarySelects();drawDiary();window.dispatchEvent(new Event("meloralab:account-language"));if($("#modal").classList.contains("show")&&openProductKey)openProduct(openProductKey)}
function setCatalogFilters(category, favoriteFilter) {
  activeCat = category;
  favoritesOnly = favoriteFilter;
  saveFilters({ productCategory: activeCat, favoritesOnly });
  setFavoritesStatus();
  render();
}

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
  window.MeloralabMotion?.selectCategory(button);
  $("#catalog").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
    $("#catalogAllCategories").focus({ preventScroll: true });
  }
});
$("#products").onclick=e=>{let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const list=[...$("#products").querySelectorAll(".favorite-btn")],index=list.indexOf(fav),entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,index);return}if(e.target.closest("[data-calculate-product]"))return;let card=e.target.closest("[data-product-key]");if(card)openProduct(card.dataset.productKey)};$("#products").onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open-product]")){e.preventDefault();openProduct(e.target.closest("[data-product-key]").dataset.productKey)}};$("#modalContent").onclick=e=>{let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,0)}};$("#foodSelect").onchange=calc;$("#grams").oninput=calc;$("#closeModal").onclick=()=>$("#modal").classList.remove("show");$("#modal").onclick=e=>{if(e.target===$("#modal"))$("#modal").classList.remove("show")};document.onkeydown=e=>{if(e.key==="Escape")$("#modal").classList.remove("show")};$("#year").textContent=new Date().getFullYear();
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
  const nextFavorites = readFavorites();
  if (JSON.stringify(nextFavorites) !== JSON.stringify(favoriteItems)) {
    favoriteItems = nextFavorites;
    render();
    if ($("#modal").classList.contains("show") && openProductKey) openProduct(openProductKey);
  }
});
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
const DIARY_KEY="foodlab-nutrition-diary-v1",DIARY_BACKUP_KEY="foodlab-nutrition-diary-v1-backup-v2",DIARY_SETTINGS_KEY="foodlab-diary-settings-v1";
const diaryUndo = window.MeloralabDiaryUndo;
const diaryEditBaselines = new WeakMap();
let diaryUndoFeedback = "";
let diaryScope = window.MeloralabAccountSync?.getState()?.scope ?? null;
const { searchProducts, massValue, validDiaryDate, validatePortion } = window.MeloralabCalculatorLogic;
let diaryDay=localDayKey(),weekShift=0,diaryBlocked=false,diaryGoal=null,repeatBusy=false,lastRepeatKey="",lastRepeatAt=0;
function localDayKey(date=new Date()){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0")}
function legacyDate(x){if(validDiaryDate(x.day))return x.day;const m=String(x.date||"").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);if(!m)return null;const d=m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");return validDiaryDate(d)?d:null}
function diaryId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():"d-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
function diaryMigration(){let raw,p;try{raw=storage.getItem(DIARY_KEY);if(raw===null)return;p=JSON.parse(raw)}catch{diaryBlocked=true;return}if(p&&p.version===2&&Array.isArray(p.entries))return;if(!Array.isArray(p)){diaryBlocked=true;return}try{let b=storage.getItem(DIARY_BACKUP_KEY);if(b!==null&&b!==raw)throw 0;if(b===null)storage.setItem(DIARY_BACKUP_KEY,raw);if(storage.getItem(DIARY_BACKUP_KEY)!==raw)throw 0;const entries=p.filter(x=>x&&typeof x==="object").map(x=>({...x,id:x.id||diaryId(),day:legacyDate(x),meal:["breakfast","lunch","dinner","snack"].includes(x.meal)?x.meal:null,source:x.source||null}));storage.setItem(DIARY_KEY,JSON.stringify({version:2,entries}));const check=JSON.parse(storage.getItem(DIARY_KEY));if(check.version!==2||!Array.isArray(check.entries))throw 0}catch{diaryBlocked=true}}
function readDiary(){if(diaryBlocked)return [];try{const p=JSON.parse(storage.getItem(DIARY_KEY)||"null");if(p===null)return [];if(Array.isArray(p))return p;if(p.version===2&&Array.isArray(p.entries))return p.entries;diaryBlocked=true;return []}catch{diaryBlocked=true;return []}}
function saveDiary(a){if(diaryBlocked)return false;try{storage.setItem(DIARY_KEY,JSON.stringify({version:2,entries:a}));return true}catch{return false}}
function dayOf(x){return validDiaryDate(x.day)?x.day:legacyDate(x)}
function stepDay(day,n){const [y,m,d]=day.split("-").map(Number),x=new Date(y,m-1,d);x.setDate(x.getDate()+n);return localDayKey(x)}
function kcalTotal(rows){const a=rows.filter(x=>Number.isFinite(x.kcal));return a.length?a.reduce((s,x)=>s+x.kcal,0).toFixed(0)+(a.length<rows.length?" · "+t("partial"):""):"—"}
function macroTotal(rows,k){const a=rows.filter(x=>Number.isFinite(x[k]));return a.length?a.reduce((s,x)=>s+x[k],0).toFixed(1)+(a.length<rows.length?" · "+t("partial"):""):"—"}
function mealText(k){return t(({breakfast:"mealBreakfast",lunch:"mealLunch",dinner:"mealDinner",snack:"mealSnack",none:"mealUnassigned"})[k]||"mealUnassigned")}
function sourceFor(f){return {source:"catalog",productId:String(f.id),per100:{kcal:Number.isFinite(f.cal)?f.cal:null,p:Number.isFinite(f.p)?f.p:null,fat:Number.isFinite(f.fat)?f.fat:null,carb:Number.isFinite(f.carb)?f.carb:null}}}
function recalcEntry(x,g){if(!x.source?.per100)return null;const o={grams:g};for(const k of ["kcal","p","fat","carb"])o[k]=Number.isFinite(x.source.per100[k])?x.source.per100[k]*g/100:null;if(Number.isFinite(o.kcal))o.kcal=Math.round(o.kcal);for(const k of ["p","fat","carb"])if(Number.isFinite(o[k]))o[k]=+o[k].toFixed(1);return o}
function entryMarkup(entry){
  const id = esc(entry.id);
  const name = esc(entry.name || t("unknownProduct"));
  const mass = Number.isFinite(entry.grams) ? formatMass(entry.grams) : "— " + t("massUnit");
  const energy = displayMetric(entry.kcal, 0) + " " + t("diaryKcalUnit");
  const macros = [["protein", entry.p], ["fat", entry.fat], ["carbs", entry.carb]]
    .map(([label, value]) => t(label) + " " + displayMetric(value) + " " + t("massUnit")).join(" · ");
  return `<div class="diary-item">
    <div class="diary-item-heading"><strong>${name}</strong><small>${mass} · ${energy}</small></div>
    <details class="diary-item-macros"><summary>${t("diaryMacros")}</summary><small>${macros}</small></details>
    <div class="diary-item-actions">
      <button type="button" data-edit="${id}">${t("edit")}</button>
      <button type="button" data-copy-entry="${id}">${t("repeat")}</button>
      <button type="button" data-delete="${id}">${t("delete")}</button>
    </div>
  </div>`;
}
function weekMarkup(entries){const [y,m,d]=diaryDay.split("-").map(Number),monday=new Date(y,m-1,d);monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+weekShift*7);let keys=[];for(let i=0;i<7;i++){const z=new Date(monday);z.setDate(z.getDate()+i);keys.push(localDayKey(z))}const btns=keys.map(k=>{const rows=entries.filter(x=>dayOf(x)===k),known=rows.filter(x=>Number.isFinite(x.kcal)),state=!rows.length?"empty":!known.length?"unknown":known.length<rows.length?"partial":"logged";return '<button class="week-day '+state+(k===diaryDay?" selected":"")+'" type="button" data-week-date="'+k+'"><span>'+new Date(...k.split("-").map(Number).map((v,i)=>i===1?v-1:v)).toLocaleDateString(lang==="ru"?"ru-RU":"de-DE",{weekday:"short"})+'</span><b>'+k.slice(-2)+'</b><small>'+(!rows.length?t("weekNoEntries"):!known.length?t("unknown"):kcalTotal(rows)+" kcal")+'</small></button>'}).join("");return '<div class="week-head"><button id="weekPrev" type="button" aria-label="'+esc(t("weekPrev"))+'">‹</button><strong>'+keys[0]+' — '+keys[6]+'</strong><button id="weekNext" type="button" aria-label="'+esc(t("weekNext"))+'">›</button></div><div class="week-grid">'+btns+'</div><small>'+t("weekDaysWithEntries")+": "+keys.filter(k=>entries.some(x=>dayOf(x)===k)).length+"/7</small>"}
function recentRows(entries){const seen=new Set(),out=[];entries.forEach(x=>{const key=x.source?.productId?"catalog:"+x.source.productId:null;if(!key||seen.has(key)||out.length>=10)return;seen.add(key);out.push({...x,_key:key})});return out}
function drawDiary(){const all=readDiary(),dayRows=all.filter(x=>dayOf(x)===diaryDay),dated=all.filter(dayOf);renderDiaryUndo(all);$("#diaryDate").value=diaryDay;$("#diaryStorageError").hidden=!diaryBlocked;$("#diaryTotals").innerHTML='<strong>'+t("diaryTotal")+' · '+diaryDay+'</strong><span>'+(dayRows.length?dayRows.length+" "+t("portionCount")+" · "+kcalTotal(dayRows)+" kcal · "+t("protein")+" "+macroTotal(dayRows,"p")+" g · "+t("fat")+" "+macroTotal(dayRows,"fat")+" g · "+t("carbs")+" "+macroTotal(dayRows,"carb")+" g":t("dayEmpty"))+"</span>";$("#diaryList").innerHTML=dayRows.length?["breakfast","lunch","dinner","snack","none"].map(k=>{const rows=dayRows.filter(x=>(x.meal||"none")===k);if(k==="none"&&!rows.length)return "";return '<section class="diary-meal"><div class="diary-meal-head"><h4>'+mealText(k)+'</h4><strong>'+(rows.length?kcalTotal(rows)+" kcal":"")+'</strong><button type="button" data-meal-add="'+(k==="none"?"":k)+'">'+t("addProduct")+'</button></div>'+(rows.length?'<small>'+t("protein")+" "+macroTotal(rows,"p")+" g · "+t("fat")+" "+macroTotal(rows,"fat")+" g · "+t("carbs")+" "+macroTotal(rows,"carb")+' g</small><div class="diary-day-items">'+rows.map(entryMarkup).join("")+"</div>":"")+"</section>"}).join("")+'<button type="button" data-day-add class="btn">'+t("emptyAdd")+"</button>":'<div class="diary-empty"><p>'+t("dayEmpty")+'</p><button type="button" data-day-add class="btn">'+t("emptyAdd")+"</button></div>";const undated=all.filter(x=>!dayOf(x));if(undated.length)$("#diaryList").innerHTML+='<section class="diary-meal"><h4>'+t("undated")+'</h4>'+undated.map(entryMarkup).join("")+"</section>";$("#diaryWeek").innerHTML=weekMarkup(dated);const recent=recentRows(all);$("#diaryRecent").innerHTML=recent.length?recent.map(x=>'<button class="recent-product" type="button" data-recent="'+esc(x._key)+'">'+esc(x.name)+' · '+(x.grams||"—")+' g</button>').join(""):"<small>"+t("recentEmpty")+"</small>";if(document.activeElement!==$("#diaryGoal"))$("#diaryGoal").value=diaryGoal||"";const known=dayRows.filter(x=>Number.isFinite(x.kcal));$("#diaryGoalStatus").innerHTML=diaryGoal?'<span>'+t("goalValue")+": "+diaryGoal+" kcal</span>"+(dayRows.length&&known.length===dayRows.length?'<progress max="'+diaryGoal+'" value="'+Math.min(known.reduce((a,x)=>a+x.kcal,0),diaryGoal)+'"></progress>':"<small>"+(dayRows.length?t("goalPartial"):t("goalNoEntries"))+"</small>"):t("goalUnset")}
function errMsg(s){$("#diaryStorageError").hidden=false;$("#diaryStorageError").textContent=s}

function renderDiaryUndo(rows = readDiary()) {
  const notice = $("#diaryUndoNotice"), message = $("#diaryUndoText"), button = $("#diaryUndoButton");
  if (!notice || !message || !button) return;
  const entries = diaryUndo.pendingDeletion(storage, rows);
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
    button.setAttribute("aria-pressed", String(button.dataset.grams === calculatorPreset));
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
  const scale = grams / 100;
  const macros = [["protein", product.p], ["fat", product.fat], ["carbs", product.carb]];
  result.innerHTML = `<span class="energy">${scaledMetric(product.cal, scale, 0)}
    <small>kcal · ${scaledMetric(product.cal, scale * 4.184, 0)} ${t("kJ")}</small></span>
    <div class="drawer-macros">${macros.map(([key, value]) =>
      `<div><strong>${scaledMetric(value, scale)} ${t("massUnit")}</strong><span>${t(key)}</span></div>`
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
  calculatorMatches = calculatorSearchOpen ? searchProducts(data, calculatorFood.value, lang) : [];
  const expanded = calculatorSearchOpen && calculatorMatches.length > 0;
  calculatorFood.removeAttribute("aria-activedescendant");
  calculatorOptions.innerHTML = calculatorMatches.map((product, index) => {
    const energy = Number.isFinite(product.cal) ? displayMetric(product.cal, 0) + " kcal" : "—";
    return `<li id="calculator-option-${index}" role="option" data-index="${index}" aria-selected="false">
      <strong>${esc(product[lang])}</strong><small>${esc(t("calculatorPer100").replace("{kcal}", energy))}</small>
    </li>`;
  }).join("");
  calculatorOptions.hidden = !expanded;
  calculatorFood.setAttribute("aria-expanded", String(expanded));
  calculatorActiveIndex = -1;
  $("#calculatorSearchStatus").textContent = calculatorSearchOpen && !expanded ? t("calculatorEmpty") : "";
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
calculatorDay.addEventListener("input", () => changeCalculatorField("day"));
calculatorMeal.addEventListener("change", () => changeCalculatorField("meal"));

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
  savedPortion = null;
  calculatorErrors = {};
  calculatorSaveFailed = false;
  calculatorFood.value = "";
  closeCalculatorOptions();
  if (options.productId) {
    calculatorProduct = data.find(product => String(product.id) === String(options.productId)) ?? calculatorProduct;
  }
  if (options.grams) {
    calculatorMass.value = options.grams;
    calculatorPreset = null;
  }
  if (options.returnTo === "diary") {
    calculatorDay.value = diaryDay;
    calculatorMeal.value = options.meal || "";
  }
  renderCalculatorSummary();
  calcDrawer();
}

function openDiaryProductForm(meal=""){document.dispatchEvent(new CustomEvent("meloralab:open-calculator",{detail:{meal,returnTo:"diary"}}))}
function editDiary(id,button){const x=readDiary().find(a=>a.id===id),row=button.closest(".diary-item");if(!x)return;row.innerHTML='<form data-edit-entry="'+esc(id)+'"><label>'+t("grams")+'<input name="grams" inputmode="decimal" value="'+(x.grams||"")+'"></label><label>'+t("date")+'<input name="day" type="date" value="'+(dayOf(x)||"")+'"></label><label>'+t("meal")+'<select name="meal"><option value="">'+t("mealChoose")+'</option>'+["breakfast","lunch","dinner","snack"].map(k=>'<option value="'+k+'" '+(x.meal===k?"selected":"")+'>'+mealText(k)+'</option>').join("")+'</select></label><small class="edit-error" aria-live="polite"></small>'+(x.source?.per100?"":"<small>"+t("editNoBase")+"</small>")+'<button class="btn" type="submit">'+t("save")+'</button><button type="button" data-cancel>'+t("cancel")+"</button></form>";const form=row.querySelector("form");diaryEditBaselines.set(form,x);form.elements.grams.focus()}
function commitEdit(form) {
  const rows = readDiary(), index = rows.findIndex(entry => entry.id === form.dataset.editEntry);
  const entry = rows[index], baseline = diaryEditBaselines.get(form), error = form.querySelector(".edit-error");
  const sameVersion = entry && baseline && (window.MeloralabSync?.equal?.(entry, baseline) ??
    JSON.stringify(entry) === JSON.stringify(baseline));
  if (!sameVersion) { error.textContent = t("diaryEditChanged"); return; }
  const grams = massValue(form.elements.grams.value), day = form.elements.day.value;
  const meal = form.elements.meal.value || null;
  if (!grams) { error.textContent = t("massError"); return; }
  if (!validDiaryDate(day)) { error.textContent = t("dateError"); return; }
  const updated = { ...entry, day, meal };
  if (grams !== entry.grams) {
    const metrics = recalcEntry(entry, grams);
    if (!metrics) { error.textContent = t("editNoBase"); return; }
    Object.assign(updated, metrics);
  }
  rows[index] = updated;
  if (!saveDiary(rows)) { error.textContent = t("saveError"); return; }
  diaryDay = day;
  drawDiary();
}
function repeatMeal(sd,sm,td,tm){const guard=[sd,sm,td,tm].join("|"),now=Date.now();if(repeatBusy||(guard===lastRepeatKey&&now-lastRepeatAt<900))return;const all=readDiary(),src=all.filter(x=>dayOf(x)===sd&&x.meal===sm);if(!src.length){$("#repeatMessage").textContent=t("repeatNoEntries");return}if(!confirm(t("repeatConfirm")+" ("+src.length+" "+t("portionCount")+")?"))return;lastRepeatKey=guard;lastRepeatAt=now;repeatBusy=true;$("#repeatConfirm").disabled=true;const copies=src.map(x=>({...x,id:diaryId(),day:td,meal:tm,date:new Date().toLocaleString()})),ok=saveDiary(copies.concat(all));repeatBusy=false;$("#repeatConfirm").disabled=false;if(!ok){$("#repeatMessage").textContent=t("saveError");return}diaryDay=td;$("#repeatMessage").textContent=t("repeatDone");drawDiary()}
function showRepeatPreview(){const a=readDiary().filter(x=>dayOf(x)===$("#repeatSourceDay").value&&x.meal===$("#repeatSourceMeal").value);$("#repeatPreview").innerHTML=a.length?a.map(x=>"<div>"+esc(x.name)+" · "+x.grams+" g</div>").join(""):"<small>"+t("repeatNoEntries")+"</small>"}
function localizeDiarySelects(){const meals=["breakfast","lunch","dinner","snack"],keys=["mealBreakfast","mealLunch","mealDinner","mealSnack"];for(const id of ["repeatTargetMeal"]){const el=$("#"+id),old=el.value;el.innerHTML='<option value="">'+t("mealChoose")+'</option>'+meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");el.value=old}const src=$("#repeatSourceMeal"),v=src.value;src.innerHTML=meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");src.value=v||"breakfast"}
function readDiarySettings() {
  try {
    const settings = JSON.parse(storage.getItem(DIARY_SETTINGS_KEY) || "{}");
    diaryGoal = Number.isFinite(settings.goal) && settings.goal > 0 ? settings.goal : null;
  } catch { diaryGoal = null; }
}
function initDiary() {
  diaryBlocked = false;
  diaryMigration();
  readDiarySettings();
  $("#diaryDate").value = diaryDay;
  $("#calculatorDay").value = diaryDay;
  $("#repeatSourceDay").value = diaryDay;
  $("#repeatTargetDay").value = diaryDay;
  showRepeatPreview();
}
$("#diaryDate").addEventListener("change",()=>{if(validDiaryDate($("#diaryDate").value)){diaryDay=$("#diaryDate").value;weekShift=0;drawDiary()}});
$("#diaryPrev").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,-1);weekShift=0;drawDiary()});$("#diaryNext").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,1);weekShift=0;drawDiary()});$("#diaryToday").addEventListener("click",()=>{diaryDay=localDayKey();weekShift=0;drawDiary()});
$("#clearDiary").addEventListener("click", () => {
  const rows = readDiary();
  if (rows.length && confirm(t("diaryConfirm"))) deleteDiaryEntries(rows, new Set(rows.map(entry => entry.id)));
});
$("#diaryUndoButton")?.addEventListener("click", undoDiaryDeletion);
window.addEventListener("meloralab:sync-state", () => renderDiaryUndo());
window.addEventListener("meloralab:account-data-loaded", () => {
  const scope = window.MeloralabAccountSync?.getState()?.scope ?? null;
  const changedScope = diaryScope !== scope;
  diaryScope = scope;
  if (changedScope) {
    diaryUndoFeedback = "";
    diaryDay = localDayKey();
    weekShift = 0;
    initDiary();
  } else readDiarySettings();
  if (!changedScope && $("#diaryList form[data-edit-entry]")) { renderDiaryUndo(); return; }
  drawDiary();
  showRepeatPreview();
});
$("#diaryGoalSave").addEventListener("click",()=>{const v=$("#diaryGoal").value.trim(),n=v?Number(v):null;if(v&&(!Number.isFinite(n)||n<=0||n>100000)){errMsg(t("goalError"));return}try{diaryGoal=n;storage.setItem(DIARY_SETTINGS_KEY,JSON.stringify({goal:n}));drawDiary()}catch{errMsg(t("saveError"))}});
$("#diaryGoalClear").addEventListener("click",()=>{try{diaryGoal=null;storage.setItem(DIARY_SETTINGS_KEY,JSON.stringify({goal:null}));drawDiary()}catch{errMsg(t("saveError"))}});
$("#diaryWeek").addEventListener("click",e=>{if(e.target.closest("#weekPrev"))weekShift--;else if(e.target.closest("#weekNext"))weekShift++;else{const b=e.target.closest("[data-week-date]");if(b){diaryDay=b.dataset.weekDate;weekShift=0}}drawDiary()});
$("#diaryList").addEventListener("click", event => {
  const edit = event.target.closest("button[data-edit]");
  if (edit) { editDiary(edit.dataset.edit, edit); return; }
  const remove = event.target.closest("[data-delete]");
  if (remove) { deleteDiaryEntries(readDiary(), new Set([remove.dataset.delete])); return; }
  const repeat = event.target.closest("[data-copy-entry]");
  if (repeat) {
    const entry = readDiary().find(row => row.id === repeat.dataset.copyEntry);
    const day = entry && dayOf(entry);
    if (day && entry.meal) {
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
  if (event.target.closest("[data-cancel]")) drawDiary();
});
$("#diaryList").addEventListener("submit",e=>{const f=e.target.closest("form[data-edit-entry]");if(f){e.preventDefault();commitEdit(f)}});
$("#repeatSourceDay").addEventListener("change",showRepeatPreview);$("#repeatSourceMeal").addEventListener("change",showRepeatPreview);$("#repeatConfirm").addEventListener("click",()=>{const sd=$("#repeatSourceDay").value,sm=$("#repeatSourceMeal").value,td=$("#repeatTargetDay").value,tm=$("#repeatTargetMeal").value;if(validDiaryDate(sd)&&validDiaryDate(td)&&sm&&tm)repeatMeal(sd,sm,td,tm);else $("#repeatMessage").textContent=t("repeatFields")});
$("#repeatQuick").addEventListener("click",()=>repeatMeal(stepDay(diaryDay,-1),"breakfast",diaryDay,"breakfast"));
$("#diaryRecent").addEventListener("click",e=>{const b=e.target.closest("[data-recent]");if(!b)return;const x=recentRows(readDiary()).find(a=>a._key===b.dataset.recent),f=x?.source?.productId&&data.find(y=>String(y.id)===String(x.source.productId));if(!f){errMsg(t("recentReselect"));return}document.dispatchEvent(new CustomEvent("meloralab:open-calculator",{detail:{productId:f.id,grams:x.grams||150,returnTo:"diary",focusMass:true}}))});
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
 function normalizeTeaSearch(value){return String(value||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLocaleLowerCase()}
 const cats=[...new Set(TEAS.map(x=>x[0]))];
 const teaIndex=TEAS.map(x=>normalizeTeaSearch(x.join(" ")));
 let searchTimer;
 function saveTeaFilters(){saveFilters({teaQuery:search.value,teaCategory:category.value==="all"?"all":cats[Number(category.value)]||"all"})}
 function initCategories(){
  const labels=cats.map(cat=>{const row=TEAS.find(x=>x[0]===cat);return ru()?cat:row?.[1]||cat});
  category.innerHTML='<option value="all">'+tr('Все виды','Alle Sorten')+'</option>'+labels.map((c,i)=>'<option value="'+i+'">'+c+'</option>').join('');
  category.dataset.cats=JSON.stringify(cats);
  search.value=typeof savedFilters.teaQuery==="string"?savedFilters.teaQuery:"";
  search.placeholder=tr('Найти чай, вкус или аромат…','Tee, Geschmack oder Aroma suchen…');
  search.setAttribute('aria-label',tr('Поиск чая','Teesuche'));
  const savedCategory=cats.indexOf(savedFilters.teaCategory);
  category.value=savedCategory<0?"all":String(savedCategory);
 }
 function render(){
  const q=normalizeTeaSearch(search.value);
  const selected=category.value==='all'?'all':cats[Number(category.value)];
  const list=TEAS.filter((x,i)=>(selected==='all'||x[0]===selected)&&(!q||teaIndex[i].includes(q)));
  grid.innerHTML=list.map((x,i)=>`<article class="tea-card"><div class="tea-card-top"><div><div class="tea-group">${ru()?x[0]:x[1]}</div><h3>${ru()?x[2]:x[3]}</h3><div class="tea-de">${ru()?x[3]:x[2]}</div></div><span aria-hidden="true">🍵</span></div><p>${x[4]}</p><div class="tea-rec"><b>${tr('Рекомендация:','Empfehlung:')}</b> ${x[5]}</div></article>`).join('');
  $id('teaCount').textContent=tr(list.length+' из '+TEAS.length+' чаёв',list.length+' von '+TEAS.length+' Tees');
  $id('teaEmpty').hidden=!!list.length;
 }
function showTea(){
  document.querySelector('main').hidden=true;
  document.querySelector('footer.footer').hidden=true;
  page.hidden=false;window.scrollTo({top:0,behavior:'instant'});
  initCategories();render();
 }
 function hideTea(){
  page.hidden=true;document.querySelector('main').hidden=false;
  document.querySelector('footer.footer').hidden=false;window.scrollTo({top:0,behavior:'smooth'});
 }
 document.addEventListener('meloralab:tea-open',()=>{initCategories();render();});
 search.addEventListener('input',()=>{saveFilters({teaQuery:search.value});clearTimeout(searchTimer);searchTimer=setTimeout(render,90)});category.addEventListener('change',()=>{saveTeaFilters();render()});
 const oldSetLang=window.setLang;
 // The site's language switch updates documentElement.lang; refresh the tea interface on return/open.
 const langButton=document.getElementById('langBtn');
 langButton?.addEventListener('click',()=>{if(!page.hidden)setTimeout(()=>{initCategories();render();},0);});
})();





/* Navigation keeps calculator, diary, tea, and catalog return state in one place. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const nutrition = $('nutritionDrawer'), nutritionBackdrop = $('drawerBackdrop');
  const productModal = $('modal'), teaPage = $('teaPage'), diaryPage = $('diaryPage');
  const main = document.querySelector('main'), footer = document.querySelector('footer.footer');
  const moreButton = $('mobileMoreBtn'), moreMenu = $('mobileMoreMenu');
  let drawerReturn = 'catalog', teaReturn = 'catalog', catalogReturnMemory = null;
  if (!nutrition || !nutritionBackdrop || !diaryPage) return;

  function setDrawer(open) {
    nutrition.classList.toggle('open', open);
    nutritionBackdrop.classList.toggle('show', open);
    nutrition.setAttribute('aria-hidden', String(!open));
    nutritionBackdrop.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('drawer-open', open);
    if (!open) closeCalculatorOptions();
  }
  function toggleMore(open = moreMenu.hidden) {
    moreMenu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
  }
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
    $('search').value = state.query;
    activeCat = validProductCats.includes(state.category) ? state.category : 'all';
    favoritesOnly = state.favoritesOnly;
    saveFilters({ productQuery: state.query, productCategory: activeCat, favoritesOnly });
    if (state.sortMode) setCatalogSort(state.sortMode);
    render();
    requestAnimationFrame(() => {
      if (main.hidden || nutrition.classList.contains('open')) return;
      const card = [...document.querySelectorAll('[data-product-key]')].find(item => item.dataset.productKey === state.cardKey);
      window.scrollTo({ top: state.scrollY, behavior: 'instant' });
      if (card) requestAnimationFrame(() => card.querySelector('[data-calculate-product]')?.focus({ preventScroll: true }));
    });
    return true;
  }
  function clearCatalogReturnState() {
    catalogReturnMemory = null;
    try { window.MeloralabCatalogReturnState?.clear(window.sessionStorage); } catch { /* Ignore blocked session storage. */ }
  }
  function showCatalog(restore = true) {
    setDrawer(false);
    if (teaPage) teaPage.hidden = true;
    diaryPage.hidden = true;
    main.hidden = false;
    footer.hidden = false;
    toggleMore(false);
    return restore && restoreCatalogState();
  }
  function openCatalog(focusId) {
    if (focusId) clearCatalogReturnState();
    const restored = showCatalog(!focusId);
    if (!restored) {
      $('catalog').scrollIntoView({ block: 'start', behavior: 'instant' });
      $(focusId || 'catalogTitle').focus({ preventScroll: true });
    }
    history.replaceState(null, '', '#catalog');
  }
  function showDiary(options = {}) {
    if (diaryPage.hidden && !main.hidden) saveCatalogState();
    setDrawer(false);
    if (teaPage) teaPage.hidden = true;
    main.hidden = true;
    footer.hidden = true;
    diaryPage.hidden = false;
    toggleMore(false);
    if (validDiaryDate(options.day) && options.day !== diaryDay) {
      diaryDay = options.day;
      weekShift = 0;
    }
    drawDiary();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (options.notebook) requestAnimationFrame(() => $('diaryNotebook').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    else $('diaryPageTitle').focus({ preventScroll: true });
  }
  function closeDrawer() {
    const returnTo = drawerReturn;
    setDrawer(false);
    if (returnTo === 'diary') showDiary();
    else if (returnTo === 'tea') return;
    else if (diaryPage.hidden) restoreCatalogState();
  }
  function openCalculator(options = {}) {
    toggleMore(false);
    if (main && !main.hidden && diaryPage.hidden) saveCatalogState(options.cardKey || '');
    const fromTea = teaPage && !teaPage.hidden;
    drawerReturn = fromTea ? 'tea' : diaryPage.hidden ? 'catalog' : 'diary';
    $('drawerTitle').textContent = t('nutritionPanel');
    $('drawerHint').textContent = t(options.productId ? 'portionHint' : 'panelHint');
    prepareCalculator(options);
    setDrawer(true);
    nutrition.scrollTop = 0;
    requestAnimationFrame(() => (options.focusMass ? $('drawerGrams') : $('drawerClose')).focus());
  }
  function openDiary(options = {}) {
    if (nutrition.classList.contains('open')) drawerReturn = 'catalog';
    showDiary(options);
  }
  function openTea() {
    if (!diaryPage.hidden) teaReturn = 'diary';
    else { saveCatalogState(); teaReturn = 'catalog'; }
    setDrawer(false);
    diaryPage.hidden = true;
    main.hidden = true;
    footer.hidden = true;
    teaPage.hidden = false;
    toggleMore(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.dispatchEvent(new CustomEvent('meloralab:tea-open'));
  }
  function closeTea() {
    if (!teaPage) return;
    teaPage.hidden = true;
    if (teaReturn === 'diary') showDiary(); else showCatalog();
  }
  window.MeloralabNavigation = { openCalculator, openDiary, showCatalog };
  document.addEventListener('meloralab:open-calculator', event => openCalculator(event.detail || {}));
  document.addEventListener('meloralab:open-diary', event => openDiary(event.detail || {}));
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (moreMenu && !target.closest('#mobileMoreMenu') && !target.closest('#mobileMoreBtn')) toggleMore(false);
    if (target.closest('#mobileMoreBtn')) { event.preventDefault(); toggleMore(); return; }
    if (target.closest('#mobileAccountBtn')) { event.preventDefault(); toggleMore(false); $('accountBtn').click(); return; }
    if (target.closest('#navFavorites')) { event.preventDefault(); showCatalog(); if (!favoritesOnly) setCatalogFilters(activeCat, true); $('catalog').scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', '#catalog'); return; }
    if (target.closest('.brand[href="#home"]')) { event.preventDefault(); clearCatalogReturnState(); showCatalog(false); history.replaceState(null, '', '#home'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (target.closest('[data-open-notebook]')) { event.preventDefault(); openDiary({ notebook: true }); return; }
    if (target.closest('#calculatorOpenDiary')) { event.preventDefault(); openDiary({ day: savedPortion?.day }); return; }
    if (target.closest('[data-open-diary]')) { event.preventDefault(); openDiary(); return; }
    if (target.closest('[data-open-nutrition]')) { event.preventDefault(); openCalculator(); return; }
    if (target.closest('#drawerClose') || target === nutritionBackdrop) { event.preventDefault(); closeDrawer(); return; }
    const portion = target.closest('[data-calculate-product]');
    if (portion) { event.preventDefault(); event.stopPropagation(); const key = portion.dataset.calculateProduct, food = findProductByKey(key); if (food) openCalculator({ productId: food.id, cardKey: key, focusMass: true }); return; }
    const catalogLink = target.closest('#catalogNav, #mobileCatalogNav, [data-catalog-jump]');
    if (catalogLink && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      const jump = catalogLink.dataset.catalogJump;
      openCatalog(jump === 'search' ? 'search' : jump === 'heading' ? 'catalogTitle' : undefined);
      return;
    }
    if (target.closest('[data-show-catalog]')) { showCatalog(false); return; }
    if (target.closest('[data-open-tea]')) { event.preventDefault(); openTea(); return; }
    if (target.closest('#teaBack')) { event.preventDefault(); closeTea(); return; }
    if (target.closest('#closeModal')) productModal?.classList.remove('show');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (!moreMenu?.hidden) toggleMore(false);
      if (nutrition.classList.contains('open')) closeDrawer();
      productModal?.classList.remove('show');
      if (teaPage && !teaPage.hidden) closeTea();
    }
  });
})();
