# MELORA — C2 pre-release data audit (48 additions)

**Status (2026-12-02): PASS — independent primary-source verification.** This report covers only the 48 catalog additions on the pre-release tree; it does not certify the other 304 catalog foods, commercial labels, clinical suitability, or production readiness of the whole application.

## Evidence and reproducibility

- Official USDA FoodData Central [download datasets](https://fdc.nal.usda.gov/download-datasets/) and [SR Legacy documentation](https://fdc.nal.usda.gov/data-documentation/): final SR Legacy release April 2018.
- Direct download succeeded for the [official SR Legacy CSV archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), 6,074,592 bytes. ZIP CRC validation succeeded. SHA-256: `b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0`.
- Original ingestion was from the [pinned derived CSV](https://github.com/DavidArthur2/food-nutrition-dataset/blob/8122e0ee99db68086b2d741e8b6ef43a98c9c4b2/foods.csv), blob SHA `53da612a4da20ee0b156f79d412e78fd4f648923`. Its lineage is retained. The official download now independently confirms all selected values; original retrieval dates are retained separately from the verification date.
- Official ZIP tables `food.csv`, `sr_legacy_food.csv`, `food_nutrient.csv`, `nutrient.csv`, `food_category.csv` were compared by FDC food ID and nutrient ID, not fuzzy names or rounded text. `scripts/verify-catalog-expansion.py` verifies pinned archive hash/CRC, exact description, data type, presence, original units, exact decimal nutrient amounts and absence. Reproduction requires Python 3 standard library only:

```sh
curl -fL 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip' -o /tmp/fdc-sr-legacy.zip
python scripts/verify-catalog-expansion.py /tmp/fdc-sr-legacy.zip
node scripts/expand-catalog.mjs
node scripts/export-products.mjs
node --test tests/catalog-expansion.test.cjs tests/food-nutrients.test.cjs
```

The archive is intentionally not committed. If USDA updates the ZIP packing/hash, the verification script fails closed; repeat source review rather than silently updating the pin. Direct FDC API / per-record page access via the web retrieval service was unavailable; the complete primary CSV supplies the evidence instead, so no outstanding source value check for this scoped batch remains.

## Results

| Check | Result |
|---|---|
| New IDs / exact official English descriptions / SR Legacy data type | 48/48 match |
| Retained nutrient fields | 1,423/1,423 exact decimals and official units |
| Missing selected measurements | 65/65 agree with official absence; not imputed as zero |
| Expected 31 nutrient slots per food | 1,488 total = 1,423 present + 65 absent |
| FDC nutrient row duplicates | 0 in selected fields |
| Total catalog IDs | 352 unique; no ID changes |
| Exact RU or DE name collisions for new records | 0 |
| Enriched records | 151 total, unchanged |

Source values are per 100 g, not per serving. Protein/fat/carbs use FDC 1003/1004/1005; energy uses FDC 1008 in kcal (not kJ or recalculated 4/4/9). Vitamin A RAE 1106 and DFE 1190 keep original units µg. The complete mapping of 31 fields and units is in the verification script. All 40 present `vitamin_k_ug` fields independently equal official 1185 (phylloquinone / K1). Exposed as `vitaminK1` only after that check; never total K. Eight absent K1 fields remain absent. No nutrient source number had to be changed.

### Localization and app taxonomy adjustments

Eleven bilingual labels were corrected for omitted preparation/species/food form: leek edible section; almond/cashew butter with no added salt; unblanched dried Brazil nuts; drained/rinsed canned chickpeas; wheat-specific wholegrain pasta; meat-only roasted chicken drumstick; mixed-species clams rather than falsely specific Venus clams; wild eastern oyster; ripe canned olives; canned tomato juice (preserving prior search phrase). The broad `fruit` app category means Fruit & Vegetables, and `legumes` combines legumes, nuts and seeds. Fresh herbs/mushrooms are consistent with that catalog grouping. The app category `fish` explicitly includes seafood but allergens use molluscs rather than fish for the three mollusc entries. Vinegars and soy sauce moved from `other` into the existing oils/sauces/seasonings category (`oils`). The official USDA broader categories are provided for each record below; app taxonomy need not literally duplicate USDA categories. Coconut milk is a cooking ingredient rather than a beverage here; tomato juice remains a drink.

### Allergen scope and uncertainty

Reviewed known constituent groups using [Regulation (EU) 1169/2011 Annex II](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011R1169). Existing flags correctly distinguish listed tree nuts (almond, cashew, hazelnut, Brazil nut, pecan), soy, sesame, milk, wheat and molluscs. Pine nuts and coconut are not among the specifically enumerated Annex II tree nuts, so no automatic Annex II `nuts` flag was added. This **does not** imply they cannot cause allergies. No fish/crustacean flag was inferred merely from the seafood category. Sulphites above the Annex II threshold depend on actual concentration, not on the generic food name, and the retained nutrition dataset does not identify that concentration (especially relevant to vinegar and processed foods). Cross-contact and individual reactions cannot be established from composition data. All generated rows retain the RU/DE warning to inspect the specific product label; no declaration of allergen-free status. The table’s `—` means **no specific Annex II ingredient group identified from this generic food descriptor**, not absence or safety.

## Per-record evidence

All rows below passed the exact USDA food descriptor, datatype, numeric amounts, units, and absence checks. Links are the original FDC record IDs; the archive is the actual primary data used for this audit. `Present/unknown` is the count of selected 31 fields (not the whole USDA nutrient profile). Known allergen groups are conceptual ingredient flags, not a validated commercial legal label.

| FDC ID | RU | DE | USDA category → MELORA | Present / unknown | Annex II group | Status |
|---|---|---|---|---:|---|---|
| [168386](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168386/nutrients) | Артишок варёный без соли | Artischocke, gekocht, ohne Salz | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [169385](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169385/nutrients) | Фенхель, луковица сырая | Fenchelknolle, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [169231](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169231/nutrients) | Имбирь, корень сырой | Ingwerwurzel, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [169246](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169246/nutrients) | Лук-порей сырой (луковица и нижняя часть листьев) | Lauch, roh (Zwiebel und unterer Blattteil) | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS; label corrected |
| [172232](https://fdc.nal.usda.gov/fdc-app.html#/food-details/172232/nutrients) | Базилик свежий | Basilikum, frisch | Spices and Herbs → `fruit` | 31 / 0 | — | PASS |
| [169997](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169997/nutrients) | Кинза свежая | Korianderblätter, frisch | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [170416](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170416/nutrients) | Петрушка свежая | Petersilie, frisch | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [170417](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170417/nutrients) | Пастернак сырой | Pastinake, roh | Vegetables and Vegetable Products → `fruit` | 30 / 1 | — | PASS |
| [169991](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169991/nutrients) | Мангольд сырой | Mangold, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [170390](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170390/nutrients) | Пак-чой сырой | Pak Choi, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [169979](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169979/nutrients) | Пекинская капуста сырая | Chinakohl, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [169255](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169255/nutrients) | Шампиньоны портобелло сырые | Portobello-Pilze, roh | Vegetables and Vegetable Products → `fruit` | 30 / 1 | — | PASS |
| [168437](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168437/nutrients) | Шиитаке приготовленные без соли | Shiitake, gegart, ohne Salz | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [168448](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168448/nutrients) | Тыква обыкновенная сырая | Kürbis, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [170010](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170010/nutrients) | Горох сахарный в стручках сырой | Zuckerschoten, roh | Vegetables and Vegetable Products → `fruit` | 31 / 0 | — | PASS |
| [168195](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168195/nutrients) | Клементин свежий | Clementine, frisch | Fruits and Fruit Juices → `fruit` | 23 / 8 | — | PASS |
| [169105](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169105/nutrients) | Мандарин свежий | Mandarine, frisch | Fruits and Fruit Juices → `fruit` | 31 / 0 | — | PASS |
| [173573](https://fdc.nal.usda.gov/fdc-app.html#/food-details/173573/nutrients) | Масло авокадо | Avocadoöl | Fats and Oils → `oils` | 24 / 7 | — | PASS |
| [173469](https://fdc.nal.usda.gov/fdc-app.html#/food-details/173469/nutrients) | Уксус яблочный | Apfelessig | Spices and Herbs → `oils` | 31 / 0 | — | PASS; category corrected |
| [172241](https://fdc.nal.usda.gov/fdc-app.html#/food-details/172241/nutrients) | Уксус бальзамический | Balsamicoessig | Spices and Herbs → `oils` | 16 / 15 | — | PASS; category corrected |
| [168588](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168588/nutrients) | Миндальная паста без добавления соли | Mandelmus, ohne Salzzusatz | Nut and Seed Products → `legumes` | 30 / 1 | nuts | PASS; label corrected |
| [170163](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170163/nutrients) | Паста из кешью без добавления соли | Cashewmus, ohne Salzzusatz | Nut and Seed Products → `legumes` | 27 / 4 | nuts | PASS; label corrected |
| [170581](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170581/nutrients) | Фундук | Haselnüsse | Nut and Seed Products → `legumes` | 31 / 0 | nuts | PASS |
| [170569](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170569/nutrients) | Бразильские орехи сушёные, небланшированные | Paranüsse, getrocknet, unblanchiert | Nut and Seed Products → `legumes` | 31 / 0 | nuts | PASS; label corrected |
| [170182](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170182/nutrients) | Орехи пекан | Pekannüsse | Nut and Seed Products → `legumes` | 31 / 0 | nuts | PASS |
| [170591](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170591/nutrients) | Кедровые орехи сушёные | Pinienkerne, getrocknet | Nut and Seed Products → `legumes` | 31 / 0 | — | PASS |
| [170148](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170148/nutrients) | Семена конопли очищенные | Hanfsamen, geschält | Nut and Seed Products → `legumes` | 26 / 5 | — | PASS |
| [173757](https://fdc.nal.usda.gov/fdc-app.html#/food-details/173757/nutrients) | Нут варёный без соли | Kichererbsen, gekocht, ohne Salz | Legumes and Legume Products → `legumes` | 31 / 0 | — | PASS |
| [173801](https://fdc.nal.usda.gov/fdc-app.html#/food-details/173801/nutrients) | Нут консервированный, без жидкости, промытый | Kichererbsen aus der Dose, abgetropft und abgespült | Legumes and Legume Products → `legumes` | 31 / 0 | — | PASS; label corrected |
| [174284](https://fdc.nal.usda.gov/fdc-app.html#/food-details/174284/nutrients) | Чечевица красная сухая | Rote Linsen, trocken | Legumes and Legume Products → `legumes` | 26 / 5 | — | PASS |
| [174272](https://fdc.nal.usda.gov/fdc-app.html#/food-details/174272/nutrients) | Темпе | Tempeh | Legumes and Legume Products → `legumes` | 25 / 6 | soy | PASS |
| [170189](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170189/nutrients) | Тахини из обжаренного кунжута | Tahin aus geröstetem Sesam | Nut and Seed Products → `legumes` | 31 / 0 | sesame | PASS |
| [171257](https://fdc.nal.usda.gov/fdc-app.html#/food-details/171257/nutrients) | Сметана | Saure Sahne | Dairy and Egg Products → `dairy` | 31 / 0 | milk | PASS |
| [170874](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170874/nutrients) | Пахта кисломолочная нежирная | Buttermilch, kultiviert, fettarm | Dairy and Egg Products → `dairy` | 31 / 0 | milk | PASS |
| [172175](https://fdc.nal.usda.gov/fdc-app.html#/food-details/172175/nutrients) | Сыр с голубой плесенью | Blauschimmelkäse | Dairy and Egg Products → `dairy` | 31 / 0 | milk | PASS |
| [168893](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168893/nutrients) | Мука пшеничная цельнозерновая | Weizenvollkornmehl | Cereal Grains and Pasta → `grain` | 31 / 0 | wheat | PASS |
| [168910](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168910/nutrients) | Макароны цельнозерновые пшеничные варёные | Weizenvollkornnudeln, gekocht | Cereal Grains and Pasta → `grain` | 31 / 0 | wheat | PASS; label corrected |
| [168914](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168914/nutrients) | Рисовая лапша варёная | Reisnudeln, gekocht | Cereal Grains and Pasta → `grain` | 31 / 0 | — | PASS |
| [168626](https://fdc.nal.usda.gov/fdc-app.html#/food-details/168626/nutrients) | Печень говяжья тушёная | Rinderleber, geschmort | Beef Products → `meat` | 31 / 0 | — | PASS |
| [171061](https://fdc.nal.usda.gov/fdc-app.html#/food-details/171061/nutrients) | Печень куриная варёная | Hühnerleber, gekocht | Poultry Products → `meat` | 31 / 0 | — | PASS |
| [172376](https://fdc.nal.usda.gov/fdc-app.html#/food-details/172376/nutrients) | Мясо куриной голени запечённое (без кожи и костей) | Hähnchenunterkeule, gebraten, nur Fleisch | Poultry Products → `meat` | 31 / 0 | — | PASS; label corrected |
| [171975](https://fdc.nal.usda.gov/fdc-app.html#/food-details/171975/nutrients) | Двустворчатые моллюски (клемы), варёные, смешанные виды | Clams (Muscheln, gemischte Arten), feucht gegart | Finfish and Shellfish Products → `fish` | 25 / 6 | molluscs | PASS; label corrected |
| [167742](https://fdc.nal.usda.gov/fdc-app.html#/food-details/167742/nutrients) | Морские гребешки на пару | Jakobsmuscheln, gedämpft | Finfish and Shellfish Products → `fish` | 31 / 0 | molluscs | PASS |
| [175171](https://fdc.nal.usda.gov/fdc-app.html#/food-details/175171/nutrients) | Устрицы восточные дикие, приготовленные сухим жаром | Amerikanische Austern, wild, trocken gegart | Finfish and Shellfish Products → `fish` | 31 / 0 | molluscs | PASS; label corrected |
| [169094](https://fdc.nal.usda.gov/fdc-app.html#/food-details/169094/nutrients) | Оливки зрелые консервированные | Reife Oliven aus der Dose | Fruits and Fruit Juices → `fruit` | 31 / 0 | — | PASS; label corrected |
| [170173](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170173/nutrients) | Кокосовое молоко консервированное | Kokosmilch aus der Dose | Nut and Seed Products → `other` | 25 / 6 | — | PASS |
| [174277](https://fdc.nal.usda.gov/fdc-app.html#/food-details/174277/nutrients) | Соевый соус из сои и пшеницы | Sojasauce aus Soja und Weizen | Legumes and Legume Products → `oils` | 31 / 0 | soy, wheat | PASS; category corrected |
| [170545](https://fdc.nal.usda.gov/fdc-app.html#/food-details/170545/nutrients) | Томатный сок без добавленной соли, консервированный | Tomatensaft, ohne Salzzusatz, aus der Dose | Vegetables and Vegetable Products → `drinks` | 31 / 0 | — | PASS; label corrected |

## Regression and boundaries

- Verification script: PASS (48 foods, 1,423 exact present values, 65 matching absences). Targeted unit suite: 13/13 passed. Full `npm test`: 249/249 passed; no failures or skips. `git diff --check`: clean. Browser verification of the updated source display is coordinated with the UX audit worktree.
- Old 304 records and their IDs are unchanged by this audit. The original source's 13 earlier seafood-category corrections were not repeated or altered. No production service, database, DNS, authentication, deployment or GitHub push was touched.
- Unverified scope: other nutrients not selected here; all older products; branded-product formulations, label exemptions, sulphite concentrations, actual traces and cross-contact; clinical or legal advice. The source is reference data, not a laboratory measurement of a specific product.
