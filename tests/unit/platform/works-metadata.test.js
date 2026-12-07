// M2 单元：元数据域（seq 604/605/609/65/611/613 标签侧；方案卷一 §1.1、§2.1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-meta-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

function seedWorkWithSources(db, sources) {
  const admission = createAdmission(db);
  let workId = null;
  for (const s of sources) {
    const r = admission.admitSourceRecord(s, { now: 1 });
    workId = r.workId;
  }
  return workId;
}

test('604 (1) 变则更新：再次访问标签不同 → 库内值更新；65 无历史表（单行覆盖）', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  metadata.applyVisit({ workId, source: 'Y', tags: ['风景', '天空'], now: 2 });
  metadata.applyVisit({ workId, source: 'Y', tags: ['風景', '夕焼け'], now: 3 });
  const rows = db.prepare('SELECT * FROM work_meta WHERE work_id = ?').all(workId);
  assert.equal(rows.length, 1, '无历史表：当前值单行');
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['風景', '夕焼け']);
  assert.equal(rows[0].meta_source, 'Y');
  assert.equal(rows[0].updated_at, 3);
});

test('604 (3) 平台未提供的字段不清空：缺 tags 的访问保留原值', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  metadata.applyVisit({ workId, source: 'Y', tags: ['a'], now: 2 });
  metadata.applyVisit({ workId, source: 'Y', now: 3 }); // 本次访问未提供 tags
  const row = db.prepare('SELECT * FROM work_meta WHERE work_id = ?').get(workId);
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['a'], '原值保留且无占位写入');
  assert.equal(row.meta_source, 'Y');
});

test('611 (1)(2)/610 标签只落最高优先源：Y>D>P；非最高源写入不生效、无跨源合并、无辅助表', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [
    { source: 'P', sourcePid: '7' },
    { source: 'Y', sourcePid: '1', contentKey: 'a', originUrl: 'https://pixiv.net/artworks/7' },
    { source: 'D', sourcePid: '2', contentKey: 'a' },
  ]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  // Y、D、P 全有效：标签维最高＝Y
  let r = metadata.applyTagsFromVisit({ workId, source: 'Y', tags: ['y1', 'y2'] });
  assert.deepEqual([r.applied], [true]);
  r = metadata.applyTagsFromVisit({ workId, source: 'D', tags: ['d1'] });
  assert.equal(r.applied, false, 'D 非最高优先源，不落');
  assert.equal(r.topSource, 'Y');
  // 缺 Y：D 成为最高
  db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE source = 'Y' AND work_id = ?").run(workId);
  r = metadata.applyTagsFromVisit({ workId, source: 'D', tags: ['d1'] });
  assert.deepEqual(r, { applied: true, topSource: 'D' });
  assert.equal(metadata.applyTagsFromVisit({ workId, source: 'P', tags: ['p1'] }).applied, false, 'P 非最高优先源，不落');
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['d1']);
  // 缺 Y 与 D：P 成为最高
  db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE source = 'D' AND work_id = ?").run(workId);
  assert.equal(metadata.applyTagsFromVisit({ workId, source: 'P', tags: ['p1'] }).applied, true);
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['p1'], '整体替换为单一来源集合，非并集');
  // 模式枚举：标签只有 work_meta 一处（无辅助表/字段）
  const cols = db.prepare("PRAGMA table_info('work_meta')").all().map((c) => c.name);
  assert.deepEqual(cols.sort(), ['meta_source', 'tags_json', 'updated_at', 'work_id']);
});

test('610 仅剩 P 时依序取用（Y/D 永久失效 → P）', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [
    { source: 'P', sourcePid: '7' },
    { source: 'Y', sourcePid: '1', contentKey: 'a', originUrl: 'https://pixiv.net/artworks/7' },
  ]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE source = 'Y' AND work_id = ?").run(workId);
  const r = metadata.applyTagsFromVisit({ workId, source: 'P', tags: ['p1'] });
  assert.equal(r.applied, true, 'Y 失效后 P 依序取用');
});

test('613 (1)(2)(4) 标签侧永久失效：既有标签保留、不补抓；暂时故障不进入本场景', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  metadata.applyTagsFromVisit({ workId, source: 'Y', tags: ['y1'] });
  // Y 置 temporary：仍有效 → Y 访问照常覆盖（4)；其它源访问不落（11)
  db.prepare("UPDATE work_source SET status = 'failed_temporary' WHERE source = 'Y' AND work_id = ?").run(workId);
  let r = metadata.applyTagsFromVisit({ workId, source: 'D', tags: ['d1'] });
  assert.equal(r.applied, false, '暂时故障不进入永久失效场景，标签保持既有');
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['y1'], '既有标签保留');
  // metadata 不提供批量回访/补抓入口（605 (1)/613 (2)）
  const meta = createMetadata(db, { priority: createPriorityResolver(db) });
  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit', 'tagFactsOf']);
});

test('tagFactsOf.tags 对外投影：有标签返回数组、无记录返回 []', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  assert.deepEqual(metadata.tagFactsOf(workId).tags, [], '无记录＝空集');
  metadata.applyVisit({ workId, source: 'Y', tags: ['风景', '天空'], now: 2 });
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['风景', '天空'], '有标签＝数组');
  assert.deepEqual(metadata.tagFactsOf('no-such-work').tags, [], '未知作品＝空集');
});

test('R-13 标签分类：同列存取名字与类型，无分类事实返回空对象', (t) => {
  const db = freshDb(t);
  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
  metadata.applyTagsFromVisit({
    workId,
    source: 'Y',
    tags: ['touhou', 'hakurei_reimu', 'scenery'],
    tagTypes: { touhou: 'copyright', hakurei_reimu: 'character', scenery: 'general' },
  });
  assert.deepEqual(metadata.tagFactsOf(workId), {
    tags: ['touhou', 'hakurei_reimu', 'scenery'],
    types: { touhou: 'copyright', hakurei_reimu: 'character', scenery: 'general' },
  });
  assert.deepEqual(metadata.tagFactsOf('no-such-work'), { tags: [], types: {} });
});
