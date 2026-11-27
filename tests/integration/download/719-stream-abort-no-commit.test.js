// 719：流式取件已终止时不得提交正式文件（执行器的终止守卫先于落盘）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadFixture, tick } from '../../unit/download/_fixture.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('719 已终止的流式取件不提交正式文件', async (t) => {
  let service = null;
  let libraryRoot = null;
  const transfer = createHttpTransfer({
    getStream: async (url, { onChunk }) => {
      await onChunk(Buffer.from([1, 2, 3]));
      service.abortForArtist(1);
      await onChunk(Buffer.from([4, 5]));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: libraryRoot, relPath: task.target_rel_path }),
  });
  const f = downloadFixture(t, {
    transfer,
    concurrency: 1,
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '9101',
      url: 'https://yande.re/original/9101.png',
    }),
  });
  libraryRoot = f.libraryRoot;
  const svc = f.restart({ transfer, concurrency: 1 });
  service = svc;
  svc.start();

  const { task } = await svc.requestCard({ workId: 9101, pageKey: null });
  await until(() =>
    ['aborted', 'failed'].includes(f.repo.getTask(task.id).status) &&
    !fs.readdirSync(path.join(libraryRoot, '画师甲')).some((name) => name.includes('.part-')),
  );

  assert.equal(f.repo.getTask(task.id).status, 'aborted');
  assert.equal(fs.existsSync(path.join(libraryRoot, task.target_rel_path)), false, '不得提交正式文件');
  const leftovers = fs
    .readdirSync(path.join(libraryRoot, '画师甲'))
    .filter((name) => name.includes('.part-'));
  assert.deepEqual(leftovers, [], '临时文件一并清理');
});

test('719 流式取件只交付待提交结果，提交点唯一在执行器', async (t) => {
  const root = fs.mkdtempSync(path.join(process.env.TEMP ?? '.', 'r275-719-staged-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const transfer = createHttpTransfer({
    getStream: async (url, { onChunk }) => {
      await onChunk(Buffer.from([1, 2, 3]));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root, relPath: task.target_rel_path }),
  });
  const result = await transfer({ url: 'https://yande.re/original.png', stream: 1, target_rel_path: 'a/b.png' });
  assert.equal(result.written, undefined, '取件层不得自带即时提交分支');
  assert.equal(fs.existsSync(path.join(root, 'a/b.png')), false, '提交前不落正式文件');
  result.staged.commit();
  assert.deepEqual(fs.readFileSync(path.join(root, 'a/b.png')), Buffer.from([1, 2, 3]));
});
