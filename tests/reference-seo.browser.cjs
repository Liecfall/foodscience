const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const root=path.resolve(__dirname,'..');
const origin='http://melora.test';
test('Public HTML is readable without JavaScript and supports local links, mobile layout and language changes',async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:320,height:780},javaScriptEnabled:false});
    const failed=[];
    page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
    await page.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin)return r.abort();
      const p=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      if(!p.startsWith(root+path.sep)||!await fs.stat(p).then(s=>s.isFile(),()=>false))return r.fulfill({status:404});
      return r.fulfill({path:p});
    });
    await page.goto(origin+'/',{waitUntil:'load'});
    assert.ok(await page.locator('#overviewTitle').isVisible());
    await page.locator('a[href="reference/ru/"]').click();
    const r=await page.reload({waitUntil:'load'});
    assert.equal(r.status(),200);
    await page.getByRole('link',{name:'Яблоко',exact:true}).click();
    assert.match(await page.locator('h1').innerText(),/Яблоко/);
    assert.ok(await page.locator('table').isVisible());
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://meloralab.de/reference/ru/foods/apple/');
    await page.getByRole('link',{name:'DE',exact:true}).click();
    assert.match(await page.locator('h1').innerText(),/Apfel/);
    assert.equal(await page.locator('html').getAttribute('lang'),'de');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(failed,[]);
  } finally { await browser.close(); }
});
