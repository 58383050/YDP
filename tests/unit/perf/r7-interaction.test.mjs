import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedReading } from '../../integration/library/640-scale-fixture.mjs';
import * as credits from '../../../src/server/identity/coop-credits.js';

function directory(t, close) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r275-r7-'));
  t.after(() => { close?.(); rmSync(dir, { recursive:true, force:true, maxRetries:5 }); });
  return dir;
}

test('归属投影按已提交快照共享，外连接写、同连接写、事务回滚不会串号', t => {
  const file = path.join(directory(t, () => { peer.close(); db.close(); }), 'accounts.db');
  const db = new DatabaseSync(file);
  const peer = new DatabaseSync(file);
  db.exec('CREATE TABLE owners(id INTEGER); INSERT INTO owners VALUES(2)');
  let scans = 0;
  const repo = {
    listSocieties: () => [],
    classifiedSources: () => new Set(['Y']),
    listAllAccounts() {
      scans++;
      return db.prepare("SELECT id artist_id, 'Y' platform, 'reader' display_name FROM owners").all();
    },
  };
  const read = credits.cooperationReader(db, repo);
  const owner = () => read()({source:'Y',tags:['reader','friend'],types:{reader:'artist',friend:'artist'}}, 1, null)?.mainArtistId;
  for (let i=0; i<200; i++) assert.equal(owner(), 2);
  assert.equal(scans, 1);
  peer.exec('UPDATE owners SET id=3');
  assert.equal(owner(), 3);
  db.exec('BEGIN; UPDATE owners SET id=4');
  assert.equal(owner(), 4);
  db.exec('ROLLBACK');
  assert.equal(owner(), 3);
  db.exec('UPDATE owners SET id=5');
  assert.equal(owner(), 5);
  peer.exec('INSERT INTO owners VALUES(6)');
  assert.equal(owner(), undefined);
});

test('侧栏 SSE 连发只补读一次，补读期间发生变化仍读取最后一次状态', async () => {
  const { streamRefresh } = await import('../../../src/web/shell/stream-wiring.js');
  const reads = [];
  const refresh = streamRefresh(() => {
    const t = Promise.withResolvers();
    reads.push(t);
    return t.promise;
  });
  const first = refresh();
  const pending = Array.from({length:300},refresh);
  assert.equal(reads.length,1);
  reads[0].resolve(1);
  await first;
  assert.equal(reads.length,2);
  const last = refresh();
  reads[1].resolve(2);
  assert.deepEqual(await Promise.all(pending), Array(300).fill(2));
  assert.equal(reads.length,3);
  reads[2].resolve(3);
  assert.equal(await last,3);
});

test('低缓存详情在两张慢图之后仍可完成，重复打开不多取，坏图不入缓存', async t => {
  const { createServer } = await import('node:http');
  const { once } = await import('node:events');
  const { default:sharp } = await import('sharp');
  const { createHdFetcher } = await import('../../../src/server/preview/hd.js');
  const { createPreviewCache } = await import('../../../src/server/preview/cache.js');
  const { createDetailQueue } = await import('../../../src/server/preview/detail-queue.js');
  const { imagePicker } = await import('../../../src/server/waterfall/display-source.js');
  const image = await sharp({create:{width:180,height:240,channels:3,background:'navy'}}).png().toBuffer();
  const calls = new Map();
  const hold = Promise.withResolvers();
  const server = createServer(async (req, res) => {
    const id = Number(req.url.slice(1));
    calls.set(id, (calls.get(id) ?? 0)+1);
    if (id < 3) await hold.promise;
    res.writeHead(200, {'Content-Type':'image/png'});
    res.end(id === 33 ? image.subarray(0,16) : image);
  });
  server.listen(0, '127.0.0.1');
  await once(server,'listening');
  t.after(() => { hold.resolve(); server.close(); server.closeAllConnections(); });
  const origin = 'http://127.0.0.1:'+server.address().port;
  const hd = createHdFetcher({
    factsOf: id => ({ versions:[{source:'Y',sourcePid:id}] }),
    priority: { pick:imagePicker(['Y']) },
    clients: () => ({ origin, fetchPosts: async ({tags}) => ({
      ok:true, works:[{fileUrl:origin+'/'+tags.slice(3)}],
    }) }),
  });
  const cache = createPreviewCache(hd);
  const queue = createDetailQueue({fetchDetail:cache.get,readCached:a=>cache.get(a,{cachedOnly:true})});
  const open = workId => queue.open({workId});
  const slow = [open(1),open(2)];
  const samples = [];
  for(let id=3;id<=32;id++){
    const before = performance.now();
    const result = await open(id);
    samples.push(performance.now()-before);
    assert.equal(result.ok,true);
    assert.ok(image.equals(result.body));
    assert.equal((await open(id)).ok,true);
    assert.equal(calls.get(id),1);
  }
  hold.resolve();
  for (const result of await Promise.all(slow)) assert.equal(result.ok,true);
  assert.equal((await open(33)).ok,false);
  assert.equal(cache.get({workId:33},{cachedOnly:true}),null);
  console.log('controlled 30/30',JSON.stringify(samples));
});

