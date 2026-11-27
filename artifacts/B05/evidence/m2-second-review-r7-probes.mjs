import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root=process.cwd();
const local=p=>import(pathToFileURL(path.join(root,p)).href);
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const {chromium,expect}=await local('node_modules/@playwright/test/index.mjs');

async function publicScope(){
 const env=await startWaterfallEnv();
 try{
  await seedWaterfall(env,{count:45});
  const call=async(method,p,body)=>{
   const response=await fetch(env.baseUrl+p,{method,headers:body===undefined?undefined:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
   return {status:response.status,body:await response.json()};
  };
  const head=await call('GET','/api/waterfall');assert.equal(head.status,200);
  console.log('SCOPE_FIRST='+JSON.stringify({status:head.status,viewId:head.body.viewId,version:head.body.version}));
  for(const body of [{},{strict:null},{viewId:null}]){
   const r=await call('POST','/api/waterfall/refresh',body);
   assert.equal(r.status,409);assert.equal(r.body.error,'stale_view');assert.equal(Object.hasOwn(r.body,'viewId'),false);
   console.log('SCOPE_MISSING='+JSON.stringify({input:body,...r}));
  }
  for(const viewId of [123,{},true]){
   const r=await call('POST','/api/waterfall/refresh',{viewId});assert.equal(r.status,409);assert.equal(r.body.error,'stale_view');
   console.log('SCOPE_NON_STRING='+JSON.stringify({input:viewId,...r}));
  }
  const good=await call('POST','/api/waterfall/refresh',{viewId:head.body.viewId,strict:'strict'});
  assert.equal(good.status,200);assert.equal(good.body.viewId,head.body.viewId);assert.equal(good.body.version,head.body.version+1);
  console.log('SCOPE_VALID='+JSON.stringify({status:good.status,viewId:good.body.viewId,version:good.body.version}));
  const next=await call('GET','/api/waterfall');assert.equal(next.status,200);
  assert.equal(next.body.viewId,'wf-2-1700000000000');
  console.log('SCOPE_NEXT_GET='+JSON.stringify({status:next.status,viewId:next.body.viewId}));
  // Already 2 live documents; another 6 reaches 8. Only public endpoints observe the boundary.
  for(let i=0;i<6;i++)assert.equal((await call('GET','/api/waterfall')).status,200);
  const seek=()=>call('GET',`/api/waterfall/page?viewId=${encodeURIComponent(good.body.viewId)}&version=${good.body.version}&page=2`);
  const alive=await seek();assert.equal(alive.status,200);assert.equal(alive.body.items.length,5);
  console.log('SCOPE_AT_EIGHT='+JSON.stringify({status:alive.status,viewId:alive.body.viewId,items:alive.body.items.length}));
  await call('GET','/api/waterfall');const evicted=await seek();assert.equal(evicted.status,409);assert.equal(evicted.body.error,'stale_view');
  console.log('SCOPE_NINTH_EVICTS='+JSON.stringify(evicted));
 }finally{await env.close();}
}

async function saveRecovery(){
 const env=await startWaterfallEnv();let browser;
 try{
  await seedWaterfall(env);browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(env.baseUrl);await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);
  await page.getByTestId('filter-blacklist').click();await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  let puts=0;
  await page.route('**/api/ui-prefs/waterfall_blacklist',async route=>{
   if(route.request().method()!=='PUT'){await route.continue();return;}
   puts++;
   if(puts===1){await route.abort('failed');return;}
   if(puts===3||puts===5){await route.fulfill({status:puts===3?500:400,body:'injected HTTP failure'});return;}
   await route.continue();
  });
  const edit=async word=>{await page.getByTestId('blacklist-input').fill(word);await page.getByTestId('blacklist-add').click();};
  const words=['foo','bar','baz','qux','five','six'];
  const chips=async()=> (await page.getByTestId('blacklist-chip').allInnerTexts()).map(s=>s.replace('×','').trim());
  const pref=async()=> (await(await page.request.get(env.baseUrl+'/api/ui-prefs/waterfall_blacklist')).json()).value;
  for(let i=0;i<words.length;i++){
   await edit(words[i]);
   if(i%2===0){
    const message=i===0?'保存失败（网络异常）':`保存失败（HTTP ${i===2?500:400}）`;
    await expect(page.getByTestId('blacklist-message')).toHaveText(message);
    assert.equal(puts,i+1);
    console.log('SAVE_FAILURE='+JSON.stringify({puts,message:await page.getByTestId('blacklist-message').innerText(),chips:await chips()}));
   }else{
    const expected=words.slice(0,i+1);await expect.poll(pref).toBe(JSON.stringify(expected));
    const actual=await chips();assert.deepEqual(actual,expected);assert.equal(puts,i+1);
    console.log('SAVE_RECOVERY='+JSON.stringify({puts,stored:await pref(),chips:actual}));
   }
  }
  console.log('SAVE_PAGEERRORS='+JSON.stringify(errors));assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();await env.close();}
}
await publicScope();await saveRecovery();console.log('SR7_PROBES: PASS 2/2');

