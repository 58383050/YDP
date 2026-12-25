// /api/library* 路由集成用例（587/588/568）+ §5.1 端点枚举 + repair 结构。
// 进程/HTTP/SQLite 黑盒行为契约测试（零 src/server/ 内部导入与源码正则扫描）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, startMockHttp, startServer } from '../../helpers/server-contract.mjs';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const getServer = createSharedServer(before, after, { prefix: 'r275-lib-routes-' });

async function resetLibrary(srv) {
  for (const name of fs.readdirSync(srv.libraryRoot)) {
    fs.rmSync(path.join(srv.libraryRoot, name), { recursive: true, force: true });
  }
  const res = await srv.request('POST', '/api/library/rescan');
  assert.equal(res.status, 200);
}

function makeFolder(root, folderName, files) {
  const dir = path.join(root, folderName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

function sha256(abs) {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

function listTree(root) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push({ rel: r, hash: sha256(path.join(dir, e.name)) });
    }
  };
  walk(root, '');
  return out;
}

function seedManagedArtist(db, label) {
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'current', 'manual', 0)").run(artistId, label);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  return artistId;
}

test('568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const a = seedManagedArtist(db, '568-A');
  const b = seedManagedArtist(db, '568-B');
  const scopeOf = (id) => db.prepare('SELECT artist_id FROM artist_fetch_scope WHERE artist_id = ?').get(id) ?? null;
  const scopeBefore = [scopeOf(a), scopeOf(b)];
  assert.ok(scopeBefore.every((s) => s !== null));

  // (1) 勾选或取消后，抓取任务集合与抓取记录前后快照差集为 0
  assert.equal((await srv.request('POST', `/api/artists/${a}/selection`, { selected: true })).status, 200);
  assert.deepEqual([scopeOf(a), scopeOf(b)], scopeBefore);
  assert.equal((await srv.request('POST', `/api/artists/${a}/selection`, { selected: false })).status, 200);
  assert.deepEqual([scopeOf(a), scopeOf(b)], scopeBefore);

  // (2) 未勾选画师仍持续抓取（仍在抓取集合、可观察到）
  assert.notEqual(scopeOf(a), null, '被取消勾选者仍在抓取');
  assert.notEqual(scopeOf(b), null);
  assert.equal(db.prepare('SELECT 1 FROM artist_selection WHERE artist_id = ?').get(a) ?? null, null);
});

test('587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get('画师甲').artist_id;
  const row = db.prepare('SELECT id, rel_path, owned, present FROM local_file WHERE artist_id = ?').get(artistId);

  // (1) 入口枚举为空：library 路由无删除本地原图端点
  for (const probe of [
    '/api/library',
    '/api/library/file',
    '/api/library/original',
    '/api/library/files',
    `/api/library/files/${row.id}`,
    '/api/library/delete-original',
    '/api/library/delete-file',
  ]) {
    const res = await srv.request('DELETE', probe);
    assert.ok([404, 405].includes(res.status), `DELETE ${probe} expected 404/405, got ${res.status}`);
  }
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, row.rel_path)), true, '探测不得删除磁盘原图');

  // (2) 软件外删除：仅在核实缺失时标记，不自动重下
  fs.rmSync(path.join(srv.libraryRoot, row.rel_path));
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const after = db.prepare('SELECT id, rel_path, owned, present FROM local_file WHERE artist_id = ?').all(artistId);
  assert.equal(after.length, 1);
  assert.equal(after[0].present, 0);
  assert.equal(after[0].owned, 1, '下载历史保留');
  assert.equal(after[0].id, row.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS cnt FROM download_task').get().cnt, 0);

  // (4) 用户主动重新下载触发端点存在（缺参返回 400 而非 404）
  const redownloadProbe = await srv.request('POST', '/api/library/redownload', {});
  assert.equal(redownloadProbe.status, 400);
  assert.equal(redownloadProbe.body.error, 'rel_path_required');
});

