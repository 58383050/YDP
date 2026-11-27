// 798：疑似异常下载结果展示候选内容并由用户手动决定是否保存；确认前不算成功，确认后入库并计入下载完成历史与统计。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, until, NOT_IMAGE, goodImage, serveRestore } from './_fixture.js';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';
import { buildPanel } from '../../../src/server/download/panel.js';

const asNotImage = async () => ({ bytes: NOT_IMAGE });

test('798 非图像字节：登记待确认、任务终止、确认前库内无任何成功记录', async (t) => {
  const f = restoreFixture(t, { transfer: asNotImage });
  const res = await f.service.requestCard({ workId: 8101, pageKey: 'p0', tier: 3, angle: 90 });
  await until(() => !['running', 'pending'].includes(f.repo.getTask(res.task.id).status));

  assert.equal(f.repo.getTask(res.task.id).status, 'aborted', '确认前不是 completed');
  assert.deepEqual(f.library.repo.listFiles(1), [], '确认前不计成功、不写 owned');
  assert.deepEqual(f.repo.listHistory(), [], '确认前不计入下载历史');
  assert.deepEqual(f.restore.pending.list(), [{ id: 1, workId: 8101, pageKey: 'p0', reason: 'download_not_image' }]);
  assert.equal(fs.readFileSync(path.join(f.pendingDir, fs.readdirSync(f.pendingDir)[0])).equals(NOT_IMAGE), true);
});

test('798 确认：临时字节按命名规则与 .rot 边车移入正式库，upsertFile 计成功且原任务转为 completed 计入历史', async (t) => {
  const f = restoreFixture(t, { transfer: asNotImage });
  const res = await f.service.requestCard({ workId: 8102, pageKey: 'p0', tier: 3, angle: 90 });
  await until(() => f.restore.pending.list().length === 1);

  const out = f.restore.pending.confirm(f.restore.pending.list()[0].id);
  assert.equal(out.fileRelPath, res.task.target_rel_path);
  const abs = path.join(f.libraryRoot, out.fileRelPath);
  assert.equal(fs.readFileSync(abs).equals(NOT_IMAGE), true);
  assert.equal(fs.readFileSync(rotationSidecarOf(abs), 'utf8').trim(), '90');
  const row = f.library.repo.getFile(1, out.fileRelPath);
  assert.equal(row.owned, 1);
  assert.equal(row.present, 1);
  assert.equal(f.repo.getTask(res.task.id).status, 'completed', '人工确认后原任务计入完成');
  assert.deepEqual(f.repo.listHistory().map((h) => h.workId), [8102]);
  const panel = buildPanel({ tasks: f.repo.listTasks(), runEpoch: 1 });
  assert.equal(panel.badge.completed, 1);
  assert.deepEqual(f.restore.pending.list(), []);
  assert.deepEqual(fs.readdirSync(f.pendingDir), [], '待确认临时字节随确认移走');
});

test('798 HTTP：候选内容端点按内容返回纯文本或图像字节，确认/删除/重试端点作用于 id', async (t) => {
  const full = await goodImage();
  const truncated = full.subarray(0, Math.floor(full.length / 2));
  const f = restoreFixture(t, {
    transfer: async (task) => (task.work_id === 8103 ? { bytes: NOT_IMAGE } : { bytes: truncated, complete: true }),
  });
  const call = await serveRestore(t, f);
  await f.service.requestCard({ workId: 8103, pageKey: 'p0' });
  await f.service.requestCard({ workId: 8104, pageKey: 'p0' });
  await until(() => f.restore.pending.list().length === 2);

  const listed = await (await call('GET', '/api/restore/pending')).json();
  assert.deepEqual(Object.keys(listed.items[0]).sort(), ['id', 'pageKey', 'reason', 'workId']);

  const textRes = await call('GET', `/api/restore/pending/${listed.items[0].id}/content`);
  assert.equal(textRes.status, 200);
  assert.match(textRes.headers.get('content-type'), /^text\/plain/);
  assert.equal(textRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await textRes.text(), NOT_IMAGE.toString('utf8'));

  const imgRes = await call('GET', `/api/restore/pending/${listed.items[1].id}/content`);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await imgRes.arrayBuffer()).equals(truncated), true);

  assert.equal((await call('GET', '/api/restore/pending/999/content')).status, 404);
  assert.equal((await call('POST', '/api/restore/pending/999/confirm')).status, 404);
  assert.equal((await call('POST', '/api/restore/pending/abc/discard')).status, 400);
  const ok = await call('POST', `/api/restore/pending/${listed.items[0].id}/confirm`);
  assert.equal(ok.status, 200);
  assert.equal((await call('POST', `/api/restore/pending/${listed.items[0].id}/confirm`)).status, 404, '终态行不可重复确认');
});

test('798 同名碰撞改名确认：-1 落盘后下载历史与面板显示实际保存路径与字节数', async (t) => {
  const good = await goodImage();
  let tries = 0;
  const f = restoreFixture(t, { transfer: async () => ({ bytes: ++tries === 1 ? NOT_IMAGE : good }) });
  const call = await serveRestore(t, f);
  const identity = { workId: 9501, pageKey: 'p0' };
  const first = await f.service.requestCard({ ...identity, angle: 90 });
  await until(() => f.repo.getTask(first.task.id).status === 'aborted');
  const [{ id }] = (await (await call('GET', '/api/restore/pending')).json()).items;

  const newer = await f.service.requestCard(identity);
  assert.equal(newer.created, true);
  await until(() => f.repo.getTask(newer.task.id).status === 'completed');

  const res = await call('POST', `/api/restore/pending/${id}/confirm`, {});
  assert.equal(res.status, 200);
  const { fileRelPath: saved } = await res.json();
  assert.notEqual(saved, first.task.target_rel_path);
  assert.equal(fs.readFileSync(path.join(f.libraryRoot, saved)).equals(NOT_IMAGE), true);
  const hist = f.repo.listHistory().find((x) => x.id === first.task.id);
  const panel = buildPanel({ tasks: f.repo.listTasks(), runEpoch: 1 });
  const panelItem = panel.history.find((x) => x.id === first.task.id);
  assert.equal(hist.fileRelPath, saved);
  assert.equal(panelItem.fileRelPath, saved);
  assert.equal(hist.fileSize, NOT_IMAGE.length);
  assert.equal(panel.badge.completed, 2);
});
