// /api/library* 路由集成用例（587/588/568）+ §5.1 端点枚举 + repair 结构。
// 路由 → 真库（临时文件）→ 真文件系统（临时目录）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, startServer, call } from './_fixture.js';
import { registerArtist, setArtistSelection } from '../../../src/server/identity/binding.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

test('568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取', (t) => {
  const { identityRepo } = libraryFixture(t);
  // 经真实 API（M1 绑定域）建立两位已入抓取集合的画师
  const a = registerArtist(identityRepo);
  const b = registerArtist(identityRepo);
  const scopeBefore = [identityRepo.getFetchScope(a), identityRepo.getFetchScope(b)];
  assert.ok(scopeBefore.every((s) => s !== null));
  // (1) 勾选或取消后，抓取任务集合与抓取记录前后快照差集为 0
  setArtistSelection(identityRepo, a, true);
  assert.deepEqual([identityRepo.getFetchScope(a), identityRepo.getFetchScope(b)], scopeBefore);
  setArtistSelection(identityRepo, a, false);
  assert.deepEqual([identityRepo.getFetchScope(a), identityRepo.getFetchScope(b)], scopeBefore);
  // (2) 未勾选画师仍持续抓取（仍在抓取集合、可观察到）
  assert.notEqual(identityRepo.getFetchScope(a), null, '被取消勾选者仍在抓取');
  assert.notEqual(identityRepo.getFetchScope(b), null);
  // 展示集合与抓取集合各自独立存储：取消勾选不影响抓取集合
  assert.deepEqual(identityRepo.listSelection(), []);
});

test('587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下', async (t) => {
  const { libraryRoot, services, routes } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const row = services.repo.listFiles(artistId)[0];
  // (1) 入口枚举为空：library 路由无删除本地原图端点，库域产品文件无删除文件操作
  const libRoutes = routes.filter((r) => r.path.startsWith('/api/library'));
  assert.equal(libRoutes.some((r) => r.method === 'DELETE'), false);
  const dir = path.join('src', 'server', 'library');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.equal(/unlinkSync|\.unlink\(/.test(text), false, `${f} 不得删除本地原图`);
  }
  // (2) 软件外删除：仅在核实缺失时标记，不自动重下
  fs.rmSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg'));
  await services.presence.verifyPresence();
  const after = services.repo.listFiles(artistId);
  assert.equal(after[0].present, 0);
  assert.equal(after[0].owned, 1, '下载历史保留');
  // (3) 作品记录、下载历史保留
  assert.equal(after.length, 1);
  assert.equal(after[0].id, row.id);
  // (4) 用户主动重新下载时按 588 直接执行（触发端点存在）
  assert.ok(libRoutes.some((r) => r.method === 'POST' && r.path === '/api/library/redownload'));
});

