// 第三阶段裁决第 4 项：单图片停止按钮只停止指定任务（等待/在途/重试），
// 立即终止该任务、清理未完成临时文件、保留原有完整图片；其他下载任务继续。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
// 测试内联落盘桩：同步写临时文件，停止/清理后迟到写入只会在本任务内同步失败，
// 不会因真实 WriteStream 的异步 error 事件在测试结束后变成未捕获异常。
function testSink({ root, relPath }) {
  const abs = path.join(root, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const tempPath = `${abs}.part-test`;
  fs.writeFileSync(tempPath, '');
  let size = 0;
  return {
    tempPath,
    async write(chunk) {
      size += chunk.length;
      fs.appendFileSync(tempPath, chunk);
    },
    async close() {
      return { fileSize: size, contentKey: `test-${size}` };
    },
    commit() {
      fs.renameSync(tempPath, abs);
      return { fileRelPath: relPath, fileSize: size, contentKey: `test-${size}` };
    },
    async discard() {
      fs.rmSync(tempPath, { force: true });
    },
  };
}

function stopRouteOf(service) {
  const route = createDownloadRoutes({ service }).find(
    (entry) => entry.method === 'POST' && entry.path === '/api/download/stop',
  );
  assert.ok(route, '存在单任务停止入口 POST /api/download/stop');
  return route;
}

async function waitFor(predicate, timeoutMs = 1500) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return true;
    await delay(10);
  }
  return predicate();
}

test('1031 停止在途流式任务：立即终止、清临时文件、保留原图，其他任务继续完成', async (t) => {
  let releaseGate;
  const gate = new Promise((resolve) => { releaseGate = resolve; });
  let streamTransfer = null;
  let streamSettled = null;
  const f = downloadFixture(t, {
    concurrency: 2,
    transfer: (task, options) => {
      if (task.work_id === 9002) return Promise.resolve({ bytes: Buffer.from('B') });
      streamSettled = streamTransfer(task, options);
      return streamSettled;
    },
  });
  streamTransfer = createHttpTransfer({
    getStream: async (url, { onChunk, signal }) => {
      await onChunk(Buffer.from('partial-bytes'));
      if (signal == null) return gate.then(() => ({ ok: true, status: 200, contentLength: 13 }));
      return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(Object.assign(new Error('download_aborted'), { code: 'download_aborted' }));
        }, { once: true });
        gate.then(() => resolve({ ok: true, status: 200, contentLength: 13 }));
      });
    },
    openSink: (task) => testSink({ root: f.libraryRoot, relPath: task.target_rel_path }),
  });

  const originalRel = '画师甲/9001 p0 画师甲.jpg';
  const originalAbs = path.join(f.libraryRoot, originalRel);
  fs.mkdirSync(path.dirname(originalAbs), { recursive: true });
  fs.writeFileSync(originalAbs, 'ORIGINAL');

  f.service.start();
  const first = await f.controls.request({
    ...request({ workId: 9001, stream: 1 }),
    force: true,
    replacePath: originalRel,
  });
  const second = await f.controls.request(request({ workId: 9002 }));

  assert.ok(
    await waitFor(() => f.repo.getTask(first.task.id).status === 'running'),
    '在途任务进入 running',
  );
  assert.ok(
    await waitFor(() => fs.readdirSync(path.join(f.libraryRoot, '画师甲')).some((name) => name.includes('.part-'))),
    '在途任务已有未完成临时文件',
  );
  assert.ok(await waitFor(() => f.repo.getTask(second.task.id).status === 'completed'), '另一个任务已完成');

  const route = stopRouteOf(f.service);
  await route.handler({ body: { taskId: first.task.id } });
  assert.equal(f.repo.getTask(first.task.id).status, 'aborted', '停止后立即进入 aborted，不等待传输返回');
  assert.ok(
    await waitFor(() => !fs.readdirSync(path.join(f.libraryRoot, '画师甲')).some((name) => name.includes('.part-'))),
    '停止后清理未完成临时文件',
  );
  assert.equal(fs.readFileSync(originalAbs, 'utf8'), 'ORIGINAL', '原有完整图片不被破坏');
  assert.equal(fs.readFileSync(path.join(f.libraryRoot, '画师甲/9002 p0 画师甲.jpg'), 'utf8'), 'B', '其他任务文件正常落盘');
  assert.equal(f.repo.getTask(second.task.id).status, 'completed', '其他任务未被停止');

  // 停止接口约定：执行器须把任务级 AbortSignal 传给传输层（当前 transfer.getStream 尚无该参数，
  // 因此上面的桩在无 signal 时退化为等待 gate）。测试先释放迟到传输，再断言其不改变终态。
  releaseGate?.();
  await streamSettled?.catch(() => {});
  await tick();
  await tick();
  assert.equal(f.repo.getTask(first.task.id).status, 'aborted', '迟到传输结果不改变已终止状态');
  assert.equal(fs.readFileSync(originalAbs, 'utf8'), 'ORIGINAL', '迟到结果不覆盖原图');
});

test('1031 停止等待中的任务：不启动，且不影响正在执行的任务', async (t) => {
  const f = downloadFixture(t, { concurrency: 1 });
  f.service.start();
  const running = await f.controls.request(request({ workId: 9101 }));
  const waiting = await f.controls.request(request({ workId: 9102 }));
  await tick();
  assert.equal(f.repo.getTask(running.task.id).status, 'running');
  assert.equal(f.repo.getTask(waiting.task.id).status, 'pending');

  const route = stopRouteOf(f.service);
  await route.handler({ body: { taskId: waiting.task.id } });
  assert.equal(f.repo.getTask(waiting.task.id).status, 'aborted', '等待任务被终止');

  f.transfers.find((entry) => entry.task.id === running.task.id).resolve({ bytes: Buffer.from('A') });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(running.task.id).status, 'completed', '正在执行的任务继续完成');
  assert.equal(f.repo.getTask(waiting.task.id).status, 'aborted', '被停止的等待任务不会被调度');
  assert.equal(f.transfers.some((entry) => entry.task.id === waiting.task.id), false, '等待任务从未发起传输');
});

test('1031 停止失败重试中的任务：不再自动重试，其他任务不受影响', async (t) => {
  let calls = 0;
  const f = downloadFixture(t, {
    transfer: async () => {
      calls += 1;
      throw new Error('network_down');
    },
  });
  f.service.start();
  const { task } = await f.controls.request(request({ workId: 9103 }));
  for (let i = 0; i < 100 && f.repo.getTask(task.id).status !== 'failed'; i += 1) await tick();
  assert.equal(f.repo.getTask(task.id).status, 'failed');
  assert.equal(calls, 1);

  const route = stopRouteOf(f.service);
  await route.handler({ body: { taskId: task.id } });
  assert.equal(f.repo.getTask(task.id).status, 'aborted', '重试中的任务被终止');
  await f.schedule.flush();
  await tick();
  assert.equal(calls, 1, '停止后不再发起自动重试');
  assert.equal(f.repo.getTask(task.id).status, 'aborted');
});