test('首屏在只读线程投影，分页冻结在主线程，退出拒绝待处理请求', async t => {
  const life = new AbortController();
  const dir = directory(t, () => life.abort());
  await seedReading(dir);
  const { createViewReader, createPanelReader } = await import('../../../src/server/wiring/view-reader.js');
  const db = new DatabaseSync(path.join(dir,'r275.db'));
  try {
    const { createRoundStore } = await import('../../../src/server/similarity/round-store.js');
    const rounds = createRoundStore(db);
    const {roundId} = rounds.startRound({artistId:1,cards:[]});
    const reused = rounds.startRound({artistId:1,get cards(){ assert.fail('materialized a reused round'); }});
    assert.equal(reused.roundId,roundId);
    assert.equal(reused.reused,true);
  } finally { db.close(); }
  const panel = createPanelReader(path.join(dir,'r275.db'),life.signal);
  const list = await panel.list({ q:'' });
  assert.equal(list.artists[0].artistId,1);
  assert.deepEqual(list.artists[0].tasks,[]);
  assert.equal((await panel.failures()).size,0);
  const read = createViewReader({ dbFile:path.join(dir,'r275.db'), libraryRoot:path.join(dir,'library') }, life.signal);
  const { createWaterfallView } = await import('../../../src/server/waterfall/view.js');
  const view = createWaterfallView({ projectView:read });
  const pending = view.buildView({artistId:1});
  assert.ok(pending instanceof Promise);
  const first = await pending;
  assert.equal(first.total, 160);
  assert.equal(first.items.length, 40);
  const second = view.seekPage({viewId:first.viewId,version:first.version,page:2});
  assert.equal(second.items.length,40);
  assert.notEqual(second.items[0].workId,first.items[0].workId);
  // 473/486：不能仅删除 Worker 的仓储依赖而静默丢弃归属。下一快照读新事实，已冻结的页不变。
  const { createAttributionRepository } = await import('../../../src/server/attribution/repository.js');
  const writer = new DatabaseSync(path.join(dir,'r275.db'));
  try {
    writer.exec(`INSERT INTO artist(id,source_names,status) VALUES(2,'{}','confirmed');
      UPDATE work_meta SET tags_json='{"tags":[],"types":{}}' WHERE work_id=160`);
    const repo = createAttributionRepository(writer);
    repo.upsertAttribution(701, { yid:'160', mainArtistId:2 });
    assert.deepEqual((await read([null,2])).map(card => card.workId), [160]);
    assert.equal((await read([null,1])).length, 159);
    assert.equal(view.itemsOf(first.viewId).length, 160);
    repo.upsertAttribution(701, { pLinkState:'disputed' });
    assert.deepEqual(await read([null,2]), []);
    assert.equal((await read([null,1])).length, 160);
  } finally { writer.close(); }
  assert.equal(await view.buildView({viewId:'missing', artistId:1}), null);
  const next = view.buildView({artistId:1});
  life.abort();
  await assert.rejects(next, { name:'AbortError' });
  await assert.rejects(view.buildView(), { name:'AbortError' });
});

test('Rust 归属索引保留发布顺序、社团晋升、参与去重和下载请求子集', async () => {
  const {createRequire} = await import('node:module');
  const native = createRequire(import.meta.url)('../../../src/server/native/projection.node');
  const artists = new Map(), works = new Map();
  const rows = [21,22,23,24,25].map((workId,i)=>({
    workId,artistId:i%2+1,
    facts:{pid:String(workId),mainArtistId:i%2+1,participants:[3,3,2]},
  }));
  native.inventory(rows,new Set([21,22,23,24]),(row,position)=>({row,position}),artists,works);
  const ids=(id,related)=>native.candidates(id,related,artists.get(id)??[],new Set(['21','24']),works)
    .map(x=>x.row.workId);
  assert.deepEqual(ids(3,false),[21,24]);
  assert.deepEqual(ids(3,true),[22,23]);
  assert.deepEqual(ids(2,false),[21,22,24]);
  assert.deepEqual(ids(2,true),[23]);
  assert.deepEqual(native.participants([4,5],[4,1],[1,5,2],2,5),[4,1,2]);
  assert.throws(()=>native.pages([{clusterSize:0}],40),TypeError);
  assert.throws(()=>native.inventory(null),TypeError);
});
