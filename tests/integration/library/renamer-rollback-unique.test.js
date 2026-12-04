// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, A, B, C } from './_fixture.js';

// ---- GM-006 / seq 565「安全合并」+ GM-293 / seq 593「同步路径」：完成后失败的权威回退 ----
// 三条用例覆盖改名链完成后的三个失败触发点：真实 SQLite UNIQUE(artist_id, rel_path) 冲突、
// repo.transaction 注入异常、删源目录阶段失败。r20 代码在三条上均残留半态，须 FAIL。
// 夹具只经真实 API 建立；唯一注入是运行时替换 services.repo 方法 / fs.rmdirSync，产品代码不含测试开关。

async function makeMergeSources(libraryRoot, services) {
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/有图组', { '150385156 p0 旧名.jpg': B });
  makeFolder(libraryRoot, '旧名/空组', {});
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  return artistId;
}

function assertRollbackRestored(libraryRoot, services, artistId, beforeFiles) {
  const after = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  assert.deepEqual(after, beforeFiles, '来源文件树完整如初（含子目录）、逐字节一致');
  for (const d of ['旧名', '旧名/有图组', '旧名/空组', '旧名_副本']) {
    assert.equal(fs.statSync(path.join(libraryRoot, d)).isDirectory(), true, `来源目录 ${d} 已重建`);
  }
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '空子目录按原样保留为空');
  assert.equal(fs.existsSync(path.join(libraryRoot, '标准名')), false, '目标无本次合并产物');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/有图组/150385156 p0 旧名.jpg'), '子目录文件记录仍为旧路径');
}

test('GM-006/seq 565 真实 UNIQUE 冲突致 repo.transaction 失败后权威回退，文件系统与记录回到合并前', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = await makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 预登记冲突路径：该 rel_path 与本次合并将写入的 newRel 相同，但盘上无名（不参与 takenFor 去重）；
  // repo.transaction 内 setFileRelPath 触发真实 SQLite UNIQUE(artist_id, rel_path) 冲突，事务 ROLLBACK。
  services.repo.upsertFile({ artistId, relPath: '标准名/144510338 p0 标准名.jpg', present: 0, owned: 0 });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r?.ok, false, '普通失败返回 ok:false，与 UndoFailure 上抛可区分');
  assertRollbackRestored(libraryRoot, services, artistId, before);
  assert.ok(services.repo.getFile(artistId, '标准名/144510338 p0 标准名.jpg'), '预登记冲突行未被误删');
});

test('GM-006/seq 565 repo.transaction 注入异常致失败后权威回退，文件系统与记录回到合并前', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = await makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 向 repo.transaction 注入异常：事务内真实写入照常执行，随后抛错使 withTransaction ROLLBACK。
  const realTransaction = services.repo.transaction;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  let r;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } finally {
    services.repo.transaction = realTransaction;
  }
  assert.equal(r?.ok, false, '普通失败仍返回 ok:false，与 UndoFailure 可区分');
  assertRollbackRestored(libraryRoot, services, artistId, before);
});

test('GM-006/seq 565 删源目录阶段失败后权威回退，文件系统与记录回到合并前', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = await makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 删源目录阶段注入失败：子目录已删、顶层删除抛错 → 部分删除的半态也必须被同一次回退收复。
  const realRmdirSync = fs.rmdirSync;
  const blocked = path.join(libraryRoot, '旧名');
  fs.rmdirSync = (dir, ...rest) => {
    if (dir === blocked) throw new Error('injected_rmdir_failure');
    return realRmdirSync(dir, ...rest);
  };
  let r;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } finally {
    fs.rmdirSync = realRmdirSync;
  }
  assert.equal(r?.ok, false, '普通失败仍返回 ok:false，与 UndoFailure 可区分');
  assertRollbackRestored(libraryRoot, services, artistId, before);
});

// ---- GM-006 / seq 565 双故障：失败收复的清理异常不再被空 catch 吞掉 ----
// 事务失败 + 目标目录删除失败同时发生：文件搬回成功、目标空目录残留，清理失败必须上抛
// UndoFailure；来源树完整、目标残留目录如实保留、调用方可区分磁盘可能不一致。

