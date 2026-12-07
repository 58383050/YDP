// §11 行 5 + seq 90/1081（启动查新）+ 594（绑定补捞接线）集成判定。
// 判定面单元＝真实 DB + 真假站 socket；端口池以注入替身承载（池自身判定面见
// port-pool 单元/行 10 集成），替身 run 契约与真池一致：429 冷却登记、不重发他口。
// D4/D5（启动核验枚举与可读载体）拆至 refresh-verify.test.js；替身/夹具在 _refresh-helpers.js。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fakePixiv } from './_fixture.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { usableSession } from '../../../src/server/platform/sessions.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { loginAndWait, profileAllRequests, setup, stubPool } from './_refresh-helpers.js';

test('594 绑定写入触发历史补捞：identity/binding.js 绑定写入→记录获取面→backfill→admission（同一准入，无第二套；二审 r4 D4）', async (t) => {
  const fakeP = await fakePixiv(t);
  fakeP.state.illustIds = [5, 6];
  fakeP.state.illustPages = {
    5: [{ urls: { original: 'https://i.pximg.net/img-original/img/5_p0.jpg' }, width: 10, height: 20 }],
    6: [{ urls: { original: 'https://i.pximg.net/img-original/img/6_p0.jpg' }, width: 30, height: 40 }],
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-onbound-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(fakeP.origin, 'P');
  const repo = createAccountRepository(db);
  const pool = stubPool();
  const backfill = createBackfill(db);
  const clients = (source) => (source === 'P' ? createPixivClient({ origin: fakeP.origin }) : null);
  let boundFact = null;
  let backfillSummary = null;
  let hookError = null;
  let fetcher = null;
  const login = createAccountLogin({
    db,
    repo,
    credentialKey: 'test-key',
    publish: () => {},
    now: () => Date.now(),
    dataDir: dir,
    pollMs: 10,
    // D4：登录 onBound 不再触发补捞（补捞触发位在绑定写入，见 identity repo onAccountAdded）
  });
  // 授权身份分辨（main.js pixivAuthorization 同型）
  const authorization = () => {
    const row = db
      .prepare("SELECT account_uid FROM platform_account WHERE platform = 'P' AND status = 'active' ORDER BY id LIMIT 1")
      .get();
    return row ? { accountUid: row.account_uid, cookies: login.cookiesFor('P', row.account_uid) } : null;
  };
  // 组合根同型接线（main.js onArtistAccountBound）：绑定写入事实→记录获取面→backfill.runBackfill
  function onArtistAccountBound(fact) {
    boundFact = fact;
    void (async () => {
      const auth = authorization();
      if (!auth) throw new Error('no_credential');
      const records = await fetcher.fetchAccountRecords(fact.platform, fact.accountUid, auth.accountUid);
      backfillSummary = await backfill.runBackfill(fact.platform, async () => records);
    })().catch((err) => {
      hookError = err;
    });
  }
  const identity = createIdentityRepository(db, { onAccountAdded: onArtistAccountBound });
  fetcher = createRecordFetcher({ login, clients, pool });
  const snap = await loginAndWait(login);
  assert.equal(snap.status, 'success');
  // 真实绑定写入（identity/binding.js 唯一写入路径）触发补捞
  const artistId = identity.createArtist({ status: 'confirmed' });
  const binding = writeBinding(identity, {
    artistId,
    platform: 'P',
    accountUid: '777',
    displayName: '绑定画师',
    origin: 'manual',
  });
  assert.equal(binding.skipped, false);
  // 异步链收口：条件等待 backfill 汇总落定（上限 2s，超时明确失败，不用固定 sleep）
  {
    const start = Date.now();
    while (backfillSummary === null) {
      if (hookError) throw hookError;
      if (Date.now() - start > 2000) {
        assert.fail('绑定补捞异步链 2s 内未收口：backfillSummary 未落定（boundFact=' + JSON.stringify(boundFact) + '）');
      }
      await new Promise((r) => setTimeout(r, 10));
    }
  }
  assert.deepEqual(boundFact, { platform: 'P', accountUid: '777', artistId, displayName: '绑定画师' });
  assert.equal(backfillSummary.total, 2);
  assert.equal(backfillSummary.independent, 2);
  const rows = db.prepare('SELECT source, source_pid, origin_url FROM work_source ORDER BY source_pid').all();
  assert.deepEqual(
    rows.map((r) => ({ source: r.source, source_pid: r.source_pid })),
    [
      { source: 'P', source_pid: '5' },
      { source: 'P', source_pid: '6' },
    ],
  );
  assert.equal(rows[0].origin_url.endsWith('/artworks/5'), true);
  const ver = db.prepare('SELECT page_key, page_basis FROM work_version ORDER BY source_pid').all();
  assert.deepEqual(
    ver.map((v) => ({ page_key: v.page_key, page_basis: v.page_basis })),
    [
      { page_key: 'p0', page_basis: 'pages_response' },
      { page_key: 'p0', page_basis: 'pages_response' },
    ],
  );
});

test('90(1)(2) 缓存先行事实早于首次在线核验完成；TTL 内旧缓存不构成跳过理由', async (t) => {
  const { fakeP, login, facts, governor, refresh } = await setup(t, { illustIds: [1, 2] });
  await loginAndWait(login);
  // 预置「仍新鲜」的旧缓存（storedAt 刚刚）——核验照常发起
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  const { deduped, done } = refresh.startRound();
  assert.equal(deduped, false);
  const summary = await done;
  const types = facts.map((f) => f.detail.type);
  assert.equal(types[0], 'refresh_cache_displayed'); // 缓存先行（先于任何核验完成事实）
  assert.equal(types.indexOf('refresh_cache_displayed') < types.indexOf('refresh_check_completed'), true);
  assert.equal(profileAllRequests(fakeP).length, 1); // TTL 未过期仍发起核验
  assert.equal(summary.completed.length, 1);
  assert.equal(summary.pending.length, 0);
  assert.equal(summary.completed[0].newWorks, 0); // 差分基＝旧缓存，无新增
  assert.equal(summary.completed[0].total, 2);
  // 90(3) 各请求携带本账号自己的会话 Cookie（跨身份复用=0 的单账号形态）
  assert.equal(profileAllRequests(fakeP)[0].cookie, 'PHPSESSID=777_sid-ok-1');
});

test('90(4) 新发现作品经 admission 唯一准入；未过门控不提前入流的门控本体归 B04（登记）', async (t) => {
  const { login, refresh, db, governor } = await setup(t, {
    illustIds: [1, 2, 3],
    illustPages: { 3: [{ urls: { original: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/3_p0.jpg' }, width: 100, height: 50 }] },
  });
  await loginAndWait(login);
  // 差分基＝旧缓存只含 1/2；本轮发现 3
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  fakePSetIllust(t, [1, 2, 3]);
  function fakePSetIllust() {}
  const summary = await refresh.startRound().done;
  assert.equal(summary.completed[0].newWorks, 1);
  const row = db.prepare('SELECT * FROM work_source WHERE source = ? AND source_pid = ?').get('P', '3');
  assert.ok(row, '新发现 id 3 已准入');
  const ver = db
    .prepare('SELECT * FROM work_version WHERE work_id = ? AND source_pid = ?')
    .all(row.work_id, '3');
  assert.equal(ver.length, 1);
  assert.equal(ver[0].page_key, 'p0'); // P 页列表逐页建行
  assert.equal(ver[0].page_basis, 'pages_response');
  assert.equal(db.prepare('SELECT count(*) AS n FROM work_source WHERE source = ?').get('P').n, 1);
});

test('90(3) 同轮去重：轮次在途时重复 startRound 返回同一轮、不重复齐射', async (t) => {
  const { fakeP, login, refresh, pool } = await setup(t, { illustIds: [1] });
  await loginAndWait(login);
  const first = refresh.startRound();
  const second = refresh.startRound(); // F5/重复触发形态：在途去重
  assert.equal(second.deduped, true);
  const s1 = await first.done;
  const s2 = await second.done;
  assert.equal(s1, s2);
  assert.equal(profileAllRequests(fakeP).length, 1); // 无重复齐射
  assert.equal(pool.calls.filter((c) => c.category === 'catalog').length, 1);
  // One page-list request and one detail request for the single new PID.
  assert.equal(pool.calls.filter((c) => c.category === 'detail').length, 2); // 新发现作品的页列表取数
  // 轮次完成后再次调用＝新进程形态之外的进程内重启轮（组合根只在启动时调用；
  // 此处验证去重不粘滞：轮结束后 startRound 可再次开启且不携带上一轮状态）
  fakeP.state.illustIds = [1, 9];
  const third = refresh.startRound();
  assert.equal(third.deduped, false);
  const s3 = await third.done;
  assert.equal(s3.completed[0].newWorks, 1);
});

test('90(5)a 登录失效：requires_login→812 失效事实＋会话失效；旧缓存保持可浏览、不改写核验状态', async (t) => {
  const { fakeP, login, facts, governor, refresh } = await setup(t, { illustIds: [1, 2] });
  await loginAndWait(login);
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  const stored = { ...governor.readResponse('pixiv-profile-all', 'pixiv-profile-all-777') };
  fakeP.state.mode = 'nologin';
  const summary = await refresh.startRound().done;
  assert.equal(summary.completed.length, 0);
  assert.deepEqual(summary.pending, [{ accountUid: '777', reason: 'requires_login' }]);
  assert.equal(facts.some((f) => f.detail.type === 'login_invalidated'), true); // 812 事实经 login 域单点
  assert.equal(usableSession('P'), null);
  const after = governor.readResponse('pixiv-profile-all', 'pixiv-profile-all-777');
  assert.deepEqual(after, stored); // 旧缓存原样；不存在「展示缓存当作核验成功」的状态改写
});

test('90(5)b 429：GM-196 冷却登记、同轮冷却后重试仍走同口；未完成任务交退避', async (t) => {
  const { fakeP, login, governor, refresh, pool } = await setup(t, { illustIds: [1, 2] });
  await loginAndWait(login);
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  const stored = { ...governor.readResponse('pixiv-profile-all', 'pixiv-profile-all-777') };
  fakeP.state.profileAll429 = true;
  const summary = await refresh.startRound().done;
  assert.deepEqual(summary.pending, [{ accountUid: '777', reason: 'http_429' }]);
  // 首次 429 登记冷却；冷却到期同轮重试一次（G-CAND-96），仍 429 后交退避。
  assert.deepEqual(pool.cooled, [{ port: 0, ms: 2000 }, { port: 0, ms: 2000 }]);
  assert.equal(profileAllRequests(fakeP).length, 2); // 同轮重试上限一次，不换口、不跨轮齐射
  assert.deepEqual(governor.readResponse('pixiv-profile-all', 'pixiv-profile-all-777'), stored);
});

test('90(5)c 线路故障：同轮一次重试后交既有退避（不无限齐射）', async (t) => {
  const { fakeP, login, db, clients, governor, backfill, records, facts, authorization, journal } = await setup(t, { illustIds: [1] });
  await loginAndWait(login);
  const failing = stubPool({ failMode: 'connection' });
  const refresh2 = createStartupRefresh({
    db,
    login,
    authorization,
    clients,
    pool: failing,
    governor,
    backfill,
    records,
    publish: (detail) => facts.push({ at: Date.now(), detail }),
    journal,
  });
  const summary = await refresh2.startRound().done;
  assert.equal(failing.calls.length, 2); // 初次＋同轮一次重试
  assert.deepEqual(summary.pending, [{ accountUid: '777', reason: 'connection' }]);
  assert.equal(profileAllRequests(fakeP).length, 0); // 线路故障在池层收口，未触达源站
});

test('90(6)+91(4) 否定面：无手动/定时查新入口、无清理设置端点；refresh 调度面枚举', async (t) => {
  const { refresh } = await setup(t);
  // resumePending 是重新获准后的恢复入口（F-02），不是手动/定时查新触发面。
  assert.deepEqual(Object.keys(refresh).sort(), ['inFlightCacheKeys', 'resumePending', 'startRound']);
  const paths = createPlatformRoutes({ db: null, repo: null, login: null }).map((r) => r.path);
  for (const p of paths) {
    assert.doesNotMatch(p, /refresh|rescan|recheck|clean|purge|vacuum/i, p);
  }
});
