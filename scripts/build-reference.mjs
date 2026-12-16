#!/usr/bin/env node
// Generate public, content-only reference pages from MELORA's existing datasets.
// No user data, account/session information or API calls are included.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const base = 'https://meloralab.de';
const languages = ['ru', 'de'];
const ctx = { window: {} };
const inputs = ['food-data.js', 'science/science-data.js', 'science/reference-articles.js', 'science/allergens/allergen-data.js', 'science/allergens/allergen-exceptions.js', 'science/technology/technology-data.js', 'science/technology/glossary-data.js'];
for (const input of inputs) vm.runInNewContext(fs.readFileSync(path.join(root,input), 'utf8'), ctx);
const w = ctx.window;
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = v => JSON.stringify(v).replace(/</g,'\\u003c');
const tr = (l,ru,de) => l === 'ru' ? ru : de;
const valid = id => { if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(id)) throw new Error('Invalid public identifier: '+id); return id; };
const loc = (lang,sub='') => '/reference/'+lang+'/'+sub;
const other = l => l==='ru'?'de':'ru';
// The catalog keeps both IDs of a food; only the main one is indexed and listed.
const duplicates = {almonds:'almond',coffee:'black_coffee','broccoli-reference':'broccoli','carrot-reference':'carrot',gouda:'cheese_gouda','lentils-legumes':'lentils',olive_oil:'oliveoil','orange-reference':'orange','usda-172336':'rapeseed_oil','tomato-alias':'tomato'};
const mainSub = sub => sub.replace(/^foods\/([^/]+)\//,(match,id)=>duplicates[id]?'foods/'+duplicates[id]+'/':match);
const page = (lang,sub,title,description,body) => {
  const main = mainSub(sub), absolute = base+loc(lang,main);
  const links = main!==sub ? '' : languages.map(code => '<link rel="alternate" hreflang="'+code+'" href="'+base+loc(code,sub)+'">').join('');
  const rel = '../'.repeat(2+sub.split('/').filter(Boolean).length);
  const label = tr(lang,'Справочник','Lexikon');
  return '<!doctype html>\n<html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#244B3C"><title>'+esc(title)+' · MELORA</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+absolute+'">'+links+'<meta property="og:type" content="website"><meta property="og:site_name" content="MELORA"><meta property="og:title" content="'+esc(title)+' · MELORA"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+absolute+'"><meta property="og:image" content="'+base+'/assets/meloralab-watercolor/hero-produce.png"><meta property="og:locale" content="'+tr(lang,'ru_RU','de_DE')+'"><link rel="icon" href="'+rel+'assets/meloralab-favicon.svg"><link rel="stylesheet" href="'+rel+'reference/reference.css"><script type="application/ld+json">'+json({'@context':'https://schema.org','@type':'WebPage',name:title,description,url:absolute,inLanguage:lang,isPartOf:{'@type':'WebSite',name:'MELORA',url:base+'/'}})+'</script></head><body><header><nav aria-label="'+esc(tr(lang,'Навигация','Navigation'))+'"><a class="brand" href="'+rel+'">MELORA</a><a href="'+rel+'reference/'+lang+'/">'+label+'</a><a lang="'+other(lang)+'" hreflang="'+other(lang)+'" href="'+rel+'reference/'+other(lang)+'/'+sub+'">'+other(lang).toUpperCase()+'</a></nav></header><main><p class="eyebrow">'+label+'</p><h1>'+esc(title)+'</h1>'+body+'</main><footer><a href="'+rel+'">'+esc(tr(lang,'Открыть MELORA','MELORA öffnen'))+'</a> · '+esc(tr(lang,'Образовательный справочник','Bildungslexikon'))+' · <a href="'+rel+'impressum/">Impressum</a> · <a href="'+rel+'datenschutz/">Datenschutz</a></footer></body></html>\n';
};
const record = new Map();
const checking = process.argv.includes('--check');
const output = (file, content) => {
  if (checking) { if (!fs.existsSync(file) || fs.readFileSync(file,'utf8').replace(/\r\n/g, '\n') !== content) throw new Error('Outdated generated file: '+path.relative(root,file)); }
  else { fs.mkdirSync(path.dirname(file),{recursive:true}); fs.writeFileSync(file,content); }
};
const add = (lang,sub,title,description,body) => {
  const url=loc(lang,sub);
  if(record.has(url))throw new Error('Duplicate URL '+url);
  record.set(url,page(lang,sub,title,description,body));
};
const para = s=>'<p>'+esc(s)+'</p>';
const section=(title,content)=>'<section><h2>'+esc(title)+'</h2>'+content+'</section>';
const sourceList=(l,sources)=>sources?.length?section(tr(l,'Источники','Quellen'),'<ul>'+sources.map(s=>'<li><a href="'+esc(s.url)+'" rel="noopener noreferrer">'+esc(s.title)+'</a></li>').join('')+'</ul>'):'';
const back=(l,sub,route)=>'<p class="actions"><a href="'+('../'.repeat(2+sub.split('/').filter(Boolean).length))+'reference/'+l+'/">'+tr(l,'Все материалы','Alle Einträge')+'</a><a class="primary" href="'+('../'.repeat(2+sub.split('/').filter(Boolean).length))+route+'">'+tr(l,'Открыть в MELORA','In MELORA öffnen')+'</a></p>';
// Longer text for the pages that need more than their one-line definition.
const day = iso => String(iso).split('-').reverse().join('.');
const article = (l,key) => (w.MELORA_ARTICLES[key]?.[l]||[]).map(([title,text])=>section(title,para(text))).join('');
for(const l of languages){
  const ru=l==='ru', n=ru?3:4, d=ru?5:6;
  const groups = [
    {label:tr(l,'Продукты','Lebensmittel'), dir:'foods', rows:w.MELORALAB_FOODS.filter(f=>!duplicates[f[0]]).map(f=>[f[0],f[n]])},
    {label:tr(l,'Пищевые добавки','Zusatzstoffe'),dir:'additives',rows:w.MELORA_ADDITIVES.map(x=>[x.id,x.eNumber+' · '+x.names[l]])},
    {label:tr(l,'Аллергены','Allergene'),dir:'allergens',rows:w.MELORA_ALLERGENS.map(x=>[x.id,x.names[l]])},
    {label:tr(l,'Пищевые технологии','Lebensmitteltechnologien'),dir:'technology',rows:w.MELORA_TECHNOLOGIES.map(x=>[x.id,x.names[l]])},
    {label:tr(l,'Глоссарий','Glossar'),dir:'glossary',rows:w.MELORA_GLOSSARY.map(x=>[x.id,x[l]])}
  ];
  const directories=groups.map(g=>section(g.label+' ('+g.rows.length+')','<ul class="directory">'+g.rows.map(([id,name])=>'<li><a href="'+g.dir+'/'+valid(id)+'/">'+esc(name)+'</a></li>').join('')+'</ul>')).join('');
  const guidance=section(tr(l,'Как читать справочник','Hinweise zu den Daten'),para(tr(l,
    'Таблицы показывают ориентировочные значения на 100 г. Состав зависит от сорта, рецептуры и обработки. Сверяйте данные о конкретном продукте и аллергенах с этикеткой. Источники расширенных данных о нутриентах указаны в карточках продуктов в MELORA.',
    'Die Tabellen zeigen Richtwerte pro 100 g. Je nach Sorte, Rezeptur und Verarbeitung können die Werte abweichen. Prüfen Sie die Zutaten und Allergene auf der Verpackung. Die Quellen der erweiterten Nährstoffdaten finden Sie in den Produktdetails in MELORA.'
  )));
  add(l,'',tr(l,'Энциклопедия продуктов и пищевой науки','Lebensmittellexikon und Lebensmittelwissenschaft'),tr(l,'Справочные данные о продуктах, добавках, аллергенах и пищевых технологиях.','Informationen zu Lebensmitteln, Zusatzstoffen, Allergenen und Lebensmitteltechnologien.'),guidance+directories);
  for(const f of w.MELORALAB_FOODS){
    const id=valid(f[0]), sub='foods/'+id+'/', title=f[n], desc=f[d];
    const image='assets/melora-soft-vector/products/'+id+'.svg';
    const img=fs.existsSync(path.join(root,image))?'<img class="food-image" width="160" height="160" src="../../../../'+image+'" alt="'+esc(title)+'">':'';
    const rows=[[tr(l,'Энергия','Energie'),f[10],'kcal'],[tr(l,'Белки','Eiweiß'),f[7],'g'],[tr(l,'Жиры','Fett'),f[8],'g'],[tr(l,'Углеводы','Kohlenhydrate'),f[9],'g']];
    const table='<table><caption>'+tr(l,'Ориентировочные значения на 100 г','Ungefähre Werte pro 100 g')+'</caption><tbody>'+rows.map(([label,value,unit])=>'<tr><th scope="row">'+esc(label)+'</th><td>'+esc(value==null?'—':new Intl.NumberFormat(l).format(value)+' '+unit)+'</td></tr>').join('')+'</tbody></table>';
    const body=img+para(desc)+section(tr(l,'Пищевая ценность','Nährwerte'),table)+section(tr(l,'Аллергены','Allergene'),para(f[ru?11:12]))+section(tr(l,'Хранение','Lagerung'),para(f[ru?13:14]))+section(tr(l,'Обработка','Verarbeitung'),para(f[ru?15:16]))+para(tr(l,'Справочные данные MELORA. Значения и состав конкретного продукта следует сверять с упаковкой.','Referenzdaten von MELORA. Werte und Zusammensetzung konkreter Produkte bitte auf der Verpackung prüfen.'))+back(l,sub,'#product/'+encodeURIComponent('catalog:'+id));
    add(l,sub,title+' — '+tr(l,'пищевая ценность и свойства','Nährwerte und Eigenschaften'),desc,body);
  }
  for(const a of w.MELORA_ADDITIVES){
    const sub='additives/'+valid(a.id)+'/', title=a.eNumber+' · '+a.names[l];
    const body=para(a.description[l])+section(tr(l,'Функция','Funktion'),para(a.function[l]))+section(tr(l,'Применение','Verwendung'),para(a.uses[l]))+section(tr(l,'Механизм','Wirkweise'),para(a.mechanism[l]))+section(tr(l,'Примечания','Hinweise'),para(a.notes[l]))+sourceList(l,a.sources)+para(tr(l,'Дата проверки: ','Prüfdatum: ')+day(a.checkedAt))+back(l,sub,'#science/additives/'+a.eNumber.replace(/\s/g,''));
    add(l,sub,title,a.description[l],body);
  }
  for(const a of w.MELORA_ALLERGENS){
    const sub='allergens/'+valid(a.id)+'/';
    const exceptions=section(tr(l,'Исключения и пороги маркировки','Ausnahmen und Schwellenwerte'),
      para(w.MELORA_ALLERGEN_EXCEPTIONS[a.id][l])+para(w.MELORA_ALLERGEN_EXCEPTION_NOTE[l]));
    add(l,sub,a.names[l],a.description[l],para(a.description[l])+section(tr(l,'Примеры','Beispiele'),para(a.examples[l]))+section(tr(l,'Маркировка','Kennzeichnung'),para(a.labeling[l]))+exceptions+sourceList(l,Object.values(w.MELORA_ALLERGEN_SOURCE))+back(l,sub,'#science/allergens/'+a.id));
  }
  for(const t of w.MELORA_TECHNOLOGIES){
    const sub='technology/'+valid(t.id)+'/';
    const fields=[['professional','Профессиональное описание','Fachbeschreibung'],['principle','Принцип','Prinzip'],['purpose','Цель','Ziel'],['applications','Применение','Anwendung'],['advantages','Преимущества','Vorteile'],['limitations','Ограничения','Grenzen']];
    const key='technology/'+t.id, extra=w.MELORA_ARTICLES[key];
    add(l,sub,t.names[l],t.simple[l],para(t.simple[l])+article(l,key)+fields.map(([key,rus,deu])=>section(tr(l,rus,deu),para(t[key][l]))).join('')+sourceList(l,[...(extra?.sources||[]),...t.sources])+para(tr(l,'Дата проверки: ','Prüfdatum: ')+day(t.checkedAt))+back(l,sub,'#science/technology/'+t.id));
  }
  for(const g of w.MELORA_GLOSSARY){
    const sub='glossary/'+valid(g.id)+'/';
    const related=g.related.map(id=>{
      const technology=w.MELORA_TECHNOLOGIES.find(item=>item.id===id);
      if(!technology) throw new Error('Unknown related technology: '+id);
      return '<li><a href="../../technology/'+valid(id)+'/">'+esc(technology.names[l])+'</a></li>';
    });
    const details=section(tr(l,'Связанные технологии','Verwandte Verfahren'),'<ul>'+related.join('')+'</ul>');
    const key='glossary/'+g.id, extra=w.MELORA_ARTICLES[key];
    const more=extra?article(l,key)+sourceList(l,extra.sources)+para(tr(l,'Дата проверки: ','Prüfdatum: ')+day(extra.checkedAt)):'';
    add(l,sub,g[l]+tr(l,' — определение',' – Definition'),g.definition[l],para(g.definition[l])+more+details+back(l,sub,'#science/glossary'));
  }
}
for(const [url,html] of record){
  const file=path.join(root,url.slice(1),'index.html');
  output(file,html);
}
const all=['/',...[...record.keys()].filter(url=>!Object.keys(duplicates).some(id=>url.endsWith('/foods/'+id+'/')))];
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+all.map(url=>'  <url><loc>'+base+url+'</loc></url>').join('\n')+'\n</urlset>\n';
output(path.join(root,'sitemap.xml'),sitemap);
output(path.join(root,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n');
console.log((checking?'Verified ':'Generated ')+record.size+' localized reference pages; '+all.length+' sitemap URLs.');
