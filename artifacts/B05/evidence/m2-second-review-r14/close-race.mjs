import assert from 'node:assert/strict';import path from 'node:path';import {pathToFileURL} from 'node:url';
const local=p=>import(pathToFileURL(path.resolve(p)).href);
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');const {chromium,expect}=await local('node_modules/@playwright/test/index.mjs');
const env=await startWaterfallEnv();let browser,release;
try{
 await seedWaterfall(env,{count:12});browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const items=p.locator('[data-testid^="waterfall-item-"]'),state=()=>p.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {items:v.items.length,viewId:v.wf.viewId,version:v.wf.version,blacklistOpen:v.blacklistOpen,error:v.refreshError};});
 const pref=async()=>(await(await fetch(env.baseUrl+'/api/ui-prefs/waterfall_blacklist')).json()).value;
 await p.goto(env.baseUrl);await expect(items).toHaveCount(12);await p.getByTestId('filter-blacklist').click();await expect(p.getByTestId('blacklist-empty')).toBeVisible();await p.getByTestId('blacklist-input').fill('touhou');await p.getByTestId('blacklist-add').click();await expect(items).toHaveCount(0);assert.equal(await pref(),'["touhou"]');
 console.log('BEFORE_DELETE='+JSON.stringify({...await state(),stored:await pref()}));
 let arrived,done;const held=new Promise(r=>release=r),atServer=new Promise(r=>arrived=r),fulfilled=new Promise(r=>done=r);let refreshAfterClear=0,clearing=false;
 p.on('request',r=>{if(clearing&&new URL(r.url()).pathname==='/api/waterfall/refresh')refreshAfterClear++;});
 await p.route('**/api/ui-prefs/waterfall_blacklist',async route=>{if(route.request().method()!=='PUT')return route.continue();const actual=await route.fetch();assert.equal(actual.status(),200);clearing=true;arrived();await held;await route.fulfill({response:actual});done();});
 await p.getByTestId('blacklist-chip').locator('.v-chip__close').click();await atServer;await expect(p.getByTestId('blacklist-empty')).toBeVisible();assert.equal(await pref(),'[]');await p.keyboard.press('Escape');await expect(p.getByTestId('blacklist-modal')).toHaveCount(0);
 console.log('CLOSE_WHILE_TRUE_RESPONSE_HELD='+JSON.stringify({...await state(),stored:await pref()}));release();await fulfilled;await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const fresh=await(await fetch(env.baseUrl+'/api/waterfall')).json();assert.equal(fresh.items.length,12);
 await p.screenshot({path:'D:/tmp/b05-sr13-close-race.png'});
 console.log('AFTER_TRUE_SAVE_RESPONSE='+JSON.stringify({...await state(),stored:await pref(),refreshAfterClear,freshServerItems:fresh.items.length,pageerrors:errors}));
 await expect(items).toHaveCount(12,{timeout:5000});
 console.log('CLOSE_PENDING_SAVE_RECOVERY=PASS');
}finally{if(release)release();if(browser)await browser.close();await env.close();}
