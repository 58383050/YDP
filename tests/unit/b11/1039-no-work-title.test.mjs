import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const WORK_TITLE = /(?:^|[_.'"`\s])(?:work|post|image|artwork|作品|图片)[_.'"`\s-]*(?:title|标题)|(?:title|标题)[_.'"`\s-]*(?:work|post|image|artwork|作品|图片)/i;

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq1039-' });

test('B11-seq1039 作品面无标题字段与标题页面，标签与元数据契约完整', async () => {
  const card = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'WaterfallCard.vue'), 'utf8');
  assert.equal(WORK_TITLE.test(card), false, '瀑布流卡片不得出现作品标题字段/文案');
  assert.match(card, /data-testid="card-source"/);
  assert.match(card, /data-testid="card-status"/);

  const toolbar = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'PreviewToolbar.vue'), 'utf8');
  assert.equal(WORK_TITLE.test(toolbar), false, '预览工具条不得出现作品标题');
  assert.match(toolbar, /data-testid="preview-tags"/);

  for (const file of webFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/data-testid=["']([^"']+)["']/g)) {
      assert.equal(WORK_TITLE.test(match[1]), false, `${path.relative(REPO_ROOT, file)} 不得有作品标题控件：${match[1]}`);
    }
  }

  const srv = getServer();

  for (const [method, routePath] of [
    ['GET', '/api/title'],
    ['GET', '/api/titles'],
    ['GET', '/api/works/1/title'],
    ['POST', '/api/works/1/title'],
    ['GET', '/api/waterfall/title'],
    ['GET', '/api/waterfall/titles'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册作品标题路由：${method} ${routePath}`);
  }

  const db = srv.openDb();
  const metaColumns = db.prepare('PRAGMA table_info(work_meta)').all().map((row) => row.name);
  assert.deepEqual(metaColumns, ['work_id', 'tags_json', 'meta_source', 'updated_at'], '元数据表只承载标签与来源，无标题列');

  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'NoTitleArtist', 'current', 'Y')").run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare("INSERT INTO artist_selection (artist_id) VALUES (?)").run(artistId);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, 'Y', '412', 'available', 'https://yande.re/post/show/412')").run(workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'Y', '412', '800x600', 'mock-digest-412', 'p1', ?)").run(workId, now);
  db.prepare("INSERT INTO work_attribution (pid, main_artist_id) VALUES (?, ?)").run(workId, artistId);
  db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, 'Y', ?)").run(workId, JSON.stringify(['after']), now);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-1039', 'incremental', 'open', ?)").run(now).lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  db.close();

  const wf = await srv.request('GET', `/api/waterfall?artistId=${artistId}`);
  assert.equal(wf.status, 200);
  const serialized = JSON.stringify(wf.body);
  assert.equal(WORK_TITLE.test(serialized), false, '瀑布流响应不得出现作品标题字段');
  const items = wf.body.items ?? [];
  assert.ok(items.length >= 1, '已发布作品可在瀑布流中读出');
  for (const item of items) {
    assert.equal('title' in item, false, '作品卡片对象不得包含 title 字段');
    assert.equal('workTitle' in item, false, '作品卡片对象不得包含 workTitle 字段');
  }
  const matched = items.find((item) => Number(item.workId ?? item.id) === workId);
  assert.ok(matched, '能定位目标作品卡片');
  assert.deepEqual(matched.tags ?? JSON.parse(srv.openDb({ readOnly: true }).prepare('SELECT tags_json FROM work_meta WHERE work_id = ?').get(workId).tags_json), ['after'], '标签元数据正常可读');

  const verifyDb = srv.openDb({ readOnly: true });
  assert.equal(verifyDb.prepare('SELECT meta_source FROM work_meta WHERE work_id = ?').get(workId).meta_source, 'Y');
  assert.equal(verifyDb.prepare('SELECT COUNT(*) AS n FROM work_meta WHERE work_id = ?').get(workId).n, 1);
});
