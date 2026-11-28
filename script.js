const storage = window.FoodLabStore || localStorage;


const T={
ru:{menuTitle:"Меню",menuProducts:"Продукты",menuProductsDesc:"Каталог и поиск",menuCalculator:"Калькулятор КБЖУ",menuCalculatorDesc:"Расчёт порции и дневник питания",menuLabels:"Как читать этикетку",menuLabelsDesc:"Состав и аллергены",menuCategories:"Категории",menuCategoriesDesc:"Группы продуктов",menuNotes:"Мой блокнот",menuNotesDesc:"Личные заметки на устройстве",menuAbout:"О проекте",menuAboutDesc:"Что такое FoodLab",menuFoot:"FoodLab · знания о продуктах",menuTea:"Спешл фор Настюша",menuTeaDesc:"Чайная коллекция и рекомендации",
navProducts:"Продукты",mobileHome:"Главная",mobileCatalog:"Каталог",mobileCalc:"КБЖУ",mobileTea:"Чай",diaryShort:"Дневник",navLabels:"Этикетки",navNutrition:"Пищевая ценность",navAbout:"О проекте",eyebrow:"Еда — понятнее, чем кажется",heroTitle:"Ты ешь.<br><em>Мы анализируем.</em>",heroLead:"Продукты без секретов и цифры без лишних вопросов.",homeSearch:"Поиск RU / DE",homeNutrition:"Расчёт КБЖУ",homeTea:"100 видов чая",heroCalculator:"Калькулятор КБЖУ",diaryTotal:"Всего в дневнике",dayToday:"Сегодня",dayYesterday:"Вчера",portionCount:"порций",explore:"Открыть энциклопедию ↘",labelButton:"Как читать этикетку",promise:"Понятно. Практично. С опорой на источники.",intro:"Справочные данные — не замена этикетке конкретного продукта.",catalogTitle:"Энциклопедия продуктов",catalogDesc:"Ищи продукты по названию, категории или немецкому переводу. Открой карточку, чтобы увидеть подробности.",reset:"Сбросить",all:"Все продукты",dairy:"Молочные",meat:"Мясо и птица",fish:"Рыба",grain:"Зерновые",fruit:"Овощи и фрукты",other:"Другое",labelKicker:"Полезный навык",labelTitle:"Читай этикетку увереннее.",labelDesc:"Три пункта, которые помогут понять упаковку и сравнить похожие продукты.",label1:"Список ингредиентов",label1d:"Ингредиенты обычно перечислены по убыванию массы на момент использования при производстве.",label2:"Аллергены",label2d:"Проверь выделенные аллергены и предупреждения. Не полагайся только на один фрагмент упаковки.",label3:"Пищевая ценность",label3d:"Для сравнения смотри значения на 100 г или 100 мл, а не только на порцию.",nutritionTitle:"Пищевая ценность",nutritionDesc:"Выбери продукт и массу порции. Калькулятор пересчитает ориентировочные значения из карточки.",calcTitle:"Калькулятор порции",calcDesc:"Расчёт по справочным значениям на 100 г.",food:"Продукт",grams:"Масса порции, г",compareTitle:"Как сравнивать продукты?",compareDesc:"Сравнение корректно, когда показатели приведены к одной основе.",compare1:"Сравнивай похожие категории продуктов.",compare2:"Используй значения на 100 г или 100 мл.",compare3:"Учитывай способ приготовления: сырой и готовый продукт могут отличаться.",compare4:"Проверяй состав конкретной упаковки.",categoriesTitle:"Категории",categoriesDesc:"Выбери группу, чтобы отфильтровать каталог.",aboutTitle:"Знания о еде без лишнего шума.",aboutDesc:"FoodLab — независимый образовательный проект о пищевых продуктах. Мы объясняем термины и помогаем ориентироваться в маркировке.",trustTitle:"Как мы работаем с данными",trust1:"Справочные значения обозначаются как ориентировочные.",trust2:"Данные конкретного бренда нужно сверять с его упаковкой.",trust3:"Информация о безопасности не заменяет официальные рекомендации и требования.",scopeTitle:"Что будет дальше",scopeDesc:"Следующие обновления расширят базу продуктов, добавят справочник пищевых добавок, объяснения аллергенов и больше материалов о хранении.",footer:"Знай, что ты ешь. Энциклопедия продуктов на русском и немецком.",aboutLink:"О проекте",labelLink:"Этикетки",protein:"Белки",fat:"Жиры",carbs:"Углеводы",energy:"Энергия",description:"Описание",allergens:"Аллергены и важные замечания",storage:"Хранение",production:"Как производят",sourceNote:"Пищевая ценность — ориентир на 100 г съедобной части. Значения могут различаться по сорту, бренду, рецептуре и обработке. Для точных данных проверяй упаковку или спецификацию производителя.",open:"Подробнее ↗",noResults:"Ничего не найдено. Попробуй другое название или категорию.",products:"продуктов",countLabel:"В каталоге",catDairy:"Молочные продукты",catMeat:"Мясо, птица и яйца",catFish:"Рыба и морепродукты",catGrain:"Зерновые и хлеб",catFruit:"Овощи и фрукты",catOther:"Прочие продукты",searchPlaceholder:"Например: овсянка, Milch, яблоко…",portionResult:"Пищевая ценность порции",kJ:"кДж",notebookTitle:"Мой блокнот",notebookDesc:"Записывай идеи, заметки и всё, что хочешь сохранить.",openNotebook:"Открыть блокнот ↗",notebookHint:"Пиши здесь всё, что захочешь. Текст автоматически сохраняется на этом устройстве.",clearFreeNotes:"Очистить текст",nutritionPanel:"Питание и КБЖУ",calcTab:"Калькулятор КБЖУ",accountLogin:"Аккаунт",accountAccess:"Войти или создать аккаунт",panelHint:"Выбери продукт и укажи массу порции — значения пересчитаются автоматически.",addDiary:"Добавить в дневник",diaryTitle:"Дневник питания",diaryEntries:"Записи по дням",diaryEmpty:"Пока нет сохранённых порций.",diarySaved:"Добавлено в дневник",panelOpen:"Открыть калькулятор КБЖУ",panelClose:"Закрыть панель",diaryClear:"Очистить дневник",diaryConfirm:"Очистить дневник питания?",legumes:"Бобовые, орехи и семена",oils:"Масла, соусы и специи",drinks:"Напитки",snacks:"Сладости и снеки",prepared:"Готовые блюда",favorites:"Избранное",addFavorite:"Добавить {product} в избранное",removeFavorite:"Удалить {product} из избранного",favoritesEmpty:"Здесь будут любимые продукты. Нажми на сердечко в карточке, чтобы сохранить продукт",favoriteStorageError:"Не удалось сохранить избранное в браузере. Изменения не сохранены.",favoriteIdError:"Этот продукт нельзя сохранить."},
de:{menuTitle:"Menü",menuProducts:"Lebensmittel",menuProductsDesc:"Katalog und Suche",menuCalculator:"Nährwertrechner",menuCalculatorDesc:"Portionsberechnung und Ernährungstagebuch",menuLabels:"Etiketten verstehen",menuLabelsDesc:"Zutaten und Allergene",menuCategories:"Kategorien",menuCategoriesDesc:"Lebensmittelgruppen",menuNotes:"Mein Notizbuch",menuNotesDesc:"Persönliche Notizen auf diesem Gerät",menuAbout:"Über das Projekt",menuAboutDesc:"Was ist FoodLab?",menuFoot:"FoodLab · Wissen über Lebensmittel",menuTea:"Special für Nastjuscha",menuTeaDesc:"Teesammlung und Empfehlungen",navProducts:"Produkte",mobileHome:"Start",mobileCatalog:"Katalog",mobileCalc:"Nährwerte",mobileTea:"Tee",diaryShort:"Tagebuch",navLabels:"Etiketten",navNutrition:"Nährwerte",navAbout:"Über FoodLab",eyebrow:"Lebensmittel besser verstehen",heroTitle:"Du isst.<br><em>Wir analysieren.</em>",heroLead:"Lebensmittel ohne Geheimnisse und Zahlen ohne offene Fragen.",homeSearch:"Suche auf RU / DE",homeNutrition:"Nährwerte berechnen",homeTea:"100 Teesorten",heroCalculator:"Nährwertrechner",diaryTotal:"Tagebuch gesamt",dayToday:"Heute",dayYesterday:"Gestern",portionCount:"Portionen",explore:"Enzyklopädie öffnen ↘",labelButton:"Etiketten verstehen",promise:"Verständlich. Praktisch. Quellenorientiert.",intro:"Richtwerte ersetzen nicht die Kennzeichnung eines konkreten Produkts.",catalogTitle:"Lebensmittel-Enzyklopädie",catalogDesc:"Suche nach Produktname, Kategorie oder russischer Bezeichnung. Öffne eine Karte für weitere Informationen.",reset:"Zurücksetzen",all:"Alle Produkte",dairy:"Milchprodukte",meat:"Fleisch & Geflügel",fish:"Fisch",grain:"Getreide",fruit:"Obst & Gemüse",other:"Weitere",labelKicker:"Alltagswissen",labelTitle:"Etiketten sicherer lesen.",labelDesc:"Drei Punkte helfen dir, Verpackungsangaben zu verstehen und ähnliche Produkte zu vergleichen.",label1:"Zutatenverzeichnis",label1d:"Zutaten werden üblicherweise nach abnehmendem Gewicht zum Zeitpunkt ihrer Verwendung aufgeführt.",label2:"Allergene",label2d:"Achte auf hervorgehobene Allergene und Warnhinweise. Verlasse dich nicht nur auf einen Ausschnitt der Verpackung.",label3:"Nährwertangaben",label3d:"Vergleiche Werte pro 100 g oder 100 ml und nicht nur pro Portion.",nutritionTitle:"Nährwerte",nutritionDesc:"Wähle ein Produkt und eine Portionsmenge. Der Rechner skaliert die Richtwerte aus dem Produktdatensatz.",calcTitle:"Portionsrechner",calcDesc:"Berechnung anhand von Richtwerten pro 100 g.",food:"Produkt",grams:"Portionsgewicht, g",compareTitle:"Lebensmittel vergleichen",compareDesc:"Ein Vergleich ist sinnvoll, wenn die Angaben auf derselben Grundlage beruhen.",compare1:"Vergleiche ähnliche Produktgruppen.",compare2:"Nutze Werte pro 100 g oder 100 ml.",compare3:"Berücksichtige die Zubereitung: rohe und gegarte Lebensmittel können sich unterscheiden.",compare4:"Prüfe die Angaben auf der konkreten Verpackung.",categoriesTitle:"Kategorien",categoriesDesc:"Wähle eine Gruppe, um den Katalog zu filtern.",aboutTitle:"Lebensmittelwissen ohne unnötige Komplexität.",aboutDesc:"FoodLab ist ein unabhängiges Bildungsprojekt über Lebensmittel. Wir erklären Begriffe und helfen, Kennzeichnungen zu verstehen.",trustTitle:"Unser Umgang mit Daten",trust1:"Referenzwerte sind als Richtwerte gekennzeichnet.",trust2:"Markenspezifische Angaben müssen mit der Verpackung abgeglichen werden.",trust3:"Sicherheitsinformationen ersetzen keine offiziellen Empfehlungen oder Anforderungen.",scopeTitle:"Wie es weitergeht",scopeDesc:"Künftige Updates erweitern den Produktbestand und ergänzen einen Zusatzstoffführer, Allergen-Erklärungen und weitere Lagerungshinweise.",footer:"Wissen, was du isst. Lebensmittel-Enzyklopädie auf Russisch und Deutsch.",aboutLink:"Über FoodLab",labelLink:"Etiketten",protein:"Eiweiß",fat:"Fett",carbs:"Kohlenhydrate",energy:"Energie",description:"Beschreibung",allergens:"Allergene und Hinweise",storage:"Lagerung",production:"Herstellung",sourceNote:"Nährwerte sind Richtwerte pro 100 g essbarem Anteil. Werte können je nach Sorte, Marke, Rezeptur und Verarbeitung variieren. Für genaue Angaben Verpackung oder Herstellerspezifikation prüfen.",open:"Details ↗",noResults:"Keine Treffer. Bitte ändere Suchbegriff oder Kategorie.",products:"Produkte",countLabel:"Im Katalog",catDairy:"Milchprodukte",catMeat:"Fleisch, Geflügel & Eier",catFish:"Fisch & Meeresfrüchte",catGrain:"Getreide & Brot",catFruit:"Obst & Gemüse",catOther:"Weitere Lebensmittel",searchPlaceholder:"Zum Beispiel: Haferflocken, Milch, Apfel…",portionResult:"Nährwerte der Portion",kJ:"kJ",notebookTitle:"Mein Notizbuch",notebookDesc:"Schreibe Ideen, Notizen und alles auf, was du festhalten möchtest.",openNotebook:"Notizbuch öffnen ↗",notebookHint:"Schreibe hier, was du möchtest. Der Text wird automatisch auf diesem Gerät gespeichert.",clearFreeNotes:"Text löschen",nutritionPanel:"Ernährung & Nährwerte",calcTab:"Nährwertrechner",accountLogin:"Konto",accountAccess:"Anmelden oder Konto erstellen",panelHint:"Wähle ein Lebensmittel und gib die Portionsmenge ein — die Werte werden automatisch berechnet.",addDiary:"Zum Tagebuch hinzufügen",diaryTitle:"Ernährungstagebuch",diaryEntries:"Einträge nach Tagen",diaryEmpty:"Noch keine gespeicherten Portionen.",diarySaved:"Zum Tagebuch hinzugefügt",panelOpen:"Nährwertrechner öffnen",panelClose:"Panel schließen",diaryClear:"Tagebuch leeren",diaryConfirm:"Ernährungstagebuch leeren?",legumes:"Hülsenfrüchte, Nüsse & Samen",oils:"Öle, Soßen & Gewürze",drinks:"Getränke",snacks:"Süßes & Snacks",prepared:"Fertiggerichte",favorites:"Favoriten",addFavorite:"{product} zu den Favoriten hinzufügen",removeFavorite:"{product} aus den Favoriten entfernen",favoritesEmpty:"Hier findest du deine Lieblingsprodukte. Tippe auf das Herz auf einer Produktkarte, um ein Produkt zu speichern",favoriteStorageError:"Favoriten konnten nicht im Browser gespeichert werden. Die Änderung wurde nicht übernommen.",favoriteIdError:"Dieses Produkt kann nicht gespeichert werden."}
};
Object.assign(T.ru,{recentProducts:"Недавно добавленные",repeatPanel:"Повторить приём пищи",repeatSource:"День-источник",repeatTarget:"День назначения",diaryPrev:"Предыдущий день",diaryNext:"Следующий день",diaryToday:"Сегодня",diaryDate:"Дата",meal:"Приём пищи",mealChoose:"Выбери приём пищи",mealBreakfast:"Завтрак",mealLunch:"Обед",mealDinner:"Ужин",mealSnack:"Перекус",mealUnassigned:"Без категории",diaryWeek:"Неделя",weekPrev:"Предыдущая неделя",weekNext:"Следующая неделя",weekDaysWithEntries:"Дней с записями",weekNoEntries:"Нет записей",dayEmpty:"За этот день пока нет записей.",emptyAdd:"Добавить продукт",addProduct:"Добавить продукт",partial:"частично",unknown:"неизвестно",undated:"Записи без даты",edit:"Изменить",repeat:"Повторить",delete:"Удалить",save:"Сохранить",cancel:"Отмена",grams:"Масса порции, г",date:"Дата",massError:"Укажи массу больше 0 г. Подходит точка или запятая.",dateError:"Выбери корректную дату.",mealRequired:"Выбери приём пищи перед добавлением.",editNoBase:"У этой старой записи нет исходных показателей. Массу нельзя пересчитать; выбери продукт заново.",deleteConfirm:"Удалить эту запись?",saveError:"Не удалось сохранить. Изменения не сохранены.",storageError:"Дневник повреждён или недоступен. Исходные данные защищены от перезаписи.",unknownProduct:"Неизвестный продукт",recentEmpty:"Здесь появятся недавние продукты.",recentReselect:"Для старой записи не сохранились данные продукта. Выбери его в каталоге снова.",repeatConfirm:"Скопировать приём пищи",repeatDone:"Записи скопированы.",repeatNoEntries:"В выбранном приёме пищи нет записей.",repeatFields:"Укажи дату и приём пищи для источника и назначения.",repeatQuick:"Повторить вчерашний завтрак",goalNote:"Цель — общая настройка и не применяется задним числом.",goalTitle:"Цель калорий (необязательно)",goalLabel:"ккал в день",goalSave:"Сохранить цель",goalClear:"Убрать цель",goalValue:"Цель",goalUnset:"Цель не задана.",goalNoEntries:"Нет данных за этот день.",goalPartial:"Дневные данные неполные.",goalError:"Укажи цель от 1 до 100000 ккал."});Object.assign(T.de,{recentProducts:"Zuletzt hinzugefügt",repeatPanel:"Mahlzeit wiederholen",repeatSource:"Quelltag",repeatTarget:"Zieltag",diaryPrev:"Vorheriger Tag",diaryNext:"Nächster Tag",diaryToday:"Heute",diaryDate:"Datum",meal:"Mahlzeit",mealChoose:"Mahlzeit auswählen",mealBreakfast:"Frühstück",mealLunch:"Mittagessen",mealDinner:"Abendessen",mealSnack:"Snack",mealUnassigned:"Nicht zugeordnet",diaryWeek:"Woche",weekPrev:"Vorherige Woche",weekNext:"Nächste Woche",weekDaysWithEntries:"Tage mit Einträgen",weekNoEntries:"Keine Einträge",dayEmpty:"Für diesen Tag gibt es noch keine Einträge.",emptyAdd:"Lebensmittel hinzufügen",addProduct:"Lebensmittel hinzufügen",partial:"teilweise",unknown:"unbekannt",undated:"Einträge ohne Datum",edit:"Bearbeiten",repeat:"Wiederholen",delete:"Löschen",save:"Speichern",cancel:"Abbrechen",grams:"Portionsmenge, g",date:"Datum",massError:"Gib mehr als 0 g ein. Punkt oder Komma möglich.",dateError:"Wähle ein gültiges Datum.",mealRequired:"Wähle vor dem Hinzufügen eine Mahlzeit aus.",editNoBase:"Für diesen alten Eintrag fehlen Ausgangswerte. Die Menge kann nicht neu berechnet werden; wähle das Produkt erneut.",deleteConfirm:"Diesen Eintrag löschen?",saveError:"Speichern fehlgeschlagen; Änderung nicht übernommen.",storageError:"Tagebuch beschädigt oder nicht verfügbar. Quelldaten sind vor Überschreiben geschützt.",unknownProduct:"Unbekanntes Lebensmittel",recentEmpty:"Hier erscheinen zuletzt verwendete Produkte.",recentReselect:"Produktdaten des alten Eintrags fehlen. Bitte im Katalog erneut auswählen.",repeatConfirm:"Mahlzeit kopieren",repeatDone:"Einträge wurden kopiert.",repeatNoEntries:"Für diese Mahlzeit gibt es keine Einträge.",repeatFields:"Datum und Mahlzeit für Quelle und Ziel auswählen.",repeatQuick:"Frühstück von gestern wiederholen",goalNote:"Das Ziel ist eine allgemeine Einstellung und gilt nicht rückwirkend.",goalTitle:"Kalorienziel (optional)",goalLabel:"kcal pro Tag",goalSave:"Ziel speichern",goalClear:"Ziel entfernen",goalValue:"Ziel",goalUnset:"Kein Ziel festgelegt.",goalNoEntries:"Keine Tagesdaten.",goalPartial:"Tagesdaten sind unvollständig.",goalError:"Ziel zwischen 1 und 100000 kcal eingeben."});
Object.assign(T.ru,{more:"Ещё",moreTea:"Чайный уголок",moreNotebook:"Блокнот",moreAccount:"Аккаунт",moreHelp:"Как читать этикетку",moreAbout:"О проекте",portionCalculate:"Рассчитать порцию",portionHint:"Выбери массу — значения пересчитаются автоматически.",openDiary:"Открыть дневник",diaryIntro:"Записи за день, итоги и планирование питания в одном месте.",draftKicker:"НОВАЯ ПОРЦИЯ",draftTitle:"Добавить порцию в дневник",confirmDiaryEntry:"Сохранить порцию",diaryFoot:"Расчёт ориентировочный. Для точных значений сверяйся с упаковкой продукта.",syncTitle:"Синхронизация",syncLocal:"Личные данные хранятся на этом устройстве.",syncAccount:"Войди в аккаунт, чтобы проверить статус синхронизации.",syncAccountConnected:"Аккаунт подключён.",syncWorking:"Синхронизация…",syncComplete:"Новые записи синхронизированы.",syncError:"Облачное сохранение не подтверждено.",noteSaved:"Сохранено на этом устройстве"});
Object.assign(T.de,{more:"Mehr",moreTea:"Tee-Ecke",moreNotebook:"Notizbuch",moreAccount:"Konto",moreHelp:"Etiketten verstehen",moreAbout:"Über das Projekt",portionCalculate:"Portion berechnen",portionHint:"Wähle die Menge — die Werte werden automatisch berechnet.",openDiary:"Tagebuch öffnen",diaryIntro:"Tagebucheinträge, Tagesbilanz und Planung an einem Ort.",draftKicker:"NEUE PORTION",draftTitle:"Portion ins Tagebuch eintragen",confirmDiaryEntry:"Portion speichern",diaryFoot:"Die Berechnung ist ein Richtwert. Für genaue Werte bitte die Verpackung prüfen.",syncTitle:"Synchronisierung",syncLocal:"Persönliche Daten werden auf diesem Gerät gespeichert.",syncAccount:"Melde dich an, um den Synchronisierungsstatus zu prüfen.",syncAccountConnected:"Konto verbunden.",syncWorking:"Synchronisierung…",syncComplete:"Neue Einträge wurden synchronisiert.",syncError:"Cloud-Speicherung wurde nicht bestätigt.",noteSaved:"Auf diesem Gerät gespeichert"});
let lang="ru";try{lang=storage.getItem("foodlab-lang")||"ru"}catch{}
const FILTERS_KEY="foodlab-filters-v1";
let savedFilters={};try{savedFilters=JSON.parse(storage.getItem(FILTERS_KEY)||"{}")||{}}catch{}
function saveFilters(patch){savedFilters={...savedFilters,...patch};try{storage.setItem(FILTERS_KEY,JSON.stringify(savedFilters))}catch{}}
const validProductCats=["all","dairy","meat","fish","grain","fruit","other","legumes","oils","drinks","snacks","prepared"];
let activeCat=validProductCats.includes(savedFilters.productCategory)?savedFilters.productCategory:"all",favoritesOnly=savedFilters.favoritesOnly===true;const $=s=>document.querySelector(s),t=k=>T[lang][k]||k,esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function fobj(a){return{id:a[0],cat:a[1],emoji:a[2],ru:a[3],de:a[4],descRu:a[5],descDe:a[6],p:a[7],fat:a[8],carb:a[9],cal:a[10],allRu:a[11],allDe:a[12],storeRu:a[13],storeDe:a[14],procRu:a[15],procDe:a[16]}}
const data=(window.FOODLAB_FOODS||[]).map(fobj),catKey={dairy:"dairy",meat:"meat",fish:"fish",grain:"grain",fruit:"fruit",other:"other",legumes:"legumes",oils:"oils",drinks:"drinks",snacks:"snacks",prepared:"prepared"};

