// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, manualScheduler, A, hashSet } from './_fixture.js';

test('GM-291/seq 591 默认调度后台重试回退失败：后台回调不抛未捕获异常、失败可观察、pending 一致', async (t) => {
  const captured = [];
  const { libraryRoot, services } = libraryFixture(t, { schedule: (fn) => captured.push(fn) });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 制造普通失败，登记后台待重试（默认调度场景的测试内等价：捕获其后台回调）。
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true, '普通失败仍继续旧目录下载');
  fs.rmdirSync(path.join(libraryRoot, '新名'));

  const newDir = path.join(libraryRoot, '新名');
  const realTransaction = services.repo.transaction;
  const realRenameSync = fs.renameSync;
  // 注入：搬移完成后 repo.transaction 失败、回退（undoMoves）失败 → UndoFailure。
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  fs.renameSync = (from, to) => {
    if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
    return realRenameSync(from, to);
  };
  try {
    assert.equal(captured.length, 1, '后台重试已排队一次');
    // 测试内等价断言：调用后台回调不抛出未捕获异常（上一轮代码上 UndoFailure 直接逃逸）。
    assert.doesNotThrow(
      () => captured[0](),
      '后台回调承接 UndoFailure，不逃逸终止默认调度下的进程',
    );
    // 失败可观察（不静默）、N-02 pending 残留收敛、后台重试停止但任务不丢。
    const pending = services.renamer.pending();
    assert.ok(pending, '任务不丢：pending 仍可观察');
    assert.equal(pending.failed, true, '失败终态可观察');
    assert.match(String(pending.error), /injected_rename_undo_failure/, '回退失败原因可见，不静默');
    assert.equal(captured.length, 1, '后台重试停止：未再排队新重试');
    assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门，不阻塞后续下载');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

test('GM-291/seq 591 一次性枚举失败收复后无自建空目标残留，故障消除后重试成功、扫描不新增画师', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const oldDir = path.join(libraryRoot, '旧名');
  const newDir = path.join(libraryRoot, '新名');
  const before = listTree(oldDir);
  const beforeHashes = hashSet(oldDir);
  // 一次性故障：仅对旧目录的首次 readdirSync（groupsOf 枚举）注入 EBUSY，随后立即恢复。
  const realReaddirSync = fs.readdirSync;
  let injected = false;
  fs.readdirSync = (dir, ...rest) => {
    if (dir === oldDir && !injected) {
      injected = true;
      const e = new Error('probe_enumeration_EBUSY');
      e.code = 'EBUSY';
      throw e;
    }
    return realReaddirSync(dir, ...rest);
  };
  let first;
  try {
    first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  } finally {
    fs.readdirSync = realReaddirSync;
  }
  assert.equal(first.ok, false, '首次枚举失败为普通失败');
  assert.equal(first.continueOnOldDir, true, '继续旧目录下载');
  assert.match(String(first.error), /probe_enumeration_EBUSY/, '失败原因可见');
  // 收复：本次自建且为空的目标目录被删除，旧目录完好、记录仍为旧路径。
  assert.equal(fs.existsSync(newDir), false, '收复删除本次自建且为空的目标目录，无残留');
  assert.deepEqual(listTree(oldDir), before, '旧目录文件树完好、逐字节一致');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  // 一次性故障已消失，后台重试成功；扫描不产生第二个画师。
  assert.equal(sched.size, 1, '后台重试已排队一次');
  sched.flush();
  assert.equal(services.renamer.pending(), null, '重试成功后收敛终止');
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名', '切到新目录');
  assert.equal(fs.existsSync(oldDir), false, '旧目录已收敛删除');
  assert.deepEqual(hashSet(newDir), beforeHashes, '图片逐字节保留并同步改名');
  const scan = await services.scanner.scan();
  assert.equal(services.repo.listFolders().length, 1, '扫描不新增第二个画师');
  assert.deepEqual(scan.added, [], '扫描无新增文件夹');
});

// ---- GM-291/seq 591 + GM-293/seq 593：失败终态是重试职责的统一闸门 ----
// 上一轮失败终态（pendingRename.failed===true）只有写入、无执行路径消费：已排队的旧回调仍把
// 失败终态当普通任务继续执行 / 排队 / 耗尽清空。本版在 retryPendingRename 入口单点拦截失败终态：
// 后台回调（runBackgroundRetry）与直接重试都经此闸门，见到即不执行、不排队、不清空，返回值如实
// 反映「任务处于失败终态」；失败任务与 error 原因保留，不因后续回调清空。
// (a) 默认调度等价：预建障碍连续两次改名排队两个回调 → 清障碍 → 注入事务失败 + 回退失败 → flush 全部。
// (b) 失败终态下直接调 retryPendingRename：返回值如实反映、不重排队、终态与失败原因保留。
// 两用例在上一轮代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。

test('GM-291/seq 591 失败终态为重试职责统一闸门：默认调度等价下后续回调不清空、不重排、任务与失败原因保留', async (t) => {
  const captured = [];
  let scheduled = 0;
  const { libraryRoot, services } = libraryFixture(t, {
    schedule: (fn) => { scheduled += 1; captured.push(fn); },
  });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  const second = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true, '首次普通失败继续旧目录');
  assert.equal(second.ok, false);
  assert.equal(second.continueOnOldDir, true, '第二次普通失败继续旧目录');
  assert.equal(scheduled, 2, '两次改名各排队一个后台回调');
  assert.equal(captured.length, 2);
  // 清障碍后注入：搬移完成后 repo.transaction 失败、回退（undoMoves）失败 → UndoFailure。
  fs.rmdirSync(path.join(libraryRoot, '新名'));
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
  try {
    // flush 全部回调（含运行期新排队的）：后台回调是异常最终责任层，不逃逸未捕获异常。
    assert.doesNotThrow(() => {
      let guard = 0;
      while (captured.length && guard < 32) { captured.shift()(); guard += 1; }
    }, '后台回调全部承接，默认调度等价下不逃逸未捕获异常');
    // 失败终态保留：未被后续回调清空（上一轮代码上 PENDING=null）。
    const pending = services.renamer.pending();
    assert.ok(pending, '失败终态保留：pending 非 null');
    assert.equal(pending.failed, true, '失败终态保留：failed:true');
    assert.match(String(pending.error), /injected_rename_undo_failure/, '失败原因可见，不静默');
    // 失败终态不被重新排队：排队总数仍为 2（上一轮代码上后续回调会再排 1 个）。
    assert.equal(scheduled, 2, '失败终态不被重新排队：排队总数仍为 2');
    // 数据库记录仍旧路径（事务从未成功，回退未伪造成功）。
    assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '数据库记录仍旧路径');
    assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

test('GM-293/seq 593 失败终态直接重试：返回如实反映失败终态、不重排队、终态与失败原因保留', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  // 清障碍，注入事务失败 + 回退失败，flush 后台回调 → 失败终态。
  fs.rmdirSync(path.join(libraryRoot, '新名'));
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
  try {
    assert.equal(sched.size, 1, '后台重试已排队一次');
    sched.flush();
    const terminal = services.renamer.pending();
    assert.ok(terminal, '失败终态已建立');
    assert.equal(terminal.failed, true);
    assert.match(String(terminal.error), /injected_rename_undo_failure/);
    const terminalAttempts = terminal.attempts;
    assert.equal(sched.size, 0, '失败终态下无待执行回调');
    // 对失败终态直接重试。
    const next = services.renamer.retryPendingRename();
    // 返回值如实反映失败终态：非 ok、非 continueOnOldDir:true 普通失败。
    assert.equal(next.retried, false, '返回 retried:false');
    assert.equal(next.reason, 'pending_failed', 'reason 如实反映失败终态');
    assert.notEqual(next.ok, true, '不伪报 ok');
    assert.notEqual(next.continueOnOldDir, true, '不返回 continueOnOldDir:true 普通重试结果');
    // 不重新排队。
    assert.equal(sched.size, 0, '不重新排队');
    // 终态与失败原因保留，attempts 不被当作普通任务递增。
    const after = services.renamer.pending();
    assert.ok(after, '终态保留：pending 非 null');
    assert.equal(after.failed, true, '终态保留：failed:true');
    assert.equal(after.error, terminal.error, '失败原因保留');
    assert.equal(after.attempts, terminalAttempts, '失败终态不被当作普通任务递增 attempts');
    assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '数据库记录仍旧路径');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

// ---- GM-061/seq 570 + GM-175/seq 581：确认移除后按画师清除失败改名任务，其他画师不受影响 ----
// r26 回归：renamer.js 的失败终态闸门（if (job.failed) return pending_failed）拦住直接重试，
// 且既有确认移除流程不清理闭包中的改名任务；画师移除后其失败改名任务永久滞留（pending 仍在、
// reason=pending_failed）。r27 修法落在既有职责：移除收尾显式调用 renamer.clearForArtist(artistId)，
// 对象仍存在时失败终态及原因原样保留（后台回调 / 直接重试的失败闸门语义不变）。
// 两用例在 r26 代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。
