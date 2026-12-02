// §11 行 13：跨源两级归同与 P/Y/D 三源消费链（594/595/598/601/603/610/611/613）。
// 夹具＝方案卷三 §11 行 13 原文：fake-pixiv illust 777 两页（_p0/_p1 原 URL）；fake-yandere
// Y-A（source=pximg _p1 页形态）/Y-B（仅 artworks 作品链接）/负向 Y-C（无 source）；fake-danbooru
// 一帖 md5=Y-A。全部经真实 recordFetcher→backfill→admission 准入（无直插 DB）。
// 「两准入方向结果一致」口径：P 先方向页级归同全成立（断言 1—4）；Y 先方向 work 聚簇不对称——
// 准入时点上无 work 级证据即不猜（D015），该差异如实呈现并落在已登记残余 U-B02-1（卷三 §9.4）
// ＋M2 单测断言 3 同一口径，本文件不放宽也不虚报（方向面用例显式断言残余形态）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fakePixiv, fakeMoebooru, fakeDanbooru, testLauncher } from './_fixture.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { previewFallbackPermitted } from '../../../src/server/platform/failure.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';

const PXIMG_P0 = 'https://i.pximg.net/img-original/img/2026/01/01/00/00/00/777_p0.jpg';
const PXIMG_P1 = 'https://i.pximg.net/img-original/img/2026/01/01/00/00/00/777_p1.jpg';

// 端口池替身（与 refresh.test.js 同契约）：即时授予；429→冷却登记并返回、不重发他口。
function stubPool() {
  const calls = [];
  const cooled = [];
  return {
    calls,
    cooled,
    async run(task, fn) {
      calls.push({ ...task, at: Date.now() });
      const result = await fn(null, 0);
      if (result?.outcome === 'http_429') {
        const retryAfter = Number(result.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) cooled.push({ port: 0, ms: retryAfter * 1000 });
        return { ok: false, outcome: 'http_429', result, port: 0, tried: [0] };
      }
      return { ok: result?.outcome === 'ok', outcome: result?.outcome ?? 'ok', result, port: 0, tried: [0] };
    },
    markRateLimited(port, ms) {
      cooled.push({ port, ms });
    },
    switchPort() {
      return { allowed: true, next: null };
    },
  };
}

async function setup(t) {
  const [fakeP, fakeY, fakeD] = await Promise.all([fakePixiv(t), fakeMoebooru(t), fakeDanbooru(t)]);
  fakeP.state.illustIds = ['777'];
  fakeP.state.illustPages = {
    777: [
      { urls: { original: PXIMG_P0 }, width: 800, height: 600 },
      { urls: { original: PXIMG_P1 }, width: 801, height: 601 },
    ],
  };
  fakeP.state.illustTags = { 777: ['P元标签'] };
  fakeY.state.posts = [
    {
      id: 9001,
      md5: 'md5-y-a',
      file_url: 'https://files.yande.re/image/9001.jpg',
      tags: 'y_tag_a',
      width: 700,
      height: 500,
      source: PXIMG_P1, // 页形态：work 级②指回 777 + 页级 a 权威页号 p1
    },
    {
      id: 9002,
      md5: 'md5-y-b',
      file_url: 'https://files.yande.re/image/9002.jpg',
      tags: 'y_tag_b',
      width: 640,
      height: 480,
      source: 'https://pixiv.net/artworks/777', // 仅作品链接：work 级②成立、页级皆无
    },
    {
      id: 9003,
      md5: 'md5-y-c',
      file_url: 'https://files.yande.re/image/9003.jpg',
      tags: 'y_tag_c',
      width: 100,
      height: 100,
      source: null, // 负向：无 source 且 md5 各异
    },
  ];
  fakeD.state.posts = [
    {
      id: 8001,
      md5: 'md5-y-a', // 与 Y-A 同 md5（断言 4：同页多源择一）
      tag_string: 'd_tag',
      file_url: 'https://cdn.donmai.us/original/8001.jpg',
      source: 'https://danbooru.donmai.us/posts/8001',
    },
  ];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-row13-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  for (const [source, origin] of [
    ['P', fakeP.origin],
    ['Y', fakeY.origin],
    ['D', fakeD.origin],
  ]) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(origin, source);
  }
  const repo = createAccountRepository(db);
  const login = createAccountLogin({
    db,
    repo,
    credentialKey: 'test-key',
    publish: () => {},
    now: () => Date.now(),
    browserLauncher: testLauncher(fakeP, null),
    dataDir: dir,
    pollMs: 10,
  });
  const pool = stubPool();
  const backfill = createBackfill(db);
  const clients = (source) =>
    source === 'P'
      ? createPixivClient({ origin: fakeP.origin })
      : source === 'Y'
        ? createMoebooruClient({ origin: fakeY.origin })
        : source === 'D'
          ? createDanbooruClient({ origin: fakeD.origin })
          : null;
  const records = createRecordFetcher({ login, clients, pool });
  return {
    fakeP,
    fakeY,
    fakeD,
    db,
    login,
    pool,
    backfill,
    records,
    admission: createAdmission(db),
    availability: createAvailability(db),
    priority: createPriorityResolver(db),
    metadata: createMetadata(db, { priority: createPriorityResolver(db) }),
  };
}

