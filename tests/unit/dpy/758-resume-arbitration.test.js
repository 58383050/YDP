// GM-122：DPY 恢复仲裁与未就绪提供方保护（黑盒进程/HTTP/SQLite 契约）。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-758-' });

function seedWork(db) {
  db.prepare("INSERT OR IGNORE INTO artist (id, source_names, status) VALUES (7, '{}', 'confirmed')").run();
  db.prepare('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (7)').run();
  db.prepare("INSERT OR IGNORE INTO account (id, artist_id, platform, account_uid, status) VALUES (1, 7, 'P', 'u1', 'active')").run();
  db.prepare('INSERT OR IGNORE INTO work (id, created_at) VALUES (1, 100)').run();
  db.prepare("INSERT OR IGNORE INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (1, 'P', '100', 'p0', 100)").run();
}

test('758 DPY mark 在未注入逐账号提供方时返回类型化 503，不写伪 marker 或半截计算', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    seedWork(db);
  } finally {
    db.close();
  }

  const res = await srv.request('POST', '/api/waterfall/dpy/mark', { confirmed: true, anchorWorkId: 1 });
  assert.equal(res.status, 503);
  assert.match(res.text, /dpy_account_provider_unavailable/);

  const checkDb = srv.openDb({ readOnly: true });
  try {
    assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM dpy_marker').get().n, 0);
    assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 0);
    assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM dpy_target').get().n, 0);
  } finally {
    checkDb.close();
  }
});

test('758 恢复：重启保留两条 running target 与已落账号事实，不写伪 marker', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    seedWork(db);
    db.prepare("INSERT OR IGNORE INTO account (id, artist_id, platform, account_uid, status) VALUES (2, 7, 'P', 'u2', 'active')").run();
    db.prepare("INSERT INTO dpy_computation (id, decision_seq, status, created_at) VALUES (1, 1, 'running', 1000)").run();
    db.prepare("INSERT INTO dpy_target (computation_id, artist_id, platform, anchor_work_id, anchor_posted_at, boundary_work_id, status, decision_seq) VALUES (1, 7, 'P', 1, 100, NULL, 'running', 1)").run();
    db.prepare("INSERT INTO dpy_computation (id, decision_seq, status, created_at) VALUES (2, 2, 'running', 1001)").run();
    db.prepare("INSERT INTO dpy_target (computation_id, artist_id, platform, anchor_work_id, anchor_posted_at, boundary_work_id, status, decision_seq) VALUES (2, 7, 'P', 1, 100, NULL, 'running', 2)").run();
    db.prepare("INSERT INTO dpy_account_result (computation_id, artist_id, platform, account_uid, ok, reason) VALUES (2, 7, 'P', 'u1', 1, NULL)").run();
  } finally {
    db.close();
  }

  await srv.restart();
  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200);

  const checkDb = srv.openDb({ readOnly: true });
  try {
    const targets = checkDb.prepare('SELECT computation_id, decision_seq, status FROM dpy_target ORDER BY decision_seq').all();
    assert.equal(targets.length, 2);
    assert.equal(targets[0].decision_seq, 1);
    assert.equal(targets[1].decision_seq, 2);
    const saved = checkDb.prepare("SELECT account_uid, ok FROM dpy_account_result WHERE computation_id = 2 AND account_uid = 'u1'").get();
    assert.equal(saved?.ok, 1, '已落成功账号事实必须保留');
    assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM dpy_marker').get().n, 0, '未完成全账号门槛不得写 marker');
  } finally {
    checkDb.close();
  }
});