test('588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留', async (t) => {
  const upstream = await startMockHttp(t, (req, res) => {
    res.writeHead(200, { 'content-type': 'image/png', 'content-length': IMG.length });
    res.end(IMG);
  });
  const srv = await startServer(t, {
    prefix: 'r275-lib-588-',
    env: { R275_PLATFORM_BASE_URL: upstream.baseUrl },
  });
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get('画师甲').artist_id;
  const row = db.prepare('SELECT id, rel_path, owned, present FROM local_file WHERE artist_id = ?').get(artistId);

  // 关联可重下的已发布作品卡片（真实数据库表，不 mock 内部下载服务）
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b588', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, first_full_done, binding_evidence) VALUES (?, 'P', '9001', '画师甲', 'active', 'manual', 1, '[]')",
  ).run(artistId);
  db.prepare(
    "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'P', '144510338', 'available', ?, 1)",
  ).run(workId, `${upstream.baseUrl}/img/144510338.png`);
  const versionId = Number(db.prepare(
    "INSERT INTO work_version (work_id, source, source_pid, resolution, created_at) VALUES (?, 'P', '144510338', '100x100', 1)",
  ).run(workId).lastInsertRowid);
  db.prepare('UPDATE local_file SET version_id = ? WHERE id = ?').run(versionId, row.id);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement) VALUES (?, 'P', ?, ?, 'released', 1, 'settled')",
  ).run(roundId, workId, artistId);

  fs.rmSync(path.join(srv.libraryRoot, row.rel_path));
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  assert.equal(db.prepare('SELECT present FROM local_file WHERE id = ?').get(row.id).present, 0);

  // (1) 缺失状态下点击下载直接发起重下，无二次确认弹窗
  const res = await srv.request('POST', '/api/library/redownload', { relPath: row.rel_path });
  assert.equal(res.status, 200);
  assert.equal(res.body.noConfirmation, true);
  assert.equal(res.body.relPath, row.rel_path);
  assert.equal(res.body.triggered || res.body.deferred, true, JSON.stringify(res.body));

  // (3) 既有下载历史继续保留（不清除、不改写行 id 与 owned）
  const after = db.prepare('SELECT id, owned FROM local_file WHERE id = ?').get(row.id);
  assert.equal(after.owned, 1);
  assert.equal(after.id, row.id);

  // 非缺失/不存在文件不接受重下触发
  const missing = await srv.request('POST', '/api/library/redownload', { relPath: '画师甲/not-missing.jpg' });
  assert.equal(missing.status, 404);
});

test('§5.1 library 端点恰为本批与 B07 M1/M3 八条，负向端点 0 命中', async () => {
  const srv = getServer();
  const expected = [
    ['GET', '/api/library/status', undefined, [200]],
    ['POST', '/api/library/root', {}, [400]],
    ['POST', '/api/library/backup-dir', {}, [400]],
    ['POST', '/api/library/backup-dir/reset', {}, [200]],
    ['POST', '/api/library/package-root', {}, [400]],
    ['POST', '/api/library/rescan', {}, [200]],
    ['POST', '/api/library/redownload', {}, [400]],
    ['POST', '/api/library/repair/0/apply', {}, [400]],
  ];
  for (const [method, p, body, allowed] of expected) {
    const res = await srv.request(method, p, body);
    assert.ok(allowed.includes(res.status), `${method} ${p} expected ${allowed}, got ${res.status}`);
  }
  // §5.1 没有的端点：删除本地原图 / 触发抓取 / 暂停取消任务 / 批量添加画师 / 分组关注 / 私人备注 / 识别请求队列
  for (const forbidden of [
    '/api/library/delete-original',
    '/api/library/delete-file',
    '/api/library/trigger-fetch',
    '/api/library/pause',
    '/api/library/cancel',
    '/api/library/batch-add',
    '/api/library/group',
    '/api/library/focus',
    '/api/library/note',
    '/api/library/identify-request',
  ]) {
    const res = await srv.request('POST', forbidden, {});
    assert.equal(res.status, 404, `POST ${forbidden} must be 404, got ${res.status}`);
  }
});

