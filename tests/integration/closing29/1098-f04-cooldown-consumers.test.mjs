// seq 92 / GM-196（CLOSING-29 F-04）：429 冷却期限内，封面与正式下载两条生产路径
// 都不得授槽，也不得换口重发；重试只按池登记的剩余冷却期限排期。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import sharp from 'sharp';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { httpGet, httpStream } from '../../../src/server/platform/http-get.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

const COOLDOWN_MS = 30000;

async function withServer(handler, fn) {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    return await fn(server);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

function portTaggedGet(options) {
  return {
    ...options,
    egress: undefined,
    headers: { ...options.headers, 'x-fixture-port': String(options.egress?.port) },
  };
}

test('1098 封面 429 在冷却期限内不授槽，排队封面不得拿到同一口', async (t) => {
  let now = 1_796_688_000_000;
  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: '#8899aa' },
  }).png().toBuffer();
  const requests = [];
  let release429 = null;
  const gate = new Promise((resolve) => {
    release429 = resolve;
  });

  await withServer(async (req, res) => {
    requests.push({ port: Number(req.headers['x-fixture-port']), at: now });
    if (requests.length === 1) {
      await gate;
      res.writeHead(429, { 'Retry-After': String(COOLDOWN_MS / 1000) }).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
  }, async (server) => {
    const imageUrl = `http://127.0.0.1:${server.address().port}/cover.png`;
    const pool = createPortPool({ now: () => now });
    pool.setQualification(7911, { ...FULL, cookies: 'fixture' });
    const held = [];
    for (let i = 0; i < 2; i += 1) {
      held.push(await pool.acquire({
        kind: 'image', category: 'preview', tier: 'background', accountUid: 'u1', batchCount: 0,
      }).wait);
    }
    t.after(() => {
      for (const grant of held) grant.release();
    });

    const fetcher = createCoverFetcher({
      priority: { pick: () => 'P' },
      clients: () => ({
        fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: imageUrl }] }),
        fetchPosts: async () => ({ ok: false, outcome: 'http_404', works: [] }),
      }),
      session: () => ({ cookies: 'fixture', accountUid: 'u1' }),
      readBytes: () => {
        throw new Error('ENOENT');
      },
      pool,
      fetchRemote: (url, options) => httpGet(url, portTaggedGet(options)),
    });
    const facts = (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    });

    const first = fetcher.fetchCover(facts(1), 'background');
    while (requests.length === 0) await new Promise((resolve) => setTimeout(resolve, 2));
    const second = fetcher.fetchCover(facts(2), 'background');
    release429();

    const firstResult = await first;
    assert.equal(firstResult.retryable, true);
    assert.equal(firstResult.retryAfterMs, COOLDOWN_MS, '429 头进入池冷却并回传剩余期限');
    assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), [], '冷却期内该口不可授槽');

    let secondSettled = false;
    second.then(() => {
      secondSettled = true;
    }, () => {
      secondSettled = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(secondSettled, false, '排队封面在冷却期限内不得拿到同一口');
    assert.equal(requests.length, 1, '冷却期限内不得重发');

    now += COOLDOWN_MS;
    held.shift().release();
    const secondResult = await second;
    assert.equal(secondResult.ok, true);
    assert.equal(requests.length, 2, '冷却到期后才允许下一次取图');
    assert.equal(requests[1].at, 1_796_688_000_000 + COOLDOWN_MS);
  });
});

test('1098 封面 429 的自动重试排期不早于池登记的冷却期限', async () => {
  let now = 1_796_688_000_000;
  const pool = createPortPool({ now: () => now });
  pool.setQualification(7911, { ...FULL, cookies: 'fixture' });
  const scheduled = [];
  const generator = createCoverGenerator({
    cache: {
      read: () => null, has: () => false, write() {}, purgeArtist() {},
    },
    factsOf: (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: 'https://fixture.invalid/1.png' }] }),
    }),
    session: () => ({ cookies: 'fixture', accountUid: 'u1' }),
    readBytes: () => {
      throw new Error('ENOENT');
    },
    pool,
    fetchRemote: async () => ({ ok: false, status: 429, headers: { retryAfter: '30' }, body: '' }),
    scheduleTimer: (fn, ms) => {
      scheduled.push(ms);
      return null;
    },
    clearScheduledTimer: () => {},
    concurrency: 1,
  });

  const result = await generator.getCover({ workId: 1, pageKey: null, tier: 'background' });
  assert.equal(result.ok, false);
  assert.deepEqual(scheduled, [COOLDOWN_MS], '重试等待冷却期限，不以固定 5 秒换口重发');
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), [], '冷却登记在唯一权威池中');
  now += COOLDOWN_MS;
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }).map((entry) => entry.port), [7911], '到期才解冷');
});

