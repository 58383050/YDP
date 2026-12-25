// 711/708：页键 p<n> 契约唯一——合法 p<n> 正常受理，非法页键统一被 HTTP 边界拒绝。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-711-' });

test('711 页键解释唯一：cover/reveal/download 跨端点对 p<n> 与非法页键行为一致', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (10, 'P', '100', 'p0', 1000)").run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (10, 'P', '100', 'p12', 1000)").run();
  } finally {
    db.close();
  }

  // 非法页键在 reveal 端点不得误匹配到 p0 或 p12。
  for (const invalidKey of ['p', 'pX', 'q1', 'p-1', 'p1.5', '12', 'P0']) {
    const revealRes = await srv.request('POST', '/api/waterfall/reveal', { workId: 10, pageKey: invalidKey });
    assert.equal(revealRes.status, 404, `reveal 非法 pageKey=${invalidKey} 不得命中`);

    const coverRes = await srv.request('GET', `/api/cover/10?pageKey=${encodeURIComponent(invalidKey)}&localOnly=1`);
    assert.equal(coverRes.status, 404, `cover 非法 pageKey=${invalidKey} 不得命中`);
  }

  // 下载请求对非法页键或不存在页不伪造成功创建任务。
  for (const invalidKey of ['p', 'pX', 'q1']) {
    const dlRes = await srv.request('POST', '/api/download/request', { workId: 10, pageKey: invalidKey });
    assert.equal(dlRes.status, 400, `download 非法 pageKey=${invalidKey} 必须返回 400`);
  }
  const history = await srv.request('GET', '/api/download/panel');
  assert.equal(history.status, 200);
  assert.deepEqual(history.body.running, []);
});
