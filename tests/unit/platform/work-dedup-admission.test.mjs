// 先红后绿（第 1 步：目录元数据层）：
// 1. G / R34 及所有非 P 图站统一走 Pixiv 回链与 _pN 逐页解析（含反向顺序与 backlink-index）；
// 2. versions.js resolveVersionRows 对非 P 待定页统一拆页；metadata.js 对非 P 透传 pageKey；
// 3. 图站 originUrl 中的 Twitter / Bluesky / B站 等一手链接：单图直并、Twitter /photo/N 精确对页、
//    多图无页号不误并首图。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createBacklinkIndex } from '../../../src/server/platform/works/backlink-index.js';

function freshDb(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return db;
}

const P_MULTI = {
  source: 'P',
  sourcePid: '8801',
  originUrl: 'https://www.pixiv.net/artworks/8801',
  pages: [
    { contentKey: null, resolution: '1200x1600' },
    { contentKey: null, resolution: '1400x1800' },
  ],
};

test('dedup-step1 G / R34 / 自定义图站统一解析 Pixiv 回链与 _pN（双向准入一致）', (t) => {
  const db = freshDb(t);
  const admission = createVisitAdmission(db, { now: () => 100 });
  const p = admission.admitSourceRecord(P_MULTI, { now: 1 });

  for (const [source, sourcePid, page, contentKey] of [
    ['G', '5001', 'p1', 'g_md5_1'],
    ['R34', '6001', 'p0', 'r34_md5_0'],
    ['EX', '7001', 'p1', 'ex_md5_1'],
  ]) {
    const res = admission.admitSourceRecord({
      source,
      sourcePid,
      contentKey,
      originUrl: `https://i.pximg.net/img-original/img/2026/05/01/00/00/00/8801_${page}.png`,
    }, { now: 2 });
    assert.equal(res.workId, p.workId, `${source} must merge into P work`);
    assert.equal(res.result, 'merged_page', `${source} with _${page} must be merged_page`);
    assert.equal(res.pageKey, page, `${source} createVisitAdmission must surface pageKey=${page}`);
    const row = db.prepare('SELECT page_key, page_basis FROM work_version WHERE source = ? AND source_pid = ?').get(source, sourcePid);
    assert.equal(row.page_key, page);
    assert.equal(row.page_basis, 'pximg_p_url');
  }

  // 反向顺序：G 先到 → backlink-index 扫描 → P 后到合并入同一 work
  const dbRev = freshDb(t);
  const admRev = createAdmission(dbRev);
  const gFirst = admRev.admitSourceRecord({
    source: 'G',
    sourcePid: '5002',
    contentKey: 'g_rev_md5',
    originUrl: 'https://i.pximg.net/img-original/img/2026/05/01/00/00/00/8801_p1.jpg',
  }, { now: 1 });
  assert.equal(gFirst.result, 'independent');
  const idx = createBacklinkIndex(dbRev);
  assert.equal(idx.lookup('8801')?.work_id, gFirst.workId, 'backlink-index must scan G source rows');
  const pSecond = admRev.admitSourceRecord(P_MULTI, { now: 2 });
  assert.equal(pSecond.workId, gFirst.workId, 'P arriving after G must merge into G work');
  const gRow = dbRev.prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'G'").get();
  assert.equal(gRow.page_key, 'p1');
  assert.equal(gRow.page_basis, 'pximg_p_url');
});

test('dedup-step1 G / R34 仅作品链接页号待定时，versions.versionRows 按内容键拆页不误吞', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const versions = createVersions(db);
  const p = admission.admitSourceRecord(P_MULTI, { now: 1 });
  const g1 = admission.admitSourceRecord({
    source: 'G', sourcePid: 'g1', contentKey: 'md5_a', originUrl: 'https://www.pixiv.net/artworks/8801',
  }, { now: 2 });
  const r1 = admission.admitSourceRecord({
    source: 'R34', sourcePid: 'r1', contentKey: 'md5_b', originUrl: 'https://www.pixiv.net/artworks/8801',
  }, { now: 3 });
  assert.equal(g1.workId, p.workId);
  assert.equal(r1.workId, p.workId);
  assert.equal(g1.result, 'work_linked_page_pending');
  assert.equal(r1.result, 'work_linked_page_pending');
  const rows = versions.versionRows(p.workId);
  const gPage = rows.find((row) => row.source === 'G').pageKey;
  const rPage = rows.find((row) => row.source === 'R34').pageKey;
  assert.equal(gPage, 'hash-md5_a', 'G pending row must be separated by content hash');
  assert.equal(rPage, 'hash-md5_b', 'R34 pending row must be separated by content hash');
  assert.notEqual(gPage, rPage);
});

