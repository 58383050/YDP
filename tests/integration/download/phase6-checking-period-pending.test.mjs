// 第6阶段性能基线（B03，裁决 16）：桌面完整性检查期点击下载 = 立即接受并展示待处理，
// 检查通过且归属确定后自动执行；不得把暂缓冒充完成。本文件在服务+等待队列接线层
// 固定「立即受理 → 等待项 → 条件满足后建单」的契约，与 640 桌面检查期用例互补。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';

const resolvedUnit = {
  artistId: 1,
  artistName: '画师甲',
  sourcePid: '42',
  url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/42_p0.jpg',
};

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-phase6-pending-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const repo = createDownloadRepository(db);
  const libraryRepo = createLibraryRepository(db);
  const scheduled = [];
  let resolution = { deferred: true };
  let deferred = null;
  const service = createDownloadUnitService({
    repo,
    libraryRepo,
    rootOf: () => dir,
    clock: () => 1,
    runEpoch: 1,
    versionIdOf: () => null,
    resolveCard: async () => resolution,
    deferred: {
      hold: (card) => deferred.hold(card),
      release: (card) => deferred.release(card),
    },
  });
  deferred = createDeferredRequests({
    repo,
    schedule: (fn) => {
      scheduled.push(fn);
      return fn;
    },
    request: service.retryDeferred,
  });
  const { panel, history } = createDownloadReadModel({ repo, runEpoch: 1 });
  return {
    repo,
    panel,
    history,
    scheduled,
    resolveWith(value) { resolution = value; },
    click: () => service.requestCard({ workId: 7, pageKey: null }),
    async runScheduled() { await scheduled.shift()(); },
  };
}

test('phase6 检查期点击下载立即受理为待处理，不建单也不冒充完成', async t => {
  const env = setup(t);
  const receipt = await env.click();
  assert.deepEqual(receipt, { accepted: true, created: false, reason: 'source_deferred' });
  assert.equal(env.repo.listTasks().length, 0, '待处理项不得提前建下载任务');
  const running = env.panel().running;
  assert.equal(running.length, 1);
  assert.equal(running[0].workId, 7);
  assert.equal(running[0].status, 'waiting');
  assert.deepEqual(env.history(), [], '待处理项不得出现在完成历史');
  assert.equal(env.scheduled.length, 1, '已挂自动重试，检查/归属就绪后执行');
});

test('phase6 检查通过且归属确定后自动执行：等待项转下载任务并清除等待', async t => {
  const env = setup(t);
  await env.click();
  assert.equal(env.panel().running[0].status, 'waiting');
  env.resolveWith(resolvedUnit);
  await env.runScheduled();
  const tasks = env.repo.listTasks();
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].work_id, 7);
  assert.equal(tasks[0].status, 'pending');
  assert.equal(env.repo.listDeferred().length, 0, '建单后等待项必须释放');
  const running = env.panel().running;
  assert.equal(running.length, 1);
  assert.equal(running[0].status, 'pending');
  assert.deepEqual(env.history(), []);
});

test('phase6 来源仍不可达时等待项保留，不得写成完成或新建任务', async t => {
  const env = setup(t);
  await env.click();
  await env.runScheduled();
  assert.equal(env.repo.listTasks().length, 0);
  assert.equal(env.repo.listDeferred().length, 1);
  assert.equal(env.panel().running[0].status, 'waiting');
  assert.deepEqual(env.history(), []);
  assert.equal(env.scheduled.length, 1, '仍未就绪时重新挂起重试');
});