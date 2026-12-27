// GM-040：标记只由右键明确设置；滚动/浏览/翻页/刷新不得构成第二条写面。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-752-' });

test('752 标记写入只有右键确认入口：未确认被拒绝，浏览/翻页/刷新均不写 dpy_marker', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
    db.prepare('INSERT INTO artist_selection (artist_id) VALUES (1)').run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (10, 'P', '100', 'p0', 1000)").run();
  } finally {
    db.close();
  }

  // 未确认标记被 400 拒绝。
  const unconfirmed = await srv.request('POST', '/api/waterfall/dpy/mark', { anchorWorkId: 10 });
  assert.equal(unconfirmed.status, 400);
  assert.match(unconfirmed.text, /confirmation_required/);

  // 不存在其他 dpy 写端点。
  for (const [method, urlPath] of [
    ['POST', '/api/waterfall/dpy/scroll'],
    ['POST', '/api/waterfall/dpy/auto-mark'],
    ['PUT', '/api/waterfall/dpy/marker'],
    ['GET', '/api/waterfall/dpy/mark'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' || method === 'PUT' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `禁止第二条写面 ${method} ${urlPath}`);
  }

  // 浏览、翻页、刷新 waterfall 均不写 dpy_marker。
  const view = await srv.request('GET', '/api/waterfall?artistId=1');
  assert.equal(view.status, 200);
  await srv.request('GET', `/api/waterfall/page?viewId=${encodeURIComponent(view.body.viewId)}&version=${view.body.version}&page=1`);
  await srv.request('POST', '/api/waterfall/refresh', { viewId: view.body.viewId, artistId: 1 });

  const dbCheck = srv.openDb({ readOnly: true });
  try {
    assert.equal(dbCheck.prepare('SELECT COUNT(*) AS n FROM dpy_marker').get().n, 0, '浏览/翻页/刷新不得写 dpy_marker');
  } finally {
    dbCheck.close();
  }
});
