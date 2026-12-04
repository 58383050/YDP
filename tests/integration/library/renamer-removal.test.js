// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, manualScheduler, A, B } from './_fixture.js';

test('GM-061/seq 570 确认移除画师后其失败改名任务随移除被清除，直接重试不再滞留、其他画师不受影响', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, identityRepo, services } = libraryFixture(t, { schedule: sched.schedule });
  // 1. 经真实扫描建立 Old 与另一画师 Other。
  makeFolder(libraryRoot, 'Old', { '123 p0 Old.jpg': A });
  makeFolder(libraryRoot, 'Other', { '456 p0 Other.jpg': B });
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Old').artist_id;
  const otherId = services.repo.findFolderByRelPath('Other').artist_id;
  const otherFilesBefore = services.repo.listFiles(otherId);
  const otherTreeBefore = listTree(path.join(libraryRoot, 'Other'));
  // 2. 预建 New 制造普通失败，登记一次后台重试。
  const newDir = path.join(libraryRoot, 'New');
  fs.mkdirSync(newDir);
  const first = services.renamer.renameArtistFolder({ artistId, standardName: 'New', oldNames: ['Old'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  assert.equal(sched.size, 1, '后台重试已排队一次');
  // 3. 清除障碍，注入事务失败及回退方向移动失败，运行后台回调，建立 failed:true 终态。
  fs.rmdirSync(newDir);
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
    sched.flush();
    const terminal = services.renamer.pending();
    assert.ok(terminal, '失败终态已建立，任务不丢');
    assert.equal(terminal.failed, true);
    assert.match(String(terminal.error), /injected_rename_undo_failure/, '失败原因可见');
    // 对象仍存在：失败闸门语义保留，直接重试不执行 / 不排队 / 不清空。
    assert.deepEqual(
      services.renamer.retryPendingRename(),
      { retried: false, reason: 'pending_failed' },
      '对象仍存在时保留失败终态及原因',
    );
    assert.equal(services.renamer.pending().failed, true, '直接重试未清空失败终态');
    assert.equal(sched.size, 0, '失败终态下无待执行回调');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
  // 4. 故障注入已还原；Old 此时为空，实际移除并调用既有确认移除流程，再直接重试。
  assert.deepEqual(listTree(path.join(libraryRoot, 'Old')), [], 'Old 目录此时已为空');
  fs.rmdirSync(path.join(libraryRoot, 'Old'));
  const removed = services.removal.removeArtist({ artistId, confirmed: true });
  assert.equal(removed.removed, true);
  // 任务随移除被清除（不依赖直接重试才清理）。
  assert.equal(services.renamer.pending(), null, '移除收尾已清除该画师的失败改名任务');
  const retry = services.renamer.retryPendingRename();
  assert.deepEqual(retry, { retried: false, reason: 'no_pending_rename' }, '直接重试不再返回 pending_failed 滞留');
  assert.equal(sched.size, 0, '未重新排队');
  // 其他画师不受影响：登记、图片、身份记录原样。
  assert.equal(services.repo.getFolder(artistId), null);
  assert.equal(identityRepo.getArtist(artistId), null);
  assert.notEqual(services.repo.getFolder(otherId), null);
  assert.deepEqual(services.repo.listFiles(otherId), otherFilesBefore);
  assert.notEqual(identityRepo.getArtist(otherId), null);
  assert.deepEqual(listTree(path.join(libraryRoot, 'Other')), otherTreeBefore);
});

test('GM-175/seq 581 移除收尾按画师隔离：移除他画师不清除本画师任务，只清除被移除画师的任务', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, 'Old', { '123 p0 Old.jpg': A });
  makeFolder(libraryRoot, 'Other', { '456 p0 Other.jpg': B });
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Old').artist_id;
  const otherId = services.repo.findFolderByRelPath('Other').artist_id;
  // 预建障碍：为 Old 登记一个普通待重试任务（非失败终态），后台回调不 flush，任务保持在 pending。
  const newDir = path.join(libraryRoot, 'New');
  fs.mkdirSync(newDir);
  const first = services.renamer.renameArtistFolder({ artistId, standardName: 'New', oldNames: ['Old'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  assert.equal(services.renamer.pending().artistId, artistId, '任务归属 Old');
  assert.equal(sched.size, 1, '后台重试回调已排队但未执行');
  fs.rmdirSync(newDir);
  // 移除 Other（其他画师）：Old 的改名任务不受影响，继续保留。
  const removedOther = services.removal.removeArtist({ artistId: otherId, confirmed: true });
  assert.equal(removedOther.removed, true);
  assert.equal(services.renamer.pending().artistId, artistId, '移除他画师不终止本画师任务');
  const removedOld = services.removal.removeArtist({ artistId, confirmed: true });
  assert.equal(removedOld.removed, true);
  assert.equal(services.renamer.pending(), null, '只清除被移除画师的关联任务');
  assert.equal(sched.size, 1, '移除未额外排队');
});
