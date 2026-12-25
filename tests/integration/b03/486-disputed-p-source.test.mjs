// 486 / G-CAND-507：争议 P 关联在前台不作为可信来源展示。黑盒验证真实 GET /api/waterfall。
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

function seedTwoSource(db, other = 'Y', pid = '9001') {
  const artistId = seedArtist(db);
  const roundId = seedRound(db, `b-${other}-${pid}`);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(NOW).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, 'available', ?)").run(workId, other, `${other}-1`, Date.parse('2024-01-01T00:00:00Z'));
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', ?)").run(workId, pid, Date.parse('2024-02-01T00:00:00Z'));
  db.prepare('INSERT INTO work_version (work_id, source, source_pid, created_at) VALUES (?, ?, ?, ?)').run(workId, other, `${other}-1`, NOW);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, 'released', ?)").run(roundId, other, workId, artistId, NOW);
  return { artistId, workId };
}

async function cardsOfView(srv, artistId) {
  const res = await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient`);
  assert.equal(res.status, 200, res.text);
  return res.body.items ?? [];
}

test('486 无争议时 P 优先于 D（基线，证明判定确实由争议位驱动）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-486-' });
  const { artistId } = seedTwoSource(srv.openDb(), 'D');
  const [card] = await cardsOfView(srv, artistId);
  assert.equal(card.displaySource, 'P');
  assert.equal(card.sources[card.displayRowIndex].source, 'P');
});

test('486 争议 P 关联：保留优先展示的 Y，P 行保留且不可用，原 Y 作品不变', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-486-' });
  const db = srv.openDb();
  const { artistId, workId } = seedTwoSource(db, 'Y');
  db.prepare("INSERT INTO work_attribution (pid, p_link_state) VALUES (9001, 'disputed')").run();
  const card = (await cardsOfView(srv, artistId)).find((entry) => entry.workId === workId);
  assert.ok(card, '原作品仍在瀑布流中（不因争议删除）');
  assert.equal(card.displaySource, 'Y', '展示来源不得是有争议的 P');
  assert.equal(card.sources[card.displayRowIndex].source, 'Y');
  const pRow = card.sources.find((row) => row.source === 'P');
  assert.ok(pRow, '争议 P 关联行与证据仍保留（append-only）');
  assert.equal(pRow.disputed, true);
  assert.equal(card.sources.find((row) => row.source === 'Y').disputed, false);
});

test('486 真正纠正后恢复可信展示（同一读面，不重建第二套状态）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-486-' });
  const db = srv.openDb();
  const { artistId } = seedTwoSource(db, 'D');
  db.prepare("INSERT INTO work_attribution (pid, p_link_state) VALUES (9001, 'disputed')").run();
  assert.equal((await cardsOfView(srv, artistId))[0].displaySource, 'D');
  db.prepare("UPDATE work_attribution SET p_link_state = 'linked' WHERE pid = 9001").run();
  const restored = (await cardsOfView(srv, artistId))[0];
  assert.equal(restored.displaySource, 'P');
  assert.equal(restored.sources.find((row) => row.source === 'P').disputed, false);
});

test('486/F-03 多 P 行：争议位逐 PID 行判定，一条争议不连带另一条，也不改画师归属', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-486-' });
  const db = srv.openDb();
  const uploader = seedArtist(db);
  const wrongOwner = seedArtist(db);
  const roundId = seedRound(db, 'b-multi-p');
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(NOW).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', 'Y-1', 'available', ?)").run(workId, Date.parse('2024-01-01T00:00:00Z'));
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, created_at) VALUES (?, 'Y', 'Y-1', ?)").run(workId, NOW);
  for (const pid of ['9001', '9002']) {
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', ?)").run(workId, pid, Date.parse('2024-02-01T00:00:00Z'));
  }
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)").run(roundId, workId, uploader, NOW);
  db.prepare("INSERT INTO work_attribution (pid, main_artist_id, p_link_state) VALUES (9001, ?, 'disputed')").run(wrongOwner);
  db.prepare("INSERT INTO work_attribution (pid, main_artist_id, p_link_state) VALUES (9002, ?, 'none')").run(uploader);

  const card = (await cardsOfView(srv, uploader)).find((entry) => entry.workId === workId);
  assert.ok(card, '正确行仍在原画师视图');
  assert.deepEqual(
    card.sources.map((row) => [row.sourcePid, row.disputed]),
    [['Y-1', false], ['9001', true], ['9002', false]],
    '争议位只落在 9001 这一行，9002 不受连带',
  );
  assert.equal(card.association, false, '错误行不得把作品改判给错误主作者');
  assert.equal((await cardsOfView(srv, wrongOwner)).some((entry) => entry.workId === workId), false);
});