test('1098 正式下载 429 在冷却期限内不改口重发，重试等待池冷却期限', async (t) => {
  let now = 1_796_688_000_000;
  const png = await sharp({
    create: { width: 1700, height: 770, channels: 3, background: '#8899aa' },
  }).png().toBuffer();
  const requests = [];

  await withServer((req, res) => {
    const port = Number(req.headers['x-fixture-port']);
    requests.push({ port, at: now, path: req.url });
    if (port === 7911 && requests.filter((entry) => entry.port === 7911).length === 1) {
      res.writeHead(429, { 'Retry-After': new Date(now + COOLDOWN_MS).toUTCString() }).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
  }, async (server) => {
    const db = openDatabase(':memory:');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-f04-download-'));
    t.after(() => {
      db.close();
      fs.rmSync(root, { recursive: true, force: true });
    });
    migrate(db);
    const artistId = Number(db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
    const workId = Number(db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
    const repo = createDownloadRepository(db);
    const task = repo.createTask({
      artistId,
      workId,
      pageIndex: 0,
      url: `http://127.0.0.1:${server.address().port}/original.png`,
      targetRelPath: 'artist/original.png',
      stream: 1,
      ext: 'png',
      runEpoch: 1,
      now,
    });
    const pool = createPortPool({ now: () => now });
    for (const port of [7911, 7912]) {
      pool.setQualification(port, { ...FULL, cookies: 'fixture' });
    }
    const transfer = createHttpTransfer({
      pool,
      accountUidOf: () => 'u1',
      openSink: (entry) => createOriginalSink({ root, relPath: entry.target_rel_path }),
      verifyStreamed: assertOriginalFileAdmission,
      getStream: (url, { egress, ...options }) => httpStream(url, portTaggedGet({ ...options, egress })),
    });
    const timers = [];
    const settled = [Promise.withResolvers(), Promise.withResolvers()];
    let transitions = 0;
    const worker = createDownloadWorker({
      repo,
      transfer,
      rootOf: () => root,
      libraryRepo: { upsertFile() {} },
      clock: () => now,
      runEpoch: 1,
      schedule: (fn, ms) => {
        timers.push({ fn, ms });
      },
      onTaskSettled: () => settled[transitions++].resolve(),
    });
    worker.start();
    await settled[0].promise;

    const failed = repo.getTask(task.id);
    assert.equal(failed.status, 'failed');
    assert.equal(failed.last_error, 'download_http_429');
    assert.equal(timers.length, 1);
    assert.equal(timers[0].ms, COOLDOWN_MS, '重试必须等待平台冷却期限，而不是固定 3 秒');
    assert.deepEqual(requests.map((entry) => entry.port), [7911], '冷却期限内不得改口重发');

    now += COOLDOWN_MS - 1;
    assert.equal(requests.length, 1, '冷却未满不得重发');
    now += 1;
    timers.shift().fn();
    await settled[1].promise;

    const final = repo.getTask(task.id);
    assert.equal(final.status, 'completed');
    assert.deepEqual(requests.map((entry) => entry.port), [7911, 7911]);
    assert.equal(requests[1].at, 1_796_688_000_000 + COOLDOWN_MS);
    assert.equal(fs.existsSync(path.join(root, final.target_rel_path)), true);
  });
});

test('1098 缓冲取件 429 同样登记冷却并回传剩余期限', async () => {
  let now = 1_796_688_000_000;
  const pool = createPortPool({ now: () => now });
  pool.setQualification(7911, { ...FULL, cookies: 'fixture' });
  const transfer = createHttpTransfer({
    pool,
    accountUidOf: () => 'u1',
    get: async () => ({ ok: false, status: 429, headers: { retryAfter: '30' }, body: '' }),
  });
  const error = await transfer({ id: 1, url: 'https://i.pximg.net/a.png', stream: 0 }).then(
    () => null,
    (err) => err,
  );
  assert.equal(error?.message, 'download_http_429');
  assert.equal(error?.retryAfterMs, COOLDOWN_MS);
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), [], '缓冲路径同样不得绕过冷却');
});
