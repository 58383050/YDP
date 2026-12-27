// 1066-0106：P 站无同尺寸小版且响应不含文件大小时，选择必须走安全流式；
// 生产链＝真实 Pixiv 适配器响应 → 卡片解析 → 下载域 → 真实流式取件（本地假站点）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { activateSession, invalidateSession } from '../../../src/server/platform/sessions.js';
import { listenFree } from '../_listen.js';

test('1066 未知尺寸不得按小文件走 30s 全缓冲', async () => {
  const { selectDownloadVersion } = await import('../../../src/server/download/source-selection.js');
  const selected = selectDownloadVersion({ url: 'https://i.pximg.net/img-original/a_p0.png' });
  assert.equal(selected.lossy, false);
  assert.equal(selected.stream, true);
});

test('1066 P 生产链：真实适配器无尺寸响应 → stream=1，取件带 Pixiv Referer', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06e-'));
  const seen = [];
  let pageCalls = 0;
  const imageBytes = await sharp({
    create: { width: 1700, height: 770, channels: 3, background: { r: 1, g: 2, b: 3 } },
  })
    .png()
    .toBuffer();
  const server = http.createServer((req, res) => {
    seen.push({ url: req.url, referer: req.headers.referer, cookie: req.headers.cookie });
    if (req.url === '/ajax/illust/9301/pages') {
      pageCalls += 1;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          body: [
            {
              urls: { original: 'https://i.pximg.net/img-original/img/9301_p0.png' },
              width: 4000,
              height: 3000,
            },
          ],
        }),
      );
      return;
    }
    if (req.url === '/img-original/img/9301_p0.png') {
      res.writeHead(200, { 'content-length': imageBytes.length, 'content-type': 'image/png' });
      res.end(imageBytes);
      return;
    }
    res.writeHead(404).end();
  });
  const port = await listenFree(server);
  const origin = `http://127.0.0.1:${port}`;
  t.after(() => server.close());

  // 原件原图地址落在 i.pximg.net；离线测试只把该主机映射到本地假站点，不改响应事实。
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const raw = typeof input === 'string' ? input : input.url;
    if (raw.startsWith('https://i.pximg.net/')) {
      return realFetch(`${origin}${new URL(raw).pathname}`, init);
    }
    return realFetch(input, init);
  };
  t.after(() => {
    globalThis.fetch = realFetch;
  });

  const client = createPixivClient({ origin });
  activateSession({
    platform: 'P',
    accountUid: 'acct-p',
    username: 'p-user',
    cookies: 'PHPSESSID=fixture',
    activatedAt: 1,
  });
  t.after(() => invalidateSession('P'));

  const db = openDatabase(':memory:');
  migrate(db);
  const repo = createDownloadRepository(db);
  const domain = createDownloadWiring({
    db,
    dataDir: dir,
    library: { repo: { getFolder: () => null, listFiles: () => [], listAllFiles: () => [], upsertFile: () => {} }, pathConfig: { root: () => dir } },
    identityRepo: { listArtists: () => [{ id: 1 }], currentSourceNames: () => ({}), currentName: () => '画师甲' },
    waterfallOf: () => ({
      cardsOf: () => [
        {
          workId: 9301,
          pageKey: 'p0',
          artistId: 1,
          sources: [{ source: 'P', sourcePid: '9301', status: 'ok' }],
        },
      ],
    }),
    clients: () => client,
    clock: () => 1700000000000,
    concurrency: 1,
  });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const created = await domain.requestCard({ workId: 9301, pageKey: 'p0' });
  assert.deepEqual(
    Object.keys(domain).sort(),
    ['abortForArtist', 'cardStatesOf', 'history', 'panel', 'redownload', 'requestCard', 'restore', 'start'],
    '生产域返回面只留生产读者消费的能力，不带仅测试用的停止面',
  );
  assert.equal(created.created, true);
  assert.equal(created.task.stream, 1, 'P 无尺寸必须走流式');
  assert.equal(created.task.lossy, 0);
  assert.equal(pageCalls, 1, '请求经 Pixiv 适配器取页');

  domain.start();
  for (let i = 0; i < 200; i += 1) {
    if (repo.getTask(created.task.id).status === 'completed') break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  const done = repo.getTask(created.task.id);
  assert.equal(done.status, 'completed');
  const pageHit = seen.find((entry) => entry.url === '/ajax/illust/9301/pages');
  assert.equal(pageHit.cookie, 'PHPSESSID=fixture');
  const imageHit = seen.find((entry) => entry.url === '/img-original/img/9301_p0.png');
  assert.equal(imageHit.referer, `${origin}/`, '生产接线注入 Pixiv Referer，传输层不写死站点头');
  assert.deepEqual(fs.readFileSync(path.join(dir, done.target_rel_path)), imageBytes);
});
