import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),local=p=>import(pathToFileURL(path.join(root,p)).href);
const {chromium,expect}=await local('node_modules/@playwright/test/index.mjs');
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const {listenFree}=await local('tests/integration/_listen.js');
const log=(n,v)=>console.log(n+'='+JSON.stringify(v));
const tick=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const state=p=>p.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {viewId:v.wf.viewId,version:v.wf.version,page:v.page,items:v.items.length,pending:v.pendingPage,error:v.refreshError,strict:v.wf.strict};});
const ready=async(p,n)=>{await expect(p.locator('[data-testid^="waterfall-item-"]')).toHaveCount(n);await tick(p);};

async function geometryAndRotation(){
 const env=await startWaterfallEnv();let browser;
 try{
  const artistId=env.seed.artist(),round=env.seed.round(),rows=[];
  for(const [i,resolution]of ['800x600','600x900','800x16000'].entries()){
   const workId=env.seed.work({sourcePid:700+i,resolution,postedAt:i,tags:[]});
   env.seed.release({roundId:round.id,artistId,source:'Y',workId});rows.push({workId,resolution});
  }
  env.seed.localFile({artistId,relPath:'artistA/700 artistA.png',present:1,owned:1});
  browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}});
  for(const columns of [3,2]){
   assert.equal((await fetch(env.baseUrl+'/api/ui-prefs/waterfall_columns',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value:columns})})).status,200);
   await page.goto(env.baseUrl);await ready(page,3);
   await page.waitForFunction(n=>document.querySelector('.wf-grid').__vue__.cols===n,columns);await tick(page);
   const m=await page.evaluate(rows=>rows.map(row=>{const el=document.querySelector(`[data-work-id="${row.workId}"] [data-testid="card-cover"]`),r=el.getBoundingClientRect(),[w,h]=row.resolution.split('x').map(Number);return {...row,width:r.width,height:r.height,expected:r.width*h/w,error:r.height-r.width*h/w};}),rows);
   log('RATIO_'+columns,m);m.forEach(v=>assert.ok(Math.abs(v.error)<1));
  }
  // Inspect the actual rotated DOM, rather than just reading the cover's transform matrix.
  const first=page.locator(`[data-work-id="${rows[0].workId}"]`);await first.hover();
  const measure=()=>first.evaluate(item=>{
   const card=item.querySelector('.posts-image-card'),cover=item.querySelector('[data-testid="card-cover"]'),source=item.querySelector('[data-testid="card-source"]'),act=item.querySelector('[data-testid="card-actions"]'),b=card.getBoundingClientRect();
   const shape=el=>{const r=el.getBoundingClientRect();const visibleArea=Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))*Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top));return {x:r.x-b.x,y:r.y-b.y,width:r.width,height:r.height,visibleArea};};
   return {coverChildren:[...cover.children].map(e=>e.className),cardChildren:[...card.children].map(e=>e.className),transform:getComputedStyle(cover).transform,card:{width:b.width,height:b.height},source:shape(source),actions:shape(act)};
  });
  log('ROTATE_OVERLAY_BEFORE',await measure());await first.getByTestId('card-rotate').click();await tick(page);log('ROTATE_OVERLAY_AFTER',await measure());
  await page.screenshot({path:'D:/tmp/b05-sr10-rotation.png'});
 }finally{if(browser)await browser.close();await env.close();}
}

async function destroyed(){
 const env=await startWaterfallEnv();let browser,release;
 try{
  await seedWaterfall(env,{count:45});browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage();
  let got,done,old;const waitGot=new Promise(r=>got=r),held=new Promise(r=>release=r),finished=new Promise(r=>done=r);let requests=0;
  await p.route(url=>url.pathname==='/api/waterfall',async route=>{
   const order=++requests,response=await route.fetch();if(order===1){old=await response.json();got();await held;}await route.fulfill({response});if(order===1)done();
  });
  await p.goto(env.baseUrl);await waitGot;await p.getByTestId('dashboard-toggle').click();await p.waitForURL('**/#/dashboard');
  const artistId=env.seed.artist(),round=env.seed.round(),workId=env.seed.work({sourcePid:9999,postedAt:1900000000000,tags:[]});env.seed.release({roundId:round.id,artistId,source:'Y',workId});
  const response=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');await p.goBack();const fresh=await(await response).json();await ready(p,40);
  assert.notEqual(old.viewId,fresh.viewId);release();await finished;await tick(p);
  log('DESTROY_LATE',{oldId:old.viewId,newId:fresh.viewId,...await state(p)});assert.equal((await state(p)).viewId,fresh.viewId);
  const more=p.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await p.getByTestId('waterfall-load-more').click();const status=(await more).status();await ready(p,46);
  log('DESTROY_MORE',{status,...await state(p)});assert.equal(status,200);
 }finally{if(release)release();if(browser)await browser.close();await env.close();}
}

