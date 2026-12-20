// 801：跳过待确认的图片（置终态不再重试），其余失败（尺寸不符／无法证明完整的截断）按当前规则重试。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, until, goodImage, NOT_IMAGE } from './_fixture.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalAdmission, assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';

test('801 待确认任务不再重试；合法小尺寸成功，无法证明完整的截断仍按失败重试', async (t) => {
  const small = await goodImage(100, 100);
  const full = await goodImage();
  const truncated = full.subarray(0, Math.floor(full.length / 2));
  const bytesOf = new Map([[8401, NOT_IMAGE], [8402, small], [8403, truncated]]);
  const f = restoreFixture(t, { transfer: async (task) => ({ bytes: bytesOf.get(task.work_id) }) });
  const ids = [];
  for (const workId of [8401, 8402, 8403]) ids.push((await f.service.requestCard({ workId, pageKey: 'p0' })).task.id);
  await until(() => ids.every((id) => !['pending', 'running'].includes(f.repo.getTask(id).status)));

  assert.equal(f.repo.getTask(ids[0]).status, 'aborted');
  assert.equal(f.repo.getTask(ids[0]).attempts, 0);
  assert.equal(f.repo.getTask(ids[1]).status, 'completed', '合法小尺寸原图成功');
  assert.equal(f.repo.getTask(ids[2]).status, 'failed', '无法证明完整的解码失败走失败重试');
  assert.equal(f.queue.length, 1, '只有截断任务排了重试，待确认任务没有');
  assert.deepEqual(f.restore.pending.list().map((p) => p.workId), [8401]);
});

test('801 流式分流：非图像移交待确认，未证明完整的解码失败临时文件即弃', async (t) => {
  const f = restoreFixture(t, { transfer: async () => ({ bytes: Buffer.alloc(0) }) });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06m4-stream-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const streamOf = (body, contentLength) =>
    createHttpTransfer({
      getStream: async (_url, { onChunk }) => {
        await onChunk(body);
        return { ok: true, status: 200, contentLength };
      },
      openSink: (task) => createOriginalSink({ root, relPath: task.target_rel_path }),
      verifyStreamed: assertOriginalFileAdmission,
    });
  const dto = {
    taskId: 9,
    artistId: 1,
    workId: 9,
    pageKey: null,
    tier: null,
    angle: 0,
    versionId: null,
    targetRelPath: 'a/b.png',
  };

  const err = await streamOf(NOT_IMAGE, null)({ url: dto.url ?? 'https://yande.re/9.png', stream: 1, target_rel_path: dto.targetRelPath }).catch((e) => e);
  assert.equal(fs.existsSync(err.unreadable.tempPath), true, '非图像：临时文件留给执行循环接手');
  f.restore.pending.intake(dto, err.unreadable, err.message);
  assert.deepEqual(fs.readdirSync(path.join(root, 'a')), [], '移交后图库目录无残留');
  assert.equal(f.restore.pending.list().length, 1);

  const full = await goodImage();
  const trunc = full.subarray(0, Math.floor(full.length / 2));
  const err2 = await streamOf(trunc, null)({ url: 'https://yande.re/9.png', stream: 1, target_rel_path: dto.targetRelPath }).catch((e) => e);
  assert.equal(err2.unreadable, undefined);
  assert.deepEqual(fs.readdirSync(path.join(root, 'a')), [], '截断（不可证明完整）：临时文件即弃');
  const err3 = await streamOf(trunc, trunc.length)({ url: 'https://yande.re/9.png', stream: 1, target_rel_path: dto.targetRelPath }).catch((e) => e);
  assert.equal(fs.existsSync(err3.unreadable.tempPath), true, '声明长度已收齐的解码失败可交人工判断');
});

test('720 并发大图完整性判定互不影响，截断 PNG 不能获准', async () => {
  const png = await goodImage();
  const half = png.subarray(0, Math.floor(png.length / 2));
  const small = await goodImage(100, 100);
  const rejectHalf = () => assert.rejects(assertOriginalAdmission(Buffer.from(half)), /download_integrity_rejected/);
  await rejectHalf();
  for (let round = 0; round < 10; round++) {
    await Promise.all([
      assertOriginalAdmission(small),
      assertOriginalAdmission(png),
      ...Array.from({ length: 3 }, rejectHalf),
    ]);
  }
});
