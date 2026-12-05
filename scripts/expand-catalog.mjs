/* Reapply this reviewed SR Legacy subset after regenerating the official imports. */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Strip Windows CRLF before locating the generated block markers.
// Always write canonical LF so repeated regeneration (and mixed line endings) is stable.
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const write = (f,s) => fs.writeFileSync(path.join(root,f),s);
const batch = JSON.parse(read('data/catalog-expansion.json'));
const allergenNames = {nuts:['орехи','Schalenfrüchte'],soy:['соя','Soja'],sesame:['кунжут','Sesam'],milk:['молоко','Milch'],wheat:['пшеница (глютен)','Weizen (Gluten)'],molluscs:['моллюски','Weichtiere']};
const groups = {
  vitamins:{vitamin_a_rae_ug:'vitaminA',vitamin_c_mg:'vitaminC',vitamin_d_ug:'vitaminD',vitamin_e_mg:'vitaminE',vitamin_k_ug:'vitaminK1',vitamin_b6_mg:'vitaminB6',vitamin_b12_ug:'vitaminB12',folate_dfe_ug:'folateDFE',thiamin_mg:'thiamin',riboflavin_mg:'riboflavin',niacin_mg:'niacin'},
  minerals:{sodium_mg:'sodium',potassium_mg:'potassium',calcium_mg:'calcium',iron_mg:'iron',magnesium_mg:'magnesium',phosphorus_mg:'phosphorus',zinc_mg:'zinc'},
  fattyAcids:{saturated_fat_g:'saturatedFat',monounsaturated_fat_g:'monounsaturatedFat',polyunsaturated_fat_g:'polyunsaturatedFat',cholesterol_mg:'cholesterol'},
  other:{fiber_g:'fiber',sugars_g:'sugars',water_g:'water'}
};
const context = {window:{}};
vm.runInNewContext(read('food-nutrients.js'),context);
const entries = context.window.MELORA_NUTRIENTS;
const foodRows = batch.products.map(r => {
  const v=r.values, s=r.source;
  if (!['protein_g','fat_g','carbs_g','energy_kcal'].every(k => Number.isFinite(v[k]) && v[k]>=0)) throw new Error('Missing macros '+r.id);
  const a = r.allergens.map(k => allergenNames[k]);
  const warnRu = 'Проверяй маркировку конкретного продукта; возможны индивидуальные реакции и перекрёстный контакт.';
  const warnDe = 'Kennzeichnung des konkreten Produkts prüfen; individuelle Reaktionen und Kreuzkontakt sind möglich.';
  const nutrientGroups = {};
  for (const [group,fields] of Object.entries(groups)) {
    const mapped = {};
    for (const [field,key] of Object.entries(fields)) {
      if (!Object.hasOwn(v,field)) continue;
      const unit=field.endsWith('_ug')?'µg':field.endsWith('_mg')?'mg':'g';
      mapped[key]={value:v[field],unit,...(v[field]===0?{origin:'USDA SR Legacy (verified official CSV)'}:{})};
    }
    if (Object.keys(mapped).length) nutrientGroups[group]=mapped;
  }
  entries[r.id] = {source:{provider:'USDA FoodData Central',fdcId:Number(s.fdc_id),description:s.usda_description,dataType:'SR Legacy',database:'SR Legacy',version:'2018-04',license:'Public domain (CC0 1.0)',retrievedAt:s.retrieved_on,provenance:'derived-csv-verified',verifiedAt:batch.source.verifiedAt,verifiedArchive:batch.source.officialArchive,verifiedArchiveSha256:batch.source.archiveSha256,originalMirror:batch.source.mirror,citation:s.fdc_url},basis:{amount:100,unit:'g'},groups:nutrientGroups};
  return [r.id,r.category,r.emoji,r.ru,r.de,
    'Справочные значения на 100 г: '+r.ru+'. USDA SR Legacy, FDC '+s.fdc_id+' (сверено с официальным архивом USDA).',
    'Referenzwerte je 100 g: '+r.de+'. USDA SR Legacy, FDC '+s.fdc_id+' (mit offiziellem USDA-Archiv abgeglichen).',
    v.protein_g,v.fat_g,v.carbs_g,v.energy_kcal,
    (a.length?'Содержит: '+a.map(x=>x[0]).join(', ')+'. ':'')+warnRu,
    (a.length?'Enthält: '+a.map(x=>x[1]).join(', ')+'. ':'')+warnDe,
    'Соблюдай условия хранения и срок годности, указанные производителем.',
    'Lagerbedingungen und Haltbarkeit gemäß Herstellerangaben beachten.',
    'Состав и пищевая ценность зависят от обработки. Учитывай состояние продукта, указанное в названии.',
    'Zusammensetzung und Nährwerte hängen von der Verarbeitung ab. Den angegebenen Produktzustand beachten.'];
});
// Match the complete block at line boundaries without consuming the newline
// before the next marker; this also removes adjacent duplicate blocks.
const removeReviewedBlocks = src => src.replace(/^ *\/\/ BEGIN REVIEWED EXPANSION\n[\s\S]*?^ *\/\/ END REVIEWED EXPANSION\n/gm,'');
let food=removeReviewedBlocks(read('food-data.js'));
const fishIds=['173717','175116','175119','175176','167638','171964','174202','174209','174183','175167','171956','173687','175180'];
for(const id of fishIds) food=food.replace('"usda-'+id+'","meat"','"usda-'+id+'","fish"');
food=food.replace('window.MELORALAB_FOODS=foods;', '// BEGIN REVIEWED EXPANSION\nfoods.push(...[\n'+foodRows.map(row=>JSON.stringify(row)).join(',\n')+'\n]);\n// END REVIEWED EXPANSION\nwindow.MELORALAB_FOODS=foods;');
write('food-data.js',food);
let images=removeReviewedBlocks(read('melora-images.js'));
images=images.replace('    "zucchini": "zucchini.svg"', '    // BEGIN REVIEWED EXPANSION\n'+foodRows.map(([id])=>'    '+JSON.stringify(id)+': '+JSON.stringify(id+'.svg')+',').join('\n')+'\n    // END REVIEWED EXPANSION\n    "zucchini": "zucchini.svg"');
write('melora-images.js',images);
const header=read('food-nutrients.js').split('window.MELORA_NUTRIENTS =')[0];
// Compact per-product records (rather than 30,000 lines of whitespace).
write('food-nutrients.js',header+'window.MELORA_NUTRIENTS = {\n'+Object.entries(entries).map(([id,value])=>'  '+JSON.stringify(id)+': '+JSON.stringify(value)).join(',\n')+'\n};\n');
console.log('Reviewed expansion:',foodRows.length,'Total enriched:',Object.keys(entries).length);
