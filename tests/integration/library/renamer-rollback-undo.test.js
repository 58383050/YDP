// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, manualScheduler, A, B } from './_fixture.js';

test('GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/有图组', { '150385156 p0 旧名.jpg': B });
  makeFolder(libraryRoot, '旧名/空组', {});
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = listTree(path.join(libraryRoot, '旧名'));
  // 预登记冲突路径：与本次改名将写入的 newRel 相同、盘上无名（不参与规划去重）；
  // repo.transaction 内 setFileRelPath 触发真实 SQLite UNIQUE(artist_id, rel_path) 冲突，事务 ROLLBACK。
  services.repo.upsertFile({ artistId, relPath: '新名/144510338 p0 新名.jpg', present: 0, owned: 0 });

  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, false, '返回 ok:false（普通重试结果，语义不变）');
  assert.equal(r.continueOnOldDir, true, 'continueOnOldDir:true 承诺（GM-291/seq 591）');
  assert.equal(r.pending, true, '登记后台待重试');
  // 承诺为真的前提：旧目录真实存在、文件已搬回、含一层子目录结构完整
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), true, '旧目录恢复存在');
  assert.deepEqual(listTree(path.join(libraryRoot, '旧名')), before, '旧目录文件树完整如初（含子目录）、逐字节一致');
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '一层空子目录按原样保留为空');
  assert.equal(fs.existsSync(path.join(libraryRoot, '新名')), false, '新目录无残留，后台重试不会撞 target_folder_exists');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '新名/144510338 p0 新名.jpg'), '预登记冲突行未被误删（事务 ROLLBACK）');
  assert.equal(sched.size, 1, '后台自动重试已排队');
  assert.equal(services.pathConfig.status().paused, false, '失败后闸门已恢复，不阻塞后续下载');
});

test('GM-291/seq 591 改名链回退失败原样上抛 UndoFailure，不收成 continueOnOldDir:true 普通重试结果', async (t) => {
  // 注入器：repo.transaction 在真实写入后抛错以触发「搬移完成后」的权威回退；
  // fs.renameSync 只在回退方向（新目录 → 旧目录）抛错使操作日志回退失败，正向移动放行。
  function install(services, libraryRoot) {
    const newDir = path.join(libraryRoot, '新名');
    const realTransaction = services.repo.transaction;
    const realRenameSync = fs.renameSync;
    services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
      fn();
      throw new Error('injected_transaction_failure');
    });
    fs.renameSync = (from, to) => {
      if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
      return realRenameSync(from, to);
    };
    return () => {
      services.repo.transaction = realTransaction;
      fs.renameSync = realRenameSync;
    };
  }
  const isUndoFailure = (e) => e instanceof Error
    && e.name === 'UndoFailure'
    && /injected_rename_undo_failure/.test(String(e.cause && e.cause.message));

  // [1] 首次改名入口：完成后回退失败 → assert.throws 收到上抛的 UndoFailure，不返回 continueOnOldDir:true。
  {
    const sched = manualScheduler();
    const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
    makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
    await services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    const restore = install(services, libraryRoot);
    try {
      assert.throws(
        () => services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] }),
        isUndoFailure,
        '调用方收到上抛的 UndoFailure（携带回退失败原因），而非 continueOnOldDir:true 返回',
      );
      assert.equal(services.renamer.pending(), null, '回退失败不登记待重试');
      assert.equal(sched.size, 0, '回退失败不安排后台重试');
      assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
    } finally {
      restore();
    }
  }

  // [2] 后台重试入口同契约：先制造一次普通失败登记 pending，再让重试落到「完成后回退失败」。
  {
    const sched = manualScheduler();
    const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
    makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
    await services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    fs.mkdirSync(path.join(libraryRoot, '新名'));
    const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
    assert.equal(first.ok, false);
    assert.equal(first.continueOnOldDir, true);
    fs.rmdirSync(path.join(libraryRoot, '新名'));
    const restore = install(services, libraryRoot);
    try {
      // 后台回调已新增异常接收边界（runBackgroundRetry）：经调度器触发会收敛为失败终态而非上抛。
      // 本用例验证的「三入口上抛语义」是 retryPendingRename 直接调用时的契约，故改为直接调用；
      // assert.throws 断言式与验证目标逐字不变，后台边界的新行为由本版新增用例 (a) 覆盖。
      assert.throws(
        () => services.renamer.retryPendingRename(),
        isUndoFailure,
        'retryPendingRename 回退失败同样上抛 UndoFailure，非 continueOnOldDir:true 返回',
      );
      assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
    } finally {
      restore();
    }
  }
});

// ---- GM-291/seq 591 + GM-289/seq 589：后台重试异常接收边界 + 一次性枚举失败的收复 ----
// (a) 默认调度（setTimeout）下后台定时器回调是异常的最终责任层：本版由后台回调承接逃逸的
//     UndoFailure，收敛为「错误可见、pending/队列一致、后台重试停止但任务不丢」的失败终态，
//     不伪报成功、不收成 continueOnOldDir:true。测试内等价断言：调用后台回调不抛未捕获异常。
// (b) 首次 groupsOf 枚举一次性失败（EBUSY 后恢复）：收复须删掉本次自建且为空的目标目录，
//     旧目录完好、障碍消除后重试成功、扫描不新增第二个画师。
// 两用例在上一轮代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。