test('dedup-step1 图站 originUrl 解析 Twitter / Bluesky / B站 一手链接：单图直并、双向一致', (t) => {
  const cases = [
    ['TWITTER', '19001!1', 'https://x.com/i/status/19001', 'https://twitter.com/alice/status/19001'],
    ['BLUESKY', 'alice.bsky.social~3kxyz!1', 'https://bsky.app/profile/alice.bsky.social/post/3kxyz', 'https://bsky.app/profile/alice.bsky.social/post/3kxyz'],
    ['BILIBILI', '99887766!1', 'https://www.bilibili.com/opus/99887766', 'https://t.bilibili.com/99887766'],
    ['BILIBILI', '99887767!1', 'https://www.bilibili.com/opus/99887767', 'https://m.bilibili.com/dynamic/99887767'],
  ];

  for (const [fpSource, fpPid, fpOrigin, booruOrigin] of cases) {
    // 方向 A：一手单图先到，二手图站后到
    const db1 = freshDb(t);
    const adm1 = createAdmission(db1);
    const fp = adm1.admitSourceRecord({
      source: fpSource, sourcePid: fpPid, originUrl: fpOrigin, imageCount: 1, resolution: '1000x1000',
    }, { now: 1 });
    const d = adm1.admitSourceRecord({
      source: 'D', sourcePid: 'd1', originUrl: booruOrigin, contentKey: 'md5_d1', resolution: '1000x1000',
    }, { now: 2 });
    assert.equal(d.workId, fp.workId, `${fpSource}→D single-image must merge into same work`);
    assert.equal(d.result, 'merged_page', `${fpSource}→D single-image must be merged_page`);

    // 方向 B：二手图站先到，一手单图后到
    const db2 = freshDb(t);
    const adm2 = createAdmission(db2);
    const gFirst = adm2.admitSourceRecord({
      source: 'G', sourcePid: 'g1', originUrl: booruOrigin, contentKey: 'md5_g1', resolution: '1000x1000',
    }, { now: 1 });
    const fpSecond = adm2.admitSourceRecord({
      source: fpSource, sourcePid: fpPid, originUrl: fpOrigin, imageCount: 1, resolution: '1000x1000',
    }, { now: 2 });
    assert.equal(fpSecond.workId, gFirst.workId, `G→${fpSource} single-image reverse order must merge`);
  }
});

test('dedup-step1 Twitter 多图：/photo/N 精确对页；无 /photo/N 不盲目并入首图（负例）', (t) => {
  const db = freshDb(t);
  const admission = createAdmission(db);
  const tw1 = admission.admitSourceRecord({
    source: 'TWITTER', sourcePid: '20001!1', originUrl: 'https://x.com/i/status/20001', imageCount: 2, resolution: '1000x1000',
  }, { now: 1 });
  const tw2 = admission.admitSourceRecord({
    source: 'TWITTER', sourcePid: '20001!2', originUrl: 'https://x.com/i/status/20001', imageCount: 2, resolution: '1000x1000',
  }, { now: 2 });
  assert.notEqual(tw1.workId, tw2.workId, 'Twitter multi-image posts keep separate page works');

  // 精确 /photo/2 → 直接并入 20001!2
  const dPhoto2 = admission.admitSourceRecord({
    source: 'D', sourcePid: 'd202', originUrl: 'https://x.com/artist/status/20001/photo/2', contentKey: 'md5_p2',
  }, { now: 3 });
  assert.equal(dPhoto2.workId, tw2.workId, '/photo/2 must merge into 20001!2');
  assert.equal(dPhoto2.result, 'merged_page');

  // 无 /photo/N 负例：绝不猜首图 20001!1
  const dNoPhoto = admission.admitSourceRecord({
    source: 'G', sourcePid: 'g203', originUrl: 'https://x.com/artist/status/20001', contentKey: 'md5_unknown',
  }, { now: 4 });
  assert.notEqual(dNoPhoto.workId, tw1.workId, 'multi-image without /photo/N must NOT blindly merge into !1');
  assert.notEqual(dNoPhoto.workId, tw2.workId, 'multi-image without /photo/N must NOT blindly merge into !2');

  // 反向顺序：/photo/2 先到，TWITTER 20001!1 & 20001!2 后到
  const dbRev = freshDb(t);
  const admRev = createAdmission(dbRev);
  const yPhoto2 = admRev.admitSourceRecord({
    source: 'Y', sourcePid: 'y202', originUrl: 'https://twitter.com/artist/status/20001/photo/2', contentKey: 'md5_y2',
  }, { now: 1 });
  const twRev1 = admRev.admitSourceRecord({
    source: 'TWITTER', sourcePid: '20001!1', originUrl: 'https://x.com/i/status/20001', imageCount: 2,
  }, { now: 2 });
  const twRev2 = admRev.admitSourceRecord({
    source: 'TWITTER', sourcePid: '20001!2', originUrl: 'https://x.com/i/status/20001', imageCount: 2,
  }, { now: 3 });
  assert.notEqual(twRev1.workId, yPhoto2.workId);
  assert.equal(twRev2.workId, yPhoto2.workId, 'reverse order /photo/2 must link to 20001!2');
});
