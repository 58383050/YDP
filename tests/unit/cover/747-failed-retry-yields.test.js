// B06 M3 seq 747 (GM-305): 失败封面后台退避自动重试且让位前台，不阻塞其他封面生成。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';

test('747 单封面失败不阻塞其他封面，退避重试在后台恢复并发布 COVER_READY', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-747-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 40, height: 40, channels: 3, background: { r: 255, g: 0, b: 0 } },
  }).png().toBuffer();

  let failWork1 = true;
  const scheduledTimers = [];
  const events = [];
  const cache = createCoverCache({ dataDir: dir });

  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async ({ tags }) => {
        const pid = tags.slice(3);
        if (pid === '1' && failWork1) return { ok: false, outcome: 'timeout', works: [] };
        return { ok: true, works: [{ fileUrl: `http://127.0.0.1/${pid}.png` }] };
      },
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => ({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png }),
    scheduleTimer: (fn, ms) => {
      const entry = { fn, ms, cleared: false };
      scheduledTimers.push(entry);
      return entry;
    },
    clearScheduledTimer: (entry) => { if (entry) entry.cleared = true; },
    publish: (e) => events.push(e),
    retryDelayMs: 5000,
    concurrency: 1,
  });

  // 1 失败，但 2 不被阻塞并成功缓存
  const r1 = await generator.getCover({ workId: 1, pageKey: null });
  assert.equal(r1.ok, false);
  const r2 = await generator.getCover({ workId: 2, pageKey: null });
  assert.equal(r2.ok, true);
  assert.equal(cache.has(2, null), true);
  assert.equal(scheduledTimers.length, 1);
  assert.equal(scheduledTimers[0].ms, 5000);

  // 远端恢复后触发后台重试 → workId=1 缓存成功并发布 COVER_READY
  failWork1 = false;
  await scheduledTimers[0].fn();
  await new Promise((resolve) => {
    const check = () => (cache.has(1, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  assert.equal(cache.has(1, null), true);
  assert.ok(events.some((e) => e.workId === 1 && e.pageKey === null));
});

test('747 F03 退避期间重复 schedule 尊重既有退避定时器，不绕过退避立即重跑', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-747-f03-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  let fetches = 0;
  let firstDone;
  const timers = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/1.png' }] }),
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => {
      fetches += 1;
      return { ok: false, status: 0, errorKind: 'connection', headers: {}, body: '' };
    },
    scheduleTimer: (fn) => {
      timers.push(fn);
      firstDone?.();
      return fn;
    },
    concurrency: 1,
  });

  const waitFirst = new Promise((r) => { firstDone = r; });
  generator.schedule({ visible: [{ workId: 1 }] });
  await waitFirst;
  await new Promise((r) => setImmediate(r));
  assert.equal(fetches, 1);

  generator.schedule({ visible: [{ workId: 1 }] });
  await new Promise((r) => setImmediate(r));
  assert.equal(fetches, 1, '重复 schedule 不得绕过既有退避定时器立即重跑');
  assert.equal(timers.length, 1);

  const autoGet = await generator.getCover({ workId: 1 });
  assert.equal(autoGet.ok, false);
  assert.equal(fetches, 1, 'F03 退避期间自动 GET 不得取消既有退避定时器并提前重拉');
  assert.equal(timers.length, 1);
  assert.equal(timers[0].cleared ?? false, false);
});
