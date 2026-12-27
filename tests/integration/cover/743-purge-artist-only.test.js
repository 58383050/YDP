// B06 M3 seq 743 (GM-149): 可指定某个画师手动清理普通封面缓存，非强制清空全站缓存；右键菜单接线实点击。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { startServer } from '../../helpers/server-contract.mjs';
import { purgeArtistCover } from '../../../src/web/waterfall/cover-api.js';
import { onCoverChanged } from '../../../src/web/shell/cover-events.js';
import { loadSfc, renderSfc, byTestId, textOf } from '../../unit/web/_notification-sfc.js';

test('743 POST /api/cover/purge-artist 只清理目标画师缓存且无全站清空路由', async (t) => {
  const srv = await startServer(t);
  const png = await sharp({
    create: { width: 24, height: 24, channels: 3, background: { r: 20, g: 80, b: 140 } },
  }).png().toBuffer();
  fs.writeFileSync(path.join(srv.libraryRoot, 'a11.png'), png);
  fs.writeFileSync(path.join(srv.libraryRoot, 'a22.png'), png);

  const db = srv.openDb();
  const baseTs = 1700000000000;
  const addArtist = (name) => {
    const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(id, name);
    db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(id);
    return id;
  };
  const artist1 = addArtist('PurgeA11');
  const artist2 = addArtist('PurgeA22');
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('c-743', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const seedWork = (artistId, pid, relPath) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', ?, 'available', ?)")
      .run(workId, String(pid), baseTs);
    const versionId = Number(
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '24x24', NULL, ?)")
        .run(workId, String(pid), baseTs).lastInsertRowid,
    );
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)')
      .run(artistId, relPath, versionId);
    return workId;
  };
  const w1 = seedWork(artist1, 101, 'a11.png');
  const w2 = seedWork(artist2, 102, 'a22.png');
  db.close();

  // 通过真实 HTTP 端点生成两画师封面缓存
  assert.equal((await srv.request('GET', `/api/cover/${w1}`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w2}`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w1}?localOnly=1`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?localOnly=1`)).status, 200);

  // 不得存在全站清空路由
  assert.equal((await srv.request('POST', '/api/cover/purge-all', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/cover/clear-all', {})).status, 404);

  // 非法参数 400
  assert.equal((await srv.request('POST', '/api/cover/purge-artist', { artistId: 'bad' })).status, 400);

  // 仅清理 artist1：返回 204，artist1 缓存失效、artist2 缓存保留
  assert.equal((await srv.request('POST', '/api/cover/purge-artist', { artistId: artist1 })).status, 204);
  assert.equal((await srv.request('GET', `/api/cover/${w1}?localOnly=1`)).status, 404);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?localOnly=1`)).status, 200, '其他画师缓存保留');
});

test('743 右键菜单项「清理该画师封面缓存」调用 purgeArtistCover 并广播 artist-purged 事件', async (t) => {
  const notices = [];
  const menuOptions = loadSfc('waterfall/CardContextMenu.vue', {
    sourceWorkHref: () => null,
    openSourceWork: () => {},
    dpyAnchorOf: () => null,
    purgeArtistCover,
    showOperationNotice: (key) => notices.push(key),
  });
  const { vm, tree } = renderSfc(menuOptions, { card: { artistId: 11 }, x: 10, y: 20 });
  const items = byTestId(tree, 'ctx-purge-artist-cover');
  assert.equal(items.length, 1);
  assert.match(textOf(items[0]), /清理该画师封面缓存/);

  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const calls = [];
  const events = [];
  const off = onCoverChanged((e) => events.push(e));
  t.after(off);

  globalThis.fetch = async (url, opts) => {
    calls.push({ url, method: opts.method, body: JSON.parse(opts.body) });
    return { ok: true, status: 204 };
  };
  await vm.purgeArtistCovers();
  assert.deepEqual(calls, [{ url: '/api/cover/purge-artist', method: 'POST', body: { artistId: 11 } }]);
  assert.deepEqual(events, [{ kind: 'artist-purged', artistId: 11 }]);
  assert.deepEqual(notices, ['coverPurged']);

  globalThis.fetch = async () => ({ ok: false, status: 500 });
  assert.equal(await purgeArtistCover(11), false, '失败回执如实返回，不假报成功');
  await vm.purgeArtistCovers();
  assert.equal(notices.at(-1), 'coverPurgeFailed');

  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  assert.equal(await purgeArtistCover(11), false, '网络异常同样返回失败');
});
