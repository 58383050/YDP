// seq 95/99/1088（F-07）：授权作用域在请求边界采样一次并贯穿详情出网；版本在完成时
// 与发起时不一致的旧结果不得写入缓存（显式版本请求同样适用）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

test('1088 显式版本在途结果在权威版本变化后不得写入缓存', async () => {
  let current = 'v1';
  let calls = 0;
  const writes = [];
  const gate = deferred();
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      if (calls === 1) return gate.promise;
      return { ok: true, body: Buffer.from([calls]), contentType: 'image/png' };
    },
    versionOf: () => current,
    store: {
      read: () => null,
      write: (key, entry) => writes.push({ key, version: entry.version }),
      remove: () => {},
    },
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1', version: 'v1' };
  const inflight = cache.get(args);
  current = 'v2';
  gate.resolve({ ok: true, body: Buffer.from([1]), contentType: 'image/png' });
  await inflight;
  assert.deepEqual(writes, [], '旧版本在途结果不得写入任何缓存键');
  await cache.get(args);
  assert.equal(calls, 2, '下一次必须重新取图');
});

test('1088 详情出网使用入队时采样的作用域账号，不重读当前会话', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'cookie-u1' });
  pool.setQualification(7912, { ...FULL, cookieAccountUid: 'u2', cookies: 'cookie-u2' });
  const seen = [];
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async (_pid, options) => {
        seen.push({ cookies: options.cookies, port: options.egress?.port });
        return { ok: false, outcome: 'http_429', retryAfter: '30' };
      },
    }),
    session: () => ({ cookies: 'cookie-u2', accountUid: 'u2' }),
    readBytes: () => Buffer.alloc(0),
    pool,
    detailChannel: createDetailChannel({ pool }),
  });

  const result = await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(result.outcome, 'http_429');
  assert.deepEqual(seen, [{ cookies: 'cookie-u1', port: 7911 }]);
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), []);
  assert.equal(pool.detailPorts({ accountUid: 'u2' })[0]?.port, 7912, '不得牵连另一账号端口');
});
