import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {fetchCoverBlob} from '../../../src/web/waterfall/cover-api.js';
import {discoverPendingIdentities} from '../../../src/server/identity/startup-discovery.js';

test('746 slow cover bodies leave room for navigation and obsolete reads release their slots', async t => {
  const started = [];
  const hold = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', async (url, {signal}={}) => {
    started.push(url);
    return {ok:true, async blob(){
      if (!url.includes('/99')) await Promise.race([hold.promise,new Promise(resolve=>
        signal?.addEventListener('abort',resolve,{once:true}))]);
      return new Blob(['ok']);
    }};
  });
  const old = new AbortController();
  const requests=Array.from({length:20},(_,i)=>fetchCoverBlob({workId:i+1},{signal:old.signal}));
  await turn();
  try {
    assert.equal(started.length,3);
    old.abort();
    const fresh=fetchCoverBlob({workId:99});
    await turn();
    assert.deepEqual(started.slice(3),['/api/cover/99']);
    assert.equal((await fresh).size,2);
  } finally {
    hold.resolve();
    await Promise.all(requests);
  }
});

test('640 pending identity enumeration and dispatch both yield before draining the catalog', async () => {
  const seen=[], started=[];
  const ticks=[];
  const rows=Array.from({length:120},(_,i)=>({id:i+1}));
  const identityRepo={
    listArtists:()=>rows,listSelection:()=>[120],pendingArtistIds:()=>new Set(),
    getArtistLifetime:()=>0,listAccounts:()=>[],listArtistCandidates:()=>[],countAccounts:()=>0,
  };
  const libraryRepo={getFolder:()=>null,listFiles(id){
    seen.push(id);
    if(seen.length===1)setImmediate(()=>ticks.push(seen.length));
    return [{present:true,rel_path:'yande.re 123.jpg'}];
  }};
  const release=Promise.withResolvers();
  const job=discoverPendingIdentities({identityRepo,libraryRepo,indexed:{direct:[],ready:true},
    splitLocal:async id=>{
      started.push(id);
      if(started.length===1)setImmediate(()=>ticks.push(started.length));
      await release.promise;
      throw Error('fixture stop');
    }});
  job.catch(()=>{});
  for(let i=0;i<500&&started.length<rows.length;i++)await turn();
  await turn();
  release.resolve();
  await assert.rejects(job,/fixture stop/);
  assert.equal(seen[0],120);
  assert.deepEqual(started,seen);
  assert.equal(new Set(started).size,120);
  assert.equal(ticks.length,2);
  assert.ok(ticks.every(n=>n>0 && n<120),JSON.stringify(ticks));
});

import {setupCrawl,createTestEngine} from '../crawl/_crawl-fixture.js';

test('636 receipt warm-up yields, preserves newest facts and ignores rolled-back replacements', async t=>{
  const {db,repository,rounds,scheduler}=setupCrawl(t);
  const round=rounds.openRescanRound();
  const {task}=scheduler.ensureTask({roundId:round.id,artistId:10,scope:'full_history'});
  const append=(sourcePid,work)=>repository.appendTaskEvent({
    taskId:task.id,ts:work,kind:'pair',detail:{source:'Y',sourcePid,pendingWorks:[work]},
  });
  for(let i=1;i<=600;i++)append(i,i);
  let yielded=false;
  setImmediate(()=>{yielded=true;append(1,700)});
  await repository.warmPairReceipts(new AbortController().signal);
  assert.equal(yielded,true);
  assert.equal(repository.listLatestPairReceipts().length,600);
  assert.equal(repository.listPairReceiptsAwaitingCover(1).length,0);
  db.exec('BEGIN');
  append(1,800);
  assert.equal(repository.listPairReceiptsAwaitingCover(800).length,1);
  db.exec('ROLLBACK');
  assert.equal(repository.listPairReceiptsAwaitingCover(800).length,0);
  assert.equal(repository.listPairReceiptsAwaitingCover(700).length,1);
});

test('631 a large rescan backlog rechecks live selection after yielding to foreground I/O', async t=>{
  const crawl=setupCrawl(t);
  for(let i=1;i<=40;i++)crawl.queue.submit(i);
  const claimed=[];
  const claim=crawl.repository.claimNextRescan;
  crawl.repository.claimNextRescan=function(...args){
    const entry=claim.apply(this,args);
    if(entry)claimed.push(entry.artist_id);
    return entry;
  };
  let at;
  setImmediate(()=>{
    at=claimed.length;
    crawl.db.exec('INSERT INTO artist_selection VALUES(40)');
  });
  await createTestEngine(crawl).enqueueRescan();
  await turn();
  assert.ok(at>0 && at<39, String(at));
  assert.equal(claimed[at],40);
  assert.equal(new Set(claimed).size,40);
  assert.equal(claimed.length,40);
});
