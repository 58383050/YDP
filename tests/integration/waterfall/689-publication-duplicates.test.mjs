import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createWaterfallView } from '../../../src/server/waterfall/view.js';

const digest = 'abcdef0123456789'.repeat(2);

function setup(t) {
  const { db, seed, domain } = createWaterfallEnv(t);
  const artistId = seed.artist();
  const roundId = seed.round().id;
  const clusters = [];
  const view = createWaterfallView({
    orderProjection: domain.orderProjection,
    selectedArtistIds: () => [artistId],
    siteOriginOf: () => null,
    similarityOf: () => ({
      getLatestCompletedRound: () => ({ roundId }),
      listClusters: () => clusters,
    }),
  });
  let pid = 100;
  function add(source, key, options = {}) {
    const workId = seed.work({ source, sourcePid: ++pid, postedAt: pid, ...options });
    seed.release({ roundId, artistId, source, workId });
    if (key) db.prepare('UPDATE work_version SET content_key=? WHERE work_id=?').run(key, workId);
    return workId;
  }
  function save(workId, present) {
    const versionId = db.prepare('SELECT id FROM work_version WHERE work_id=?').get(workId).id;
    seed.localFile({ artistId, versionId, relPath: workId + '.jpg', owned: 1, present, contentKey: digest });
  }
  function cluster(...ids) {
    clusters.push({ id: clusters.length + 1, members: ids.map(workId => ({ workId, pageKey: null, qualifiedNew: 1 })) });
  }
  return { add, save, cluster, read: () => view.buildView().items };
}

test('689 同图选留逐级比较，不受发布时间和默认展示优先级影响', t => {
  const { add, read } = setup(t);
  for (const source of ['S', 'R34', 'G', 'TWITTER', 'D', 'Y', 'P']) {
    const id = add(source, source === 'P' ? digest.toUpperCase() : digest);
    assert.deepEqual(read().map(card => card.workId), [id], source);
  }
});

test('689 实际在盘原图优先于共享下载态，已删除不抢占，新快照重新选留', t => {
  const { add, save, read } = setup(t);
  const p = add('P', digest);
  const d = add('D', digest);
  save(d, 0);
  const frozen = read();
  assert.deepEqual(frozen.map(card => card.workId), [p]);
  save(d, 1);
  assert.deepEqual(read().map(card => card.workId), [d]);
  assert.equal(frozen[0].workId, p);
});

test('689 重复成员的相似关系归入保留页，非同图仍紧邻，纯重复不显示单成员簇', t => {
  const { add, cluster, read } = setup(t);
  const d = add('D', digest);
  const y = add('Y', digest);
  cluster(d, y);
  assert.deepEqual(read().map(c => [c.workId, c.clusterSize]), [[y, null]]);
  const single = add('Y');
  const near = add('D', '1'.repeat(32));
  const p = add('P', digest);
  cluster(near, p);
  const cards = read();
  assert.equal(cards.length, 3);
  assert.equal(Math.abs(cards.findIndex(c => c.workId === near) - cards.findIndex(c => c.workId === p)), 1);
  assert.equal(cards.find(c => c.workId === single).clusterId, null);
  assert.deepEqual(cards.filter(c => c.clusterSize === 2).map(c => c.workId).sort(), [near, p]);
});

test('689 同一发布的明确图片页可归同，作品链接和相似命中不能吞掉其他页', t => {
  const { add, cluster, read } = setup(t);
  const a = add('D', null, { originUrl: 'https://twitter.com/art/status/123/photo/1' });
  const b = add('Y', null, { originUrl: '//x.com/art/status/123/photo/1?ref=1' });
  const c = add('D', null, { originUrl: 'https://x.com/art/status/123/photo/2' });
  const d = add('Y', null, { originUrl: 'https://x.com/art/status/123' });
  cluster(a, b, c, d);
  assert.deepEqual(read().map(card => card.workId).sort(), [b, c, d]);
});

test('689 隐藏的同图连接两个相似簇，保留页只排一次并带上双方的非重复成员', t => {
  const { add, cluster, read } = setup(t);
  const d = add('D', digest);
  const nearD = add('D');
  const y = add('Y', digest);
  const nearY = add('Y');
  cluster(d, nearD);
  cluster(y, nearY);
  const cards = read();
  assert.deepEqual(cards.map(c => c.workId).sort(), [nearD, y, nearY]);
  assert.ok(cards.every(c => c.clusterSize === 3 && c.clusterId === cards[0].clusterId));
  assert.ok(cards.every(c => !('imageEvidence' in c)));
});
