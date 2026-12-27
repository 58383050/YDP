// seq 92 / GM-196（CLOSING-29 F-04 r9）：正式原图先按 429 排期，重试真正派发时两个合格口
// 都暂时冷却；此时不得丢弃原口约束走普通授槽，否则会在原口延长冷却期内从另一口提前重发。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { httpGet, httpStream } from '../../../src/server/platform/http-get.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

const START = 1_796_688_000_000;
const FIRST_429_MS = 6_000;
const EXTEND_AT_MS = 7_000;
const LATER_429_MS = 60_000;
const OTHER_429_MS = 2_000;
const DEADLINE_MS = EXTEND_AT_MS + LATER_429_MS;

function tagged(options) {
  return {
    ...options,
    egress: undefined,
    headers: { ...options.headers, 'x-fixture-port': String(options.egress?.port) },
  };
}

test('1098 全口暂冷却后正式原图重试仍受原口延长冷却约束，不得从另一口提前重发', { timeout: 30000 }, async (t) => {
  let now = START;
  const png = await sharp({
    create: { width: 1700, height: 770, channels: 3, background: '#8899aa' },
  }).png().toBuffer();
  const requests = [];
  const pending = [];
  const server = http.createServer((req, res) => {
    const kind = req.url.slice(1);
    const record = { kind, port: Number(req.headers['x-fixture-port']), at: now - START };
    requests.push(record);
    pending.push({ ...record, res, taken: false });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const db = openDatabase(':memory:');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-r9-exhaustion-'));
  let repo;

  async function waitFor(kind) {
    for (;;) {
      const entry = pending.find((item) => item.kind === kind && !item.taken);
      if (entry) {
        entry.taken = true;
        return entry;
      }
      await new Promise((resolve) => setTimeout(resolve, 2));
    }
  }

  function respond(entry, status, seconds, body) {
    if (status === 429) {
      entry.res.writeHead(429, { 'Retry-After': String(seconds) }).end();
      return;
    }
    entry.res.writeHead(status, { 'Content-Type': 'image/png', 'Content-Length': body.length }).end(body);
  }

  async function untilTask(id, predicate) {
    for (;;) {
      const task = repo.getTask(id);
      if (predicate(task)) return task;
      await new Promise((resolve) => setTimeout(resolve, 2));
    }
  }

  try {
    migrate(db);
    const artistId = Number(db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
    const workId = Number(db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
    const otherWorkId = Number(db.prepare('INSERT INTO work(created_at) VALUES (2)').run().lastInsertRowid);
    repo = createDownloadRepository(db);
    const task = repo.createTask({
      artistId,
      workId,
      pageIndex: 0,
      url: `${origin}/original`,
      targetRelPath: 'artist/original.png',
      stream: 1,
      ext: 'png',
      runEpoch: 1,
      now,
    });
    const filler = repo.createTask({
      artistId,
      workId: otherWorkId,
      pageIndex: 0,
      url: `${origin}/filler`,
      targetRelPath: 'artist/filler.png',
      stream: 1,
      ext: 'png',
      runEpoch: 1,
      now,
    });
    const pool = createPortPool({ now: () => now });
    pool.setQualification(7911, { ...FULL, cookies: 'fixture' });
    pool.setQualification(7912, { ...FULL, cookies: 'other', cookieAccountUid: 'u2' });
    const downloadTimers = [];
    const transfer = createHttpTransfer({
      pool,
      accountUidOf: entry => entry.id === filler.id ? 'u2' : 'u1',
      openSink: (entry) => createOriginalSink({ root, relPath: entry.target_rel_path }),
      verifyStreamed: assertOriginalFileAdmission,
      getStream: (url, options) => httpStream(url, tagged(options)),
    });
    const worker = createDownloadWorker({
      repo,
      transfer,
      rootOf: () => root,
      libraryRepo: { upsertFile() {} },
      clock: () => now,
      runEpoch: 1,
      concurrency: 1,
      schedule: (fn, ms) => {
        downloadTimers.push({ fn, ms });
      },
      cooldownRemaining: (port) => pool.cooldownRemaining(port),
    });
    const cover = createCoverGenerator({
      cache: {
        read: () => null,
        has: () => false,
        write() {},
        purgeArtist() {},
      },
      factsOf: () => ({
        workId,
        artistId,
        pageKey: null,
        relPath: null,
        versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
      }),
      priority: { pick: () => 'P' },
      clients: () => ({
        fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: `${origin}/cover` }] }),
      }),
      session: () => ({ cookies: 'fixture', accountUid: 'u1' }),
      pool,
      fetchRemote: (url, options) => httpGet(url, tagged(options)),
      scheduleTimer: () => null,
      clearScheduledTimer: () => {},
      concurrency: 1,
    });

    worker.start();
    const firstOriginal = await waitFor('original');
    assert.equal(firstOriginal.port, 7911, '正式原图先占用 7911');
    respond(firstOriginal, 429, FIRST_429_MS / 1000);
    await untilTask(task.id, (row) => row.status === 'failed');
    assert.equal(repo.getTask(task.id).last_error, 'download_http_429');
    assert.deepEqual(downloadTimers.map(({ ms }) => ms), [FIRST_429_MS], '按 429 期限排下一次尝试');

    const fillerRequest = await waitFor('filler');
    assert.equal(fillerRequest.port, 7912, '原口冷却期间另一任务从 7912 出发');

    now = START + FIRST_429_MS;
    downloadTimers[0].fn();
    assert.equal(repo.getTask(task.id).status, 'pending', '重试已排定但执行位仍被占满');

    const coverResult = cover.getCover({ workId, pageKey: null, tier: 'background' });
    const coverRequest = await waitFor('cover');
    assert.equal(coverRequest.port, 7911, '原口冷却到期后封面从 7911 出发');

    now = START + EXTEND_AT_MS;
    respond(coverRequest, 429, LATER_429_MS / 1000);
    await coverResult;
    assert.equal(pool.cooldownRemaining(7911), LATER_429_MS, '后到的 429 把 7911 冷却延到 67 秒');

    respond(fillerRequest, 429, OTHER_429_MS / 1000);
    await untilTask(filler.id, (row) => row.status === 'failed');
    const exhausted = await untilTask(task.id, (row) => row.last_error === 'download_no_eligible_port');
    assert.equal(exhausted.status, 'failed');
    assert.equal(pool.cooldownRemaining(7912), OTHER_429_MS, '另一口也在短冷却内');
    assert.deepEqual(downloadTimers.slice(-1).map(({ ms }) => ms), [3000], '无口可用按执行器最短间隔重排');

    now = START + 10_000;
    downloadTimers.at(-1).fn();
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.deepEqual(
      requests.filter(({ kind }) => kind === 'original').map(({ port }) => port),
      [7911],
      '原口冷却未到期前不得从另一口重发',
    );
    assert.equal(downloadTimers.at(-1).ms, 57_000, '下一次尝试按原口剩余冷却排期，而不是 3 秒轮询');

    now = START + DEADLINE_MS;
    downloadTimers.at(-1).fn();
    const retried = await waitFor('original');
    assert.deepEqual(
      { kind: retried.kind, port: retried.port, at: retried.at },
      { kind: 'original', port: 7911, at: DEADLINE_MS },
      '延长冷却到期后才由原口重发',
    );
    respond(retried, 200, null, png);
    const final = await untilTask(task.id, (row) => row.status === 'completed');
    assert.deepEqual(fs.readFileSync(path.join(root, 'artist', 'original.png')), png);
    assert.equal(final.last_error, null);
    assert.deepEqual(
      requests.filter(({ kind }) => kind === 'original').map(({ port }) => port),
      [7911, 7911],
      '正式原图全程只走原口',
    );
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('1098 封面全口暂冷却时同样保留原口约束', async () => {
  let now = START;
  const pool = createPortPool({ now: () => now });
  for (const port of [7911, 7912]) {
    pool.setQualification(port, { ...FULL, cookies: 'fixture' });
  }
  const image = {
    kind: 'image', category: 'cover', tier: 'background', accountUid: 'u1', batchCount: 0,
  };
  const primary = await pool.acquire(image, { onlyPort: 7911 }).wait;
  pool.setQualification(7912, { ...FULL, cookies: 'other', cookieAccountUid: 'u2' });
  primary.release({ ok: false, outcome: 'http_429', retryAfter: '60' });
  const alternate = await pool.acquire({ ...image, accountUid: 'u2' }, { onlyPort: 7912 }).wait;
  alternate.release({ ok: false, outcome: 'http_429', retryAfter: '5' });
  assert.equal(pool.cooldownRemaining(7911), 60_000);
  assert.equal(pool.cooldownRemaining(7912), 5_000);

  const fetcher = createCoverFetcher({
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => {
        throw new Error('不得在无口可用时发请求');
      },
    }),
    session: () => ({ cookies: 'fixture', accountUid: 'u1' }),
    readBytes: () => {
      throw new Error('ENOENT');
    },
    pool,
    fetchRemote: async () => {
      throw new Error('不得在无口可用时发请求');
    },
  });
  const result = await fetcher.fetchCover({
    workId: 1,
    artistId: 1,
    pageKey: null,
    relPath: null,
    versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
  }, 'background', undefined, 7911);
  assert.equal(result.ok, false);
  assert.equal(result.retryable, true);
  assert.equal(result.retryPort, 7911, '全口暂冷却后原口约束不得丢失');
  assert.equal(pool.cooldownRemaining(7912), 5_000);
});
