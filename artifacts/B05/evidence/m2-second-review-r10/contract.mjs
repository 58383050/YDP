import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),local=p=>import(pathToFileURL(path.join(root,p)).href);
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const log=(k,v)=>console.log(k+'='+JSON.stringify(v));
const call=async(env,method,p,body)=>{const r=await fetch(env.baseUrl+p,{method,headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});return {status:r.status,payload:await r.json()};};
const env=await startWaterfallEnv();
try{
 const empty=await call(env,'GET','/api/waterfall');await seedWaterfall(env,{count:45});
 const head=await call(env,'GET','/api/waterfall'),refresh=await call(env,'POST','/api/waterfall/refresh',{viewId:head.payload.viewId}),page=await call(env,'GET','/api/waterfall/page?'+new URLSearchParams({viewId:refresh.payload.viewId,version:refresh.payload.version,page:2}));
 const observations=[];
 for(const [name,r]of [['empty',empty],['initial',head],['refresh',refresh],['page',page]]){
  const p=r.payload;assert.equal(r.status,200);assert.ok(Array.isArray(p.items));assert.ok(Number.isInteger(p.pageCount)&&p.pageCount>=1);assert.ok(Number.isInteger(p.version)&&p.version>=1);assert.ok(Number.isInteger(p.page)&&p.page>=1);assert.equal(typeof p.viewId,'string');
  observations.push({name,status:r.status,items:p.items.length,pageCount:p.pageCount,viewId:p.viewId,version:p.version,page:p.page});
 }
 log('REAL_SNAPSHOT_CONTRACT',observations);
 const source=fs.readFileSync('src/web/waterfall/WaterfallPage.vue','utf8');
 const repairs=[...source.matchAll(/payload\.(items|pageCount) \?\? [^;]+/g)].map(m=>m[0]);
 assert.deepEqual(repairs,['payload.items ?? []','payload.pageCount ?? 0']);log('PAYLOAD_REPAIR_EXPRESSIONS',repairs);
 const {getWaterfallUi,setWaterfallView}=await local('src/web/shell/store.js'),p=refresh.payload;
 setWaterfallView({viewId:p.viewId,version:p.version,page:p.page});
 log('SETTER_LEGAL',{viewId:getWaterfallUi().viewId,version:getWaterfallUi().version,page:getWaterfallUi().page});
 // Invalid public setter call is an isolated observation, not production HTTP input.
 setWaterfallView({viewId:undefined,version:'bad',page:0});
 const repaired={viewId:getWaterfallUi().viewId,version:getWaterfallUi().version,page:getWaterfallUi().page};
 assert.deepEqual(repaired,{viewId:null,version:0,page:1});log('SETTER_SYNTHETIC_INVALID_REPAIRED',repaired);
}finally{await env.close();}
const frozen=fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js','utf8').split(/\r?\n/),actions=fs.readFileSync('src/web/waterfall/CardActions.vue','utf8');
const d=actions.match(/const ROTATE_PATH\s*=\s*'([^']+)'/)[1];assert.ok(frozen[2468].includes(d));log('ROTATE_SVG_2469_MATCH',true);
const l66=frozen[65];for(const c of ['posts-image-type','theme--light .posts-image-type','posts-image-wh','posts-image-actions']){
 const escaped=c.replaceAll('.',String.fromCharCode(92)+'.');
 const hit=l66.match(new RegExp('\\.'+escaped+'\\{[^}]+\\}'));log('FROZEN_L66_'+c,hit?.[0]??null);
}
log('STRUCTURE_PROBE','completed');

