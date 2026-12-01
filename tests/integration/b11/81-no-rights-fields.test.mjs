import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { migrate } from '../../../src/server/db.js';
import { postPageHref, sourceWorkHref, tagHref } from '../../../src/web/waterfall/external-links.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);
const SIDECAR_EXT = /\.(json|txt)$/i;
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

function columnsOf(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name);
}

function rejectRightsText(text, label) {
  for (const [group, pattern] of Object.entries(RIGHTS_GROUPS)) {
    assert.equal(pattern.test(text), false, `${label} 不得含权利族 ${group}`);
  }
}

test('B11-seq81 作品面无许可/再分发/署名/来源证明字段并检查原图旁侧元数据', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);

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

  for (const route of scan.routePaths()) {
    rejectRightsText(route.path, `路由 ${route.path}`);
  }
  for (const file of scan.webFiles()) {
    const text = scan.read(file);
    for (const match of text.matchAll(/data-testid=["']([^"']+)["']/g)) rejectRightsText(match[1], `${file} data-testid`);
    for (const match of text.matchAll(/["']([a-z][\w]*)["']\s*:/g)) rejectRightsText(match[1], `${file} JSON 键`);
  }
  const downloadFiles = scan.sourceFiles('src/server/download');
  const sidecarText = downloadFiles.map((file) => scan.read(file)).join('\n');
  rejectRightsText(sidecarText, '下载落盘代码');
  assert.equal(/\.(json|txt)['"`]|join\([^)]*\.(json|txt)/i.test(sidecarText), false, '落盘代码不得拼装原图旁侧 JSON/TXT 元数据');
  const sidecarCalls = sidecarText.match(/writeFileSync\([^)]*\)/g) ?? [];
  assert.deepEqual(sidecarCalls.filter((call) => SIDECAR_EXT.test(call)), [], '不得写原图旁侧 JSON/TXT 元数据');

  const card = {
    displaySource: 'Y',
    displayRowIndex: 0,
    sources: [{ source: 'Y', sourcePid: '42', siteOrigin: 'https://yande.re', originUrl: 'https://www.pixiv.net/artworks/42' }],
  };
  assert.equal(postPageHref(card), 'https://yande.re/post/show/42');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/42');
  assert.equal(tagHref(card, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
});
