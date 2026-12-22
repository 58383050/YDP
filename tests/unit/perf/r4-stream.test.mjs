import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { metricsOfBatch, metricsOfPair, comparePair } from '../../../src/server/similarity/comparator.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';
const native = createRequire(import.meta.url)('../../../src/server/similarity/native/pair.node');

test('649 one ordered release read keeps earliest round, pending exclusion and artist scope', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  const repo = createCrawlRepository(db);
  for (const batchId of ['a','b','c']) repo.createRound({batchId,kind:'incremental',startedAt:1});
  for (const [roundId,artistId,workId,state] of [[3,9,1,'released'],[1,9,1,'partial_released'],
    [1,7,2,'candidate'],[2,7,2,'released'],[3,7,3,'gate_pending']]) {
    const {id} = repo.recordWork({roundId,artistId,workId,source:'Y',releaseState:'candidate',now:1});
    if(state!=='candidate')repo.setWorkReleaseState(id,state);
  }
  const gates = createGates({repository:repo});
  const {listReleased} = createReleasedFacts({db,gates});
  assert.deepEqual(listReleased().map(r=>[r.workId,r.roundId]),[[1,1],[2,2]]);
  assert.deepEqual(listReleased(7).map(r=>r.workId),[2]);
  assert.deepEqual(listReleased(10),[]);
});

test('681 packed offsets, output overlap and rejected dimensions cannot corrupt other records', () => {
  const a=Buffer.alloc(2072*32), b=Buffer.alloc(a.length,255);
  a.fill(255,2072);
  const out=new Uint32Array(a.buffer,a.byteOffset,128);
  native(a,b,out);
  assert.deepEqual([...out.slice(0,8)],[0,0,768*255,64,1024*255*255,0,0,0]);
  assert.equal(out.at(-4),1024*255*255);
  assert.throws(()=>native(a,b,new Uint32Array(4)),TypeError);
  assert.throws(()=>native(a,b.subarray(1),out),TypeError);
  const large=Buffer.alloc(2072*33);
  assert.throws(()=>native(large,large,new Uint32Array(132)),TypeError);
});

test('683 one read per page per batch, no stale cross-batch cover or failed event',async()=>{
  const frames=await Promise.all(['red','blue','green'].map(background=>
    sharp({create:{width:32,height:32,channels:3,background}}).png().toBuffer()));
  const pairs=Array.from({length:32},(_,i)=>[frames[i%3],frames[(i+1)%3]]);
  assert.deepEqual(await metricsOfBatch(pairs),await Promise.all(pairs.map(p=>metricsOfPair(...p))));
  await assert.rejects(metricsOfBatch([...pairs,pairs[0]]),RangeError);
  const connection=createCoverConnection();
  const reads=[],writes=[],events=[];
  connection.connect({async getCover({workId}) {
    reads.push(workId);
    return workId<=3 ? {ok:true,bytes:frames[workId-1]} : {ok:false};
  }});
  const executor=createPairExecutor({
    repository:{missingPairs:xs=>xs,savePairFacts:xs=>writes.push(...xs)},
    metricsOfPair,metricsOfBatch,comparePair,factsOf:connection.provider.factsOf,
  });
  executor.subscribePairCompleted(e=>events.push(e.peerWorkId));
  const batch=[2,3,4].map(peerWorkId=>({workId:1,peerWorkId}));
  const result=await executor.ensureBatch(batch,{artistId:1,continueOnCoverFailure:true});
  assert.deepEqual(reads,[1,2,3,4]);
  assert.equal(result.skipped.length,1);
  assert.deepEqual(events,[2,3]);
  assert.equal(writes.length,2);
  await assert.rejects(executor.ensureBatch(batch,{artistId:1}),/cover_pending/);
  assert.equal(reads.length,8);
  assert.deepEqual(events,[2,3,2,3]);
});