test('588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06）', async (t) => {
  const redownloadCalls = [];
  const { libraryRoot, services, routes } = libraryFixture(t, {
    download: {
      redownload: async (args) => {
        redownloadCalls.push(args);
        return { accepted: true, created: true, task: { id: 7, status: 'pending' } };
      },
    },
  });
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const row = services.repo.listFiles(artistId)[0];
  fs.rmSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg'));
  await services.presence.verifyPresence();
  assert.equal(services.repo.listFiles(artistId)[0].present, 0);
  const base = await startServer(t, routes);
  // (1) 缺失状态下点击下载直接发起重下，无二次确认弹窗
  const res = await call(base, '/api/library/redownload', {
    method: 'POST',
    body: { relPath: row.rel_path },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.triggered, true);
  assert.equal(res.body.noConfirmation, true);
  // 同一义务：pending 不再固定回执，而由真实入队结果决定；执行器必须被真实调用。
  assert.equal(res.body.pending, true, '任务真实处于 pending，非固定回执');
  assert.equal(res.body.taskId, 7, '回执携带真实任务行 id');
  assert.equal(redownloadCalls.length, 1, '下载执行器被真实调用一次');
  assert.deepEqual(redownloadCalls[0], { artistId, relPath: row.rel_path });
  // (3) 既有下载历史继续保留（本批不清除、不改写状态）
  assert.equal(services.repo.listFiles(artistId)[0].owned, 1);
  assert.equal(services.repo.listFiles(artistId)[0].id, row.id);
  // 非缺失文件不接受重下触发
  const bad = await call(base, '/api/library/redownload', {
    method: 'POST',
    body: { relPath: '画师甲/not-missing.jpg' },
  });
  assert.equal(bad.status, 404);
});

test('§5.1 library 端点恰为本批与 B07 M1/M3 八条，负向端点 0 命中', (t) => {
  const { routes } = libraryFixture(t);
  const lib = routes.filter((r) => r.path.startsWith('/api/library'));
  const expected = [
    ['GET', '/api/library/status'],
    ['POST', '/api/library/root'],
    ['POST', '/api/library/backup-dir'],
    ['POST', '/api/library/backup-dir/reset'],
    ['POST', '/api/library/package-root'],
    ['POST', '/api/library/rescan'],
    ['POST', '/api/library/redownload'],
    ['POST', '/api/library/repair/:id/apply'],
  ];
  for (const [method, p] of expected) {
    assert.equal(lib.some((r) => r.method === method && r.path === p), true, `${method} ${p}`);
  }
  assert.equal(lib.length, expected.length);
  // §5.1 没有的端点：删除本地原图 / 触发抓取 / 暂停取消任务 / 批量添加画师 / 分组关注 / 私人备注 / 识别请求队列
  const FORBIDDEN = /delete-original|delete-file|trigger-fetch|pause|cancel|batch-add|group|focus|note|identify-request/i;
  assert.equal(lib.filter((r) => FORBIDDEN.test(r.path)).length, 0);
});

test('repair 执行器批准后可在临时目录完成安全迁移并同步登记路径（497 批准/执行闭合：按批准 decision id 执行，请求体不作依据）', async (t) => {
  const { libraryRoot, services, routes, review } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = services.repo.listFiles(artistId)[0];
  // 受理建清单 → 确认批准（快照+封印进 decision）→ 按批准 id 执行（新契约，§9.2-5）
  const { item } = review.receiveItem({
    kind: 'file_repair',
    subjectKey: '144510338',
    payload: {
      corrections: [
        {
          sourceRelPath: '画师甲/144510338 p0 画师甲.jpg',
          targetRelPath: '画师乙/144510338 p0 画师甲.jpg',
          workIdentity: '144510338',
        },
      ],
    },
  });
  // G518：批准载荷携带界面所见清单摘要（测试经同一读面取摘要，不另算哈希）
  const digest = review.listView({ kind: 'file_repair' }).items[0].item.repairPlan.digest;
  const { decision } = review.applyDecision(item.id, { verdict: 'confirm', payload: { planDigest: digest } });
  const base = await startServer(t, routes);
  const res = await call(base, `/api/library/repair/${decision.id}/apply`, {
    method: 'POST',
    body: {},
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.applied, 1);
  assert.equal(res.body.decisionId, decision.id);
  // 文件已迁移、内容逐字节一致、可恢复备份留存
  const target = path.join(libraryRoot, '画师乙', '144510338 p0 画师甲.jpg');
  assert.equal(fs.existsSync(target), true);
  assert.equal(fs.readFileSync(target).equals(IMG), true);
  assert.equal(fs.existsSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg')), false);
  const backupDir = path.join(path.dirname(libraryRoot), `${path.basename(libraryRoot)}_repair_backup`);
  assert.equal(fs.readdirSync(backupDir).length, 1);
  // 登记路径同步，不只移图片而让登记库指向失效路径
  const after = services.repo.listFiles(artistId);
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].rel_path, '画师乙/144510338 p0 画师甲.jpg');
});

test('repair 模块与端点按 §2.5/§5.1 结构落盘，未经批准零文件操作（497：只信批准记录，请求体清单不作依据）', async (t) => {
  const { libraryRoot, services, routes, review } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const before = listTree(libraryRoot);
  const plan = buildRepairPlan({
    root: libraryRoot,
    corrections: [
      {
        sourceRelPath: '画师甲/144510338 p0 画师甲.jpg',
        targetRelPath: '画师乙/144510338 p0 画师乙.jpg',
      },
    ],
  });
  assert.equal(plan.count, 1);
  assert.equal(plan.items[0].sourceExists, true);
  const base = await startServer(t, routes);
  // 未批准（仅受理、无确认 decision）→ 执行面拒绝且文件树逐字节不变
  const { item } = review.receiveItem({
    kind: 'file_repair',
    subjectKey: '144510338',
    payload: {
      corrections: [
        {
          sourceRelPath: '画师甲/144510338 p0 画师甲.jpg',
          targetRelPath: '画师乙/144510338 p0 画师乙.jpg',
        },
      ],
    },
  });
  const res = await call(base, '/api/library/repair/999/apply', { method: 'POST' });
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'decision_not_found');
  assert.deepEqual(listTree(libraryRoot), before, '批准前文件树逐字节不变');
  assert.equal(item.status, 'open'); // 未批准的事项保持待核
});
