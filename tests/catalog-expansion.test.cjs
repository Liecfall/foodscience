const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const batch = require('../data/catalog-expansion.json');
const context = {window:{}};
for (const file of ['food-data.js','food-nutrients.js','melora-images.js']) vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const {MELORALAB_FOODS:foods,MELORA_NUTRIENTS:nutrients,MeloraImages:images}=context.window;
const byId = new Map(foods.map(row=>[row[0],row]));
test('48 reviewed additions retain source description, macros, distinct IDs and explicit source provenance',()=>{
  assert.equal(batch.products.length,48);
  assert.equal(foods.length,352);
  assert.equal(byId.size,352);
  assert.equal(Object.keys(nutrients).length,151);
  for (const r of batch.products) {
    const row=byId.get(r.id),entry=nutrients[r.id],v=r.values;
    assert.ok(row,r.id);
    assert.deepEqual(Array.from(row.slice(7,11)),[v.protein_g,v.fat_g,v.carbs_g,v.energy_kcal]);
    assert.equal(row[3],r.ru);assert.equal(row[4],r.de);
    assert.equal(entry.source.fdcId,Number(r.source.fdc_id));
    assert.equal(entry.source.description,r.source.usda_description);
    assert.equal(entry.source.provenance,'derived-csv-verified');
    assert.equal(entry.source.verifiedAt,batch.source.verifiedAt);
    assert.equal(entry.source.verifiedArchiveSha256,batch.source.archiveSha256);
    assert.equal(entry.source.verifiedArchive,batch.source.officialArchive);
    assert.equal(entry.source.originalMirror,batch.source.mirror);
    assert.equal(entry.source.citation,r.source.fdc_url);
    assert.equal(entry.basis.amount,100);
    assert.equal(entry.basis.unit,'g');
    assert.equal(entry.source.retrievedAt,r.source.retrieved_on);
    assert.equal(Object.values(nutrients).filter(x=>x.source.fdcId===entry.source.fdcId).length,1);
    assert.equal(entry.groups.vitamins?.vitaminK1?.value,v.vitamin_k_ug);
    if (Object.hasOwn(v,'vitamin_k_ug')) assert.equal(entry.groups.vitamins.vitaminK1.unit,'µg');
    assert.equal(entry.groups.vitamins?.vitaminKTotal,undefined);
    for(const [field,key] of [['vitamin_c_mg','vitaminC'],['vitamin_a_rae_ug','vitaminA'],['folate_dfe_ug','folateDFE']]){
      assert.equal(entry.groups.vitamins?.[key]?.value,v[field],r.id+' '+key);
    }
    const svg=fs.readFileSync(path.join(root,images.product(r.id)),'utf8');
    assert.match(svg,/^<svg .*<title>/);
    assert.doesNotMatch(svg,/<script|<image|href=/i);
  }
});
test('existing seafood entries use fish category without changing their IDs',()=>{
  for (const id of ['173717','175116','175119','175176','167638','171964','174202','174209','174183','175167','171956','173687','175180']){
    assert.equal(byId.get('usda-'+id)[1],'fish');
  }
});


test('expanded catalog uses verified nutrient units and does not invent missing values',()=>{
  const mapping = {
    vitamins:{vitamin_a_rae_ug:'vitaminA',vitamin_c_mg:'vitaminC',vitamin_d_ug:'vitaminD',vitamin_e_mg:'vitaminE',vitamin_k_ug:'vitaminK1',vitamin_b6_mg:'vitaminB6',vitamin_b12_ug:'vitaminB12',folate_dfe_ug:'folateDFE',thiamin_mg:'thiamin',riboflavin_mg:'riboflavin',niacin_mg:'niacin'},
    minerals:{sodium_mg:'sodium',potassium_mg:'potassium',calcium_mg:'calcium',iron_mg:'iron',magnesium_mg:'magnesium',phosphorus_mg:'phosphorus',zinc_mg:'zinc'},
    fattyAcids:{saturated_fat_g:'saturatedFat',monounsaturated_fat_g:'monounsaturatedFat',polyunsaturated_fat_g:'polyunsaturatedFat',cholesterol_mg:'cholesterol'},
    other:{fiber_g:'fiber',sugars_g:'sugars',water_g:'water'}
  };
  let known=0;
  for(const p of batch.products) {
    const row=byId.get(p.id), n=nutrients[p.id];
    known+=Object.keys(p.values).length;
    assert.equal(row[1],p.category,p.id);
    for (const [group,fields] of Object.entries(mapping)) for(const [field,key] of Object.entries(fields)) {
      const val=n.groups[group]?.[key];
      if(!Object.hasOwn(p.values,field)) assert.equal(val,undefined,p.id+' '+field);
      else {
        assert.equal(val.value,p.values[field],p.id+' '+field);
        assert.equal(val.unit,field.endsWith('_ug')?'µg':field.endsWith('_mg')?'mg':'g',p.id+' '+field);
      }
    }
    for (const [i,k] of [[3,'ru'],[4,'de']]) assert.equal(foods.filter(other=>other[i].trim().toLowerCase()===p[k].trim().toLowerCase()).length,1,p.id+' '+k);
  }
  assert.equal(known,batch.source.matchedValues);
  assert.equal(48*31-known,batch.source.missingValues);
  assert.equal(batch.products.filter(p=>Object.hasOwn(p.values,'vitamin_k_ug')).length,40);
});
test('expanded catalog descriptors and categories preserve original food definitions',()=>{
  assert.match(byId.get('usda-171975')[3],/смешанные виды/);
  assert.doesNotMatch(byId.get('usda-171975')[4],/Venusmuscheln/);
  assert.match(byId.get('usda-168910')[3],/пшеничные/);
  assert.match(byId.get('usda-172376')[3],/без кожи и костей/);
  assert.match(byId.get('usda-170545')[3],/Томатный сок без добавленной соли, консервированный/);
  for(const id of ['usda-173469','usda-172241','usda-174277']) assert.equal(byId.get(id)[1],'oils');
});
test('new allergen flags describe Annex II groups, not unknown traces',()=>{
  const expected={
    nuts:['168588','170163','170581','170569','170182'],soy:['174272','174277'],
    sesame:['170189'],milk:['171257','170874','172175'],wheat:['168893','168910','174277'],
    molluscs:['171975','167742','175171']
  };
  for(const p of batch.products) {
    const id=p.source.fdc_id;
    const groups=Object.entries(expected).filter(([,ids])=>ids.includes(id)).map(([k])=>k).sort();
    assert.deepEqual([...p.allergens].sort(),groups,p.id);
    assert.match(byId.get(p.id)[11],/Проверяй маркировку/);
    assert.match(byId.get(p.id)[12],/Kennzeichnung des konkreten Produkts prüfen/);
  }
});