const FAVORITES_KEY="foodlab-favorites-v1";
function readFavorites(){try{const saved=JSON.parse(storage.getItem(FAVORITES_KEY)||"null");if(!saved||saved.version!==1||!Array.isArray(saved.items))return [];const seen=new Set(),items=[];for(const item of saved.items){if(item?.source!=="catalog"||typeof item.id!=="string"||!item.id.trim()||!data.some(f=>f.id===item.id.trim()))continue;const id=item.id.trim();if(!seen.has(id)){seen.add(id);items.push({source:"catalog",id})}}return items}catch{return []}}
let favoriteItems=readFavorites();
function setFavoritesStatus(key=""){const el=$("#favoritesStatus");if(el)el.textContent=key?t(key):""}
function favoriteKey(f){return "catalog:"+String(f?.id||"")}
function favoriteProducts(){return favoriteItems.flatMap(item=>{const f=data.find(x=>x.id===item.id);return f?[{...f,_favoriteKey:"catalog:"+f.id}]:[]})}
function findProductByKey(key){if(!key)return null;return data.find(f=>"catalog:"+f.id===key)||favoriteProducts().find(f=>f._favoriteKey===key)||null}
function heartSvg(filled){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 4.9a5.1 5.1 0 0 0-7.2 0L12 5.9l-1-1a5.1 5.1 0 0 0-7.2 7.2l1 1L12 21l7.2-7.9 1-1a5.1 5.1 0 0 0 0-7.2Z"'+(filled?' fill="currentColor"':' fill="none"')+'></path></svg>'}
function favoriteButton(f,extra=""){const key=f._favoriteKey||favoriteKey(f),saved=favoriteItems.some(x=>favoriteKey(x)===(key)),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru),label=t(saved?"removeFavorite":"addFavorite").replace("{product}",name);return '<button type="button" class="favorite-btn '+extra+'" data-favorite-key="'+esc(key)+'" aria-pressed="'+saved+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+heartSvg(saved)+'</button>'}
function updateFavoritesToggle(){const button=$("#favoritesToggle");if(!button)return;const total=favoriteItems.length;button.classList.toggle("active",favoritesOnly);button.setAttribute("aria-pressed",String(favoritesOnly));button.innerHTML=heartSvg(favoritesOnly)+'<span>'+esc(t("favorites"))+'</span><span class="favorites-count" id="favoritesCount">'+total+'</span>'}
function commitFavorites(next){try{storage.setItem(FAVORITES_KEY,JSON.stringify({version:1,items:next}));favoriteItems=next;setFavoritesStatus();return true}catch{setFavoritesStatus("favoriteStorageError");return false}}
function normalizeFavoriteEntry(entry){return typeof entry?.id==="string"&&data.some(f=>f.id===entry.id)?{source:"catalog",id:entry.id}:null}
function toggleFavoriteEntry(entry,focusIndex=0){const record=normalizeFavoriteEntry(entry);if(!record){setFavoritesStatus("favoriteIdError");return false}const key=favoriteKey(record),present=favoriteItems.some(x=>favoriteKey(x)===key),modalWasOpen=$("#modal").classList.contains("show");const next=present?favoriteItems.filter(x=>favoriteKey(x)!==key):[...favoriteItems,record];if(!commitFavorites(next))return false;render();if(modalWasOpen&&openProductKey){openProduct(openProductKey);$("#modalContent").querySelector(".modal-favorite")?.focus();return true}const buttons=[...$("#products").querySelectorAll(".favorite-btn")];if(present&&favoritesOnly){(buttons[Math.min(focusIndex,buttons.length-1)]||$("#favoritesToggle")).focus()}else{const target=buttons.find(b=>b.dataset.favoriteKey===key);(target||$("#favoritesToggle")).focus()}return true}

