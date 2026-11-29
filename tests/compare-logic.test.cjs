const test = require("node:test");
const assert = require("node:assert/strict");
const {toggle, restore, buildRows} = require("../compare-logic.js");

test("selection toggles, caps at three and restores only unique catalog IDs", () => {
  const ids = ["a","b","c"];
  assert.deepEqual(toggle(ids,"d"), {ids,limited:true});
  assert.deepEqual(toggle(ids,"b").ids, ["a","c"]);
  assert.deepEqual(toggle([],"a").ids, ["a"]);
  assert.deepEqual(restore(JSON.stringify({version:1,ids:["b","b","x","a"]}),new Set(ids)),["b","a"]);
  assert.deepEqual(restore("bad",new Set(ids)),[]);
});
test("unknown metrics stay empty, ties and single known values have no marker", () => {
  const rows=buildRows([{cal:0,p:null,fat:2,carb:1},{cal:15,p:4,fat:2,carb:3}]);
  assert.deepEqual(rows.map(row=>row.field),["cal","p","fat","carb"]);
  assert.deepEqual(rows[0].largest,[false,true]);
  assert.deepEqual(rows[1].values,[null,4]);
  assert.deepEqual(rows[1].largest,[false,false]);
  assert.deepEqual(rows[2].largest,[false,false]);
  assert.deepEqual(buildRows([{cal:100,p:10},{cal:200,p:10}]).at(-1).values,[10,5]);
});
