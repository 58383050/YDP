import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createBacklinkIndex} from '../../../src/server/platform/works/backlink-index.js';

test('594 startup backlink pages seek by row id without repeatedly sorting the source index', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE work_source(id INTEGER PRIMARY KEY, source TEXT, work_id INTEGER, origin_url TEXT,
    UNIQUE(source,work_id));
    WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 800)
    INSERT INTO work_source SELECT i, CASE WHEN i%3=0 THEN 'P' WHEN i%3=1 THEN 'Y' ELSE 'D' END,
      i, 'https://www.pixiv.net/artworks/' || i FROM n;
    UPDATE work_source SET origin_url='https://pixiv.net/artworks/1' WHERE id=800;`);
  const plans = [];
  const index = createBacklinkIndex({
    exec: sql => db.exec(sql),
    prepare(sql) {
      const statement = db.prepare(sql);
      if (statement.columns().some(col => col.name === 'originUrl')) {
        plans.push(...db.prepare('EXPLAIN QUERY PLAN ' + sql).all(0).map(row => row.detail));
      }
      return statement;
    },
  });
  await index.warm(new AbortController().signal);
  assert.equal(index.lookup('1').work_id, 1);
  assert.equal(index.lookup('3'), undefined);
  assert.equal(index.lookup('799').work_id, 799);
  assert.ok(plans.some(line => line.includes('INTEGER PRIMARY KEY')), plans.join(', '));
  assert.ok(!plans.some(line => line.includes('TEMP B-TREE')));
});

import {createDetailQueue} from '../../../src/server/preview/detail-queue.js';
import {createHdFetcher} from '../../../src/server/preview/hd.js';
import {createSitePorts} from '../../../src/server/platform/site-ports.js';
import {migrate} from '../../../src/server/db.js';
import {setImmediate as tick} from 'node:timers/promises';
import {createRequire} from 'node:module';

test('94/95 site admission yields before grant, never stalls behind two granted transfers', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  t.mock.timers.enable({apis:['Date','setTimeout'], now:1000});
  const sites = createSitePorts({db, credentials: () => ({cookies:'fixture'})});
  const events = [], started = [];
  const held = Promise.withResolvers();
  const hd = createHdFetcher({
    factsOf: id => ({versions:[{source:'Y',sourcePid:String(id)}]}),
    priority:{pick:()=> 'Y'},
    clients: () => ({async fetchPosts({tags}) {
      started.push(tags);
      if (started.length <= 2) await held.promise;
      return {ok:false,outcome:'http_502'};
    }}),
    runSite: (source, job, category, onlyPort, options) => sites.run(source, job,
      {...options,category,onlyPort,get tier(){return options.tierOf();}}),
  });
  const q = createDetailQueue({fetchDetail:args=>hd.fetchPreview(args,args.tierOf),
    diagnostics:{scheduleEvent:(_,action,data)=>{if(action==='finish') events.push(data);}}});
  const jobs = [1,2,3,4].map(workId=>q.open({workId}));
  assert.equal(q.status({workId:1}).upstreamStarted,true);
  assert.equal(q.status({workId:4}).state,'waiting_admission');
  assert.deepEqual(started,['id:1']);
  t.mock.timers.tick(800);
  await tick();
  assert.deepEqual(started,['id:1','id:4']);
  t.mock.timers.tick(800);
  await tick();
  assert.deepEqual(started,['id:1','id:4','id:3']);
  held.resolve();
  t.mock.timers.tick(800);
  assert.ok((await Promise.all(jobs)).every(v=>v.outcome==='http_502'));
  assert.deepEqual(started,['id:1','id:4','id:3','id:2']);
  assert.deepEqual(events.sort((a,b)=>a.workId-b.workId).map(x=>x.waitMs),[0,2400,1600,800]);
  assert.ok(events.every(x=>!x.ok && x.totalMs>=x.waitMs && x.outcome==='http_502'));
});

test('681 indexed fingerprints preserve order, validate all offsets before publishing', () => {
  const compare = createRequire(import.meta.url)('../../../src/server/similarity/native/pair.node');
  const bytes = Buffer.alloc(2072*2);
  bytes.fill(255,2072);
  const out = new Uint32Array(8);
  assert.throws(()=>compare(bytes,new Uint16Array([0,1,0,2]),out),TypeError);
  assert.ok(out.every(x=>x===0));
  assert.throws(()=>compare(bytes,new Uint16Array(3),out),TypeError);
  compare(bytes,new Uint16Array([1,1,0,1]),out);
  assert.deepEqual([...out],[1024*255*255,0,0,0,0,0,768*255,64]);
});

import {createAccountHealthWiring} from '../../../src/server/wiring/account-health.js';
test('150 archive facts are read once per probe pass and refreshed next time', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  migrate(db);
  let reads = 0;
  const services = createAccountHealthWiring({db,repo:{
    listAllAccounts:()=>[1,2,3].map(id=>({id, artist_id:id})),
    listEvents(kind) {
      assert.equal(kind,'archive_confirmed');
      return [{subject:'account:' + ++reads}];
    },
  }});
  await services.runDueProbes();
  assert.equal(reads,1);
  await services.runDueProbes();
  assert.equal(reads,2);
});

import {createPairExecutor} from '../../../src/server/similarity/executor.js';
test('683 a full hot batch commits and emits before yielding to waiting I/O', async () => {
  let committed=0, events=0, observed;
  const executor = createPairExecutor({
    repository:{missingPairs:pairs=>pairs,savePairFacts(rows){committed=rows.length;}},
    factsOf:()=>[{coverState:'available'},{coverState:'available'}],
    metricsOfBatch: inputs=>inputs.map(()=>({})), comparePair:()=> 'no_match',
  });
  executor.subscribePairCompleted(()=>events++);
  setImmediate(()=>{observed=[committed,events];});
  await executor.ensureBatch(Array.from({length:32},(_,i)=>({workId:1,peerWorkId:2+i})));
  assert.deepEqual(observed,[32,32]);
});

import sharp from 'sharp';

for (const mode of ['progress','stall','drip']) {
  test('94 Y/D body ' + mode + ' keeps an absolute cap and idle deadline', async t => {
    const bytes = await sharp({create:{width:4,height:4,channels:3,background:'red'}}).png().toBuffer();
    t.mock.timers.enable({apis:['setTimeout','Date'],now:5000});
    let stream, ended = false;
    const url='http://127.0.0.1/image';
    t.mock.method(globalThis,'fetch',async (_, {signal}) => {
      signal.addEventListener('abort',()=>stream.error(signal.reason));
      const response = new Response(new ReadableStream({start(controller){stream=controller;}}));
      Object.defineProperty(response,'url',{value:url});
      return response;
    });
    const hd=createHdFetcher({
      factsOf:()=>({versions:[{source:'D',sourcePid:'1'}]}),priority:{pick:()=> 'D'},
      runSite:(_,job)=>job({kind:'direct'}),
      clients:()=>({fetchPosts:async()=>({ok:true,works:[{fileUrl:url}]})}),
    });
    const job=hd.fetchPreview({workId:1}).finally(()=>{ended=true;});
    await tick();
    for(let i=0;i<5;i++){
      t.mock.timers.tick(10000);
      await tick();
      if (ended) break;
      if (mode==='progress' && i===2) {
        stream.enqueue(bytes.subarray(i));
        stream.close();
        break;
      }
      if(mode!=='stall')stream.enqueue(bytes.subarray(i,i+1));
      await tick();
    }
    const result=await job;
    if(mode==='progress')assert.deepEqual(Buffer.from(result.body??[]),bytes);
    else {
      assert.equal(result.outcome,'timeout');
      assert.equal(Date.now()-5000,mode==='stall'?20000:50000);
    }
  });
}

import {createPreviewCache} from '../../../src/server/preview/cache.js';
test('94 promoted Y/D prefetch shares its actual grant without a second transfer', async () => {
  const held = Promise.withResolvers();
  let calls = 0;
  const hd = createHdFetcher({
    factsOf:()=>({versions:[{source:'Y',sourcePid:'1'}]}),priority:{pick:()=> 'Y'},
    clients:()=>({fetchPosts:()=>{calls++;return held.promise;}}),
  });
  const cache = createPreviewCache(hd);
  const q=createDetailQueue({fetchDetail:cache.get});
  cache.prefetch({workId:1});
  const promoted=q.open({workId:1});
  assert.equal(q.status({workId:1}).phase,'fetching');
  held.resolve({ok:false,outcome:'http_429'});
  assert.equal((await promoted).outcome,'http_429');
  assert.equal(calls,1);
});
