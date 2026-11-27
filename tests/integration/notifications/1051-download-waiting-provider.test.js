// seq 1051 (G27): C04 数据面＝下载域真实执行器、真实取件与运行面板。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';
import { createRunner } from '../../../src/server/download/runner.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { listenFree } from '../_listen.js';
import { notificationEnv } from './_fixture.js';

// 取得一个当前无人监听的本机端口：真实连接失败。
async function closedPortUrl() {
  const { createServer } = await import('node:http');
  const server = createServer();
  const port = await listenFree(server);
  await new Promise((resolve) => server.close(resolve));
  return `http://127.0.0.1:${port}/a.jpg`;
}

async function runOneTask(t, { url, transfer, write }) {
  let repo;
  const downloadOf = (db) => {
    repo = createDownloadRepository(db);
    const { panel } = createDownloadReadModel({ repo, runEpoch: 1, progressOf: () => null });
    return { restore: { pending: { list: () => [] } }, panel };
  };
  const { db, get } = await notificationEnv(t).boot({ downloadOf });
  db.exec("INSERT INTO artist (status) VALUES ('confirmed'); INSERT INTO work (created_at) VALUES (1)");
  const task = repo.createTask({
    artistId: 1, workId: 1, pageIndex: 0, url, ext: 'jpg', targetRelPath: 'a/1.jpg', runEpoch: 1, now: 1,
  });
  const settled = new Promise((resolve) => {
    createRunner({
      repo, runEpoch: 1, clock: () => 2, transfer, write, schedule: () => {}, onTaskSettled: resolve,
    }).start();
  });
  await settled;
  const { cards } = await get('/api/notifications');
  return { error: repo.getTask(task.id).last_error, cards };
}

test('B08-1051 真实连接失败的下载任务出 C04 卡', async (t) => {
  const { error, cards } = await runOneTask(t, {
    url: await closedPortUrl(),
    transfer: createHttpTransfer({}),
    write: () => assert.fail('取件失败不应写盘'),
  });
  assert.equal(error, 'download_http_connection');
  assert.deepEqual(cards.map((card) => [card.code, card.key, card.state, card.count]), [['C04', 'C04:1#0', 'failed', 1]]);
});

test('B08-1051 C04_DISK_ERROR 真实执行器的写盘 ENOSPC 不出 C04', async (t) => {
  const { error, cards } = await runOneTask(t, {
    url: 'https://unit.invalid/a.jpg',
    transfer: async () => ({ bytes: Buffer.alloc(1) }),
    write: () => {
      throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    },
  });
  assert.equal(error, 'ENOSPC');
  assert.deepEqual(cards, []);
});