function displayMetric(value,digits=1){return Number.isFinite(value)?value.toFixed(digits):"—"}function scaledMetric(value,m,digits=1){return Number.isFinite(value)?(value*m).toFixed(digits):"—"}function list(){let q=$("#search").value.trim().toLocaleLowerCase();let source=favoritesOnly?favoriteProducts():data;return source.filter(f=>(activeCat==="all"||f.cat===activeCat)&&(!q||[f.ru,f.de].some(v=>(v||"").toLocaleLowerCase().includes(q))))}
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
function productArt(f){const src=productIllustrations[f.id]||emojiIllustrations[f.emoji];return src?`<img class="product-art" src="assets/foodlab-watercolor/icons/${src}" alt="" loading="lazy" decoding="async">`:`<span class="product-icon-fallback">${esc(f.emoji||"📦")}</span>`}
function render(){
 updateFavoritesToggle();
 const a=list();
 $("#count").textContent=`${t("countLabel")}: ${a.length} ${t("products")}`;
 if(favoritesOnly&&!favoriteProducts().length){$("#products").innerHTML='<div class="info-card">'+esc(t("favoritesEmpty"))+'</div>';return}
 $("#products").innerHTML=a.length?a.map(f=>{
  const key=f._favoriteKey||favoriteKey(f),name=lang==="ru"?(f.ru||f.de):(f.de||f.ru);
   return `<article class="product" data-id="${esc(f.id)}" data-product-key="${esc(key)}"><div class="prod-top"><span class="emoji">${productArt(f)}</span><span class="prod-actions"><span class="tag">${esc(t(catKey[f.cat]||"catOther"))}</span>${favoriteButton(f)}</span></div><h3>${esc(name)}</h3><div class="sub">${f.brand?esc(f.brand)+" · ":""}${esc(lang==="ru"?(f.de||f.ru):(f.ru||f.de))}</div><p class="desc">${esc(lang==="ru"?(f.descRu||""):(f.descDe||""))}</p><div class="macros"><div class="macro"><strong>${displayMetric(f.p,1)} g</strong><span>${t("protein")}</span></div><div class="macro"><strong>${displayMetric(f.fat,1)} g</strong><span>${t("fat")}</span></div><div class="macro"><strong>${displayMetric(f.carb,1)} g</strong><span>${t("carbs")}</span></div><div class="macro"><strong>${displayMetric(f.cal,0)}</strong><span>kcal</span></div></div><div class="product-card-actions"><button type="button" class="portion-action" data-calculate-product="${esc(key)}">${t("portionCalculate")}</button><button type="button" class="open-label" data-open-product>${t("open")}</button></div></article>`;
 }).join(""):'<div class="info-card">'+esc(t("noResults"))+'</div>';
}
function renderSelect(){let s=$("#foodSelect"),old=s.value;s.innerHTML=data.map(f=>`<option value="${f.id}">${esc(lang==="ru"?f.ru:f.de)}</option>`).join("");if(data.some(f=>f.id===old))s.value=old;let ds=$("#drawerFoodSelect"),dold=ds.value;ds.innerHTML=data.map(f=>`<option value="${f.id}">${esc(lang==="ru"?f.ru:f.de)}</option>`).join("");if(data.some(f=>f.id===dold))ds.value=dold;calc();calcDrawer()}
function calc(){let f=data.find(x=>x.id===$("#foodSelect").value)||data[0],g=Math.max(0,Math.min(5000,Number($("#grams").value)||0)),m=g/100;$("#result").innerHTML=`<small>${t("portionResult")} · ${g} g</small><strong>${scaledMetric(f.cal,m,0)} kcal</strong><small>${scaledMetric(f.cal,m*4.184,0)} ${t("kJ")}</small><div class="macros"><div class="macro"><strong>${scaledMetric(f.p,m)} g</strong><span>${t("protein")}</span></div><div class="macro"><strong>${scaledMetric(f.fat,m)} g</strong><span>${t("fat")}</span></div><div class="macro"><strong>${scaledMetric(f.carb,m)} g</strong><span>${t("carbs")}</span></div></div>`}
let openProductKey="",openProductRecord=null;
function openProduct(key){let f=findProductByKey(key)||(openProductRecord&&openProductKey===key?openProductRecord:null),ru=lang==="ru";if(!f)return;openProductKey=key;openProductRecord=f;$("#modalContent").innerHTML=`<div class="kicker">${t(catKey[f.cat]||"catOther")}</div><div style="font-size:42px;margin-top:8px">${esc(f.emoji||"📦")}</div><div class="modal-title-row"><h2 class="modal-title" id="modalTitle">${esc(ru?(f.ru||f.de):(f.de||f.ru))}</h2>${favoriteButton(f,"modal-favorite")}</div><div class="modal-sub">${esc(ru?(f.de||f.ru):(f.ru||f.de))}</div><div class="modal-cols"><div><h4>${t("description")}</h4><p>${esc(ru?(f.descRu||""):(f.descDe||""))}</p><h4>${t("allergens")}</h4><p>${esc(ru?(f.allRu||""):(f.allDe||""))}</p><h4>${t("storage")}</h4><p>${esc(ru?(f.storeRu||""):(f.storeDe||""))}</p></div><div><h4>${t("energy")} · 100 g</h4><table class="nutri-table"><tr><td>${t("energy")}</td><td>${displayMetric(f.cal,0)} kcal</td></tr><tr><td>${t("protein")}</td><td>${displayMetric(f.p,1)} g</td></tr><tr><td>${t("fat")}</td><td>${displayMetric(f.fat,1)} g</td></tr><tr><td>${t("carbs")}</td><td>${displayMetric(f.carb,1)} g</td></tr></table><h4 style="margin-top:18px">${t("production")}</h4><p>${esc(ru?(f.procRu||""):(f.procDe||""))}</p></div></div><div class="disclaimer">${esc(t("sourceNote"))}</div>`;$("#modal").classList.add("show");$("#closeModal").focus()}
function categoryCards(){let cats=[["dairy","dairy.png","catDairy"],["meat","poultry.png","catMeat"],["fish","fish-seafood.png","catFish"],["grain","grains.png","catGrain"],["fruit","vegetables.png","catFruit"],["legumes","legumes.png","legumes"],["oils","olive-oil.png","oils"],["drinks","juice.png","drinks"],["snacks","ice-cream.png","snacks"],["prepared","prepared.png","prepared"],["other","honey.png","catOther"]];$("#categoryGrid").setAttribute("aria-label",lang==="ru"?"Категории продуктов — прокрутите по горизонтали":"Produktkategorien – horizontal scrollen");$("#categoryGrid").innerHTML=cats.map(([c,icon,k])=>`<button type="button" class="category${activeCat===c?" active":""}" data-jump="${c}" aria-pressed="${activeCat===c}"><span class="category-art" aria-hidden="true"><img src="assets/foodlab-watercolor/icons/${icon}" alt="" loading="lazy"></span><strong>${t(k)}</strong><span>${data.filter(f=>f.cat===c).length} ${t("products")}</span></button>`).join("")}
function setLang(n){lang=n;try{storage.setItem("foodlab-lang",n)}catch{}document.documentElement.lang=n;$("#accountBtn").setAttribute("aria-label",t("accountAccess"));$("#accountBtn").setAttribute("title",t("accountAccess"));document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));document.querySelectorAll("[data-html]").forEach(e=>e.innerHTML=t(e.dataset.html));document.querySelectorAll("[data-aria-label-"+n+"]").forEach(e=>e.setAttribute("aria-label",e.dataset["ariaLabel"+n[0].toUpperCase()+n.slice(1)]));$("#search").placeholder=t("searchPlaceholder");$("#freeNotes").placeholder=lang==="ru"?$("#freeNotes").dataset.placeholderRu:$("#freeNotes").dataset.placeholderDe;$("#langBtn").textContent=n==="ru"?"DE / RU":"RU / DE";document.title=n==="ru"?"FoodLab — энциклопедия продуктов":"FoodLab — Lebensmittel-Enzyklopädie";const syncMessage=window.FoodLabAccountStatus?.message;$("#diarySyncStatus").textContent=syncMessage||t("syncLocal");document.querySelectorAll(".chip").forEach(b=>b.textContent=t(b.dataset.cat==="all"?"all":b.dataset.cat));render();renderSelect();categoryCards();localizeDiarySelects();drawDiary();window.dispatchEvent(new Event("foodlab:account-language"));if($("#modal").classList.contains("show")&&openProductKey)openProduct(openProductKey)}
function setCat(c){activeCat=c;saveFilters({productCategory:c});document.querySelectorAll(".chip").forEach(b=>b.classList.toggle("active",b.dataset.cat===c));document.querySelectorAll(".category[data-jump]").forEach(b=>{const active=b.dataset.jump===c;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});render();window.FoodLabMotion?.selectCategory(document.querySelector(".category.active"));$("#catalog").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
$("#langBtn").onclick=()=>setLang(lang==="ru"?"de":"ru");$("#search").oninput=()=>{saveFilters({productQuery:$("#search").value});render()};$("#filters").onclick=e=>{let b=e.target.closest("[data-cat]");if(b){setCat(b.dataset.cat);return}if(e.target.closest("#favoritesToggle")){favoritesOnly=!favoritesOnly;saveFilters({favoritesOnly});setFavoritesStatus();render()}};$("#categoryGrid").onclick=e=>{let b=e.target.closest("[data-jump]");if(b)setCat(b.dataset.jump)};$("#reset").onclick=()=>{$("#search").value="";saveFilters({productQuery:""});setCat("all")};$("#products").onclick=e=>{let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const list=[...$("#products").querySelectorAll(".favorite-btn")],index=list.indexOf(fav),entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,index);return}if(e.target.closest("[data-calculate-product]"))return;let card=e.target.closest("[data-product-key]");if(card)openProduct(card.dataset.productKey)};$("#products").onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open-product]")){e.preventDefault();openProduct(e.target.closest("[data-product-key]").dataset.productKey)}};$("#modalContent").onclick=e=>{let fav=e.target.closest("[data-favorite-key]");if(fav){e.preventDefault();e.stopPropagation();const entry=findProductByKey(fav.dataset.favoriteKey);if(entry)toggleFavoriteEntry(entry,0)}};$("#foodSelect").onchange=calc;$("#grams").oninput=calc;$("#closeModal").onclick=()=>$("#modal").classList.remove("show");$("#modal").onclick=e=>{if(e.target===$("#modal"))$("#modal").classList.remove("show")};document.onkeydown=e=>{if(e.key==="Escape")$("#modal").classList.remove("show")};$("#year").textContent=new Date().getFullYear();
const FREE_NOTE_KEY="foodlab-free-notes-v1";
const freeNotes=$("#freeNotes");
function saveFreeNotes(){
 try{storage.setItem(FREE_NOTE_KEY,freeNotes.value);$("#noteStatus").textContent=lang==="ru"?"Сохранено на этом устройстве":"Auf diesem Gerät gespeichert"}
 catch{$("#noteStatus").textContent=lang==="ru"?"Не удалось сохранить. Проверь память браузера.":"Speichern fehlgeschlagen. Bitte Browserspeicher prüfen."}
}
try{freeNotes.value=storage.getItem(FREE_NOTE_KEY)||""}catch{}
$("#clearFreeNotes").addEventListener("click",()=>{
 if(!freeNotes.value)return;
 if(confirm(lang==="ru"?"Очистить весь текст блокнота?":"Den gesamten Notiztext löschen?")){freeNotes.value="";saveFreeNotes();freeNotes.focus()}
});
freeNotes.addEventListener("input",saveFreeNotes);


