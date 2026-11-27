import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const local=p=>import(pathToFileURL(path.resolve(p)).href);
const {createWaterfallEnv}=await local('tests/integration/waterfall/_waterfall-fixture.js');
let close;const env=createWaterfallEnv({after(fn){close=fn;}});
try{
 const artistId=env.seed.artist(),round=env.seed.round(),workId=env.seed.work({source:'Y',sourcePid:500,postedAt:1,tags:null});env.seed.release({roundId:round.id,artistId,source:'Y',workId});
 const text=fs.readFileSync('src/server/waterfall/repository.js','utf8');assert.ok(!/catch\s*\{/.test(text));assert.ok(text.includes('const files = filesByArtist.get(row.artist_id) ?? [];'));
 console.log('REPOSITORY_NO_JSON_CATCH=true');console.log('REPOSITORY_ARRAY_FALLBACK='+JSON.stringify(text.split(/\r?\n/).map((t,i)=>({line:i+1,text:t.trim()})).filter(x=>x.text.includes('filesByArtist.get'))));
 const raw=Map.prototype.get,has=Map.prototype.has,observed=[];let phase;
 Map.prototype.get=function(key){const value=Reflect.apply(raw,this,[key]);const stack=new Error().stack;if(stack.includes('at cardOf')&&stack.includes('/waterfall/repository.js:'))observed.push({phase,key,present:Reflect.apply(has,this,[key]),array:Array.isArray(value),length:value?.length});return value;};
 let cards,noFile,withFile;
 try{
  phase='listCards-no-file';cards=env.repository.listCards();
  phase='reveal-no-file';noFile=env.repository.revealTarget(workId);
  env.seed.localFile({artistId,relPath:'artistA/500 artistA.png',present:1,owned:1});
  phase='reveal-with-file';withFile=env.repository.revealTarget(workId);
 }finally{Map.prototype.get=raw;}
 assert.equal(cards.length,1);assert.deepEqual(cards[0].tags,[]);assert.equal(cards[0].relPath,null);assert.equal(noFile,null);assert.equal(withFile.relPath,'artistA/500 artistA.png');assert.equal(observed.length,3);assert.ok(observed.every(x=>x.present&&x.array));assert.deepEqual(observed.map(x=>x.length),[0,0,1]);
 console.log('ACTUAL_PRIVATE_MAP_READS='+JSON.stringify(observed));console.log('LEGAL_MISSING_TAGS_AND_FILES='+JSON.stringify({tags:cards[0].tags,relPath:cards[0].relPath,noFileTarget:noFile,withFileTarget:withFile}));
 console.log('REPOSITORY_PROBE_COMPLETED');
}finally{await close();}
