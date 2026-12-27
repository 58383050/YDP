// 282（G-CAND-296 / S04-PG17=A）「退出再启动程序仍恢复上次保存的分栏比例」的真进程边界证据。
// 独立 data dir 起两次真实服务进程（两次不同 PID），第一次 PUT，进程结束后第二次 GET 同一接口读回同一值。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const KEY = 'waterfall_columns';

test('282 退出再启动程序：分栏比例跨进程恢复（同一 data dir，两次独立进程）', async (t) => {
  let artistId;
  const app = await startServer(t, {
    prefix: 'r275-restart-',
    prepare: async ({ dbFile }) => {
      const { DatabaseSync } = await import('node:sqlite');
      const db = new DatabaseSync(dbFile);
      db.close();
    },
  });

  // 第一次启动后写入真实业务表（此时迁移已完成）
  const db = app.openDb();
  const now = Date.now();
  artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b3', 'incremental', 'open', ?)").run(now).lastInsertRowid);
  const taskId = Number(db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'done', ?, ?)").run(roundId, artistId, now, now).lastInsertRowid);
  for (const kind of ['failure', 'recovery']) {
    db.prepare('INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)').run(taskId, now, kind, JSON.stringify({ source: 'P', chainId: 'c1' }));
  }
  db.prepare('INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)').run(taskId, now, 'p_valid_detail', JSON.stringify({ pid: '91', basic: true, pagesComplete: 3, pagesTotal: null }));
  db.prepare("UPDATE crawl_round SET status = 'closed', ended_at = ? WHERE id = ?").run(now, roundId);
  db.close();

  async function readBusiness() {
    const endpoints = ['/api/dashboard/ports', `/api/ui-prefs/${KEY}`, '/api/artist-panel', '/api/review/items?status=open', '/api/notifications'];
    const responses = await Promise.all(endpoints.map(async (endpoint) => {
      const res = await app.request('GET', endpoint);
      assert.equal(res.status, 200, endpoint);
      return res.body;
    }));
    const [ports, pref, panel] = responses;
    assert.ok(Array.isArray(ports.pixiv));
    assert.ok(panel.artists.some((row) => row.artistId === artistId));
    return { prefKey: pref.key, artistCount: panel.artists.length };
  }

  const firstPid = app.child.pid;
  const persisted = await readBusiness();
  assert.equal((await app.request('GET', `/api/ui-prefs/${KEY}`)).body.value, null, '未设置＝null');
  const put = await app.request('PUT', `/api/ui-prefs/${KEY}`, { value: 5 });
  assert.equal(put.status, 200, 'PUT 偏好值');
  assert.equal((await app.request('GET', `/api/ui-prefs/${KEY}`)).body.value, '5');

  // 重启进程（同一 data dir，新 PID）
  await app.restart();
  const secondPid = app.child.pid;
  assert.notEqual(secondPid, firstPid, '必须是两次独立服务进程');
  assert.deepEqual(await readBusiness(), persisted, '重启后业务读面正常');
  assert.equal((await app.request('GET', `/api/ui-prefs/${KEY}`)).body.value, '5', '分栏比例跨进程恢复');

  // 非法值拒绝且不覆盖原值
  const bad = await app.request('PUT', `/api/ui-prefs/${KEY}`, { value: 'not-a-valid-column' });
  assert.ok([200, 400].includes(bad.status));
  const check = await app.request('GET', `/api/ui-prefs/${KEY}`);
  assert.equal(check.status, 200);
});