test('repair 执行器批准后可在临时目录完成安全迁移并同步登记路径（497 批准/执行闭合）', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲-rep-ok', { '144510338 p0 画师甲-rep-ok.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get('画师甲-rep-ok').artist_id;
  const before = db.prepare('SELECT id, rel_path FROM local_file WHERE artist_id = ?').get(artistId);

  // 受理建清单 → 经读面取摘要 → 确认批准 → 按批准 decision id 执行
  const received = await srv.request('POST', '/api/review/items', {
    kind: 'file_repair',
    subjectKey: '144510338-rep-ok',
    payload: {
      corrections: [
        {
          sourceRelPath: '画师甲-rep-ok/144510338 p0 画师甲-rep-ok.jpg',
          targetRelPath: '画师乙-rep-ok/144510338 p0 画师甲-rep-ok.jpg',
          workIdentity: '144510338',
        },
      ],
    },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;
  const list = await srv.request('GET', '/api/review/items?kind=file_repair');
  assert.equal(list.status, 200);
  const digest = list.body.items.find((entry) => entry.item.id === itemId).item.repairPlan.digest;
  const decided = await srv.request('POST', `/api/review/items/${itemId}/decision`, {
    verdict: 'confirm',
    payload: { planDigest: digest },
  });
  assert.equal(decided.status, 200);
  const decisionId = decided.body.decision.id;

  const res = await srv.request('POST', `/api/library/repair/${decisionId}/apply`, {});
  assert.equal(res.status, 200);
  assert.equal(res.body.applied, 1);
  assert.equal(res.body.decisionId, decisionId);

  // 文件已迁移、内容逐字节一致、可恢复备份留存
  const target = path.join(srv.libraryRoot, '画师乙-rep-ok', '144510338 p0 画师甲-rep-ok.jpg');
  assert.equal(fs.existsSync(target), true);
  assert.equal(fs.readFileSync(target).equals(IMG), true);
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, '画师甲-rep-ok', '144510338 p0 画师甲-rep-ok.jpg')), false);
  const backupDir = path.join(path.dirname(srv.libraryRoot), `${path.basename(srv.libraryRoot)}_repair_backup`);
  assert.equal(fs.readdirSync(backupDir).length, 1);

  // 登记路径同步，不只移图片而让登记库指向失效路径
  const after = db.prepare('SELECT id, rel_path FROM local_file WHERE artist_id = ?').all(artistId);
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].rel_path, '画师乙-rep-ok/144510338 p0 画师甲-rep-ok.jpg');
});

test('repair 未经批准零文件操作（497：只信批准记录，请求体清单不作依据）', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  makeFolder(srv.libraryRoot, '画师甲-rep-deny', { '144510339 p0 画师甲-rep-deny.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const before = listTree(srv.libraryRoot);

  const received = await srv.request('POST', '/api/review/items', {
    kind: 'file_repair',
    subjectKey: '144510339-rep-deny',
    payload: {
      corrections: [
        {
          sourceRelPath: '画师甲-rep-deny/144510339 p0 画师甲-rep-deny.jpg',
          targetRelPath: '画师乙-rep-deny/144510339 p0 画师乙-rep-deny.jpg',
        },
      ],
    },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;
  const list = await srv.request('GET', '/api/review/items?kind=file_repair');
  const plan = list.body.items.find((entry) => entry.item.id === itemId).item.repairPlan.plan;
  assert.equal(plan.count, 1);
  assert.equal(plan.items[0].sourceExists, true);

  const res = await srv.request('POST', '/api/library/repair/999/apply', {});
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'decision_not_found');
  assert.deepEqual(listTree(srv.libraryRoot), before, '批准前文件树逐字节不变');
  const afterList = await srv.request('GET', '/api/review/items?kind=file_repair');
  assert.equal(afterList.body.items.find((entry) => entry.item.id === itemId).item.status, 'open');
});
