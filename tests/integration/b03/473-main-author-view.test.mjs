// 473 / G-CAND-494：合作作品在可信主要作者已定时只归主作者作品视图；其他已核实参与者
// 只得到指向同一作品的参与关联入口（association），不并入其个人作品列表；主作者未定时不指定。
// 黑盒验证真实 GET /api/waterfall 与 POST /api/review/items 结论写入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const NOW = 1_700_000_000_000;

function seedArtist(db) {
  return Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
}

function seedRound(db, batchId) {
  return Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', ?)").run(batchId, NOW).lastInsertRowid,
  );
}

function seedCoop(db, { uploader, pid, batchId = `b-${pid}` }) {
  const roundId = seedRound(db, batchId);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(NOW).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', ?, 'available', ?)").run(workId, `Y-${pid}`, Date.parse('2024-01-01T00:00:00Z'));
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', ?)").run(workId, String(pid), Date.parse('2024-02-01T00:00:00Z'));
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, created_at) VALUES (?, 'Y', ?, ?)").run(workId, `Y-${pid}`, NOW);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)").run(roundId, workId, uploader, NOW);
  return workId;
}

async function applyOwnerDecision(srv, { pid, mainArtistId = null, participants = [] }) {
  const created = await srv.request('POST', '/api/review/items', {
    kind: 'work_owner_pending',
    subjectKey: String(pid),
    evidence: [{ type: 'source', sourceId: `p:${pid}` }],
  });
  assert.equal(created.status, 200, created.text);
  const payload = { participants };
  if (mainArtistId !== null) payload.mainArtistId = mainArtistId;
  const decided = await srv.request('POST', `/api/review/items/${created.body.item.id}/decision`, {
    verdict: 'confirm',
    payload,
  });
  assert.equal(decided.status, 200, decided.text);
}

async function waterfallOf(srv, query = '') {
  const sep = query ? '&' : '?';
  const res = await srv.request('GET', `/api/waterfall${query}${sep}strict=lenient`);
  assert.equal(res.status, 200, res.text);
  return res.body.items ?? [];
}

test('473 可信主作者：作品只归主作者个人视图，其他参与者只出参与关联卡', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-473-' });
  const db = srv.openDb();
  const main = seedArtist(db);
  const participant = seedArtist(db);
  const workId = seedCoop(db, { uploader: participant, pid: 1001 });
  await applyOwnerDecision(srv, { pid: 1001, mainArtistId: main, participants: [main, participant] });

  const mainItems = await waterfallOf(srv, `?artistId=${main}`);
  assert.equal(mainItems.length, 1);
  assert.equal(mainItems[0].workId, workId);
  assert.equal(mainItems[0].association, false, '主作者视图是个人作品，不是关联入口');

  const partItems = await waterfallOf(srv, `?artistId=${participant}`);
  const hit = partItems.find((entry) => entry.workId === workId);
  assert.ok(hit, '参与者视图可经关联入口到达同一作品');
  assert.equal(hit.association, true, '参与者看到的是参与关联卡，不是个人作品');
});

test('473 可见瀑布流：主作者与参与者同时勾选时同一作品只出一张（不重复计数）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-473-' });
  const db = srv.openDb();
  const main = seedArtist(db);
  const participant = seedArtist(db);
  const workId = seedCoop(db, { uploader: participant, pid: 1002 });
  await applyOwnerDecision(srv, { pid: 1002, mainArtistId: main, participants: [main, participant] });

  await srv.request('POST', `/api/artists/${main}/selection`, { selected: true });
  await srv.request('POST', `/api/artists/${participant}/selection`, { selected: true });
  const both = await waterfallOf(srv);
  const same = both.filter((entry) => entry.workId === workId);
  assert.equal(same.length, 1, '同一作品身份只出一次');
  assert.equal(same[0].association, false, '优先以主作者的个人作品呈现');

  await srv.request('POST', `/api/artists/${main}/selection`, { selected: false });
  const onlyParticipant = await waterfallOf(srv);
  const reachable = onlyParticipant.filter((entry) => entry.workId === workId);
  assert.equal(reachable.length, 1);
  assert.equal(reachable[0].association, true);
});

test('473 主作者未可信确定：不按上传账号/顺序指定，旧视图行为保持不变', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-473-' });
  const db = srv.openDb();
  const uploader = seedArtist(db);
  const other = seedArtist(db);
  const workId = seedCoop(db, { uploader, pid: 1003 });
  db.prepare("INSERT INTO work_attribution (pid, p_link_state) VALUES (1003, 'none')").run();
  db.prepare('INSERT INTO work_participant (pid, artist_id) VALUES (1003, ?), (1003, ?)').run(uploader, other);

  const uploaderItems = await waterfallOf(srv, `?artistId=${uploader}`);
  assert.equal(uploaderItems.length, 1);
  assert.equal(uploaderItems[0].workId, workId);
  assert.equal(uploaderItems[0].association, false);
  const otherItems = await waterfallOf(srv, `?artistId=${other}`);
  assert.deepEqual(otherItems, [], '主作者未定时其他画师不收作品也不出关联入口');
});

test('473 无归属事实的作品仍按发布行画师出料（旧行为不回归）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-473-' });
  const db = srv.openDb();
  const artistId = seedArtist(db);
  const roundId = seedRound(db, 'b-plain');
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(NOW).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', 'Y-plain', 'available', ?)").run(workId, NOW);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, created_at) VALUES (?, 'Y', 'Y-plain', ?)").run(workId, NOW);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)").run(roundId, workId, artistId, NOW);

  const items = await waterfallOf(srv, `?artistId=${artistId}`);
  assert.equal(items.length, 1);
  assert.equal(items[0].workId, workId);
  assert.equal(items[0].association, false);
});
