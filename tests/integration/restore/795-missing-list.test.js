// 795：无本地文件清单读取面——按 owned/present 事实标记无本地文件项，保留编号/来源链接与可确定历史；
// 旧版已在盘而新版缺失时，recorded 仍为 true（真实瀑布流投影联动）。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, serveRestore, pngCard, goodImage } from './_fixture.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';

const cards = () => [
  pngCard({ workId: 8601, owned: 1, present: 1, downloadState: 'downloaded', relPath: '画师甲/8601 p0 画师甲.png' }),
  pngCard({ workId: 8602 }),
  pngCard({ workId: 8603, owned: 1, present: 0, downloadState: 'deleted', relPath: '画师甲/3/8603 p0 画师甲.png' }),
];

test('795 无本地文件清单保留编号/来源链接并按实际情况标记历史状态（无死字段）', async (t) => {
  const f = restoreFixture(t, { cards: cards() });
  const call = await serveRestore(t, f);
  const body = await (await call('GET', '/api/restore/missing')).json();

  assert.deepEqual(body.items.map((i) => i.workId), [8602, 8603]);
  assert.deepEqual(Object.keys(body.items[0]).sort(), [
    'artistId', 'artistName', 'pageKey', 'recorded', 'sources', 'thumbnailAvailable', 'workId',
  ]);
  assert.deepEqual(body.items.map((i) => i.recorded), [false, true]);
  assert.deepEqual(Object.keys(body.items[0].sources[0]).sort(), ['originUrl', 'source', 'sourcePid']);
  assert.equal(body.items[0].sources[0].originUrl, 'https://www.pixiv.net/artworks/8201');
});

test('795/804 真实瀑布流投影：存在旧版已知本地文件而新版缺失时 recorded 为 true', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  const workId = env.seed.work({ source: 'P', sourcePid: 8601, pages: 1, originUrl: 'https://www.pixiv.net/artworks/8601' });
  env.seed.release({ roundId, artistId, workId, source: 'P' });
  const relPath = 'artist/8601 p0 artist.png';
  fs.mkdirSync(path.join(env.dir, 'artist'));
  fs.writeFileSync(path.join(env.dir, relPath), await goodImage());
  env.seed.localFile({ artistId, relPath, versionId: env.seed.versionIdOf(workId, 'p0'), present: 1, owned: 1 });
  env.db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, 'P', '8601', '1900x800', 'p0', 'pages_response', ?)").run(workId, env.clock() + 1);
  const { restore } = createDownloadWiring({
    db: env.db,
    dataDir: env.dir,
    library: { repo: env.libraryRepo, pathConfig: { root: () => env.dir } },
    identityRepo: env.identityRepo,
    waterfallOf: () => env.repository,
    clients: () => null,
    clock: env.clock,
  });
  const call = await serveRestore(t, { restore });
  const { items: [missing] } = await (await call('GET', '/api/restore/missing')).json();
  assert.equal(missing.workId, workId);
  assert.equal(missing.recorded, true);
});
