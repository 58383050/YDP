import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const local=p=>import(pathToFileURL(path.resolve(p)).href);
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const {anchorWorkOf,displaySourceRow}=await local('src/web/waterfall/waterfall-model.js');
const {columnCount,placeColumns}=await local('src/web/waterfall/layout-model.js');
const {chromium}=await local('node_modules/@playwright/test/index.mjs');
const env=await startWaterfallEnv();let browser;
const source=p=>fs.readFileSync(p,'utf8'),log=(k,v)=>console.log(k+'='+JSON.stringify(v));
try{
 await seedWaterfall(env,{count:3});
 const res=await fetch(env.baseUrl+'/api/waterfall');const h=await res.json();assert.equal(res.status,200);assert.ok(Array.isArray(h.items));assert.ok(h.items.every(c=>Number.isInteger(c.workId)&&Array.isArray(c.sources)&&Array.isArray(c.tags)));
 log('REAL_CARD_SCHEMA',{status:res.status,itemsArray:Array.isArray(h.items),count:h.items.length,workIds:h.items.map(c=>c.workId),allSourcesArrays:h.items.every(c=>Array.isArray(c.sources))});
 const model=source('src/web/waterfall/waterfall-model.js'),masonry=source('src/web/waterfall/WaterfallMasonry.vue'),page=source('src/web/waterfall/WaterfallPage.vue'),layout=source('src/web/waterfall/layout-model.js');
 assert.ok(model.includes('(items ?? []).find'));assert.ok(masonry.includes('items: { type: Array, default: () => [] }'));
 assert.ok(page.includes('anchorWorkOf(this.items)'));assert.ok(page.includes(':items="items"'));assert.ok(page.includes('const pageItems = payload.items;'));
 log('ARRAY_REPAIR_SITES',{anchor:model.split(/\r?\n/).filter(l=>l.includes('(items ?? [])')),masonry:masonry.split(/\r?\n/).filter(l=>l.includes('items: { type: Array'))});
 log('ANCHOR_VALID',{nonEmpty:anchorWorkOf(h.items),empty:anchorWorkOf([])});
 log('ANCHOR_NO_PRODUCER_INPUT',{null:anchorWorkOf(null),undefined:anchorWorkOf(undefined)});
 log('SOURCE_ROWS_REPAIR',{line:model.split(/\r?\n/).find(l=>l.includes('(card.sources ?? [])')),missingSources:displaySourceRow({displaySource:'Y'}),realSource:h.items.map(displaySourceRow).map(r=>r?.source)});
 assert.ok(layout.includes('const count = Math.max(1, columns | 0);'));
 for(const value of [2,3,6]){const r=await fetch(env.baseUrl+'/api/ui-prefs/waterfall_columns',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value})});assert.equal(r.status,200);}
 browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage();await p.goto(env.baseUrl);await p.waitForFunction(()=>document.querySelector('.wf-grid')?.__vue__?.cols===6);
 const states=await p.evaluate(()=>{const grid=document.querySelector('.wf-grid').__vue__,page=document.querySelector('.waterfall-page').__vue__;return {pageItemsArray:Array.isArray(page.items),propItemsArray:Array.isArray(grid.items),parentColumns:page.columns,propColumns:grid.columns,chosenColumns:grid.cols};});
 assert.equal(states.parentColumns,6);assert.equal(states.chosenColumns,6);log('REAL_MASONRY_INPUTS',states);
 log('COLUMNS_DOWNSTREAM_REPAIR',layout.split(/\r?\n/).filter(l=>l.includes('Math.max(1, columns | 0)')));
 log('COLUMN_PRODUCER_CASES',[null,2,3,6].map(v=>({pref:v,count:columnCount(v,1280)})));
 log('COLUMNS_NO_PRODUCER_INPUT',{null:placeColumns([10,20],null),zero:placeColumns([10,20],0),negative:placeColumns([10,20],-3)});
 const tag=await fetch(env.baseUrl+'/api/waterfall/tag-cn');assert.equal(tag.status,404);log('TAG_ENDPOINT_ABSENT',{status:tag.status});
 log('DELETED_STATE_NAMES',['currentHead','currentSnapshot'].map(name=>({name,files:['src/server/waterfall/view.js','src/server/waterfall/snapshot.js'].filter(p=>source(p).includes(name))})));
 console.log('STRUCTURE_PROBES_COMPLETED');
}finally{if(browser)await browser.close();await env.close();}
