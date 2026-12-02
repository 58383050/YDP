// M2 单元：作品候选准入与跨源两级归同（seq 594 准入面/602/601 载体；方案卷一 §2.2(b)；
// §11 行 13 断言 1—4 的准入侧）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-adm-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

const P777 = {
  source: 'P',
  sourcePid: '777',
  originUrl: 'https://www.pixiv.net/artworks/777',
  pages: [{ contentKey: null, resolution: '1200x1800' }, { contentKey: null, resolution: '1100x1700' }],
};

test('§11 断言 1（页分立）：P 两页源 → 恰 1 work，work_version 含 P-p0、P-p1 两行，不并一条（PF-119）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const r = admission.admitSourceRecord(P777, { now: 1 });
  assert.equal(r.result, 'independent');
  const versions = db.prepare('SELECT * FROM work_version WHERE work_id = ? ORDER BY id').all(r.workId);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
  assert.deepEqual(versions.map((v) => v.page_key), ['p0', 'p1']);
  assert.ok(versions.every((v) => v.page_basis === 'pages_response'));
  assert.deepEqual(versions.map((v) => v.resolution), ['1200x1800', '1100x1700'], '各自保留分辨率');
});

test('§11 断言 3（页 URL 对应→页级归同）：Y-A source=…/777_p1.jpg → merged_page、page_key=p1；两准入方向结果一致', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P777, { now: 1 });
  const yA = {
    source: 'Y',
    sourcePid: '9001',
    contentKey: 'md5a',
    originUrl: 'https://pximg.net/img-original/img/2026/01/01/00/00/00/777_p1.jpg',
  };
  const r1 = admission.admitSourceRecord(yA, { now: 2 }); // P 先 Y 后
  assert.equal(r1.result, 'merged_page');
  assert.equal(r1.workId, p.workId);
  const yRow = db
    .prepare("SELECT * FROM work_version WHERE source = 'Y' AND source_pid = '9001'")
    .get();
  assert.equal(yRow.page_key, 'p1');
  assert.equal(yRow.page_basis, 'pximg_p_url');
  const ws = db.prepare('SELECT origin_url FROM work_source WHERE id = ?').get(r1.workSourceId);
  assert.equal(ws.origin_url, yA.originUrl, 'origin_url 记页级原文，不转写');

  // Y 先 P 后方向：全新库倒序准入，结果一致
  const db2 = freshDb(t);
  const admission2 = createAdmission(db2);
  const y1 = admission2.admitSourceRecord(yA, { now: 1 });
  assert.equal(y1.result, 'independent', 'Y 先入无证据建独立 work');
  const p2 = admission2.admitSourceRecord(P777, { now: 2 });
  assert.equal(p2.result, 'independent', 'P 不与 Y 对碰（md5 是 Y/D 原生事实）');
  // 两方向 work 分立（Y 先行方向无 P 反链成立——Y-A 已在独立 work）：
  // 该方向差异如实呈现：Y-A 的 pximg 形态指向 777，但 P 尚未准入；Y-A 页形态在 P 准入后由
  // 再访问路径归并（revisited 不改页列），残余 U-B02-1 范围（方案卷三 §9.4）。
  assert.notEqual(p2.workId, y1.workId);
});

test('§11 断言 2（待定不并入）：Y-B 仅作品链接 → work_linked_page_pending、page_key=NULL', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P777, { now: 1 });
  const yB = {
    source: 'Y',
    sourcePid: '9002',
    contentKey: 'md5b',
    originUrl: 'https://pixiv.net/artworks/777', // 仅作品链接（work 级②成立、页级皆无）
  };
  const r = admission.admitSourceRecord(yB, { now: 2 });
  assert.equal(r.result, 'work_linked_page_pending');
  assert.equal(r.workId, p.workId, 'work 级已核事实（source 指回 P）→ 入该 work');
  const row = db.prepare("SELECT * FROM work_version WHERE source = 'Y' AND source_pid = '9002'").get();
  assert.equal(row.page_key, null);
  assert.equal(row.page_basis, null);
  assert.equal(row.page_basis !== 'pximg_p_url' && row.page_key == null, true, '不猜页号（PF-119）');
});

