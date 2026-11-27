import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口', async (t) => {
  let fail = true;
  const f = downloadFixture(t, {
    transfer: async () => {
      if (fail) throw new Error('network');
      return { bytes: Buffer.from([5]) };
    },
  });

  const manualRetryRoutes = createDownloadRoutes({ service: f.service }).filter((route) =>
    /retry/i.test(route.path),
  );
  assert.deepEqual(manualRetryRoutes, [], '不新增立即重试端点');
  assert.equal(f.service.retry, undefined, '不新增立即重试服务入口');

  f.service.start();
  const { task } = await f.controls.request(request());
  await until(() => f.repo.getTask(task.id).status === 'failed');
  assert.equal(f.repo.getTask(task.id).attempts, 1);

  fail = false;
  await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  assert.equal(f.repo.getTask(task.id).attempts, 1, '后续成功只来自自动重试');
});
