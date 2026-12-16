// seq 92 / GM-196（CLOSING-29 F-04 r8）：先失败的封面或正式原图已进入共享池等待后，
// 同口冷却被后到的 429 延长；此时释放另一合格口的槽位也不得提前授槽重发。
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
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

const START = 1_796_688_000_000;
const FIRST_RETRY_MS = 6_000;
const SECOND_429_AT_MS = 7_000;
const LATER_RETRY_MS = 60_000;
const EXTENDED_DEADLINE_MS = SECOND_429_AT_MS + LATER_RETRY_MS;

function tagged(options) {
  return {
    ...options,
    egress: undefined,
    headers: { ...options.headers, 'x-fixture-port': String(options.egress?.port) },
  };
}

async function runPoolWaitExtension(first) {
  const second = first === 'cover' ? 'original' : 'cover';
  let now = START;
  const png = await sharp({
    create: { width: 1700, height: 770, channels: 3, background: '#8899aa' },
  }).png().toBuffer();
  const requests = [];
  const release = {
    cover: Promise.withResolvers(),
    original: Promise.withResolvers(),
  };
  const bothRequested = Promise.withResolvers();
  const server = http.createServer(async (req, res) => {
    const kind = req.url.slice(1);
    const requestedBefore = requests.some((entry) => entry.kind === kind);
    requests.push({ kind, port: Number(req.headers['x-fixture-port']), at: now - START });
    if (requests.length === 2) bothRequested.resolve();
    if (!requestedBefore) {
      const seconds = await release[kind].promise;
      res.writeHead(429, { 'Retry-After': String(seconds) }).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const db = openDatabase(':memory:');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-r8-pool-wait-'));
  try {
    migrate(db);
    const artistId = Number(db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
    const workId = Number(db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
    const repo = createDownloadRepository(db);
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
    const pool = createPortPool({ now: () => now });
    for (const port of [7911, 7912]) {
      pool.setQualification(port, { ...FULL, cookies: 'fixture' });
    }
    const timers = { cover: null, original: null };
    const coverWritten = Promise.withResolvers();
    const cover = createCoverGenerator({
      cache: {
        read: () => null,
        has: () => false,
        write() {
          coverWritten.resolve();
        },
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
      scheduleTimer: (fn, ms) => {
        timers.cover = { fn, ms };
        return null;
      },
      clearScheduledTimer: () => {},
      concurrency: 1,
    });
    const transfer = createHttpTransfer({
      pool,
      accountUidOf: () => 'u1',
      openSink: (entry) => createOriginalSink({ root, relPath: entry.target_rel_path }),
      verifyStreamed: assertOriginalFileAdmission,
      getStream: (url, options) => httpStream(url, tagged(options)),
    });
    const originalSettled = [Promise.withResolvers(), Promise.withResolvers()];
    let transitions = 0;
    const worker = createDownloadWorker({
      repo,
      transfer,
      rootOf: () => root,
      libraryRepo: { upsertFile() {} },
      clock: () => now,
      runEpoch: 1,
      schedule: (fn, ms) => {
        timers.original = { fn, ms };
      },
      cooldownRemaining: (port) => pool.cooldownRemaining(port),
      onTaskSettled: () => originalSettled[transitions++].resolve(),
    });
    const failures = {
      cover: cover.getCover({ workId, pageKey: null }),
      original: originalSettled[0].promise,
    };
    worker.start();
    await bothRequested.promise;
    assert.deepEqual(requests.map(({ port }) => port), [7911, 7911], '两个任务先占用同一口');

    release[first].resolve(FIRST_RETRY_MS / 1000);
    await failures[first];
    assert.equal(timers[first].ms, FIRST_RETRY_MS, '先失败任务按 6 秒排期');

    now = START + FIRST_RETRY_MS;
    const acquire = pool.acquire;
    async function occupy(port, count) {
      const held = [];
      for (let i = 0; i < count; i += 1) {
        held.push(await acquire({
          kind: 'image', category: 'original', tier: 'download', accountUid: 'u1', batchCount: 0,
        }, { onlyPort: port }).wait);
      }
      return held;
    }
    const alt = await occupy(7912, 3);
    const primary = await occupy(7911, 2);
    const entered = Promise.withResolvers();
    pool.acquire = (task, options) => {
      const handle = acquire(task, options);
      if (task.kind === 'image') entered.resolve(handle);
      return handle;
    };

    timers[first].fn();
    const handle = await entered.promise;
    assert.equal(handle.position(), 0);
    assert.equal(requests.length, 2);
    assert.equal(pool.cooldownRemaining(7911), 0);

    now = START + SECOND_429_AT_MS;
    release[second].resolve(LATER_RETRY_MS / 1000);
    await failures[second];
    assert.equal(pool.cooldownRemaining(7911), LATER_RETRY_MS, '后到 429 把同口冷却延长到 67 秒');

    alt[0].release({ ok: true });
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(requests.length, 2, '同口冷却未到期前不得从另一合格口提前重发');

    now = START + EXTENDED_DEADLINE_MS;
    alt[1].release({ ok: true });
    await (first === 'cover' ? coverWritten.promise : originalSettled[1].promise);
    assert.deepEqual(requests.at(-1), { kind: first, port: 7911, at: EXTENDED_DEADLINE_MS },
      '延长后的冷却到期才允许重发');
    if (first === 'original') {
      assert.equal(repo.getTask(task.id).status, 'completed');
      assert.deepEqual(fs.readFileSync(path.join(root, 'artist', 'original.png')), png);
    }
    for (const grant of [...primary, ...alt.slice(2)]) grant.release({ ok: true });
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test('1098 封面先 429 入共享池、原图后 429 延长同口冷却：不得提前从另一口重发', async () => {
  await runPoolWaitExtension('cover');
});

test('1098 原图先 429 入共享池、封面后 429 延长同口冷却：不得提前从另一口重发', async () => {
  await runPoolWaitExtension('original');
});
