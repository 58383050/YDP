// 720：正式下载完成后按实得像素尺寸准入（GM-089）；错误规格不落盘并按任务机制重试。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { downloadFixture, request, tick } from './_fixture.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

function pngOf(width, height) {
  return sharp({ create: { width, height, channels: 3, background: { r: 1, g: 2, b: 3 } } })
    .png()
    .toBuffer();
}

test('720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成', async (t) => {
  const small = await pngOf(1699, 770);
  const ok = await pngOf(1700, 770);
  let bytes = small;
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  const target = path.join(f.libraryRoot, task.target_rel_path);

  await until(() => f.repo.getTask(task.id).status !== 'running');
  const rejected = f.repo.getTask(task.id);
  assert.equal(rejected.status, 'failed', '1699x770 不合格');
  assert.equal(rejected.attempts, 1);
  assert.equal(fs.existsSync(target), false, '错误规格不落正式文件');
  assert.equal(f.schedule.size, 1, '按任务机制排入重试');

  bytes = ok;
  await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  assert.equal(f.repo.getTask(task.id).status, 'completed', '重试取得达标尺寸后完成');
  assert.equal(fs.statSync(target).size, ok.length);
});

test('720 高度不足 770 视为错误规格：不落盘', async (t) => {
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes: await pngOf(1700, 769) }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await until(() => f.repo.getTask(task.id).status !== 'running');
  const row = f.repo.getTask(task.id);
  assert.equal(row.status, 'failed');
  assert.ok(row.attempts >= 1);
  assert.equal(fs.existsSync(path.join(f.libraryRoot, row.target_rel_path)), false);
});

test('720 宽高同时达到 1700x770 才完成并原字节落盘', async (t) => {
  const ok = await pngOf(1700, 770);
  const f = downloadFixture(t, {
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes: ok }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await until(() => f.repo.getTask(task.id).status === 'completed');
  const row = f.repo.getTask(task.id);
  assert.equal(row.status, 'completed');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, row.target_rel_path)), ok);
});
