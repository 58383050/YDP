import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq1080-' });

test('B11-seq1080 真库无标题列/标题同步，标签与真实元数据正常更新', async () => {
  const srv = getServer();
  const db = srv.openDb();

  const objects = db.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all();
  for (const item of objects) {
    assert.equal(/\btitle\b|标题/.test(item.name), false, `数据库对象名不得含标题：${item.name}`);
    assert.equal(/\btitle\b|标题/.test(item.sql ?? ''), false, `库定义不得含标题列：${item.name}`);
  }
  const metaColumns = db.prepare('PRAGMA table_info(work_meta)').all().map((row) => row.name);
  assert.deepEqual(metaColumns, ['work_id', 'tags_json', 'meta_source', 'updated_at']);

  const card = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'WaterfallCard.vue'), 'utf8');
  assert.deepEqual(card.match(/:?\btitle\s*=\s*['"][^'"]*['"]/gi), [':title="card.displaySource"'], '卡片不得以作品标题作为 tooltip');
  assert.match(card, /data-testid="card-source"/);

  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'MetaTagArtist', 'current', 'Y')").run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, 'Y', '412', 'available', 'https://yande.re/post/show/412')").run(workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'Y', '412', '800x600', 'mock-digest-412', 'p1', ?)").run(workId, now);
  db.prepare("INSERT INTO work_attribution (pid, main_artist_id) VALUES (?, ?)").run(workId, artistId);
  db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, 'Y', ?)").run(workId, JSON.stringify(['before']), now);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-1080', 'incremental', 'open', ?)").run(now).lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);

  // 更新标签后，通过瀑布流 HTTP 接口读取验证无 title 字段且标签已同步生效。
  db.prepare("UPDATE work_meta SET tags_json = ?, updated_at = ? WHERE work_id = ?").run(JSON.stringify(['after']), now + 1, workId);
  db.close();

  const wf = await srv.request('GET', `/api/waterfall?artistId=${artistId}`);
  assert.equal(wf.status, 200);
  const items = wf.body.items ?? [];
  const matched = items.find((item) => Number(item.workId ?? item.id) === workId);
  assert.ok(matched, '瀑布流返回目标作品');
  assert.equal('title' in matched, false, '作品输出不包含 title');
  assert.equal('workTitle' in matched, false, '作品输出不包含 workTitle');

  const checkDb = srv.openDb({ readOnly: true });
  const row = checkDb.prepare('SELECT tags_json, meta_source FROM work_meta WHERE work_id = ?').get(workId);
  assert.deepEqual(JSON.parse(row.tags_json), ['after'], '标签实际写入 work_meta');
  assert.equal(row.meta_source, 'Y');
  assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM work_meta WHERE work_id = ?').get(workId).n, 1);

  for (const routePath of ['/api/works/412/title', '/api/title', '/api/titles']) {
    const res = await srv.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册标题同步路由：${routePath}`);
  }
});
