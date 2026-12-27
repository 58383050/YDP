// 720 + 第三阶段裁决（2026-12-19 第 2 项）：取消正式下载的 1700x770 固定门槛。
// 保留：真实静态图、传输完整性（解码）、动图排除、同尺寸小版承诺（expected）与 32MiB 选图逻辑。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { downloadFixture, request } from './_fixture.js';
import { reach } from '../../_download-task-wait.mjs';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';

function pngOf(width, height) {
  return sharp({ create: { width, height, channels: 3, background: { r: 1, g: 2, b: 3 } } })
    .png()
    .toBuffer();
}

test('720 任意合法静态尺寸完成并原字节落盘（1699x770）', async (t) => {
  const bytes = await pngOf(1699, 770);
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await reach(f.repo, task.id, 'completed');
  const row = f.repo.getTask(task.id);
  assert.equal(row.status, 'completed');
  assert.equal(row.attempts, 0, '合法图不进入重试');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, row.target_rel_path)), bytes);
});

test('720 小尺寸合法静态图完成并原字节落盘（160x90）', async (t) => {
  const bytes = await pngOf(160, 90);
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await reach(f.repo, task.id, 'completed');
  const row = f.repo.getTask(task.id);
  assert.equal(row.status, 'completed');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, row.target_rel_path)), bytes);
});

test('720 非图字节仍拒绝：不落盘并走任务重试，换合法图后完成', async (t) => {
  const ok = await pngOf(1200, 800);
  let bytes = Buffer.from('not an image at all');
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  const target = path.join(f.libraryRoot, task.target_rel_path);

  await reach(f.repo, task.id, 'failed');
  const rejected = f.repo.getTask(task.id);
  assert.equal(rejected.status, 'failed', '非图字节不合格');
  assert.equal(rejected.attempts, 1);
  assert.equal(fs.existsSync(target), false, '非法内容不落正式文件');
  assert.equal(f.schedule.size, 1, '按任务机制排入重试');

  bytes = ok;
  await f.schedule.flush();
  await reach(f.repo, task.id, 'completed');
  assert.equal(fs.statSync(target).size, ok.length);
});

test('720 single-frame GIF remains a legal static image', async (t) => {
  const animated = await sharp(
    Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      'base64',
    ),
    { animated: true },
  ).gif().toBuffer();
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes: animated }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await reach(f.repo, task.id, 'completed');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, task.target_rel_path)), true);
});

test('720 同尺寸小版承诺不符仍拒绝（expected 校验保留）', async (t) => {
  const bytes = await pngOf(2000, 1000);
  const f = downloadFixture(t, {
    verifyOriginal: (data) => assertOriginalAdmission(data, { width: 1800, height: 900 }),
    transfer: async () => ({ bytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await reach(f.repo, task.id, 'failed');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, task.target_rel_path)), false);
});
