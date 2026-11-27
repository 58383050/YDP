import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { downloadFixture, request, tick } from './_fixture.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

function contentKeyOf(bytes) {
  return crypto.createHash('md5').update(bytes).digest('hex');
}

test('726 同画师跨平台内容键一致时共享已下载状态', async (t) => {
  const bytes = Buffer.from('identical-original-bytes');
  const contentKey = contentKeyOf(bytes);
  const f = downloadFixture(t, { transfer: async () => ({ bytes }) });
  f.service.start();

  const firstRequest = request({
    workId: 9001,
    targetRelPath: '画师甲/9001 p0 画师甲.jpg',
    contentKey,
  });
  const first = await f.controls.request(firstRequest);
  await until(() => f.repo.getTask(first.task.id).status === 'completed');
  assert.equal(f.libraryRepo.getFile(1, firstRequest.targetRelPath).contentKey, contentKey);

  const second = await f.controls.request(
    request({
      workId: 9002,
      targetRelPath: '画师甲/9002 p0 画师甲.jpg',
      contentKey,
    }),
  );
  assert.equal(second.created, false);
  assert.equal(second.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 1, '内容完全一致时不重复建任务');
});

test('726 同作品同页的不同内容版本分别管理，不因视觉相似共享状态', async (t) => {
  const original = Buffer.from('original-version');
  const revised = Buffer.from('revised-version');
  let bytes = original;
  const f = downloadFixture(t, { transfer: async () => ({ bytes }) });
  f.service.start();

  const firstRequest = request({
    workId: 9001,
    targetRelPath: '画师甲/9001 p0 画师甲.jpg',
    contentKey: contentKeyOf(original),
  });
  const first = await f.controls.request(firstRequest);
  await until(() => f.repo.getTask(first.task.id).status === 'completed');

  bytes = revised;
  const second = await f.controls.request(
    request({
      workId: 9001,
      targetRelPath: '画师甲/9001 p0 画师甲-新版.jpg',
      contentKey: contentKeyOf(revised),
    }),
  );
  assert.equal(second.created, true);
  assert.equal(f.repo.listTasks().length, 2, '不同内容版本各保留自己的下载任务与状态');
});

test('726 既有本地文件按实际字节摘要验证一致后可共享状态', async (t) => {
  const bytes = Buffer.from('existing-library-original');
  const contentKey = contentKeyOf(bytes);
  const f = downloadFixture(t);
  f.seedLocal('画师甲/111 p0 画师甲.jpg', bytes);

  const result = await f.controls.request(
    request({
      workId: 9002,
      targetRelPath: '画师甲/9002 p0 画师甲.jpg',
      contentKey,
    }),
  );
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0);
});
