// B05 M4 seq 693/694/703/704/705/706 ＋ B05-R1：预览缓存（有限、24h、在途共享、无清理入口）。
// 缓存语义全部在 cache.js；本文件用可控时钟与可计数 fetchPreview 逐条钉住方案 §6 的断言。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

const HOUR = 3600 * 1000;

// 可计数取图桩：每次真实上游取图 +1；结果正文长度可指定（用于字节限额）。
function source({ bytes = 4, fail = false } = {}) {
  let calls = 0;
  const seen = [];
  const fetchPreview = async ({ workId, pageKey }) => {
    calls += 1;
    seen.push({ workId, pageKey });
    if (fail) return { ok: false, reason: 'no_source' };
    return { ok: true, body: new Uint8Array(bytes), contentType: 'image/png', origin: 'remote' };
  };
  return { fetchPreview, calls: () => calls, seen };
}

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test('704 已取得即复用：第二次取图不再触上游，返回同一结果', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview });

  const first = await cache.get({ workId: 7 });
  const second = await cache.get({ workId: 7 });
  assert.equal(src.calls(), 1);
  assert.equal(second, first, '命中返回已缓存结果本身');
});

test('694 预取在途时真实取图立即走详情取图，不等普通预取', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview });

  const returned = cache.prefetch({ workId: 7, pageKey: 'p0' });
  assert.equal(returned, undefined, '预取不暴露结果（调用方不等待）');
  await cache.get({ workId: 7, pageKey: 'p0' }); // 详情立即取图，不继续等普通队列
  assert.equal(src.calls(), 2);
});

test('694 预取失败不产生可见状态、不入缓存，下次真实取图重试', async () => {
  let fail = true;
  let calls = 0;
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      if (fail) return { ok: false, reason: 'fetch_failed', outcome: 'timeout' };
      return { ok: true, body: new Uint8Array(4), contentType: 'image/png', origin: 'remote' };
    },
  });

  cache.prefetch({ workId: 9 });
  await new Promise((r) => setTimeout(r, 0)); // 让预取的 Promise 落定
  fail = false;
  await cache.get({ workId: 9 });
  assert.equal(calls, 2, '失败不入缓存，真实取图重试上游');
});

test('705 在途共享：同一 (workId,pageKey) 并发两次只发一次上游', async () => {
  let resolveUpstream;
  let calls = 0;
  const cache = createPreviewCache({
    fetchPreview: () => {
      calls += 1;
      return new Promise((r) => {
        resolveUpstream = () => r({ ok: true, body: new Uint8Array(4), contentType: 'image/png' });
      });
    },
  });

  const a = cache.get({ workId: 11, pageKey: 'p1' });
  const b = cache.get({ workId: 11, pageKey: 'p1' });
  assert.equal(calls, 1, '第二个调用命中在途');
  resolveUpstream();
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ra, rb, '两个调用共享同一结果');
});

test('705 在途键含页身份：不同 pageKey 是两个上游请求', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview });
  await Promise.all([cache.get({ workId: 11, pageKey: 'p0' }), cache.get({ workId: 11, pageKey: 'p1' })]);
  assert.equal(src.calls(), 2);
  assert.deepEqual(src.seen.map((s) => s.pageKey), ['p0', 'p1']);
});

test('所有格：pageKey 缺省与空串同指单页卡，不重复缓存两份', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview });
  await cache.get({ workId: 12 });
  await cache.get({ workId: 12, pageKey: null });
  assert.equal(src.calls(), 1);
});

test('693 条目数限额：超出即逐出最久未用（LRU，非 FIFO）', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview, maxEntries: 2 });

  await cache.get({ workId: 1 });
  await cache.get({ workId: 2 });
  await cache.get({ workId: 1 }); // 命中：1 变最新
  await cache.get({ workId: 3 }); // 触发逐出：应逐 2 留 1、3
  assert.equal(src.calls(), 3);

  await cache.get({ workId: 1 });
  await cache.get({ workId: 3 });
  assert.equal(src.calls(), 3, '1 与 3 仍在缓存');

  await cache.get({ workId: 2 });
  assert.equal(src.calls(), 4, '2 已被逐出，需重新取图');
});

test('693 字节限额：总字节超限即逐出，直到回到限额内', async () => {
  const src = source({ bytes: 10 });
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview, maxEntries: 99, maxBytes: 25 });

  await cache.get({ workId: 1 });
  await cache.get({ workId: 2 });
  await cache.get({ workId: 3 }); // 30 B > 25 B：逐出 1 后 20 B 达标
  assert.equal(src.calls(), 3);

  await cache.get({ workId: 2 });
  assert.equal(src.calls(), 3, '2 仍在');
  await cache.get({ workId: 1 });
  assert.equal(src.calls(), 4, '1 已被逐出');
});

test('B05-R1 TTL 24h：过期即视为未命中并重取；命中不续期', async () => {
  const src = source();
  const c = clock();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview, now: c.now, ttlMs: 24 * HOUR });

  await cache.get({ workId: 21 });
  c.advance(23 * HOUR);
  await cache.get({ workId: 21 }); // 命中
  assert.equal(src.calls(), 1);

  c.advance(2 * HOUR); // 距首次写入 25h：即便其间命中过也不续期
  await cache.get({ workId: 21 });
  assert.equal(src.calls(), 2, 'TTL 自成功写入起算，命中不续期');
});

test('703 无用户清理入口：模块只暴露 get／prefetch／进程退出 clear，无 purge/delete/reset', () => {
  const cache = createPreviewCache({ fetchPreview: async () => ({ ok: false, reason: 'no_source' }) });
  assert.deepEqual(Object.keys(cache).sort(), ['clear', 'get', 'prefetch']);
});

test('706 客户端断开不终止在途：丢弃结果仍在后台完成并入缓存', async () => {
  const src = source();
  const cache = createPreviewCache({ fetchPreview: src.fetchPreview });

  // 客户端「关闭」＝放弃等待，不 await；缓存无取消路径，任务照常完成。
  void cache.get({ workId: 31 });
  await new Promise((r) => setTimeout(r, 0));
  await cache.get({ workId: 31 });
  assert.equal(src.calls(), 1, '在途已完成并落地，后续取图命中');
});

test('失败不入缓存：上游失败原样返回，下一次调用重试', async () => {
  let fail = true;
  const src = source();
  const cache = createPreviewCache({
    fetchPreview: async (arg) => (fail ? { ok: false, reason: 'fetch_failed', outcome: 'timeout' } : src.fetchPreview(arg)),
  });

  const failed = await cache.get({ workId: 41 });
  assert.deepEqual(failed, { ok: false, reason: 'fetch_failed', outcome: 'timeout' });
  fail = false;
  const ok = await cache.get({ workId: 41 });
  assert.equal(ok.ok, true);
  assert.equal(src.calls(), 1, '只在失败后重试了一次');
});
