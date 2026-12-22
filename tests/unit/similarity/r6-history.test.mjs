import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalPairKey, necessaryPairs, planPairs } from '../../../src/server/similarity/pairing.js';

test('683 dense history excludes reversed pairs but keeps holes at word boundaries, failed pairs and new pages',()=>{
  const cards=Array.from({length:67},(_,i)=>({workId:1+(i>>1),pageKey:String(i%2),qualifiedNew:1}));
  const pairs=necessaryPairs({requiredPages:cards,peerPages:cards});
  const holes=new Set([0,1,30,31,32,33,62,63,64,65,pairs.length-1]);
  const history=pairs.map(({workId,pageKey,peerWorkId,peerPageKey},i)=>({
    workId:peerWorkId,pageKey:peerPageKey,peerWorkId:workId,peerPageKey:pageKey,
    pairState:holes.has(i)?'failed':'completed',
  }));
  history.push({...history[0],workId:9001,pairState:'completed'},history[2]);
  const skipped=new Set([canonicalPairKey(pairs[32])]);
  const expected=pairs.filter((_,i)=>holes.has(i)&&i!==32);
  const batches=[...planPairs({cards,previousFacts:history,skipped,batchSize:32}).pending];
  assert.ok(batches.some(batch=>batch.length===0));
  assert.ok(batches.every(batch=>batch.length<=32));
  assert.deepEqual(batches.flat(),expected);
  assert.deepEqual(planPairs({cards,previousFacts:history,skipped}).pending,expected);
});
