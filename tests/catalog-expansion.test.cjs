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
    assert.equal(entry.source.provenance,'derived-csv');
    assert.equal(entry.source.retrievedAt,r.source.retrieved_on);
    assert.equal(Object.values(nutrients).filter(x=>x.source.fdcId===entry.source.fdcId).length,1);
    assert.equal(entry.groups.vitamins?.vitaminK1,undefined);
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
