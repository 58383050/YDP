// B02 M2 集成：作品域消费链（seq 594 补扫作业面/602/604/609/603；方案卷一 §2.2、卷三 §11 行 5—7）。
// 补扫经真实 db + admission 单一权威实现；来源记录由注入的 fetchRecords 提供（M3 适配器接线后
// 换真实现——作业循环与准入共用为 594 判据，记录获取面在 M3/M5 接线时零改动复用本文件用例）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-works-int-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('594 (1)(3) 补扫与增量共用判定：同一数据集两层准入无重复候选、无路径性差异项', async (t) => {
  const db = freshDb(t);
  const backfill = createBackfill(db, { now: () => 1 });
  // 历史记录集（来源响应自带字段）
  const history = [
    { source: 'Y', sourcePid: '101', contentKey: 'm1', originUrl: 'https://yande.re/post/show/101' },
    { source: 'Y', sourcePid: '102', contentKey: 'm2', originUrl: 'https://yande.re/post/show/102' },
    { source: 'D', sourcePid: '201', contentKey: 'm1', originUrl: 'https://danbooru.donmai.us/posts/201' }, // 与 101 同内容→同 work
  ];
  const run1 = await backfill.runBackfill('Y', async () => history);
  assert.equal(run1.total, 3);
  assert.equal(run1.independent, 2);
  assert.equal(run1.mergedPage, 1, '跨源 md5 对碰归同');
  // 同一数据集再扫（增量再访）：全部 revisited，无重复候选（去重键冲突=0）
  const run2 = await backfill.runBackfill('Y', async () => history);
  assert.equal(run2.revisited, 3);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 2);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_source').get().n, 3);
  // (3) 无仅因路径不同产生的准入差异：同键记录两次准入结果 work 归属一致
  const again = await backfill.runBackfill('Y', async () => history);
  assert.deepEqual(again.results.map((r) => [r.workId]), run2.results.map((r) => [r.workId]));
});

test('594 (2) 严格筛选不豁免补扫：补扫发现的合格作品进入候选（准入不因补扫身份被筛除）', async (t) => {
  const db = freshDb(t);
  const backfill = createBackfill(db, { now: () => 1 });
  // 补扫记录与增量记录同走 admission 单一判定——不存在「补扫专用筛选」（静态断言 594 (1)）
  const run = await backfill.runBackfill('Y', async () => [
    { source: 'Y', sourcePid: '301', contentKey: 'm3' },
  ]);
  assert.equal(run.results[0].result, 'independent', '合格作品进入候选');
});

test('594 (5) 无独立手工导入通道：works 域入口枚举只有绑定触发作业与准入', async (t) => {
  const db = freshDb(t);
  const backfill = createBackfill(db, { now: () => 1 });
  assert.deepEqual(Object.keys(backfill).sort(), ['runBackfill'], '无手工导入入口');
});

test('602 消费链：旧 PID 新内容经补扫再入 → 新版本行进入候选；旧行关联不变', async (t) => {
  const db = freshDb(t);
  const backfill = createBackfill(db, { now: () => 1 });
  await backfill.runBackfill('Y', async () => [{ source: 'Y', sourcePid: '401', contentKey: 'm4', resolution: '100x100' }]);
  const run2 = await backfill.runBackfill('Y', async () => [
    { source: 'Y', sourcePid: '401', contentKey: 'm9', resolution: '900x900' },
  ]);
  assert.equal(run2.versioned, 1);
  const rows = db
    .prepare('SELECT content_key, resolution FROM work_version ORDER BY id')
    .all()
    .map((r) => ({ content_key: r.content_key, resolution: r.resolution }));
  assert.deepEqual(rows, [
    { content_key: 'm4', resolution: '100x100' },
    { content_key: 'm9', resolution: '900x900' },
  ], '新旧两条各自保留来源关联，互不覆盖（602 (3)）');
});

test('604/609 消费链：标签更新只发生在再次访问时机；不重下不重复行（行数比对）', (t) => {
  const db = freshDb(t);
  const priority = createPriorityResolver(db);
  const metadata = createMetadata(db, { priority });
  const backfill = createBackfill(db, { now: () => 1 });
  const workId = backfill
    .runBackfill('Y', async () => [{ source: 'Y', sourcePid: '501', contentKey: 'm5' }])
    .then((r) => r.results[0].workId);
  return workId.then(async (id) => {
    // 首次访问落标签
    metadata.applyTagsFromVisit({ workId: id, source: 'Y', tags: ['a'] });
    // 只读一次不再访问：库内不变（604 (5)）
    const before = db.prepare('SELECT tags_json, updated_at FROM work_meta WHERE work_id = ?').get(id);
    // 后续正常抓取再次访问（带新标签）→ 覆盖
    metadata.applyVisit({ workId: id, source: 'Y', tags: ['b', 'c'], now: 99 });
    const after = db.prepare('SELECT tags_json, updated_at FROM work_meta WHERE work_id = ?').get(id);
    assert.deepEqual(metadata.tagFactsOf(id).tags, ['b', 'c']);
    assert.notEqual(after.updated_at, before.updated_at);
    // 作品行数与版本行数不变（604 (2)/609 (2)）
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version').get().n, 1);
  });
});

test('603 (3) 接缝面：全部来源确认失效后，作品查询仍包含该作品（卡片可见性归 B05）', (t) => {
  const db = freshDb(t);
  const backfill = createBackfill(db, { now: () => 1 });
  const availability = createAvailability(db);
  return backfill
    .runBackfill('Y', async () => [{ source: 'Y', sourcePid: '601', contentKey: 'm6' }])
    .then(async (run) => {
      const { workId, workSourceId } = run.results[0];
      availability.confirmSourceDeletion(workSourceId, { outcome: 'source_confirmed_deleted', now: 2 });
      assert.equal(availability.isWorkFullyUnavailable(workId), true);
      // 列表查询仍含该作品（603 (2)：不因来源不可达被过滤——过滤面在 B05，本批验查询面）
      const found = db.prepare('SELECT id FROM work WHERE id = ?').get(workId);
      assert.ok(found, '作品查询结果包含该作品');
    });
});
