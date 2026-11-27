// 797：补回任务走既有下载队列，成功文件保留，失败保留失败原因与状态并按既有无限重试继续，无「失败不再重试」选项。
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, serveRestore, pngCard, until, goodImage } from './_fixture.js';
import { buildPanel } from '../../../src/server/download/panel.js';

test('797 补回任务持久化失败原因并在下载面板呈现，自动重试成功后保留文件并清空失败原因', async (t) => {
  let attempt = 0;
  const good = await goodImage();
  const f = restoreFixture(t, {
    cards: [pngCard({ workId: 8704 })],
    transfer: async () => {
      attempt += 1;
      if (attempt === 1) throw new Error('download_http_503');
      return { bytes: good };
    },
  });
  const call = await serveRestore(t, f);
  const res = await call('POST', '/api/restore/download', { items: [{ workId: 8704, pageKey: 'p0' }] });
  assert.equal(res.status, 200);
  const id = f.repo.listTasks()[0].id;
  await until(() => f.repo.getTask(id).status === 'failed');
  const failedTask = f.repo.getTask(id);
  assert.equal(failedTask.last_error, 'download_http_503');
  const [panelItem] = buildPanel({ tasks: [failedTask], runEpoch: 1 }).running;
  assert.equal(panelItem.error, 'download_http_503');
  assert.equal(f.queue.length, 1, '失败后按既有机制排了自动重试');

  f.queue.shift()();
  await until(() => f.repo.getTask(id).status === 'completed');
  assert.equal(f.repo.getTask(id).last_error, null);
  assert.equal(f.library.repo.getFile(1, f.repo.getTask(id).target_rel_path).owned, 1);
  assert.match(fs.readFileSync('src/web/waterfall/DownloadPanel.vue', 'utf8'), /data-testid="download-item-error"/);
  assert.equal(fs.readFileSync('src/web/restore/RestoreMissingList.vue', 'utf8').includes('失败不再重试'), false);
});
