// 1066/DL-01：选中同尺寸小版时，承诺的宽高随任务行持久化，完成校验与实得字节对账。
// 不符按取件失败重试，不落成本地文件、不写完成历史；相符才完成。
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';

const ORIGINAL = 'https://files.yande.re/image/original/file.png';
const ALTERNATE = 'https://files.yande.re/jpeg/alternate/file.jpg';

async function run(t, bytes) {
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: 'Audit',
      sourcePid: '910',
      url: ORIGINAL,
      candidates: [
        { type: 'original', url: ORIGINAL, width: 2000, height: 900, size: 40 * 1024 * 1024 },
        { type: 'jpeg', url: ALTERNATE, width: 2000, height: 900, size: bytes.length },
      ],
    }),
    transfer: async () => ({ bytes }),
    verifyOriginal: assertOriginalAdmission,
  });
  f.service.start();
  const queued = await f.service.requestCard({ workId: 910, pageKey: null });
  for (let i = 0; i < 1200 && f.repo.getTask(queued.task.id).status === 'running'; i += 1) {
    await tick();
  }
  return { f, done: f.repo.getTask(queued.task.id) };
}

const jpeg = (width, height, background) =>
  sharp({ create: { width, height, channels: 3, background } }).jpeg().toBuffer();

test('1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件', async (t) => {
  const bytes = await jpeg(1800, 800, '#102030');
  const { f, done } = await run(t, bytes);
  assert.equal(done.url, ALTERNATE, '选中的是同尺寸小版');
  assert.equal(done.lossy, 1);
  assert.deepEqual(
    { width: done.expected_width, height: done.expected_height },
    { width: 2000, height: 900 },
    '承诺尺寸随任务行持久化',
  );
  assert.notEqual(done.status, 'completed');
  assert.equal(f.library.repo.listFiles(1).length, 0, '校验失败不得落成完成条目');
});

test('1066 替代小版实得尺寸与承诺一致：完成并登记本地文件', async (t) => {
  const bytes = await jpeg(2000, 900, '#102030');
  const { f, done } = await run(t, bytes);
  assert.equal(done.status, 'completed');
  const files = f.library.repo.listFiles(1);
  assert.equal(files.length, 1);
  assert.equal(files[0].rel_path, done.target_rel_path);
  assert.equal(files[0].present, 1);
  assert.equal(files[0].owned, 1);
  assert.equal(f.panel().history.length, 1);
});