test('GM-006/seq 565 双故障（事务失败 + 目标目录清理失败）上抛 UndoFailure，目标残留如实暴露', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = await makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  const target = path.join(libraryRoot, '标准名');
  // 注入一：repo.transaction 抛 injected_transaction_failure，触发改名链完成后的失败收复。
  // 事务失败后才让注入二生效，保证删源目录阶段用的是真实 rmdirSync，双故障只落在「事务 + 清理」两处。
  const realTransaction = services.repo.transaction;
  let cleanupFailureResult = false;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    cleanupFailureResult = true;
    throw new Error('injected_transaction_failure');
  });
  // 注入二：本次新建的 createdTarget 删除时抛 injected_cleanup_failure。
  const realRmdirSync = fs.rmdirSync;
  fs.rmdirSync = (dir, ...rest) => {
    if (cleanupFailureResult && (dir === target || dir === path.join(target, '有图组'))) {
      throw new Error('injected_cleanup_failure');
    }
    return realRmdirSync(dir, ...rest);
  };
  let r;
  let thrown;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } catch (error) {
    thrown = error;
  } finally {
    services.repo.transaction = realTransaction;
    fs.rmdirSync = realRmdirSync;
  }
  assert.equal(r, undefined, '回滚失败不再返回普通 ok:false');
  assert.equal(thrown?.name, 'UndoFailure', '清理失败必须以 UndoFailure 上抛');
  assert.match(String(thrown?.cause?.message), /injected_cleanup_failure/, '保留原始清理失败原因');
  const after = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  assert.deepEqual(after, before, '来源文件树完整如初（含子目录）、逐字节一致');
  for (const d of ['旧名', '旧名/有图组', '旧名/空组', '旧名_副本']) {
    assert.equal(fs.statSync(path.join(libraryRoot, d)).isDirectory(), true, `来源目录 ${d} 已重建`);
  }
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '空子目录按原样保留为空');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  // 删除失败 → 残留目录如实保留（不静默删除），调用方由 error 知悉需人工处理。
  assert.equal(fs.existsSync(target), true, '目标残留目录如实暴露、不静默删除');
  assert.deepEqual(fs.readdirSync(target).sort(), ['有图组', '空组'], '残留目标仅含本次自建的空目录，文件已回退');
  assert.deepEqual(fs.readdirSync(path.join(target, '有图组')), [], '残留目标子目录内无本次合并产物');
});

// ---- GM-006 / seq 565：正向移动失败 + 同一操作日志回退失败 → 原样上抛 UndoFailure ----
// 两条回退路径同语义：改名链内部回退失败与外层回退失败都抛同一个 UndoFailure，调用方
// 收到上抛异常，而不是 ok:false / moved:0 的伪报；清理不执行、残留半态如实留给调用方处置。

test('GM-006/seq 565 正向移动失败且同一操作日志回退失败时原样上抛 UndoFailure，不返回 ok:false/moved:0', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = await makeMergeSources(libraryRoot, services);
  const target = path.join(libraryRoot, '标准名');
  const realRenameSync = fs.renameSync;
  let forwardMoves = 0;
  fs.renameSync = (from, to) => {
    // 回退方向（目标 → 来源）注入回退失败：undoMoves 抛 UndoFailure。
    if (from.startsWith(target + path.sep)) throw new Error('injected_chain_undo_failure');
    // 正向移动先放行第一张，第二张注入失败，使改名链带着已完成前缀进入回退。
    if (to.startsWith(target + path.sep)) {
      forwardMoves += 1;
      if (forwardMoves === 2) throw new Error('injected_forward_move_failure');
    }
    return realRenameSync(from, to);
  };
  try {
    assert.throws(
      () => services.renamer.mergeArtistFolders({
        artistId,
        sourceFolders: ['旧名', '旧名_副本'],
        standardName: '标准名',
        oldNames: ['旧名', '旧名_副本'],
      }),
      (e) => e instanceof Error
        && e.name === 'UndoFailure'
        && /injected_chain_undo_failure/.test(String(e.cause && e.cause.message)),
      '调用方收到上抛的 UndoFailure（携带回退失败原因），而非 ok:false/moved:0 返回',
    );
    // 上抛路径不执行 createdGroups 清理：空组目录如实保留，调用方由异常知悉残留半态。
    assert.equal(fs.existsSync(path.join(target, '有图组')), true, '回退失败上抛路径不执行 createdGroups 清理');
    assert.equal(fs.existsSync(path.join(target, '空组')), true, '回退失败上抛路径不执行 createdGroups 清理');
    assert.equal(fs.existsSync(path.join(target, '144510338 p0 标准名.jpg')), true, '首张已移动文件如实留在目标，不伪报 moved:0');
  } finally {
    fs.renameSync = realRenameSync;
  }
});

// ---- GM-291/seq 591 + GM-293/seq 593：改名完成后的权威回退与回退失败上抛 ----
// 与合并路径同一权威回退：doRename 搬移成功后的失败（删旧目录 / repo.transaction）按 moves
// 逆序把文件搬回旧目录、重建一层空子目录，旧目录恢复可用后 continueOnOldDir:true 的承诺才成立；
// 回退自身失败（UndoFailure）在首次改名与后台重试两个入口都原样上抛，不收成普通重试结果。
// 夹具只经真实 API 建立；唯一注入是运行时替换 repo.transaction / fs.renameSync（均在 finally 还原）。
