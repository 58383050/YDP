import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('758 恢复：running target 经 resume 仲裁', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const identityRepo = {
    listSelection: () => [7],
    listAccounts: () => [{ platform: 'Y', accountUid: 'y1' }],
  };
  const computation = createDpyComputation({
    repository,
    identityRepo,
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  computation.mark({ anchorWorkId: 1 });
  assert.doesNotThrow(() => computation.resume());
  assert.deepEqual(repository.listRecoverable(), []);
});

// GM-122：重启时存在的未完成 target 才是恢复对象。旧用例先把所有 target 跑到 completed，
// resume 为空实现也成立；这里直接留下 running target：旧决定仲裁掉，最新决定按账号提供方
// 已落事实续跑并结算到 marker。
test('758 恢复：最新未完成 target 在 resume 时续跑并结算', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const computation = createDpyComputation({
    repository,
    identityRepo: { listSelection: () => [7], listAccounts: () => [{ platform: 'P', accountUid: 'u1' }] },
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  const target = [{ artistId: 7, platform: 'P', anchorWorkId: 1, anchorPostedAt: 100, boundaryWorkId: null }];
  const older = repository.startComputation({ targets: target });
  const newer = repository.startComputation({ targets: target });
  assert.equal(repository.listRecoverable().length, 2, '两条 running 计算都待恢复');

  computation.resume();
  const olderStored = repository.getComputation(older.computationId);
  const newerStored = repository.getComputation(newer.computationId);
  assert.equal(olderStored.targets[0].status, 'superseded', '旧决定被仲裁为 superseded');
  assert.equal(newerStored.targets[0].status, 'completed', '最新决定按已落账号事实续跑并结算');
  assert.deepEqual(repository.listRecoverable(), []);
  const [marker] = repository.listMarkers([7]);
  assert.equal(marker.artistId, 7);
  assert.equal(marker.platform, 'P');
  assert.equal(marker.boundaryWorkId, 1);
});

// GM-122＋「按已落账号事实补齐」：进程中断前已成功的账号不再重算，只补缺失/失败账号，
// 全账号成功即结算为 completed 并写 marker。
test('758 恢复：补齐未落账号结果后结算，已成功账号不重跑', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const accounts = [
    { platform: 'P', accountUid: 'u1' },
    { platform: 'P', accountUid: 'u2' },
  ];
  const calls = [];
  const computation = createDpyComputation({
    repository,
    identityRepo: { listSelection: () => [7], listAccounts: () => accounts },
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ accountUid }) => {
      calls.push(accountUid);
      return { ok: true };
    },
  });
  const target = [{ artistId: 7, platform: 'P', anchorWorkId: 1, anchorPostedAt: 100, boundaryWorkId: null }];
  const started = repository.startComputation({ targets: target });
  repository.recordAccountResult({
    computationId: started.computationId, artistId: 7, platform: 'P', accountUid: 'u1', ok: true,
  });

  computation.resume();

  assert.deepEqual(calls, ['u2'], '已落成功账号不得重算');
  const stored = repository.getComputation(started.computationId);
  assert.equal(stored.targets[0].status, 'completed');
  const [marker] = repository.listMarkers([7]);
  assert.equal(marker.artistId, 7);
  assert.equal(marker.platform, 'P');
  assert.equal(marker.boundaryWorkId, 1);
});

// GM-122 ＋ 第 4 项：resume 必须有生产调用方——启动链在 crawl 登记完成后续跑未完成 DPY。
test('758 启动链调用 resume（RESUME_CALLER）', async () => {
  const fs = await import('node:fs/promises');
  const main = await fs.readFile(new URL('../../../src/server/main.js', import.meta.url), 'utf8');
  const startup = await fs.readFile(new URL('../../../src/server/wiring/startup-jobs.js', import.meta.url), 'utf8');
  assert.match(main, /startStartupJobs\(/);
  assert.match(startup, /dpyFoundation\.computation\.resume\(\)/);
});

// 第 5 项：账号全集只有一个来源（executeTarget 经 accountsOfTarget 现取），目标展开不再另算一份。
test('758 目标展开不复制账号全集（单一份事实）', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(new URL('../../../src/server/dpy/computation.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /accountUids/);
});
