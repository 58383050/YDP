// 796：仅标记并提供手动补回；读取清单不擅自启动新下载。
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, serveRestore, pngCard } from './_fixture.js';

test('796 读取无本地文件与待确认清单不创建任何下载任务，不自动启动下载', async (t) => {
  const f = restoreFixture(t, { cards: [pngCard({ workId: 8602 })] });
  const call = await serveRestore(t, f);
  await call('GET', '/api/restore/missing');
  await call('GET', '/api/restore/pending');
  assert.deepEqual(f.repo.listTasks(), []);
  assert.equal(f.queue.length, 0);
});
