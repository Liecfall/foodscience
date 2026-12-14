"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,".."), origin="http://melora.test";
async function browse(lang,width,fn){
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:"chrome"});
 try{
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(l=>localStorage.setItem("foodlab-lang",l),lang);
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname==="/supabase-config.js")return route.fulfill({contentType:"text/javascript",body:""});
   const file=path.resolve(root,url.pathname==="/"? "index.html":"."+url.pathname);
   if(!file.startsWith(root+path.sep)||!await fs.stat(file).then(x=>x.isFile(),()=>false))return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  await page.goto(origin+"/",{waitUntil:"domcontentloaded"});
  await fn(page);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
for(const lang of ["ru","de"]){
 test("compact overview and science controls: "+lang,async()=>{
  await browse(lang,320,async page=>{
   const cards=page.locator(".overview-card");
   await cards.first().waitFor();
   const links=await page.locator(".overview-intro a").evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
   assert.equal(links.length,2);
   assert.ok(links.every(link=>link.height>=44&&link.width>=44&&link.right<=320));
   assert.ok(links[0].right<=links[1].left||links[0].bottom<=links[1].top);
   const boxes=await cards.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width}}));
   assert.ok(boxes.length>=4);
   assert.ok(boxes.every(b=>b.x===boxes[0].x&&b.w===boxes[0].w));
   assert.ok(boxes.every((b,i)=>i===0||b.y>boxes[i-1].y));
   const video=await page.locator("#productVideoOpen").boundingBox(), title=await page.locator(".product-video-action-row .overview-heading").boundingBox();
   assert.ok(video.height>=44&&video.x>=title.x+title.width-1&&video.x+video.width<=320);
   await page.goto(origin+"/#product/chicken");
   await page.locator(".product-tab").first().waitFor();
   assert.ok(await page.locator(".product-tab").evaluateAll(els=>els.every(el=>el.getBoundingClientRect().height>=44)));
   await page.goto(origin+"/#science/allergens");
   const search=page.locator("#allergenSearch");await search.waitFor();
   assert.ok(await search.evaluate(el=>el.getBoundingClientRect().height>=44&&el.getBoundingClientRect().width>=280));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  });
 });
}
test("weekly chart reports actual energy scale without changing the table",async()=>{
 await browse("ru",390,async page=>{
  await page.goto(origin+"/#diary");
  await page.locator("#diaryDate").fill("2026-11-29");
  await page.evaluate(()=>{
   const entry={id:"test-ux-week",source:"manual",name:"Demo",day:"2026-11-29",meal:"lunch",kcal:220,grams:130};
   window.MeloralabStore.setItem("foodlab-nutrition-diary-v1",JSON.stringify({version:2,entries:[entry]}));
   window.dispatchEvent(new Event("meloralab:account-data-loaded"));
  });
  await page.locator("#diaryWeek").locator("..").locator("summary").click();
  await page.locator(".week-chart-scale").waitFor();
  assert.match(await page.locator(".week-chart-scale").innerText(),/0.220/);
  assert.equal(await page.locator(".week-chart").getAttribute("aria-hidden"),"true");
  assert.equal(await page.locator(".week-table tbody tr").count(),7);
  assert.match(await page.locator(".week-table").innerText(),/220/);
 });
});

test("desktop workspace brand retains an accessible name and footer follows the active route",async()=>{
 await browse("ru",1440,async page=>{
  await page.getByRole("link",{name:"MELORA WORKSPACE"}).waitFor();
  assert.equal(await page.locator("footer").isVisible(),false);
  await page.goto(origin+"/#catalog");
  await page.locator("#catalog").waitFor();
  assert.equal(await page.locator("footer").isVisible(),true);
  await page.goto(origin+"/#science/allergens");
  await page.locator("#sciencePage h1").waitFor();
  assert.equal(await page.locator("footer").isVisible(),true);
  await page.goto(origin+"/#home");
  await page.locator("#overviewPage").waitFor();
  assert.equal(await page.locator("footer").isVisible(),false);
 });
});

test("modern overview links open real Science and Lab routes and macro bars use grams per 100g",async()=>{
 await browse("ru",1440,async page=>{
  await page.locator(".overview-welcome").waitFor();
  await page.locator('.overview-knowledge-item[href="#science"]').click();
  assert.equal(await page.evaluate(()=>location.hash),"#science");
  await page.goto(origin+"/#home");
  await page.locator('.overview-knowledge-item[href="#lab"]').click();
  assert.equal(await page.evaluate(()=>location.hash),"#lab");
  await page.goto(origin+"/#product/chicken");
  await page.locator("#ptab-nutrition").click();
  assert.deepEqual(await page.locator(".macro-track > span").evaluateAll(els=>els.map(el=>el.style.getPropertyValue("--amount"))),["23.1%","1.2%","0%"]);
  assert.equal(await page.locator(".macro-visual").getAttribute("aria-hidden"),"true");
  await page.goto(origin+"/#catalog");
  const buttons=page.locator("#catalog [data-compare-id]");
  await buttons.nth(0).click();
  await buttons.nth(1).click();
  await page.locator("#comparePanel [data-compare-open]").click();
  await page.locator("#compareDialog").waitFor();
  assert.ok(await page.locator(".compare-metric-track").count()>0);
  assert.ok(await page.locator(".compare-metric-track > span").evaluateAll(els=>els.every(el=>{const n=parseFloat(el.style.getPropertyValue("--amount"));return n>=0&&n<=100})));
 });
});
test("daily diary metric cards preserve unknown values and existing totals",async()=>{
 await browse("ru",390,async page=>{
  await page.goto(origin+"/#diary");
  await page.locator("#diaryDate").fill("2026-11-29");
  await page.evaluate(()=>{
   const entry={id:"test-ux-metrics",source:"manual",name:"Demo",day:"2026-11-29",meal:"lunch",kcal:220,p:10,grams:130};
   window.MeloralabStore.setItem("foodlab-nutrition-diary-v1",JSON.stringify({version:2,entries:[entry]}));
   window.dispatchEvent(new Event("meloralab:account-data-loaded"));
  });
  const cards=page.locator(".diary-metric-card");
  await cards.first().waitFor();
  assert.equal(await cards.count(),4);
  assert.match(await cards.nth(0).innerText(),/220/);
  assert.match(await cards.nth(1).innerText(),/10/);
  assert.doesNotMatch(await cards.nth(2).innerText(),/0\s*г/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 });
});

for(const lang of ["ru","de"]){
 test("initial overview and reload do not focus the title, keyboard skip still does: "+lang,async()=>{
  await browse(lang,1440,async page=>{
   const title=page.locator("#overviewTitle");
   await title.waitFor();
   assert.equal(await title.evaluate(e=>document.activeElement===e),false);
   await page.goto(origin+"/#home");
   await page.reload({waitUntil:"domcontentloaded"});
   await title.waitFor();
   assert.equal(await title.evaluate(e=>e.matches(":focus-visible")),false);
   await page.keyboard.press("Tab");
   assert.equal(await page.locator(".catalog-skip-link").evaluate(e=>document.activeElement===e),true);
   await page.keyboard.press("Enter");
   assert.equal(await title.evaluate(e=>document.activeElement===e&&e.matches(":focus-visible")),true);
  });
 });
}
