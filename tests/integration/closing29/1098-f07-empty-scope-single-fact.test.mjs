// seq 95/99/1088 / G-CAND-101/105/110（CLOSING-29 F-07）：同一请求只有一份授权键与
// 实际凭据；空作用域不得在出网边界重新询问当前会话，也不得冒用端口凭据。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

function pixivHd({ seen, sessionReads }) {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'port-cookie' });
  return createHdFetcher({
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
        return { ok: true, pages: [{ originUrl: 'https://example.test/1.png' }] };
      },
    }),
    session: () => {
      sessionReads.count += 1;
      return { cookies: 'session-cookie', accountUid: 'u1' };
    },
    readBytes: () => Buffer.alloc(0),
    pool,
    detailChannel: createDetailChannel({ pool }),
  });
}

test('1098 空作用域不重读会话、不使用端口凭据', async () => {
  const seen = [];
  const sessionReads = { count: 0 };
  const hd = pixivHd({ seen, sessionReads });
  const result = await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: '' });
  assert.equal(result.ok, false);
  assert.equal(sessionReads.count, 0, '出网边界不得重新询问当前会话');
  assert.deepEqual(seen, [], '空授权不得冒用端口凭据出网');
});

test('1098 非空作用域只按入队账号选口，不读当前会话', async () => {
  const seen = [];
  const sessionReads = { count: 0 };
  const hd = pixivHd({ seen, sessionReads });
  await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(sessionReads.count, 0);
  assert.deepEqual(seen, [{ cookies: 'port-cookie', port: 7911 }]);
});
