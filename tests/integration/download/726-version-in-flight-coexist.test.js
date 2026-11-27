// 726/GM-207：队列里的旧版本不得把回执让给异键新版本；两版并存，旧版字节不变、各自归属。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const REL = '画师甲/144510338 p0 画师甲.jpg';
const URL = 'https://i.pximg.net/img-original/144510338_p0.jpg';

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  assert.equal(done(), true, '两版任务都应在受限轮次内收口');
}

test('726 旧任务在队列 + 异键新版本：新版本得到自己的任务、自己的文件', async (t) => {
  const oldBytes = Buffer.from('version-old-bytes');
  const newBytes = Buffer.from('version-new-bytes');
  const oldKey = md5(oldBytes);
  const newKey = md5(newBytes);
  let contentKey = oldKey;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: URL,
      contentKey,
    }),
    // 真实 writer：取件字节按任务自己的内容键给，落盘不经任何桩替代。
    transfer: async (task) => ({ bytes: task.content_key === oldKey ? oldBytes : newBytes }),
  });

  const first = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(first.created, true);
  assert.equal(first.task.content_key, oldKey);
  assert.equal(first.task.target_rel_path, REL, '旧版本先占正式命名路径');

  contentKey = newKey;
  const second = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(second.created, true, '异键新版本不得收到旧任务的回执');
  assert.notEqual(second.task.id, first.task.id);
  assert.equal(second.task.content_key, newKey);
  assert.notEqual(second.task.target_rel_path, first.task.target_rel_path, '两版不得共用同一路径');

  const oldRel = first.task.target_rel_path;
  const newRel = second.task.target_rel_path;
  f.service.start();
  await until(
    () =>
      f.repo.getTask(first.task.id).status === 'completed' &&
      f.repo.getTask(second.task.id).status === 'completed',
  );

  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, oldRel)), oldBytes, '旧版字节不变');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, newRel)), newBytes, '新版写进自己的文件');
  assert.equal(f.library.repo.getFile(1, oldRel).contentKey, oldKey, '旧文件只归属旧内容键');
  assert.equal(f.library.repo.getFile(1, newRel).contentKey, newKey, '新文件只归属新内容键');
});

test('726 同路径已落旧版字节 + 异键新版本：新版本另起文件，旧版字节不被覆盖', async (t) => {
  const oldBytes = Buffer.from('committed-old-bytes');
  const newBytes = Buffer.from('committed-new-bytes');
  const oldKey = md5(oldBytes);
  const newKey = md5(newBytes);
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: URL,
      contentKey: newKey,
    }),
    transfer: async () => ({ bytes: newBytes }),
  });
  const oldAbs = path.join(f.libraryRoot, REL);
  fs.mkdirSync(path.dirname(oldAbs), { recursive: true });
  fs.writeFileSync(oldAbs, oldBytes);
  f.library.repo.upsertFile({
    artistId: 1,
    relPath: REL,
    present: 1,
    owned: 1,
    contentKey: oldKey,
  });

  const result = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(result.created, true, '同路径旧版字节不得短路新版本');
  assert.equal(result.task.content_key, newKey);
  assert.notEqual(result.task.target_rel_path, REL, '新版本不得写回旧版路径');

  f.service.start();
  await until(() => f.repo.getTask(result.task.id).status === 'completed');
  assert.deepEqual(fs.readFileSync(oldAbs), oldBytes, '旧版字节未被覆盖');
  assert.deepEqual(
    fs.readFileSync(path.join(f.libraryRoot, result.task.target_rel_path)),
    newBytes,
    '新版字节写进自己的文件',
  );
  assert.equal(f.library.repo.getFile(1, REL).contentKey, oldKey);
  assert.equal(f.library.repo.getFile(1, result.task.target_rel_path).contentKey, newKey);
});
