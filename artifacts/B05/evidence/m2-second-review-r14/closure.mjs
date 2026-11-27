import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
const local=p=>import(pathToFileURL(path.resolve(p)).href),read=p=>fs.readFileSync(p,'utf8'),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const {anchorWorkOf,displaySourceRow}=await local('src/web/waterfall/waterfall-model.js');
const {applyBlacklist}=await local('src/server/waterfall/filter.js');
const {placeColumns}=await local('src/web/waterfall/layout-model.js');
const {parseBlacklistPref}=await local('src/server/waterfall/prefs.js');
const {startWaterfallEnv}=await local('tests/e2e/fixtures/waterfall-env.js');
const {chromium,expect}=await local('node_modules/@playwright/test/index.mjs');
const files=['src/web/waterfall/waterfall-model.js','src/web/waterfall/WaterfallMasonry.vue','src/web/waterfall/layout-model.js','src/server/waterfall/filter.js'];
const start=Object.fromEntries(files.map(p=>[p,sha(p)]));console.log('SOURCE_START='+JSON.stringify(start));
const [model,masonry,layout,filter]=files.map(read);
const functionText=(s,name)=>s.slice(s.indexOf('export function '+name+'('),s.indexOf('\n}',s.indexOf('export function '+name+'('))+2);
for(const [s,name] of [[model,'anchorWorkOf'],[model,'displaySourceRow'],[filter,'applyBlacklist']]){
 const body=functionText(s,name);assert.doesNotMatch(body,/\?\?\s*\[\]|\|\|\s*\[\]|Array\.isArray|throw|assert|=\s*\[\]/);console.log('DIRECT_CONSUMER_'+name+'='+JSON.stringify(body));
}
assert.ok(masonry.includes('items: { type: Array, required: true }'));assert.ok(!masonry.includes('items: { type: Array, default:'));
const place=functionText(layout,'placeColumns');assert.ok(place.includes('new Array(columns).fill(0)'));assert.doesNotMatch(place,/Math\.max|\|\s*0|throw|assert|Number\(/);
console.log('COLUMN_BODY='+JSON.stringify(place));
assert.equal(anchorWorkOf([]),null);assert.equal(anchorWorkOf([{workId:7}]),7);assert.equal(displaySourceRow({displaySource:null,sources:[]}),null);assert.equal(displaySourceRow({displaySource:'Y',sources:[]}),null);
const cards=[{workId:1,tags:['touhou']},{workId:2,tags:['foo']}];assert.deepEqual(applyBlacklist(cards,parseBlacklistPref(null)),cards);
const sentinels={};for(const [name,fn] of Object.entries({anchorNull:()=>anchorWorkOf(null),anchorUndefined:()=>anchorWorkOf(undefined),sourcesNull:()=>displaySourceRow({displaySource:'Y',sources:null}),sourcesUndefined:()=>displaySourceRow({displaySource:'Y'}),blacklistNull:()=>applyBlacklist(cards,null),blacklistUndefined:()=>applyBlacklist(cards,undefined)})){assert.throws(fn,TypeError);try{fn();}catch(e){sentinels[name]=e.name;}}
console.log('SENTINEL_NO_REPAIR='+JSON.stringify(sentinels));
assert.deepEqual(placeColumns([16000,300,300,300],1).map(x=>[x.column,x.top,x.bottom]),[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]]);
assert.deepEqual(placeColumns([1000,300,300,300],3).map(x=>[x.column,x.top,x.bottom]),[[0,0,1000],[1,0,300],[2,0,300],[1,300,600]]);
console.log('HAND_WRITTEN_GEOMETRY=PASS');
const env=await startWaterfallEnv(),empty=await startWaterfallEnv();let browser;
try{
 const artistId=env.seed.artist(),round=env.seed.round(),rows=[];
 for(const [i,resolution] of ['800x600','600x900','800x16000'].entries()){const workId=env.seed.work({source:'Y',sourcePid:200+i,resolution,postedAt:i+1,tags:['touhou']});env.seed.release({roundId:round.id,artistId,source:'Y',workId});rows.push({workId,resolution});}
 const unknown=env.seed.work({source:'X',sourcePid:900,resolution:'800x600',postedAt:4,tags:[]});env.seed.release({roundId:round.id,artistId,source:'X',workId:unknown});
 const pref=async(e,key)=>(await(await fetch(e.baseUrl+'/api/ui-prefs/'+key)).json()).value;
 assert.equal(await pref(env,'waterfall_anchor'),null);assert.equal(await pref(env,'waterfall_blacklist'),null);
 browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage({viewport:{width:1280,height:900}}),pageerrors=[],vuewarnings=[],httpErrors=[];
 p.on('pageerror',e=>pageerrors.push(e.message));p.on('console',m=>{if(/\[Vue warn\]|Missing required prop/.test(m.text()))vuewarnings.push(m.text());});p.on('response',r=>{if(r.status()>=400)httpErrors.push({path:new URL(r.url()).pathname,status:r.status()});});
 let firstResponse=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');await p.goto(env.baseUrl);const first=await(await firstResponse).json();assert.equal(first.anchor,null);assert.equal(first.items.length,4);await expect(p.locator('[data-testid^="waterfall-item-"]')).toHaveCount(4);
 const xCard=first.items.find(c=>c.workId===unknown);assert.ok(xCard);assert.equal(xCard.displaySource,null);assert.ok(Array.isArray(xCard.sources));
 const xHolder=p.locator('[data-work-id="'+unknown+'"]');await expect(xHolder.getByTestId('card-cover')).toBeVisible();await expect(xHolder.getByTestId('card-source')).toHaveCount(0);
 console.log('LEGAL_NONEMPTY_NO_ANCHOR_BLACKLIST='+JSON.stringify({items:first.items.length,anchor:first.anchor,unconfiguredBlacklist:await pref(env,'waterfall_blacklist'),state:await p.evaluate(()=>document.querySelector('.waterfall-page').__vue__.state)}));
 console.log('LEGAL_NO_DISPLAY_SOURCE='+JSON.stringify({workId:unknown,displaySource:xCard.displaySource,sourcesArray:Array.isArray(xCard.sources),coverVisible:true,sourceCount:await xHolder.getByTestId('card-source').count()}));
 for(const columns of [1,3,6]){
  const r=await fetch(env.baseUrl+'/api/ui-prefs/waterfall_columns',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({value:columns})});assert.equal(r.status,200);
  await p.reload();await p.waitForFunction(n=>document.querySelector('.wf-grid')?.__vue__?.cols===n,columns);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const measurements=await p.evaluate(rows=>rows.map(row=>{const el=document.querySelector('[data-work-id="'+row.workId+'"]'),r=el.getBoundingClientRect(),[w,h]=row.resolution.split('x').map(Number);return {...row,width:r.width,height:r.height,expected:r.width*h/w,error:r.height-r.width*h/w};}),rows);
  measurements.forEach(m=>assert.ok(Math.abs(m.error)<1));console.log('REAL_GEOMETRY_'+columns+'='+JSON.stringify(measurements));
 }
 const e=await browser.newPage({viewport:{width:1280,height:900}});let anchorPuts=0;e.on('request',r=>{if(new URL(r.url()).pathname==='/api/ui-prefs/waterfall_anchor'&&r.method()==='PUT')anchorPuts++;});
 firstResponse=e.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');await e.goto(empty.baseUrl);const zero=await(await firstResponse).json();assert.deepEqual(zero.items,[]);assert.equal(zero.pageCount,1);assert.equal(zero.page,1);assert.equal(zero.anchor,null);await expect(e.getByTestId('waterfall-empty')).toBeVisible();await expect(e.locator('[data-testid^="waterfall-item-"]')).toHaveCount(0);assert.equal(anchorPuts,0);assert.equal(await pref(empty,'waterfall_anchor'),null);
 console.log('LEGAL_EMPTY='+JSON.stringify({items:zero.items.length,pageCount:zero.pageCount,page:zero.page,anchor:zero.anchor,anchorPuts,emptyVisible:true,anchorPref:await pref(empty,'waterfall_anchor')}));
 assert.deepEqual(pageerrors,[]);assert.deepEqual(vuewarnings,[]);console.log('BROWSER_ERRORS='+JSON.stringify({pageerrors,vuewarnings,httpErrors}));
 assert.deepEqual(Object.fromEntries(files.map(f=>[f,sha(f)])),start);console.log('CLOSURES_PASS=2/2');
}finally{if(browser)await browser.close();await env.close();await empty.close();}
