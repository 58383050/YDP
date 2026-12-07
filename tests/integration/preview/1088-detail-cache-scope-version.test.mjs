// seq 1088（G-CAND-110）：同账号作用域 + 同 PID 页 + 同版本的有效完整缓存直接复用，
// 不为图片本身额外联网；作用域或版本变化则安全失效；失败不冒充有效缓存。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

test('1088 同作用域同版本命中不联网；作用域/版本变化分别失效', async () => {
  let version = 1;
  let calls = 0;
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      return { ok: true, body: Buffer.from([calls]), contentType: 'image/png' };
    },
    versionOf: () => `v${version}`,
  });
  await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(calls, 1, '有效缓存再次打开不额外联网');

  await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u2' });
  assert.equal(calls, 2, '不同账号作用域隔离');
  await cache.get({ workId: 1, pageKey: 'p1', scope: 'P:u1' });
  assert.equal(calls, 3, '不同页身份隔离');

  version = 2;
  await cache.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(calls, 4, '版本变化后旧缓存安全失效');
});

test('1088 失败不入缓存：下一次打开重试，不冒充有效完整缓存', async () => {
  let calls = 0;
  let fail = true;
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      return fail
        ? { ok: false, reason: 'fetch_failed', outcome: 'connection' }
        : { ok: true, body: Buffer.from([1]), contentType: 'image/png' };
    },
    versionOf: () => 'v1',
  });
  assert.equal((await cache.get({ workId: 2, pageKey: 'p0', scope: 'P:u1' })).ok, false);
  fail = false;
  assert.equal((await cache.get({ workId: 2, pageKey: 'p0', scope: 'P:u1' })).ok, true);
  assert.equal(calls, 2);
  await cache.get({ workId: 2, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(calls, 2, '成功后命中');
});