test('§11 断言 4（同页多源择一之准入侧）：D 帖 md5=Y-A → md5_equal 入同页', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P777, { now: 1 });
  const yA = {
    source: 'Y',
    sourcePid: '9001',
    contentKey: 'md5a',
    originUrl: 'https://pximg.net/img-original/img/2026/01/01/00/00/00/777_p1.jpg',
  };
  admission.admitSourceRecord(yA, { now: 2 });
  const d = {
    source: 'D',
    sourcePid: 'd501',
    contentKey: 'md5a', // 与 Y-A 相等 → 同页（md5_equal）
    originUrl: 'https://danbooru.donmai.us/posts/501',
  };
  const r = admission.admitSourceRecord(d, { now: 3 });
  assert.equal(r.result, 'merged_page');
  assert.equal(r.workId, p.workId);
  const dRow = db.prepare("SELECT * FROM work_version WHERE source = 'D' AND source_pid = 'd501'").get();
  assert.equal(dRow.page_key, 'p1', '页号取对碰行（Y-A=p1）');
  assert.equal(dRow.page_basis, 'md5_equal');
});

test('U-B02-1 残余：Y-C 无 source 且 md5 各异 → 无 work 级证据，独立 work 不猜（D015）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  admission.admitSourceRecord(P777, { now: 1 });
  const yC = { source: 'Y', sourcePid: '9003', contentKey: 'md5c', originUrl: null };
  const r = admission.admitSourceRecord(yC, { now: 2 });
  assert.equal(r.result, 'independent');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 2);
});

test('594 (0)/602 同 (source,pid) 再发现：内容不变 revisited；内容变 versioned（同 work 新版本行）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const y = { source: 'Y', sourcePid: '9001', contentKey: 'md5a', originUrl: 'https://yande.re/post/show/9001' };
  const r1 = admission.admitSourceRecord(y, { now: 1 });
  assert.equal(r1.result, 'independent');
  const r2 = admission.admitSourceRecord(y, { now: 2 });
  assert.equal(r2.result, 'revisited');
  assert.equal(r2.workId, r1.workId);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version').get().n, 1, '内容不变不新增行');
  // 旧 PID 新内容 → 新版本行，旧行不吞并、不改
  const yNew = { source: 'Y', sourcePid: '9001', contentKey: 'md5z', resolution: '800x600' };
  const r3 = admission.admitSourceRecord(yNew, { now: 3 });
  assert.equal(r3.result, 'versioned');
  assert.equal(r3.workId, r1.workId, '同一 work');
  const rows = db
    .prepare('SELECT content_key, resolution FROM work_version WHERE work_id = ? ORDER BY id')
    .all(r1.workId)
    .map((r) => ({ content_key: r.content_key, resolution: r.resolution }));
  assert.deepEqual(rows, [
    { content_key: 'md5a', resolution: null },
    { content_key: 'md5z', resolution: '800x600' },
  ]);
});

test('D6（二审 r4）contentKey 缺席不得证明未变化：页数同、分辨率 100x100→200x200 → versioned 且两版本', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  // 生产 P 记录不提供 contentKey（recordFetcher 页记录只有分辨率事实）
  const first = admission.admitSourceRecord(
    {
      source: 'P',
      sourcePid: '601',
      originUrl: 'https://www.pixiv.net/artworks/601',
      pages: [{ contentKey: null, resolution: '100x100' }],
    },
    { now: 1 },
  );
  assert.equal(first.result, 'independent');
  const second = admission.admitSourceRecord(
    {
      source: 'P',
      sourcePid: '601',
      originUrl: 'https://www.pixiv.net/artworks/601',
      pages: [{ contentKey: null, resolution: '200x200' }],
    },
    { now: 2 },
  );
  assert.equal(second.result, 'versioned', '分辨率变化是实际版本事实差异，不得吞为 revisited');
  const versions = db
    .prepare('SELECT resolution, content_key, page_key, page_basis FROM work_version WHERE work_id = ? ORDER BY id')
    .all(second.workId);
  assert.equal(versions.length, 2, 'work_version 含两个版本');
  assert.deepEqual(versions.map((v) => v.resolution), ['100x100', '200x200']);
  assert.equal(second.workId, first.workId, '同一 work');
});

test('D6（二审 r4）有事实且一致才 revisited：分辨率一致＋contentKey 缺席 → 实际事实比对成立 revisited', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const rec = {
    source: 'P',
    sourcePid: '602',
    originUrl: 'https://www.pixiv.net/artworks/602',
    pages: [{ contentKey: null, resolution: '100x100' }],
  };
  admission.admitSourceRecord(rec, { now: 1 });
  const r2 = admission.admitSourceRecord(rec, { now: 2 });
  assert.equal(r2.result, 'revisited', '已取得的版本事实（分辨率）一致 → revisited；非 contentKey 短路');
});

