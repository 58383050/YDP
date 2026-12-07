// seq 95/99/1088 / G-CAND-101/110：版本/内容键变化时，旧版本在途结果不得写成新版本缓存；
// 详情队列的在途键也必须包含版本。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { previewVersionOf } from '../../../src/server/preview/version.js';
import { controlledFetch, deferred } from '../../unit/preview/_detail-helpers.js';

test('1088 旧版本在途结果不得被记为新版本缓存', async () => {
  let version = 'v1';
  let calls = 0;
  const gate = deferred();
  const cache = createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      if (calls === 1) return gate.promise;
      return { ok: true, body: Buffer.from([calls]), contentType: 'image/png' };
    },
    versionOf: () => version,
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1' };
  const inflight = cache.get(args);
  version = 'v2';
  gate.resolve({ ok: true, body: Buffer.from([1]), contentType: 'image/png' });
  await inflight;
  const next = await cache.get(args);
  assert.equal(calls, 2, '新版本必须重新取图');
  assert.deepEqual([...next.body], [2], '不得复用旧版本字节');
});

test('1088 详情队列在途键包含版本，新版本不等待旧版本任务', () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const v1 = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1', version: 'v1' });
  const v2 = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1', version: 'v2' });
  assert.equal(src.calls.length, 2);
  src.calls[0].resolve({ ok: true });
  src.calls[1].resolve({ ok: true });
  return Promise.all([v1, v2]);
});

test('1088 生产版本键包含内容键', () => {
  const base = {
    versions: [{ source: 'P', sourcePid: '1', content_key: 'aaa', status: 'ok' }],
  };
  const changed = {
    versions: [{ source: 'P', sourcePid: '1', content_key: 'bbb', status: 'ok' }],
  };
  assert.notEqual(previewVersionOf(base), previewVersionOf(changed));
});
