const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
const base='https://meloralab.de';
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const context={window:{}};
for(const file of ['food-data.js','science/science-data.js','science/allergens/allergen-data.js','science/technology/technology-data.js','science/technology/glossary-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const groups=['MELORALAB_FOODS','MELORA_ADDITIVES','MELORA_ALLERGENS','MELORA_TECHNOLOGIES','MELORA_GLOSSARY'];
const duplicates=10; // second catalog IDs of the same food, canonicalised to the main one
test('Sitemap lists every main reference page once using the production host',()=>{
  assert.equal(urls.length,3+2*(groups.reduce((sum,key)=>sum+context.window[key].length,0)-duplicates));
  assert.equal(new Set(urls).size,urls.length);
  assert.ok(urls.every(u=>u.startsWith(base+'/')&&!u.includes('#')));
  assert.ok(fs.readFileSync(path.join(root,'robots.txt'),'utf8').includes('Sitemap: '+base+'/sitemap.xml'));
});
test('Every public reference page has matching canonical, bilingual alternates, actual content and existing relative links',()=>{
  for(const url of urls.slice(1)){
    const pathname=new URL(url).pathname;
    const file=path.join(root,pathname,'index.html');
    const page=fs.readFileSync(file,'utf8');
    const lang=pathname.split('/')[2], other=lang==='ru'?'de':'ru';
    const alt=url.replace('/reference/'+lang+'/','/reference/'+other+'/');
    assert.ok(page.includes('<html lang="'+lang+'">'),url);
    assert.ok(page.includes('rel="canonical" href="'+url+'"'),url);
    assert.ok(page.includes('hreflang="'+other+'" href="'+alt+'"'),url);
    assert.ok(urls.includes(alt),url);
    assert.match(page,/<h1>[^<]+<\/h1>/);
    assert.match(page,/<meta name="description" content="[^"]+">/);
    assert.doesNotMatch(page,/\bundefined\b|\[object Object\]/);
    assert.ok(page.includes('application/ld+json'));
    for(const match of page.matchAll(/(?:href|src)="([^"]+)"/g)){
      const href=match[1];
      if(/^https?:\/\//.test(href))continue;
      const resolved=path.resolve(path.dirname(file),href.split('#')[0]);
      assert.ok(resolved.startsWith(root+path.sep)||resolved===root,'unexpected link path '+href);
      assert.ok(fs.existsSync(resolved),url+' broken link '+href);
    }
  }
});
test('Every product page contains the catalog food name and a 100 g nutrition table',()=>{
  for(const food of context.window.MELORALAB_FOODS){
    for(const [lang,index] of [['ru',3],['de',4]]){
      const page=fs.readFileSync(path.join(root,'reference',lang,'foods',food[0],'index.html'),'utf8');
      assert.ok(page.includes('<table>'));
      assert.ok(page.includes('100'));
      assert.ok(page.includes('#product/catalog%3A'+food[0]));
      assert.ok(page.includes(food[index].replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;')));
    }
  }
});

test('Generated output is reproducible and has no stale indexed pages',()=>{
  require('node:child_process').execFileSync(process.execPath,[path.join(root,'scripts/build-reference.mjs'),'--check']);
  const files=fs.readdirSync(path.join(root,'reference'),{recursive:true}).filter(x=>x.endsWith('index.html'));
  assert.equal(files.length,urls.length-1+2*duplicates);
});

test('Indexed pages have unique titles and duplicate pages point to an indexed one',()=>{
  const read=file=>fs.readFileSync(file,'utf8');
  const titles=urls.slice(1).map(url=>read(path.join(root,new URL(url).pathname,'index.html')).match(/<title>(.*?)<\/title>/)[1]);
  assert.equal(new Set(titles).size,titles.length);
  let found=0;
  for(const lang of ['ru','de']) for(const food of context.window.MELORALAB_FOODS){
    const url=base+'/reference/'+lang+'/foods/'+food[0]+'/';
    if(urls.includes(url)) continue;
    const canonical=read(path.join(root,'reference',lang,'foods',food[0],'index.html')).match(/rel="canonical" href="(.*?)"/)[1];
    assert.ok(canonical!==url&&urls.includes(canonical),url);
    found++;
  }
  assert.equal(found,2*duplicates);
});

test('Reference pages expose localized guidance and distinguish terms from technologies',()=>{
  for (const lang of ['ru','de']) {
    const read=sub=>fs.readFileSync(path.join(root,'reference',lang,sub,'index.html'),'utf8');
    const mustard=read('allergens/mustard');
    assert.match(mustard,/85\s*%/);
    assert.match(mustard,/E 470a.*E 471.*E 477/);
    assert.match(mustard,/2025-04-01/);
    assert.doesNotMatch(read('allergens/gluten'),/в любой форме|in jeglicher Form/);
    assert.match(read('technology/pasteurisation'),/ncims-model-documents/);
    assert.match(read('glossary/pasteurisation'),/href="\.\.\/\.\.\/technology\/pasteurisation\/"/);
    const title=sub=>read(sub).match(/<title>(.*?)<\/title>/)[1];
    assert.notEqual(title('glossary/pasteurisation'),title('technology/pasteurisation'));
  }
});

test('Longer articles reach their pages in both languages with sources',()=>{
  const articles={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'science/reference-articles.js'),'utf8'),articles);
  for(const [key,article] of Object.entries(articles.window.MELORA_ARTICLES)){
    assert.ok(article.sources.length&&article.sources.every(s=>s.url.startsWith('https://')),key);
    for(const lang of ['ru','de']){
      const page=fs.readFileSync(path.join(root,'reference',lang,key,'index.html'),'utf8');
      for(const [title] of article[lang]) assert.equal(page.split('<h2>'+title+'</h2>').length,2,lang+' '+key+' '+title);
      assert.ok(article[lang].map(part=>part[1]).join(' ').split(/\s+/).length>=150,lang+' '+key);
      assert.ok(article.sources.every(s=>page.includes(s.url)),key);
    }
  }
});
