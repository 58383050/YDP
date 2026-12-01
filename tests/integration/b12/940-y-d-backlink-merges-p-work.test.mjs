// R-10 §三.1：Y/D 真实形态 source 回链走准入函数（真实 SQLite 事务），并入对应 P work；
// origin_url 保留原始 source 串，不被改写；同一 PID 多条回链只归同一个 work。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-m4-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

const P_WORK = {
  source: 'P',
  sourcePid: '777',
  originUrl: 'https://www.pixiv.net/artworks/777',
  pages: [
    { contentKey: null, resolution: '1200x1800' },
    { contentKey: null, resolution: '1100x1700' },
  ],
};

test('940 Y 语言段作品页回链：并入 P work，页号待定，origin_url 保留原串', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origin = 'https://www.pixiv.net/ja/artworks/777';
  const r = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9001', contentKey: null, originUrl: origin },
    { now: 2 },
  );
  assert.equal(r.workId, p.workId);
  assert.equal(r.result, 'work_linked_page_pending');
  const row = db.prepare('SELECT origin_url FROM work_source WHERE id = ?').get(r.workSourceId);
  assert.equal(row.origin_url, origin);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
});

test('940 D 旧式 member_illust.php?mode=medium&illust_id= 回链：并入 P work，页号待定', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origin = 'https://www.pixiv.net/member_illust.php?mode=medium&illust_id=777';
  const r = admission.admitSourceRecord(
    { source: 'D', sourcePid: 'd501', contentKey: null, originUrl: origin },
    { now: 2 },
  );
  assert.equal(r.workId, p.workId);
  assert.equal(r.result, 'work_linked_page_pending');
  const version = db
    .prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'D' AND source_pid = 'd501'")
    .get();
  assert.equal(version.page_key, null);
  assert.equal(version.page_basis, null);
  assert.equal(
    db.prepare('SELECT origin_url FROM work_source WHERE id = ?').get(r.workSourceId).origin_url,
    origin,
  );
});

test('940 Y 旧图片域名 i2.pixiv.net /img/<旧目录>/<pid>_pN：并入 P work 且页号 p1', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origin = 'https://i2.pixiv.net/img/2020/01/01/00/00/00/777_p1.jpg';
  const r = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9002', contentKey: null, originUrl: origin },
    { now: 2 },
  );
  assert.equal(r.workId, p.workId);
  assert.equal(r.result, 'merged_page');
  const version = db
    .prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'Y' AND source_pid = '9002'")
    .get();
  assert.equal(version.page_key, 'p1');
  assert.equal(version.page_basis, 'pximg_p_url');
});

test('940 带哈希 CDN 缩略图回链：并入 P work 且页号取 _p2', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origin =
    'https://i.pximg.net/c/540x540_70/img-master/img/2020/01/01/00/00/00/777-a1b2c3d4_p2_master1200.jpg';
  const r = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9003', contentKey: null, originUrl: origin },
    { now: 2 },
  );
  assert.equal(r.workId, p.workId);
  assert.equal(r.result, 'merged_page');
  const version = db
    .prepare("SELECT page_key FROM work_version WHERE source = 'Y' AND source_pid = '9003'")
    .get();
  assert.equal(version.page_key, 'p2');
});

test('940 CDN 尺寸后缀缩略图（非哈希）回链：页号仍取 _p2，不丢页', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origin = 'https://i.pximg.net/img-original/img/2020/01/01/00/00/00/777_p2_master1200.jpg';
  const r = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9004', contentKey: null, originUrl: origin },
    { now: 2 },
  );
  assert.equal(r.workId, p.workId);
  assert.equal(r.result, 'merged_page');
  const version = db
    .prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'Y' AND source_pid = '9004'")
    .get();
  assert.equal(version.page_key, 'p2');
  assert.equal(version.page_basis, 'pximg_p_url');
});

test('940 同一 PID 多条回链只归同一个 work，不重复建 work；各自原串可回查', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(P_WORK, { now: 1 });
  const origins = [
    'https://www.pixiv.net/zh-cn/artworks/777',
    'https://www.pixiv.net/member_illust.php?illust_id=777',
  ];
  const ids = origins.map((origin, i) =>
    admission.admitSourceRecord(
      { source: 'Y', sourcePid: `91${i}`, contentKey: null, originUrl: origin },
      { now: 2 + i },
    ),
  );
  assert.ok(ids.every((r) => r.workId === p.workId));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
  const stored = db
    .prepare("SELECT origin_url FROM work_source WHERE source = 'Y' ORDER BY id")
    .all()
    .map((r) => r.origin_url);
  assert.deepEqual(stored, origins);
});

test('940 /i/<PID> 短链只作待核线索：无可信终点时始终为独立 work', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(
    { source: 'P', sourcePid: '1107960', originUrl: 'https://www.pixiv.net/artworks/1107960', pages: [{}] },
    { now: 1 },
  );
  const shortLink = 'https://www.pixiv.net/i/1107960';

  const lead = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9100', contentKey: null, originUrl: shortLink },
    { now: 2 },
  );
  assert.notEqual(lead.workId, p.workId, '短链只作待核线索，不得并入 P work');
  assert.equal(lead.result, 'independent');
  assert.equal(
    db.prepare('SELECT origin_url FROM work_source WHERE id = ?').get(lead.workSourceId).origin_url,
    shortLink,
    'origin_url 保留来源原串',
  );

  // 同一短链再次准入走再发现路径，仍留在自己的 work，不得并入 P work。
  const again = admission.admitSourceRecord(
    { source: 'Y', sourcePid: '9100', contentKey: null, originUrl: shortLink },
    { now: 3 },
  );
  assert.equal(again.workId, lead.workId, '短链始终留在独立 work');
  // contentKey 为 null 不能证明「未变化」，按新版本行处理；关键事实是仍留在同一独立 work。
  assert.equal(again.result, 'versioned');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 2);
});

test('940 Y/D 站点别名不是 Pixiv 归同证据：有 P work 时仍建独立 work', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const p = admission.admitSourceRecord(
    { source: 'P', sourcePid: '777', originUrl: 'https://www.pixiv.net/artworks/777', pages: [{}] },
    { now: 1 },
  );
  for (const [source, origin] of [
    ['Y', 'https://yande.re/post/show/123'],
    ['D', 'https://danbooru.donmai.us/posts/456'],
  ]) {
    const r = admission.admitSourceRecord(
      { source, sourcePid: `${source}-1`, contentKey: null, originUrl: origin },
      { now: 2 },
    );
    assert.notEqual(r.workId, p.workId, `${origin} 不得并入 P work`);
    assert.equal(r.result, 'independent');
    assert.equal(
      db.prepare('SELECT origin_url FROM work_source WHERE id = ?').get(r.workSourceId).origin_url,
      origin,
    );
  }
});