async function blacklist(){
 const env=await startWaterfallEnv();let browser,release;
 try{
  await seedWaterfall(env);browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage();await p.goto(env.baseUrl);await ready(p,12);await p.getByTestId('filter-blacklist').click();await expect(p.getByTestId('blacklist-empty')).toBeVisible();
  const writes=[];let got;const started=new Promise(r=>got=r),held=new Promise(r=>release=r);
  await p.route('**/api/ui-prefs/waterfall_blacklist',async route=>{if(route.request().method()==='PUT'){writes.push(route.request().postDataJSON().value);if(writes.length===1){got();await held;}}await route.continue();});
  await p.getByTestId('blacklist-input').fill('touhou');await p.getByTestId('blacklist-add').click();await started;await p.getByTestId('blacklist-chip').locator('.v-chip__close').click();await expect(p.getByTestId('blacklist-chip')).toHaveCount(0);
  log('LIST_HELD',{puts:writes.length,chips:await p.getByTestId('blacklist-chip').count()});assert.equal(writes.length,1);release();
  const pref=async()=> (await(await p.request.get(env.baseUrl+'/api/ui-prefs/waterfall_blacklist')).json()).value;
  await expect.poll(pref).toBe('[]');await ready(p,12);assert.deepEqual(writes,[['touhou'],[]]);
  log('LIST_FINAL',{writes,stored:await pref(),chips:await p.getByTestId('blacklist-chip').count(),...await state(p)});
 }finally{if(release)release();if(browser)await browser.close();await env.close();}
}

async function restart(){
 const env=await startWaterfallEnv(),dir=fs.mkdtempSync('D:/tmp/b05-sr10-restart-');let browser,child,closed=false;
 try{
  await seedWaterfall(env,{count:45});browser=await chromium.launch({channel:'chrome',headless:true});const first=await browser.newPage();await first.goto(env.baseUrl);await ready(first,40);
  const next=first.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await first.getByTestId('filter-strict').click();await next;
  await expect.poll(async()=>(await(await first.request.get(env.baseUrl+'/api/ui-prefs/waterfall_strict')).json()).value).toBe('strict');
  fs.copyFileSync(path.join(env.dir,'e2e.db'),path.join(dir,'r275.db'));await browser.close();browser=null;await env.close();closed=true;
  const reserve=http.createServer(),port=await listenFree(reserve);await new Promise(r=>reserve.close(r));
  child=spawn(process.execPath,['src/server/main.js'],{cwd:root,windowsHide:true,env:{...process.env,R275_DATA_DIR:dir,R275_LIBRARY_ROOT:path.join(dir,'lib'),R275_PORT:String(port)},stdio:['ignore','pipe','pipe']});
  let output='',error='';child.stdout.on('data',s=>output+=s);child.stderr.on('data',s=>error+=s);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('startup '+output+error)),15000);child.stdout.on('data',()=>{if(output.includes('R275 访问地址:')){clearTimeout(timer);resolve();}});child.once('exit',n=>{clearTimeout(timer);reject(Error('exit '+n+error));});});
  browser=await chromium.launch({channel:'chrome',headless:true});const fresh=await browser.newPage(),prefs=[];fresh.on('request',r=>{if(r.url().includes('/api/ui-prefs/waterfall_strict'))prefs.push(r.method());});
  const initial=fresh.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');await fresh.goto('http://127.0.0.1:'+port);const r=await initial;await ready(fresh,40);
  const v={query:new URL(r.url()).searchParams.get('strict'),prefRequests:prefs,active:await fresh.locator('.wf-filter__mode--active').count(),...await state(fresh)};
  log('RESTART_FRESH_PROCESS',v);assert.equal(v.query,'strict');assert.equal(v.strict,'strict');assert.equal(v.active,1);assert.deepEqual(prefs,['GET']);
 }finally{
  if(browser)await browser.close();if(child&&child.exitCode===null){const done=new Promise(r=>child.once('exit',r));child.kill();await done;}if(!closed)await env.close();assert.ok(path.resolve(dir).startsWith(path.resolve('D:/tmp')+path.sep));fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});
 }
}

async function documentsAndOpen(){
 const env=await startWaterfallEnv();let browser;
 try{
  await seedWaterfall(env,{count:45});browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext(),a=await context.newPage(),b=await context.newPage(),getQueries=[];
  for(const p of[a,b])p.on('request',r=>{const u=new URL(r.url());if(u.pathname==='/api/waterfall')getQueries.push(u.search);});
  await a.goto(env.baseUrl);await ready(a,40);const one=await state(a);await b.goto(env.baseUrl);await ready(b,40);const two=await state(b);assert.notEqual(one.viewId,two.viewId);
  const source=await a.getByTestId('card-cover').first().evaluate(el=>{const card=el.closest('.posts-image-card').__vue__,m=card.$parent;return {cardListeners:Object.keys(card.$listeners),masonryListeners:Object.keys(m.$listeners),role:el.getAttribute('role'),tabindex:el.getAttribute('tabindex'),cursor:getComputedStyle(el).cursor};});
  log('OPEN_REMOVAL',source);assert.equal(source.masonryListeners.includes('open'),false);assert.equal(source.role,null);assert.equal(source.tabindex,null);assert.equal(source.cursor,'auto');
  let r=a.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await a.getByTestId('waterfall-load-more').click();let status=(await r).status();await ready(a,45);log('DOC_A_MORE',{status,one,two,final:await state(a)});assert.equal(status,200);
  r=a.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await a.getByTestId('filter-strict').click();await r;await ready(a,40);
  r=b.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await b.getByTestId('waterfall-load-more').click();status=(await r).status();await ready(b,45);log('DOC_B_AFTER_A_REFRESH',{status,final:await state(b)});assert.equal(status,200);assert.equal((await state(b)).viewId,two.viewId);
  log('UI_GET_QUERIES',getQueries);assert.equal(getQueries.some(q=>new URLSearchParams(q).has('viewId')),false);
 }finally{if(browser)await browser.close();await env.close();}
}


await geometryAndRotation(); await destroyed(); await blacklist(); await restart(); await documentsAndOpen();
console.log('SR10_REGRESSION_PROBES: completed');