const DIARY_KEY="foodlab-nutrition-diary-v1",DIARY_BACKUP_KEY="foodlab-nutrition-diary-v1-backup-v2",DIARY_SETTINGS_KEY="foodlab-diary-settings-v1";
const drawer=$("#nutritionDrawer"),backdrop=$("#drawerBackdrop");let diaryDay=localDayKey(),weekShift=0,diaryBlocked=false,diaryGoal=null,diaryDraft=null,repeatBusy=false,lastRepeatKey="",lastRepeatAt=0;
function calcDrawer(){const f=data.find(x=>x.id===$("#drawerFoodSelect").value)||data[0],g=Math.max(0,Math.min(5000,Number(String($("#drawerGrams").value).replace(",","."))||0)),m=g/100;if(!f)return;$("#drawerResult").innerHTML='<span class="energy">'+scaledMetric(f.cal,m,0)+' <small>kcal · '+scaledMetric(f.cal,m*4.184,0)+' kJ</small></span><div class="drawer-macros"><div><strong>'+scaledMetric(f.p,m)+' g</strong><span>'+t("protein")+'</span></div><div><strong>'+scaledMetric(f.fat,m)+' g</strong><span>'+t("fat")+'</span></div><div><strong>'+scaledMetric(f.carb,m)+' g</strong><span>'+t("carbs")+'</span></div></div>'}
function validDiaryDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v||"")))return false;const [y,m,d]=v.split("-").map(Number),x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d}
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
function entryMarkup(x){return '<div class="diary-item"><div><strong>'+esc(x.name||t("unknownProduct"))+'</strong><small>'+(Number.isFinite(x.grams)?x.grams:"—")+' g</small></div><div class="diary-item-values"><b>'+(Number.isFinite(x.kcal)?x.kcal.toFixed(0):"—")+' kcal</b><small>'+t("protein")+' '+(Number.isFinite(x.p)?x.p.toFixed(1):"—")+' g · '+t("fat")+' '+(Number.isFinite(x.fat)?x.fat.toFixed(1):"—")+' g · '+t("carbs")+' '+(Number.isFinite(x.carb)?x.carb.toFixed(1):"—")+' g</small></div><div class="diary-item-actions"><button type="button" data-edit="'+esc(x.id)+'">'+t("edit")+'</button><button type="button" data-copy-entry="'+esc(x.id)+'">'+t("repeat")+'</button><button type="button" data-delete="'+esc(x.id)+'">'+t("delete")+'</button></div></div>'}
function weekMarkup(entries){const [y,m,d]=diaryDay.split("-").map(Number),monday=new Date(y,m-1,d);monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+weekShift*7);let keys=[];for(let i=0;i<7;i++){const z=new Date(monday);z.setDate(z.getDate()+i);keys.push(localDayKey(z))}const btns=keys.map(k=>{const rows=entries.filter(x=>dayOf(x)===k),known=rows.filter(x=>Number.isFinite(x.kcal)),state=!rows.length?"empty":!known.length?"unknown":known.length<rows.length?"partial":"logged";return '<button class="week-day '+state+(k===diaryDay?" selected":"")+'" type="button" data-week-date="'+k+'"><span>'+new Date(...k.split("-").map(Number).map((v,i)=>i===1?v-1:v)).toLocaleDateString(lang==="ru"?"ru-RU":"de-DE",{weekday:"short"})+'</span><b>'+k.slice(-2)+'</b><small>'+(!rows.length?t("weekNoEntries"):!known.length?t("unknown"):kcalTotal(rows)+" kcal")+'</small></button>'}).join("");return '<div class="week-head"><button id="weekPrev" type="button">‹</button><strong>'+keys[0]+' — '+keys[6]+'</strong><button id="weekNext" type="button">›</button></div><div class="week-grid">'+btns+'</div><small>'+t("weekDaysWithEntries")+": "+keys.filter(k=>entries.some(x=>dayOf(x)===k)).length+"/7</small>"}
function recentRows(entries){const seen=new Set(),out=[];entries.forEach(x=>{const key=x.source?.productId?"catalog:"+x.source.productId:null;if(!key||seen.has(key)||out.length>=10)return;seen.add(key);out.push({...x,_key:key})});return out}
function drawDiary(){const all=readDiary(),dayRows=all.filter(x=>dayOf(x)===diaryDay),dated=all.filter(dayOf);$("#diaryDate").value=diaryDay;if(!diaryDraft)$("#entryDay").value=diaryDay;$("#diaryStorageError").hidden=!diaryBlocked;$("#diaryTotals").innerHTML='<strong>'+t("diaryTotal")+' · '+diaryDay+'</strong><span>'+(dayRows.length?dayRows.length+" "+t("portionCount")+" · "+kcalTotal(dayRows)+" kcal · "+t("protein")+" "+macroTotal(dayRows,"p")+" g · "+t("fat")+" "+macroTotal(dayRows,"fat")+" g · "+t("carbs")+" "+macroTotal(dayRows,"carb")+" g":t("dayEmpty"))+"</span>";$("#diaryList").innerHTML=dayRows.length?["breakfast","lunch","dinner","snack","none"].map(k=>{const rows=dayRows.filter(x=>(x.meal||"none")===k);if(k==="none"&&!rows.length)return "";return '<section class="diary-meal"><div class="diary-meal-head"><h4>'+mealText(k)+'</h4><strong>'+(rows.length?kcalTotal(rows)+" kcal":"")+'</strong><button type="button" data-meal-add="'+(k==="none"?"":k)+'">'+t("addProduct")+'</button></div>'+(rows.length?'<small>'+t("protein")+" "+macroTotal(rows,"p")+" g · "+t("fat")+" "+macroTotal(rows,"fat")+" g · "+t("carbs")+" "+macroTotal(rows,"carb")+' g</small><div class="diary-day-items">'+rows.map(entryMarkup).join("")+"</div>":"")+"</section>"}).join("")+'<button type="button" data-day-add class="btn">'+t("emptyAdd")+"</button>":'<div class="diary-empty"><p>'+t("dayEmpty")+'</p><button type="button" data-day-add class="btn">'+t("emptyAdd")+"</button></div>";const undated=all.filter(x=>!dayOf(x));if(undated.length)$("#diaryList").innerHTML+='<section class="diary-meal"><h4>'+t("undated")+'</h4>'+undated.map(entryMarkup).join("")+"</section>";$("#diaryWeek").innerHTML=weekMarkup(dated);const recent=recentRows(all);$("#diaryRecent").innerHTML=recent.length?recent.map(x=>'<button class="recent-product" type="button" data-recent="'+esc(x._key)+'">'+esc(x.name)+' · '+(x.grams||"—")+' g</button>').join(""):"<small>"+t("recentEmpty")+"</small>";if(document.activeElement!==$("#diaryGoal"))$("#diaryGoal").value=diaryGoal||"";const known=dayRows.filter(x=>Number.isFinite(x.kcal));$("#diaryGoalStatus").innerHTML=diaryGoal?'<span>'+t("goalValue")+": "+diaryGoal+" kcal</span>"+(dayRows.length&&known.length===dayRows.length?'<progress max="'+diaryGoal+'" value="'+Math.min(known.reduce((a,x)=>a+x.kcal,0),diaryGoal)+'"></progress>':"<small>"+(dayRows.length?t("goalPartial"):t("goalNoEntries"))+"</small>"):t("goalUnset")}
function errMsg(s){$("#diaryStorageError").hidden=false;$("#diaryStorageError").textContent=s}
function massValue(v){const s=String(v||"").trim().replace(",",".");if(!/^\d+(?:\.\d+)?$/.test(s))return null;const n=Number(s);return n>0&&n<=5000?n:null}
function addDiary(){const g=massValue($("#drawerGrams").value),f=data.find(x=>x.id===$("#drawerFoodSelect").value)||data[0],err=$("#diaryAddError");err.textContent="";if(!g){err.textContent=t("massError");$("#drawerGrams").focus();return}diaryDraft={productId:String(f.id),grams:g};$("#entryDay").value=diaryDay;$("#entryMeal").value="";$("#diaryDraftError").textContent="";$("#diaryDraftSummary").textContent=(lang==="ru"?f.ru:f.de)+" · "+g+" g";$("#diaryDraft").hidden=false;window.FoodLabNavigation?.openDiary({focusDraft:true})}
function confirmDiaryEntry(){const draft=diaryDraft,g=draft?.grams,f=data.find(x=>String(x.id)===draft?.productId),day=$("#entryDay").value,meal=$("#entryMeal").value,err=$("#diaryDraftError");err.textContent="";if(!draft||!f)return;if(!validDiaryDate(day)){err.textContent=t("dateError");return}if(!meal){err.textContent=t("mealRequired");$("#entryMeal").focus();return}const m=g/100,x={id:diaryId(),name:lang==="ru"?f.ru:f.de,productId:String(f.id),source:sourceFor(f),grams:g,kcal:Number.isFinite(f.cal)?Math.round(f.cal*m):null,p:Number.isFinite(f.p)?+(f.p*m).toFixed(1):null,fat:Number.isFinite(f.fat)?+(f.fat*m).toFixed(1):null,carb:Number.isFinite(f.carb)?+(f.carb*m).toFixed(1):null,day,meal,date:new Date().toLocaleString(lang==="ru"?"ru-RU":"de-DE")},rows=readDiary();rows.unshift(x);if(!saveDiary(rows)){err.textContent=t("saveError");return}diaryDay=day;diaryDraft=null;$("#diaryDraft").hidden=true;drawDiary();$("#diaryList").scrollIntoView({behavior:"smooth",block:"start"})}
function cancelDiaryDraft(){$("#diaryDraft").hidden=true;diaryDraft=null}
function openDiaryProductForm(meal=""){document.dispatchEvent(new CustomEvent("foodlab:open-calculator",{detail:{meal,returnTo:"diary"}}))}
function editDiary(id,button){const x=readDiary().find(a=>a.id===id),row=button.closest(".diary-item");if(!x)return;row.innerHTML='<form data-edit="'+esc(id)+'"><label>'+t("grams")+'<input name="grams" inputmode="decimal" value="'+(x.grams||"")+'"></label><label>'+t("date")+'<input name="day" type="date" value="'+(dayOf(x)||"")+'"></label><label>'+t("meal")+'<select name="meal"><option value="">'+t("mealChoose")+'</option>'+["breakfast","lunch","dinner","snack"].map(k=>'<option value="'+k+'" '+(x.meal===k?"selected":"")+'>'+mealText(k)+'</option>').join("")+'</select></label><small class="edit-error"></small>'+(x.source?.per100?"":"<small>"+t("editNoBase")+"</small>")+'<button class="btn" type="submit">'+t("save")+'</button><button type="button" data-cancel>'+t("cancel")+"</button></form>";row.querySelector("[name=grams]").focus()}
function commitEdit(form){const rows=readDiary(),i=rows.findIndex(x=>x.id===form.dataset.edit);if(i<0)return;const x=rows[i],g=massValue(form.elements.grams.value),d=form.elements.day.value,m=form.elements.meal.value,e=form.querySelector(".edit-error");if(!g){e.textContent=t("massError");return}if(!validDiaryDate(d)){e.textContent=t("dateError");return}const patch={...x,day:d,meal:m||null};if(g!==x.grams){const calc=recalcEntry(x,g);if(!calc){e.textContent=t("editNoBase");return}Object.assign(patch,calc)}rows[i]=patch;if(!saveDiary(rows)){e.textContent=t("saveError");return}diaryDay=d;drawDiary()}
function repeatMeal(sd,sm,td,tm){const guard=[sd,sm,td,tm].join("|"),now=Date.now();if(repeatBusy||(guard===lastRepeatKey&&now-lastRepeatAt<900))return;const all=readDiary(),src=all.filter(x=>dayOf(x)===sd&&x.meal===sm);if(!src.length){$("#repeatMessage").textContent=t("repeatNoEntries");return}if(!confirm(t("repeatConfirm")+" ("+src.length+" "+t("portionCount")+")?"))return;lastRepeatKey=guard;lastRepeatAt=now;repeatBusy=true;$("#repeatConfirm").disabled=true;const copies=src.map(x=>({...x,id:diaryId(),day:td,meal:tm,date:new Date().toLocaleString()})),ok=saveDiary(copies.concat(all));repeatBusy=false;$("#repeatConfirm").disabled=false;if(!ok){$("#repeatMessage").textContent=t("saveError");return}diaryDay=td;$("#repeatMessage").textContent=t("repeatDone");drawDiary()}
function showRepeatPreview(){const a=readDiary().filter(x=>dayOf(x)===$("#repeatSourceDay").value&&x.meal===$("#repeatSourceMeal").value);$("#repeatPreview").innerHTML=a.length?a.map(x=>"<div>"+esc(x.name)+" · "+x.grams+" g</div>").join(""):"<small>"+t("repeatNoEntries")+"</small>"}
function localizeDiarySelects(){const meals=["breakfast","lunch","dinner","snack"],keys=["mealBreakfast","mealLunch","mealDinner","mealSnack"];for(const id of ["entryMeal","repeatTargetMeal"]){const el=$("#"+id),old=el.value;el.innerHTML='<option value="">'+t("mealChoose")+'</option>'+meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");el.value=old}const src=$("#repeatSourceMeal"),v=src.value;src.innerHTML=meals.map((k,i)=>'<option value="'+k+'">'+t(keys[i])+'</option>').join("");src.value=v||"breakfast"}
function initDiary(){diaryMigration();try{const x=JSON.parse(storage.getItem(DIARY_SETTINGS_KEY)||"{}");diaryGoal=Number.isFinite(x.goal)&&x.goal>0?x.goal:null}catch{diaryGoal=null}$("#diaryDate").value=diaryDay;$("#entryDay").value=diaryDay;$("#repeatSourceDay").value=diaryDay;$("#repeatTargetDay").value=diaryDay;showRepeatPreview()}
$("#drawerFoodSelect").addEventListener("change",calcDrawer);$("#drawerGrams").addEventListener("input",calcDrawer);
$("#diaryDate").addEventListener("change",()=>{if(validDiaryDate($("#diaryDate").value)){diaryDay=$("#diaryDate").value;weekShift=0;drawDiary()}});
$("#diaryPrev").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,-1);weekShift=0;drawDiary()});$("#diaryNext").addEventListener("click",()=>{diaryDay=stepDay(diaryDay,1);weekShift=0;drawDiary()});$("#diaryToday").addEventListener("click",()=>{diaryDay=localDayKey();weekShift=0;drawDiary()});
$("#entryDay").addEventListener("change",()=>{if(validDiaryDate($("#entryDay").value))diaryDay=$("#entryDay").value;drawDiary()});
$("#addDiary").addEventListener("click",addDiary);$("#confirmDiaryEntry").addEventListener("click",confirmDiaryEntry);$("#cancelDiaryEntry").addEventListener("click",cancelDiaryDraft);
$("#clearDiary").addEventListener("click",()=>{if(readDiary().length&&confirm(t("diaryConfirm"))){if(saveDiary([]))drawDiary();else errMsg(t("saveError"))}});
$("#diaryGoalSave").addEventListener("click",()=>{const v=$("#diaryGoal").value.trim(),n=v?Number(v):null;if(v&&(!Number.isFinite(n)||n<=0||n>100000)){errMsg(t("goalError"));return}try{diaryGoal=n;storage.setItem(DIARY_SETTINGS_KEY,JSON.stringify({goal:n}));drawDiary()}catch{errMsg(t("saveError"))}});
$("#diaryGoalClear").addEventListener("click",()=>{try{diaryGoal=null;storage.setItem(DIARY_SETTINGS_KEY,JSON.stringify({goal:null}));drawDiary()}catch{errMsg(t("saveError"))}});
$("#diaryWeek").addEventListener("click",e=>{if(e.target.closest("#weekPrev"))weekShift--;else if(e.target.closest("#weekNext"))weekShift++;else{const b=e.target.closest("[data-week-date]");if(b){diaryDay=b.dataset.weekDate;weekShift=0}}drawDiary()});
$("#diaryList").addEventListener("click",e=>{const a=e.target.closest("[data-edit]");if(a){editDiary(a.dataset.edit,a);return}const d=e.target.closest("[data-delete]");if(d&&confirm(t("deleteConfirm"))){const rows=readDiary().filter(x=>x.id!==d.dataset.delete);if(saveDiary(rows))drawDiary();else errMsg(t("saveError"));return}const r=e.target.closest("[data-copy-entry]");if(r){const x=readDiary().find(y=>y.id===r.dataset.copyEntry);if(x?.meal){$("#repeatSourceDay").value=dayOf(x);$("#repeatSourceMeal").value=x.meal;$("#repeatTargetDay").value=diaryDay;$("#repeatTargetMeal").value=x.meal;showRepeatPreview()}return}const m=e.target.closest("[data-meal-add]");if(m){openDiaryProductForm(m.dataset.mealAdd||"");return}if(e.target.closest("[data-day-add]")){openDiaryProductForm();return}if(e.target.closest("[data-cancel]"))drawDiary()});
$("#diaryList").addEventListener("submit",e=>{const f=e.target.closest("form[data-edit]");if(f){e.preventDefault();commitEdit(f)}});
$("#repeatSourceDay").addEventListener("change",showRepeatPreview);$("#repeatSourceMeal").addEventListener("change",showRepeatPreview);$("#repeatConfirm").addEventListener("click",()=>{const sd=$("#repeatSourceDay").value,sm=$("#repeatSourceMeal").value,td=$("#repeatTargetDay").value,tm=$("#repeatTargetMeal").value;if(validDiaryDate(sd)&&validDiaryDate(td)&&sm&&tm)repeatMeal(sd,sm,td,tm);else $("#repeatMessage").textContent=t("repeatFields")});
$("#repeatQuick").addEventListener("click",()=>repeatMeal(stepDay(diaryDay,-1),"breakfast",diaryDay,"breakfast"));
$("#diaryRecent").addEventListener("click",e=>{const b=e.target.closest("[data-recent]");if(!b)return;const x=recentRows(readDiary()).find(a=>a._key===b.dataset.recent),f=x?.source?.productId&&data.find(y=>String(y.id)===String(x.source.productId));if(!f){errMsg(t("recentReselect"));return}document.dispatchEvent(new CustomEvent("foodlab:open-calculator",{detail:{productId:f.id,grams:x.grams||150,returnTo:"diary",focusMass:true}}))});
initDiary();drawDiary();
$("#search").value=typeof savedFilters.productQuery==="string"?savedFilters.productQuery:"";document.querySelectorAll(".chip").forEach(b=>b.classList.toggle("active",b.dataset.cat===activeCat));setLang(lang);
(function(){
 const TEAS=window.FOODLAB_TEAS||[];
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
 document.addEventListener('foodlab:tea-open',()=>{initCategories();render();});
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
  }
  function toggleMore(open = moreMenu.hidden) {
    moreMenu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
  }
  function saveCatalogState(cardKey = '') {
    if (main.hidden || diaryPage.hidden === false || !window.FoodLabCatalogReturnState) return;
    const card = cardKey ? [...document.querySelectorAll('[data-product-key]')].find(item => item.dataset.productKey === cardKey) : null;
    const focusedProduct = document.activeElement.closest?.('[data-product-key]');
    const visibleProduct = [...document.querySelectorAll('[data-product-key]')].find(item => {
      const bounds = item.getBoundingClientRect();
      return bounds.bottom > 72 && bounds.top < window.innerHeight;
    });
    const state = {
      query: $('#search').value,
      category: activeCat,
      favoritesOnly,
      sortMode: null,
      scrollY: window.scrollY,
      cardKey: cardKey || card?.dataset.productKey || focusedProduct?.dataset.productKey || catalogReturnMemory?.cardKey || visibleProduct?.dataset.productKey || ''
    };
    catalogReturnMemory = state;
    try {
      window.FoodLabCatalogReturnState.save(window.sessionStorage, state);
    } catch { /* Returning to the catalog remains optional if session storage is blocked. */ }
  }
  function restoreCatalogState() {
    let state = catalogReturnMemory;
    try { state = window.FoodLabCatalogReturnState?.read(window.sessionStorage) || state; } catch { /* Use the in-memory snapshot. */ }
    if (!state) return;
    $('#search').value = state.query;
    activeCat = validProductCats.includes(state.category) ? state.category : 'all';
    favoritesOnly = state.favoritesOnly;
    saveFilters({ productQuery: state.query, productCategory: activeCat, favoritesOnly });
    document.querySelectorAll('.chip').forEach(button => button.classList.toggle('active', button.dataset.cat === activeCat));
    categoryCards();
    render();
    requestAnimationFrame(() => {
      const card = [...document.querySelectorAll('[data-product-key]')].find(item => item.dataset.productKey === state.cardKey);
      window.scrollTo({ top: state.scrollY, behavior: 'instant' });
      if (card) requestAnimationFrame(() => card.querySelector('[data-calculate-product]')?.focus({ preventScroll: true }));
      try { window.FoodLabCatalogReturnState.clear(window.sessionStorage); } catch { /* Ignore blocked session storage. */ }
      catalogReturnMemory = null;
    });
  }
  function showCatalog(restore = true) {
    setDrawer(false);
    if (teaPage) teaPage.hidden = true;
    diaryPage.hidden = true;
    main.hidden = false;
    footer.hidden = false;
    toggleMore(false);
    if (restore) restoreCatalogState();
  }
  function showDiary(options = {}) {
    if (diaryPage.hidden && !main.hidden) saveCatalogState();
    setDrawer(false);
    if (teaPage) teaPage.hidden = true;
    main.hidden = true;
    footer.hidden = true;
    diaryPage.hidden = false;
    toggleMore(false);
    drawDiary();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (options.notebook) requestAnimationFrame(() => $('diaryNotebook').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    else if (options.focusDraft && diaryDraft) requestAnimationFrame(() => $('entryDay').focus());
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
    if (options.productId) {
      $('#drawerFoodSelect').value = String(options.productId);
      $('#drawerHint').textContent = t('portionHint');
    } else $('#drawerHint').textContent = t('panelHint');
    if (options.grams) $('#drawerGrams').value = options.grams;
    if (options.returnTo === 'diary') { $('#entryDay').value = diaryDay; $('#entryMeal').value = options.meal || ''; }
    else if (options.meal) $('#entryMeal').value = options.meal;
    calcDrawer();
    setDrawer(true);
    drawDiary();
    requestAnimationFrame(() => (options.focusMass ? $('#drawerGrams') : $('#drawerClose')).focus());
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
    document.dispatchEvent(new CustomEvent('foodlab:tea-open'));
  }
  function closeTea() {
    if (!teaPage) return;
    teaPage.hidden = true;
    if (teaReturn === 'diary') showDiary(); else showCatalog();
  }
  window.FoodLabNavigation = { openCalculator, openDiary, showCatalog };
  document.addEventListener('foodlab:open-calculator', event => openCalculator(event.detail || {}));
  document.addEventListener('foodlab:open-diary', event => openDiary(event.detail || {}));
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (moreMenu && !target.closest('#mobileMoreMenu') && !target.closest('#mobileMoreBtn')) toggleMore(false);
    if (target.closest('#mobileMoreBtn')) { event.preventDefault(); toggleMore(); return; }
    if (target.closest('#mobileAccountBtn')) { event.preventDefault(); toggleMore(false); $('#accountBtn').click(); return; }
    if (target.closest('#navFavorites')) { event.preventDefault(); showCatalog(); $('#favoritesToggle')?.click(); $('#catalog').scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', '#catalog'); return; }
    if (target.closest('.brand[href="#home"]')) { event.preventDefault(); catalogReturnMemory = null; try { window.FoodLabCatalogReturnState?.clear(window.sessionStorage); } catch {} showCatalog(false); history.replaceState(null, '', '#home'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (target.closest('[data-open-notebook]')) { event.preventDefault(); openDiary({ notebook: true }); return; }
    if (target.closest('[data-open-diary]')) { event.preventDefault(); openDiary(); return; }
    if (target.closest('[data-open-nutrition]')) { event.preventDefault(); openCalculator(); return; }
    if (target.closest('#drawerClose') || target === nutritionBackdrop) { event.preventDefault(); closeDrawer(); return; }
    const portion = target.closest('[data-calculate-product]');
    if (portion) { event.preventDefault(); event.stopPropagation(); const key = portion.dataset.calculateProduct, food = findProductByKey(key); if (food) openCalculator({ productId: food.id, cardKey: key, focusMass: true }); return; }
    if (target.closest('#catalogNav') || target.closest('#mobileCatalogNav')) { event.preventDefault(); showCatalog(); history.replaceState(null,"","#catalog"); return; }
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
  function renderSyncStatus(message = window.FoodLabAccountStatus?.message || '') {
    const status = $('diarySyncStatus');
    if (!status) return;
    status.textContent = !message ? t('syncLocal') :
      /синхронизац|synchronisier/i.test(message) ? t('syncWorking') :
      /синхронизир|synchronisiert|объединены|zusammengeführt/i.test(message) ? t('syncComplete') :
      /не подтвержд|fehlgeschlagen|ошиб|nicht geladen|fehler|error|failed/i.test(message) ? t('syncError') :
      /аккаунт подключ|konto verbunden/i.test(message) ? t('syncAccountConnected') : message;
  }
  window.addEventListener('foodlab:account-status', event => renderSyncStatus(event.detail?.message || ''));
  document.addEventListener('foodlab:account-language', () => renderSyncStatus());
  renderSyncStatus();
  window.addEventListener('foodlab:account-data-loaded', () => { $('diarySyncStatus').textContent = t('syncComplete'); });
})();