test('B5（二审 r2）三连同输入：100x100→200x200→200x200 → 第三次 revisited，work_version 恰两行（不重复入库）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const rec = (resolution) => ({
    source: 'P',
    sourcePid: 'b5',
    originUrl: 'https://www.pixiv.net/artworks/b5',
    pages: [{ contentKey: null, resolution }],
  });
  const r1 = admission.admitSourceRecord(rec('100x100'), { now: 1 });
  assert.equal(r1.result, 'independent');
  const r2 = admission.admitSourceRecord(rec('200x200'), { now: 2 });
  assert.equal(r2.result, 'versioned');
  // r5 B5 回归：第三次同分辨率不得再判 versioned/插入重复版本行（对应页的版本事实一致）
  const r3 = admission.admitSourceRecord(rec('200x200'), { now: 3 });
  assert.notEqual(r3.result, 'versioned', '同版本事实不得重复入库');
  assert.equal(r3.result, 'revisited');
  const rows = db
    .prepare('SELECT resolution, page_key FROM work_version WHERE source = ? AND source_pid = ? ORDER BY id')
    .all('P', 'b5');
  assert.deepEqual(
    rows.map((r) => ({ resolution: r.resolution, page_key: r.page_key })),
    [
      { resolution: '100x100', page_key: 'p0' },
      { resolution: '200x200', page_key: 'p0' },
    ],
    '历史版本保留、恰两行（不得另建去重旁路）',
  );
});

test('B5（二审 r2）多页源对应页比较：两页源第二次同事实 revisited、单页变版 versioned 后不再重复', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const twoPages = (r0, r1) => ({
    source: 'P',
    sourcePid: 'b5m',
    originUrl: 'https://www.pixiv.net/artworks/b5m',
    pages: [{ contentKey: null, resolution: r0 }, { contentKey: null, resolution: r1 }],
  });
  const a = admission.admitSourceRecord(twoPages('100x100', '110x110'), { now: 1 });
  assert.equal(a.result, 'independent');
  const b = admission.admitSourceRecord(twoPages('100x100', '110x110'), { now: 2 });
  assert.equal(b.result, 'revisited', '逐对应页（p0/p1 最新版本事实）一致 → 未变化');
  const c = admission.admitSourceRecord(twoPages('100x100', '220x220'), { now: 3 });
  assert.equal(c.result, 'versioned', 'p1 分辨率变化 → 新版本');
  const d = admission.admitSourceRecord(twoPages('100x100', '220x220'), { now: 4 });
  assert.equal(d.result, 'revisited', '历史版本行累计后同事实仍判未变化（不得用全表行数）');
  const rows = db
    .prepare('SELECT resolution, page_key FROM work_version WHERE source = ? AND source_pid = ? ORDER BY id')
    .all('P', 'b5m');
  assert.deepEqual(
    rows.map((r) => ({ resolution: r.resolution, page_key: r.page_key })),
    [
      { resolution: '100x100', page_key: 'p0' },
      { resolution: '110x110', page_key: 'p1' },
      { resolution: '220x220', page_key: 'p1' },
    ],
    'versioned 只落有新版本事实的页（p0 未变不重现，GM-028 seq 711 每页独立单位）',
  );
});

// ── r6 R3-B03（二审 r3）：取页失败不得冒充「成功空页」；零插行不得虚报 versioned ──

const P_PAGES = (pid, r0, r1) => ({
  source: 'P',
  sourcePid: pid,
  originUrl: `https://www.pixiv.net/artworks/${pid}`,
  pages: [
    { contentKey: null, resolution: r0 },
    { contentKey: null, resolution: r1 },
  ],
});
const P_PENDING = (pid) => ({
  source: 'P',
  sourcePid: pid,
  originUrl: `https://www.pixiv.net/artworks/${pid}`,
  pages: null,
  pagesPending: true, // 页事实待定（取页失败）——与「取到 0 页」（pages=[]）严格区分
});

 test('R3-B03 复现路径：已有两页作品 → 取页失败待定 → 不虚报 versioned、行数不变、统计不计 versioned', async (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const first = admission.admitSourceRecord(P_PAGES('r3b3', '100x100', '110x110'), { now: 1 });
  assert.equal(first.result, 'independent');
  const countVersions = () =>
    db.prepare('SELECT COUNT(*) AS n FROM work_version WHERE source = ? AND source_pid = ?').get('P', 'r3b3').n;
  const before = countVersions();
  assert.equal(before, 2);

  // 取页失败记录（二审复现路径：fetchIllustRecords 失败→曾经的 pages=[] 现为 pagesPending）
  const r = admission.admitSourceRecord(P_PENDING('r3b3'), { now: 2 });
  assert.notEqual(r.result, 'versioned', '取页失败不是内容变化，不得报 versioned');
  assert.equal(r.result, 'work_linked_page_pending');
  assert.deepEqual(r.versionIds, [], '无版本行插入');
  assert.equal(countVersions(), before, 'work_version 行数不变（历史版本一律保留）');
  assert.equal(r.workId, first.workId, 'work 在册事实保留');

  // 统计口径：backfill 汇总不计入 versioned
  const summary = await createBackfill(db).runBackfill('P', async () => [P_PENDING('r3b3')]);
  assert.equal(summary.versioned, 0, '统计里不计入 versioned');
  assert.equal(summary.pagePending, 1, '计入既有待定语义 work_linked_page_pending');
  assert.equal(countVersions(), before, '汇总后行数仍不变');
});

