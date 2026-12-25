import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { postPageHref, sourceWorkHref, tagHref } from '../../../src/web/waterfall/external-links.js';

const RIGHTS_GROUPS = {
  licenseType: /creative[-_ ]?commons|\bcc[-_ ]?(by|sa|nc|nd)\b|licen[cs]e|copyright|版权|许可类型/i,
  redistributionOrCommercial: /redistribut|commercial|再分发|商用/i,
  attributionRequired: /credit[_ -]?required|require[_ -]?credit|署名要求|attribution[_ -]?required|署名/i,
  provenance: /provenance|来源证明/i,
};
const REQUIRED_COLUMNS = {
  work: ['id'],
  work_source: ['source', 'origin_url'],
  work_version: ['page_key'],
  work_meta: ['tags_json'],
  work_attribution: ['main_artist_id'],
};

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function columnsOf(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name);
}

function rejectRightsText(text, label) {
  for (const [group, pattern] of Object.entries(RIGHTS_GROUPS)) {
    assert.equal(pattern.test(text), false, `${label} 不得含权利族 ${group}`);
  }
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq81-' });

test('B11-seq81 作品面无许可/再分发/署名/来源证明字段并检查原图旁侧元数据', async () => {
  const srv = getServer();
  const db = srv.openDb();

  const objects = db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
  for (const item of objects) {
    rejectRightsText(item.name, `数据库对象名 ${item.name}`);
    rejectRightsText(item.sql ?? '', `数据库对象定义 ${item.name}`);
    if (['table', 'view'].includes(item.type)) {
      for (const column of columnsOf(db, item.name)) rejectRightsText(column, `${item.name}.${column}`);
    }
  }
  for (const [table, required] of Object.entries(REQUIRED_COLUMNS)) {
    const columns = columnsOf(db, table);
    for (const column of required) assert.equal(columns.includes(column), true, `保留列 ${table}.${column}`);
  }

  for (const routePath of [
    '/api/rights',
    '/api/license',
    '/api/licenses',
    '/api/copyright',
    '/api/provenance',
    '/api/works/1/rights',
    '/api/works/1/license',
  ]) {
    const res = await srv.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册权利/许可/来源证明路由：${routePath}`);
  }

  // 造一条已发布作品，通过真实瀑布流接口验证响应不含任何权利族字段。
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'NoRightsArtist', 'current', 'Y')").run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, 'Y', '81', 'available', 'https://yande.re/post/show/81')").run(workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, created_at) VALUES (?, 'Y', '81', '800x600', 'digest-81', 'p1', ?)").run(workId, now);
  db.prepare("INSERT INTO work_attribution (pid, main_artist_id) VALUES (?, ?)").run(workId, artistId);
  db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, 'Y', ?)").run(workId, JSON.stringify(['sky']), now);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b11-81', 'incremental', 'open', ?)").run(now).lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
  db.close();

  const wf = await srv.request('GET', `/api/waterfall?artistId=${artistId}`);
  assert.equal(wf.status, 200);
  rejectRightsText(JSON.stringify(wf.body), '瀑布流响应 JSON');

  for (const file of webFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(REPO_ROOT, file);
    for (const match of text.matchAll(/data-testid=["']([^"']+)["']/g)) rejectRightsText(match[1], `${rel} data-testid`);
    for (const match of text.matchAll(/["']([a-z][\w]*)["']\s*:/g)) rejectRightsText(match[1], `${rel} JSON 键`);
  }

  // 图库目录不得产生原图旁侧 JSON/TXT 元数据文件。
  const sidecars = walkFiles(srv.libraryRoot).filter((f) => /\.(json|txt)$/i.test(f));
  assert.deepEqual(sidecars, [], '不得写原图旁侧 JSON/TXT 元数据');

  const card = {
    displaySource: 'Y',
    displayRowIndex: 0,
    sources: [{ source: 'Y', sourcePid: '42', siteOrigin: 'https://yande.re', originUrl: 'https://www.pixiv.net/artworks/42' }],
  };
  assert.equal(postPageHref(card), 'https://yande.re/post/show/42');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/42');
  assert.equal(tagHref(card, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
});
