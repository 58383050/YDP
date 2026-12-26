// 689 同图选留、原图优先、重复归并、同发布归同与跨簇连通（真实进程/HTTP/SQLite 黑盒契约）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);
const digest = 'abcdef0123456789'.repeat(2);

function resetCase(srv) {
  const db = srv.openDb();
  db.exec(
    'DELETE FROM similarity_pair; DELETE FROM similarity_cluster_member; DELETE FROM similarity_cluster; DELETE FROM similarity_round_page; DELETE FROM similarity_round;'
    + 'DELETE FROM local_file; DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source;'
    + 'DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;',
  );
  const baseTs = 1700000000000;
  // 不勾选画师，经 artistId 单画师视图读取：避免后台相似轮抢跑（并规避 S 源未启用时 cover/fetcher.js:228 空指针崩溃）。
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Dup689', 'current', 'manual')").run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('dup-689', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  let pid = 100;
  let simRoundId = null;
  let seq = 0;

  const add = (source, key = null, { originUrl = null } = {}) => {
    pid += 1;
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', ?, ?)",
    ).run(workId, source, String(pid), originUrl, pid);
    db.prepare(
      "INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, ?, ?, '800x600', ?, NULL, ?)",
    ).run(workId, source, String(pid), key, baseTs);
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, 'released', ?)",
    ).run(roundId, source, workId, artistId, baseTs);
    return workId;
  };
  const save = (workId, present) => {
    const versionId = db.prepare('SELECT id FROM work_version WHERE work_id = ?').get(workId).id;
    db.prepare('INSERT OR REPLACE INTO local_file (artist_id, rel_path, present, owned, content_key, version_id) VALUES (?, ?, ?, 1, ?, ?)')
      .run(artistId, `${workId}.jpg`, present, digest, versionId);
  };
  const cluster = (...ids) => {
    if (simRoundId == null) {
      seq += 1;
      simRoundId = Number(
        db.prepare(
          "INSERT INTO similarity_round (artist_id, status, related_round_id, created_at, completed_at, completed_seq, reordered) VALUES (?, 'completed', ?, ?, ?, ?, 0)",
        ).run(artistId, roundId, baseTs, baseTs, seq).lastInsertRowid,
      );
    }
    const anchor = ids[0];
    const clusterId = Number(
      db.prepare('INSERT INTO similarity_cluster (round_id, artist_id, anchor_work_id, anchor_page_key) VALUES (?, ?, ?, NULL)')
        .run(simRoundId, artistId, anchor).lastInsertRowid,
    );
    const ins = db.prepare('INSERT INTO similarity_cluster_member (cluster_id, work_id, page_key, qualified_new) VALUES (?, ?, NULL, 1)');
    const insPair = db.prepare(
      "INSERT OR REPLACE INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at) VALUES (?, ?, ?, NULL, ?, NULL, 'match', 'completed', 'new', ?)",
    );
    for (const workId of ids) ins.run(clusterId, workId);
    for (let i = 1; i < ids.length; i += 1) insPair.run(artistId, simRoundId, ids[0], ids[i], baseTs);
  };
  const read = async (strict = 'lenient') => {
    const qs = strict == null ? '' : `&strict=${strict}`;
    const res = await srv.request('GET', `/api/waterfall?artistId=${artistId}${qs}`);
    assert.equal(res.status, 200);
    return res.body.items;
  };
  return { add, save, cluster, read, close: () => db.close() };
}

test('689 同图选留逐级比较，不受发布时间和默认展示优先级影响', async () => {
  const srv = getServer();
  const ctx = resetCase(srv);
  try {
    for (const source of ['S', 'R34', 'G', 'TWITTER', 'D', 'Y', 'P']) {
      const id = ctx.add(source, source === 'P' ? digest.toUpperCase() : digest);
      assert.deepEqual((await ctx.read()).map((card) => card.workId), [id], source);
    }
  } finally {
    ctx.close();
  }
});

test('689 实际在盘原图优先于共享下载态，已删除不抢占，新快照重新选留', async () => {
  const srv = getServer();
  const ctx = resetCase(srv);
  try {
    const p = ctx.add('P', digest);
    const d = ctx.add('D', digest);
    ctx.save(d, 0);
    // 与原 view.buildView()（strict=null）一致：不开启下载状态过滤，验证同图选留优先级。
    const frozen = await ctx.read(null);
    assert.deepEqual(frozen.map((card) => card.workId), [p]);
    ctx.save(d, 1);
    assert.deepEqual((await ctx.read(null)).map((card) => card.workId), [d]);
    assert.equal(frozen[0].workId, p);
  } finally {
    ctx.close();
  }
});

test('689 重复成员的相似关系归入保留页，非同图仍紧邻，纯重复不显示单成员簇', async () => {
  const srv = getServer();
  const ctx = resetCase(srv);
  try {
    const d = ctx.add('D', digest);
    const y = ctx.add('Y', digest);
    ctx.cluster(d, y);
    assert.deepEqual((await ctx.read()).map((c) => [c.workId, c.clusterSize]), [[y, null]]);
    const single = ctx.add('Y');
    const near = ctx.add('D', '1'.repeat(32));
    const p = ctx.add('P', digest);
    ctx.cluster(near, p);
    const cards = await ctx.read();
    assert.equal(cards.length, 3);
    assert.equal(Math.abs(cards.findIndex((c) => c.workId === near) - cards.findIndex((c) => c.workId === p)), 1);
    assert.equal(cards.find((c) => c.workId === single).clusterId, null);
    assert.deepEqual(cards.filter((c) => c.clusterSize === 2).map((c) => c.workId).sort((a, b) => a - b), [near, p].sort((a, b) => a - b));
  } finally {
    ctx.close();
  }
});

test('689 同一发布的明确图片页可归同，作品链接和相似命中不能吞掉其他页', async () => {
  const srv = getServer();
  const ctx = resetCase(srv);
  try {
    const a = ctx.add('D', null, { originUrl: 'https://twitter.com/art/status/123/photo/1' });
    const b = ctx.add('Y', null, { originUrl: '//x.com/art/status/123/photo/1?ref=1' });
    const c = ctx.add('D', null, { originUrl: 'https://x.com/art/status/123/photo/2' });
    const d = ctx.add('Y', null, { originUrl: 'https://x.com/art/status/123' });
    ctx.cluster(a, b, c, d);
    assert.deepEqual((await ctx.read()).map((x) => x.workId).sort((x, y) => x - y), [b, c, d].sort((x, y) => x - y));
  } finally {
    ctx.close();
  }
});

test('689 隐藏的同图连接两个相似簇，保留页只排一次并带上双方的非重复成员', async () => {
  const srv = getServer();
  const ctx = resetCase(srv);
  try {
    const d = ctx.add('D', digest);
    const nearD = ctx.add('D');
    const y = ctx.add('Y', digest);
    const nearY = ctx.add('Y');
    ctx.cluster(d, nearD);
    ctx.cluster(y, nearY);
    const cards = await ctx.read();
    assert.deepEqual(cards.map((c) => c.workId).sort((a, b) => a - b), [nearD, y, nearY].sort((a, b) => a - b));
    assert.ok(cards.every((c) => c.clusterSize === 3 && c.clusterId === cards[0].clusterId));
    assert.ok(cards.every((c) => !('imageEvidence' in c)));
  } finally {
    ctx.close();
  }
});