async function loginAndWait(login) {
  const flow = login.startLogin('P');
  for (let i = 0; i < 200; i++) {
    const snap = login.getFlow(flow.flowId);
    if (snap.status === 'success' || snap.status === 'failed') return snap;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('login flow did not settle');
}

const versionsOf = (db, workId) =>
  db
    .prepare(
      'SELECT source, source_pid, page_key, page_basis, content_key FROM work_version WHERE work_id = ? ORDER BY id'
    )
    .all(workId)
    .map((r) => ({ ...r }));

// 断言 1—4（P 先 Y 后主方向）：页分立、待定不并入、pximg 页归同、D 同页择一。
test('§11 行 13 断言 1—4：P 先 Y 后——恰 1 簇 work 四版本行；Y-B 待定；Y-A pximg→p1；D md5_equal 入同页', async (t) => {
  const env = await setup(t);
  assert.equal((await loginAndWait(env.login)).status, 'success');

  // P 先：illust 777 两页经真实取数准入
  const pRun = await env.backfill.runBackfill('P', () => env.records.fetchAccountRecords('P', '777', '777'));
  assert.equal(pRun.total, 1);
  assert.equal(pRun.independent, 1);
  const pWork = pRun.results[0].workId;
  assert.deepEqual(versionsOf(env.db, pWork), [
    { source: 'P', source_pid: '777', page_key: 'p0', page_basis: 'pages_response', content_key: null },
    { source: 'P', source_pid: '777', page_key: 'p1', page_basis: 'pages_response', content_key: null },
  ]);

  // Y 后：Y-A 归同 p1（pximg_p_url）、Y-B 待定同 work、Y-C 独立不猜
  const yRun = await env.backfill.runBackfill('Y', () => env.records.fetchAccountRecords('Y'));
  assert.deepEqual(yRun.results.map((r) => r.result), ['merged_page', 'work_linked_page_pending', 'independent']);
  const yA = yRun.results[0];
  assert.equal(yA.workId, pWork, 'Y-A source=…/777_p1.jpg 指回 P → 入该 work');
  const yB = yRun.results[1];
  assert.equal(yB.workId, pWork, 'Y-B 仅作品链接 → work 级已核事实仍入该 work');
  assert.notEqual(yRun.results[2].workId, pWork, 'Y-C 无证据不猜（U-B02-1：独立 work）');

  // 断言 1（页分立）：恰 1 簇 work、四版本行、p0/p1 不并一条（PF-119）
  assert.deepEqual(versionsOf(env.db, pWork), [
    { source: 'P', source_pid: '777', page_key: 'p0', page_basis: 'pages_response', content_key: null },
    { source: 'P', source_pid: '777', page_key: 'p1', page_basis: 'pages_response', content_key: null },
    { source: 'Y', source_pid: '9001', page_key: 'p1', page_basis: 'pximg_p_url', content_key: 'md5-y-a' },
    { source: 'Y', source_pid: '9002', page_key: null, page_basis: null, content_key: 'md5-y-b' },
  ]);

  // 断言 3（页 URL 对应）：Y-A origin_url 记页级原文，不转写
  const yAOrigin = env.db
    .prepare("SELECT origin_url FROM work_source WHERE source = 'Y' AND source_pid = '9001'")
    .get().origin_url;
  assert.equal(yAOrigin, PXIMG_P1);

  // 断言 4（同页多源择一之准入侧）：D 帖 md5=Y-A → md5_equal 入同页（页号取对碰行）
  const dRun = await env.backfill.runBackfill('D', () => env.records.fetchAccountRecords('D'));
  assert.deepEqual(dRun.results.map((r) => r.result), ['merged_page']);
  assert.equal(dRun.results[0].workId, pWork);
  assert.deepEqual(versionsOf(env.db, pWork).slice(-1), [
    { source: 'D', source_pid: '8001', page_key: 'p1', page_basis: 'md5_equal', content_key: 'md5-y-a' },
  ]);
  // 落选行保留（595：同页多版本行并存，无删除）
  assert.equal(versionsOf(env.db, pWork).length, 5);

  return { env, pWork };
});

// 断言 5（消费链）：临时失败/确认删除/换源/标签最高有效源；断言 6（同页临时回退正向）。
test('§11 行 13 断言 5+6：failed_temporary 与预览许可路径、确认删除换源、610/611 标签、613 再访问换 D', async (t) => {
  const env = await setup(t);
  await loginAndWait(env.login);
  await env.backfill.runBackfill('P', () => env.records.fetchAccountRecords('P', '777', '777'));
  await env.backfill.runBackfill('Y', () => env.records.fetchAccountRecords('Y'));
  await env.backfill.runBackfill('D', () => env.records.fetchAccountRecords('D'));
  const pWork = env.db.prepare('SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?').get('P', '777').work_id;
  const wsId = (source, pid) =>
    env.db.prepare('SELECT id FROM work_source WHERE source = ? AND source_pid = ?').get(source, pid).id;
  const statusOf = (source, pid) =>
    env.db.prepare('SELECT status FROM work_source WHERE source = ? AND source_pid = ?').get(source, pid).status;
  const versionRow = (source, pid, pageKey) =>
    env.db
      .prepare('SELECT * FROM work_version WHERE work_id = ? AND source = ? AND source_pid = ? AND page_key IS ?')
      .get(pWork, source, pid, pageKey);
  // 正式面选源（1072：只经 priority.pick；isValid＝该源在该页的行未永久失效——页级择一，595）
  const formalSourceFor = (pageKey) =>
    env.priority.pick('image', (s) => {
      const row = env.db
        .prepare(
          `SELECT ws.status FROM work_version v
           JOIN work_source ws ON ws.work_id = v.work_id AND ws.source = v.source AND ws.source_pid = v.source_pid
           WHERE v.work_id = ? AND v.source = ? AND v.page_key IS ? ORDER BY v.id DESC LIMIT 1`,
        )
        .get(pWork, s, pageKey);
      return row != null && row.status !== 'unavailable_confirmed';
    });

  // ── 断言 5 前半：P-p0 临时失败（http_429 临时类）→ failed_temporary；正式面仍等 P；
  // 同页无他源（p0）→ 无预览许可。
  env.availability.markTemporaryFailure(wsId('P', '777'), { outcome: 'http_429', now: Date.now() });
  assert.equal(statusOf('P', '777'), 'failed_temporary');
  assert.equal(formalSourceFor('p0'), 'P', '正式面仍等 P（failed_temporary ≠ 永久失效）');
  const p0Row = versionRow('P', '777', 'p0');
  for (const cand of [
    versionRow('Y', '9001', 'p1'),
    versionRow('Y', '9002', null),
    versionRow('D', '8001', 'p1'),
  ]) {
    assert.equal(
      previewFallbackPermitted(p0Row, cand),
      false,
      'p0 同页无他源；Y-B 待定行不充当替身（断言 2 负向面）'
    );
  }

  // ── Y-A 临时 403 注入：临时类不置失效、确认门拒绝、恢复回 available（598 (5) 无粘滞）。
  env.availability.markTemporaryFailure(wsId('Y', '9001'), { outcome: 'http_403', now: Date.now() });
  assert.equal(statusOf('Y', '9001'), 'failed_temporary');
  assert.throws(
    () => env.availability.confirmSourceDeletion(wsId('Y', '9001'), { outcome: 'http_403', now: Date.now() }),
    /not_a_confirmed_deletion/,
    '403 过不了确认门（595 (2)）'
  );
  env.availability.markRecovered(wsId('Y', '9001'), { now: Date.now() });
  assert.equal(statusOf('Y', '9001'), 'available');

  // ── 断言 6（同页临时回退正向，GM-076/598）：P-p1 临时失败 → 预览许可同页 Y-A；正式面仍等 P。
  const p1Row = versionRow('P', '777', 'p1');
  assert.equal(previewFallbackPermitted(p1Row, versionRow('Y', '9001', 'p1')), true, '同页（p1）跨源 → 预览许可');

  // ── Retry-After 退避不绕过：页列表 429 → 池登记冷却、该请求不重发（一次调用）。
  env.fakeP.state.pages429 = true;
  const before = env.pool.calls.length;
  const recs = await env.records.fetchIllustRecords('P', '777', ['777'], '777');
  assert.equal(env.pool.calls.length - before, 1, '429 后不重发（池契约，行 10 为真池全链）');
  assert.deepEqual(env.pool.cooled.at(-1), { port: 0, ms: 2000 }, 'Retry-After=2s 进入冷却登记');
  assert.equal(recs[0].pagesPending, true, '取数失败 → 页事实待定标记（不冒充成功空页，r6 R3-B03）');
  assert.equal(recs[0].pages, null, '待定记录无页集合；下游准入区分「取到 0 页」与「没取到」');
  delete env.fakeP.state.pages429;

  // ── 断言 5 后半：P 确认删除（唯一永久输入）→ p1 行换源 Y-A、字节不删（603）。
  const rowsBeforeDeletion = versionsOf(env.db, pWork).length;
  env.availability.confirmSourceDeletion(wsId('P', '777'), {
    outcome: 'source_confirmed_deleted',
    now: Date.now(),
  });
  assert.equal(statusOf('P', '777'), 'unavailable_confirmed');
  assert.equal(versionsOf(env.db, pWork).length, rowsBeforeDeletion, '603：作品与版本行不删（状态非删除动作）');
  assert.equal(formalSourceFor('p1'), 'Y', 'p1 行正式面换源 Y-A');
  assert.equal(env.availability.isWorkFullyUnavailable(pWork), false, 'Y/D 仍可用，作品未全失效');

  // ── 标签 work 级只落最高有效源（610/611）：tag 序 Y>D>P。
  const tagTop = (src) => env.metadata.applyTagsFromVisit({ workId: pWork, source: src, tags: [`${src}标签`] });
  assert.deepEqual(tagTop('P'), { applied: false, topSource: 'Y' }, 'P 已永久失效：P 标签不落');
  assert.deepEqual(tagTop('D'), { applied: false, topSource: 'Y' }, 'D 非最高有效源：不落、不合并');
  tagTop('Y');
  assert.equal(env.db.prepare('SELECT meta_source FROM work_meta WHERE work_id = ?').get(pWork)?.meta_source, 'Y');

  // ── Y-A 永久删除 → 613 再访问换 D（页级正式面；标签侧按 613 (1)(3) 口径如实断言）。
  env.availability.confirmSourceDeletion(wsId('Y', '9001'), {
    outcome: 'source_confirmed_deleted',
    now: Date.now(),
  });
  assert.equal(formalSourceFor('p1'), 'D', '613：再访问换 D（p1 页级最高有效源）');
  // 标签侧（613 (1)(3)）：work 级按当时 Y>D>P 取有效最高源——Y-B（9002）仍 available，
  // Y 仍为 work 级最高有效源：标签保留既有（meta_source 维持 Y）、不跨源拼接换 D（如实呈现）。
  assert.deepEqual(tagTop('D'), { applied: false, topSource: 'Y' });
  assert.equal(env.db.prepare('SELECT meta_source FROM work_meta WHERE work_id = ?').get(pWork)?.meta_source, 'Y');
});

// 断言 3 方向面（Y 先 P 后）：准入时点上无 work 级证据即不猜（D015）；方向差异如实呈现，
// 落在已登记残余 U-B02-1（卷三 §9.4）——本用例断言残余形态（不放宽为「一致」、不虚报归同）。
test('§11 行 13 断言 3 方向面（Y 先 P 后）：独立建行不回溯归同（残余 U-B02-1 形态断言）', async (t) => {
  const env = await setup(t);
  await loginAndWait(env.login);

  // Y 先：无 P 反链可指认 → 三帖各自独立（Y-A 页形态也不在独立分支猜页号）
  const yRun = await env.backfill.runBackfill('Y', () => env.records.fetchAccountRecords('Y'));
  assert.deepEqual(yRun.results.map((r) => r.result), ['independent', 'independent', 'independent']);

  // P 后：P 不与 Y 对碰（md5 是 Y/D 原生事实）→ 独立建 work（两页 pages_response）
  const pRun = await env.backfill.runBackfill('P', () => env.records.fetchAccountRecords('P', '777', '777'));
  assert.equal(pRun.results[0].result, 'independent');
  const pWork = pRun.results[0].workId;
  assert.notEqual(pWork, yRun.results[0].workId);

  // D：md5=Y-A → 入 Y-A 的 work（md5_equal），页号取对碰行（独立分支为 NULL——如实呈现）
  const dRun = await env.backfill.runBackfill('D', () => env.records.fetchAccountRecords('D'));
  assert.equal(dRun.results[0].workId, yRun.results[0].workId);
  assert.equal(dRun.results[0].result, 'merged_page');

  // 残余形态：4 个 work（Y-A+D 簇、P 簇、Y-B、Y-C），无跨 work 合并、无回溯改写
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM work').get().n, 4);
  assert.deepEqual(versionsOf(env.db, yRun.results[0].workId).map((r) => [r.source, r.page_key, r.page_basis]), [
    ['Y', null, null],
    ['D', null, 'md5_equal'],
  ]);
  assert.deepEqual(
    versionsOf(env.db, pWork).map((r) => [r.page_key, r.page_basis]),
    [
      ['p0', 'pages_response'],
      ['p1', 'pages_response'],
    ]
  );
});
