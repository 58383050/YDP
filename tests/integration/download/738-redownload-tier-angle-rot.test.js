// 738 + REQ-D019-1 + REQ-D019-4：tier 子目录落盘、实时角度 .rot 边车写入与原图字节恒等、缺失重下闭环。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('738 五分下载进入画师的 5 子目录', async (context) => {
  const fixture = downloadIntegrationFixture(context, { transfer: async () => ({ bytes: Buffer.from('five') }) });
  fixture.service.start();
  const result = await fixture.service.requestCard({ workId: 8001, pageKey: 'p0', tier: 5, angle: 0 });
  assert.equal(result.task.target_rel_path, '画师甲/5/8001 p0 画师甲.jpg');
  await until(() => fixture.repo.getTask(result.task.id).status === 'completed');
  assert.equal(fs.readFileSync(path.join(fixture.libraryRoot, result.task.target_rel_path), 'utf8'), 'five');
});

test('REQ-D019-1/4 + 738 带 tier 与 angle 请求落盘至画师/<tier>/ 并写 .rot 边车，原图字节不变', async (t) => {
  const bytes = Buffer.from([10, 20, 30, 40, 50]);
  const f = downloadIntegrationFixture(t, {
    transfer: async () => ({ bytes }),
  });
  f.service.start();

  const res = await f.service.requestCard({ workId: 8001, pageKey: 'p0', tier: 3, angle: 90 });
  assert.equal(res.created, true);
  assert.equal(res.task.target_rel_path, '画师甲/3/8001 p0 画师甲.jpg');

  await until(() => f.repo.getTask(res.task.id).status === 'completed');
  const abs = path.join(f.libraryRoot, res.task.target_rel_path);
  assert.deepEqual(fs.readFileSync(abs), bytes, '原图字节恒等来源响应');
  assert.equal(fs.existsSync(rotationSidecarOf(abs)), true, '生成 .rot 边车');
  assert.equal(fs.readFileSync(rotationSidecarOf(abs), 'utf8').trim(), '90', '边车角度等于请求实时角度');
});