test('R3-B03 零插行守卫：提交页均为已证未变页（页集合规模不等但无新事实）→ revisited 不虚报 versioned', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  admission.admitSourceRecord(P_PAGES('r3b3b', '100x100', '110x110'), { now: 1 });
  // 只提交未变 p0（历史有 p0+p1）：页集合规模不等 → 不判 unchanged；但无任何新版本事实 →
  // 不得 versioned/versionIds=[]（二审反例），零插行按再发现未变化处理
  const r = admission.admitSourceRecord(
    { source: 'P', sourcePid: 'r3b3b', originUrl: 'https://www.pixiv.net/artworks/r3b3b', pages: [{ contentKey: null, resolution: '100x100' }] },
    { now: 2 },
  );
  assert.equal(r.result, 'revisited', '零插行不得虚报 versioned');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version WHERE source = ? AND source_pid = ?').get('P', 'r3b3b').n, 2, '不触旧行');
});

test('R3-B03 待定后恢复：取页成功且事实一致 → revisited（待定不留脏状态）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  admission.admitSourceRecord(P_PAGES('r3b3c', '100x100', '110x110'), { now: 1 });
  const pending = admission.admitSourceRecord(P_PENDING('r3b3c'), { now: 2 });
  assert.equal(pending.result, 'work_linked_page_pending');
  const again = admission.admitSourceRecord(P_PAGES('r3b3c', '100x100', '110x110'), { now: 3 });
  assert.equal(again.result, 'revisited', '恢复取页后同事实仍是未变化');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_version WHERE source = ? AND source_pid = ?').get('P', 'r3b3c').n, 2, '不重复入库');
});

test('R3-B03 记录获取面：取页失败产出 pagesPending 待定记录（不冒充成功空页），成功空数组仍 pages=[]', async (t) => {
  const db = freshDb(t);
  const calls = [];
  const pool = {
    run: async (task, fn) => {
      calls.push(task);
      return calls.length === 1
        ? { ok: false, outcome: 'connection', result: null, port: 7911, tried: [7911] } // 取页失败
        : { ok: true, outcome: 'ok', result: { pages: [] }, port: 7911, tried: [7911] }; // 成功且响应为空数组
    },
  };
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=sid' },
    clients: () => ({ origin: 'https://www.pixiv.net', fetchIllustPages: async () => {} }),
    pool,
  });
  const records = await fetcher.fetchIllustRecords('P', '777', ['fail-id', 'empty-id'], '777');
  assert.equal(records[0].pagesPending, true, '失败 → 待定标记');
  assert.equal(records[0].pages, null, '待定记录无页集合');
  assert.equal(records[1].pagesPending, undefined, '成功记录不带待定标记（同一事实单一表示）');
  assert.deepEqual(records[1].pages, [], '成功且响应确为空数组才 pages=[]');
  // 全链（二审复现路径闭合）：失败待定记录经 runBackfill 汇总不计 versioned
  const summary = await createBackfill(db).runBackfill('P', async () => records);
  assert.equal(summary.versioned, 0, '取页失败全链不计 versioned');
  assert.equal(summary.pagePending, 1, '待定语义计入 pagePending');
});

test('work_source UNIQUE(source, source_pid)：重复登记被约束拒绝（单写者防重）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  admission.admitSourceRecord({ source: 'Y', sourcePid: '9001', contentKey: 'a' }, { now: 1 });
  // 直接 INSERT 同键（绕过准入）被 UNIQUE 拒绝——准入口径之外无第二写者
  assert.throws(() =>
    db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (1, ?, ?, ?)').run('Y', '9001', 'available'),
  );
});
