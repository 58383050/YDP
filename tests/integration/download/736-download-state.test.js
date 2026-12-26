// 736/GM-299：真实服务瀑布流读面对每张卡片给出确定「已下载／已删除／未下载」值，不用 null 兼表多义。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-736-dlstate-', createLibraryRoot: false });

test('736 同作品各页卡各自出确定下载态（三态互斥且无 null），未下载卡不得继承已下载卡', async () => {
  const app = getApp();
  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b736', 'incremental', 'closed', ?, ?)").run(now, now + 1).lastInsertRowid);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at, image_count) VALUES (?, 'P', '900', 'available', 500, 3)").run(workId);
  const v0 = Number(db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, page_basis, created_at) VALUES (?, 'P', '900', 'p0', 'pages_response', ?)").run(workId, now).lastInsertRowid);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, page_basis, created_at) VALUES (?, 'P', '900', 'p1', 'pages_response', ?)").run(workId, now);
  const v2 = Number(db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, page_basis, created_at) VALUES (?, 'P', '900', 'p2', 'pages_response', ?)").run(workId, now).lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'P', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  db.prepare("INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, '画师甲/900 p0 画师甲.jpg', 1, 1, ?)").run(artistId, v0);
  db.prepare("INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, '画师甲/900 p2 画师甲.jpg', 0, 1, ?)").run(artistId, v2);
  db.close();

  const wf = await app.request('GET', `/api/waterfall?artistId=${artistId}`);
  assert.equal(wf.status, 200);
  const cards = wf.body.items.filter((card) => card.workId === workId);
  const byPage = Object.fromEntries(cards.map((card) => [card.pageKey, card]));
  assert.equal(byPage.p0.downloadState, 'downloaded');
  assert.equal(byPage.p1.downloadState, 'not_downloaded', '未下载卡有确定值');
  assert.equal(byPage.p2.downloadState, 'deleted', '已删除卡有确定值');
  for (const key of ['p0', 'p1', 'p2']) {
    assert.notEqual(byPage[key].downloadState, null, `${key} 不得以 null 表示下载态`);
  }
  assert.equal(new Set(['p0', 'p1', 'p2'].map((k) => byPage[k].downloadState)).size, 3, '三态互斥');
});
