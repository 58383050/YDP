import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),local=p=>import(pathToFileURL(path.join(root,p)).href);
const {chromium,expect}=await local('node_modules/@playwright/test/index.mjs');
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const log=(n,v)=>console.log(n+'='+JSON.stringify(v));
async function call(env,method,url,body){
 const res=await fetch(env.baseUrl+url,{method,headers:body===undefined?undefined:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 return {status:res.status,body:await res.json()};
}
const seek=(h,page=1)=>'/api/waterfall/page?'+new URLSearchParams({viewId:h.viewId,version:h.version,page});
async function protocol(){
 const env=await startWaterfallEnv();
 try{
  await seedWaterfall(env,{count:45});
  const first=await call(env,'GET','/api/waterfall');assert.equal(first.status,200);assert.equal(first.body.version,1);
  const second=await call(env,'GET','/api/waterfall?viewId='+encodeURIComponent(first.body.viewId));
  assert.equal(second.status,200);assert.notEqual(second.body.viewId,first.body.viewId);assert.equal(second.body.version,1);
  assert.equal((await call(env,'GET',seek(first.body))).status,200);
  log('GET_WITH_OLD_ID',{asked:first.body.viewId,status:second.status,viewId:second.body.viewId,version:second.body.version,oldStillSeekable:true});
  const refreshed=await call(env,'POST','/api/waterfall/refresh',{viewId:first.body.viewId});
  assert.equal(refreshed.status,200);assert.equal(refreshed.body.viewId,first.body.viewId);assert.equal(refreshed.body.version,first.body.version+1);
  const old=await call(env,'GET',seek(first.body)),more=await call(env,'GET',seek(refreshed.body,2));
  assert.equal(old.status,409);assert.equal(more.status,200);assert.equal(more.body.items.length,5);
  log('POST_REFRESH',{status:refreshed.status,viewId:refreshed.body.viewId,version:refreshed.body.version,oldSeek:old.status,newSeek:more.status,secondPage:more.body.items.length});
  const ghost=await call(env,'GET','/api/waterfall?viewId=wf-ghost');assert.equal(ghost.status,200);assert.equal(ghost.body.version,1);
  log('GET_GHOST_IGNORED',{status:ghost.status,viewId:ghost.body.viewId,version:ghost.body.version});
  for(const body of [{},{strict:null},{viewId:'wf-ghost'}]){
   const r=await call(env,'POST','/api/waterfall/refresh',body);assert.equal(r.status,409);assert.equal(r.body.error,'stale_view');assert.equal(Object.hasOwn(r.body,'viewId'),false);
   log('POST_BAD_ID',{input:body,...r});
  }
 }finally{await env.close();}
}
async function controlledJson(){
 const {parseBlacklistPref}=await local('src/server/waterfall/prefs.js');
 const env=await startWaterfallEnv();
 try{
  const seed=await seedWaterfall(env,{count:3}),accepted=[],rejected=[];
  for(const input of ['', '[bad-json', ['touhou','[bad-json'], []]){
   const put=await call(env,'PUT','/api/ui-prefs/waterfall_blacklist',{value:input});assert.equal(put.status,200);
   const get=await call(env,'GET','/api/ui-prefs/waterfall_blacklist'),read=parseBlacklistPref(get.body.value);
   const expected=typeof input==='string'?(input?[input]:[]):input;
   assert.deepEqual(read,expected);accepted.push({input,stored:get.body.value,read});
  }
  for(const input of [3,[3],{}]){const r=await call(env,'PUT','/api/ui-prefs/waterfall_blacklist',{value:input});assert.equal(r.status,400);rejected.push({input,status:r.status});}
  let bad;try{parseBlacklistPref('[bad-json');assert.fail('unexpected empty fallback');}catch(e){assert.equal(e.name,'SyntaxError');bad=e.name;}
  assert.deepEqual(parseBlacklistPref(null),[]);assert.deepEqual(parseBlacklistPref(undefined),[]);
  log('BLACKLIST_ROUNDTRIP',{accepted,rejected,badJsonThrows:bad,missingNull:parseBlacklistPref(null),missingUndefined:parseBlacklistPref(undefined)});
  const {createMetadata}=await local('src/server/platform/works/metadata.js'),{createPriorityResolver}=await local('src/server/platform/priority.js');
  const metadata=createMetadata(env.db,{priority:createPriorityResolver(env.db)}),examples=[];
  for(const tags of [['touhou'],[],['[bad-json','touhou']]){
   assert.equal(metadata.applyTagsFromVisit({workId:seed.workIds[0],source:'Y',tags}).applied,true);
   const stored=env.db.prepare('SELECT tags_json FROM work_meta WHERE work_id=?').get(seed.workIds[0]).tags_json;
   const r=await call(env,'GET','/api/waterfall');assert.equal(r.status,200);
   const actual=r.body.items.find(x=>x.workId===seed.workIds[0]).tags;assert.deepEqual(actual,tags);assert.deepEqual(JSON.parse(stored),tags);
   examples.push({tags,stored,actual,status:r.status});
  }
  log('TAG_ROUNDTRIP',examples);
 }finally{await env.close();}
}
async function failedRefresh(){
 const {createWaterfallEnv}=await local('tests/integration/waterfall/_waterfall-fixture.js');
 let cleanup;const env=createWaterfallEnv({after(fn){cleanup=fn;}});
 try{
  const artistId=env.seed.artist(),round=env.seed.round();
  for(let i=1;i<=2;i++){const id=env.seed.work({source:'Y',sourcePid:String(i),postedAt:i*100,tags:[]});env.seed.release({roundId:round.id,artistId,source:'Y',workId:id});}
  const first=env.view.buildView({}),v=env.view.buildView({viewId:first.viewId});
  const original=env.repository.listCards;
  env.repository.listCards=()=>{throw new Error('sr10-owned-build-failure');};
  assert.throws(()=>env.view.buildView({viewId:v.viewId}),/sr10-owned-build-failure/);
  env.repository.listCards=original;
  const kept=env.view.seekPage({viewId:v.viewId,version:v.version,page:1});
  assert.equal(kept.ok,true);assert.equal(kept.version,v.version);assert.equal(kept.viewId,v.viewId);assert.deepEqual(kept.items.map(x=>x.workId),v.items.map(x=>x.workId));
  assert.deepEqual(Object.keys(env.view),['buildView','seekPage','locateRevealTarget']);
  const {createSnapshotStore}=await local('src/server/waterfall/snapshot.js'),store=createSnapshotStore();
  assert.deepEqual(Object.keys(store),['freeze','seek','anchorByCurrent']);
  log('FAILED_REFRESH_SEEK',{viewKeys:Object.keys(env.view),storeKeys:Object.keys(store),version:v.version,ok:kept.ok,before:v.items.map(x=>x.workId),after:kept.items.map(x=>x.workId)});
 }finally{await cleanup();}
}
async function rotation(){
 const env=await startWaterfallEnv();let browser;
 try{
  const artistId=env.seed.artist(),round=env.seed.round(),ids=[];
  for(const [i,resolution]of ['800x600','600x900','800x16000'].entries()){
   const workId=env.seed.work({sourcePid:700+i,resolution,postedAt:i,tags:[]});env.seed.release({roundId:round.id,artistId,source:'Y',workId});ids.push(workId);
  }
  env.seed.localFile({artistId,relPath:'artistA/700 artistA.png',present:1,owned:1});
  assert.equal((await call(env,'PUT','/api/ui-prefs/waterfall_columns',{value:2})).status,200);
  browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(env.baseUrl);
  const first=page.locator('[data-work-id="'+ids[0]+'"]');await expect(first.getByTestId('card-cover')).toBeVisible();
  await page.waitForFunction(()=>document.querySelector('.wf-grid').__vue__.cols===2);
  await first.hover();
  const measure=()=>first.evaluate(item=>{
   const card=item.querySelector('.posts-image-card'),cover=item.querySelector('[data-testid="card-cover"]'),source=item.querySelector('[data-testid="card-source"]'),act=item.querySelector('[data-testid="card-actions"]'),b=card.getBoundingClientRect();
   const shape=el=>{const r=el.getBoundingClientRect();return {x:r.x-b.x,y:r.y-b.y,width:r.width,height:r.height,visibleArea:Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))*Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top))};};
   return {cardChildren:[...card.children].map(e=>e.className),coverChildren:cover.children.length,coverTransform:getComputedStyle(cover).transform,cardTransform:getComputedStyle(card).transform,sourceTransform:getComputedStyle(source).transform,actionsTransform:getComputedStyle(act).transform,card:{width:b.width,height:b.height},source:shape(source),actions:shape(act)};
  });
  const anchor=async()=>(await call(env,'GET','/api/ui-prefs/waterfall_anchor')).body;
  await expect.poll(async()=>(await anchor()).value).toBe(String(ids[0]));
  const prefBefore=await anchor(),before=await measure();assert.equal(typeof prefBefore.value,'string');
  await first.getByTestId('card-rotate').click();
  await expect(first.getByTestId('card-cover')).toHaveCSS('transform','matrix(0, 1, -1, 0, 0, 0)');
  const after=await measure();
  assert.deepEqual(after.cardChildren,['post-image-v','posts-image-type','posts-image-wh','posts-image-actions']);assert.equal(after.coverChildren,0);
  assert.deepEqual(after.source,before.source);assert.deepEqual(after.actions,before.actions);assert.ok(after.source.visibleArea>0);
  for(const key of ['cardTransform','sourceTransform','actionsTransform'])assert.equal(after[key],'none');
  log('ROTATION_BEFORE',before);log('ROTATION_AFTER',after);
  await page.screenshot({path:'D:/tmp/b05-sr12-rotation.png'});
  await page.reload();await expect(page.getByTestId('card-cover').first()).toHaveCSS('transform','none');
  const prefAfter=await anchor();assert.equal(prefAfter.value,prefBefore.value);
  assert.equal(errors.length,0);log('ANCHOR_ACTUAL',{before:prefBefore.value,after:prefAfter.value,beforeType:typeof prefBefore.value,afterType:typeof prefAfter.value,pageerror:errors});
 }finally{if(browser)await browser.close();await env.close();}
}
await protocol();await controlledJson();await failedRefresh();await rotation();
console.log('SR12_FOUR_CLOSURES: PASS/4');

