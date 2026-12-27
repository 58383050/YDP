// seq 184 / G-CAND-192（V11=B）：悬停故障/待确认账号按钮时，以精简提示解释真实故障类型、
// 可核实的简短原因，以及是否已进入需要人工处理的状态；详细记录继续右键进入既有 F13 处理入口。
// 本用例把「账号故障 subject_key=acct:<accountId>:<kind>」从行内 tooltip 一路贯通到 F13 同一条记录：
//   tooltip 三行 → 「详细记录」hash → parseHash → F13 定位读面 GET /api/accounts/faults/:issue。
// 实测：review_item 没有 acct: 投影（本用例末条断言），F13 定位该 issue 靠的是账号故障原记录
//（ReviewWorkbench.vue#locateByIssue 先查这条路由），所以「同一 issue」＝同一条故障记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { m3Fixture, seedAccount } from '../../integration/account-health/_fixture.js';
import { listenFree } from '../../integration/_listen.js';
import { createHandler } from '../../../src/server/http.js';
import { createAccountHealthRoutes } from '../../../src/server/account-health/routes.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { parseHash } from '../../../src/web/shell/routes.js';
import { loadB03Sfc, byTestId, textOf } from './_sfc.mjs';
import Vue from 'vue/dist/vue.common.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const options = () => loadB03Sfc('artist-panel/SourceButtons.vue', { tokens });

// SourceButtons 的主题读取点＝$vuetify.theme.dark（与运行环境同一读取点）；裸实例按需注入。
function mount(propsData, { dark = false } = {}) {
  const Ctor = Vue.extend(options());
  const vm = new Ctor({ propsData });
  vm.$vuetify = { theme: { dark } };
  return vm;
}

// F13 同一条故障的只读面：与组合根同一装配（main.js 给 accountOf 注入身份域只读账号面）。
// m3Fixture 不注入 accountOf（它只覆盖账号健康自身用例），本用例按 main.js 同一注入点补齐。
async function faultReadServer(t, fx) {
  const services = { ...fx.services, accountOf: (id) => fx.identityRepo.getAccount(id) };
  const server = http.createServer(createHandler({
    routes: createAccountHealthRoutes({ services }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => server.close());
  return `http://127.0.0.1:${port}`;
}

const getJson = async (base, pathname) => {
  const res = await fetch(base + pathname);
  return { status: res.status, body: await res.json() };
};

test('184 tooltip 三行 → 「详细记录」→ F13 同一条账号故障记录（同一 issue 贯通）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  await fx.services.runner.runProbe({ ...acc });

  const payload = listArtistPanel(fx.identityRepo, {
    health: fx.services.repo,
    platformBaseUrl: fx.platform.baseUrl,
  });
  const row = payload.artists.find((item) => item.artistId === fx.identityRepo.listArtists()[0].id);
  const account = row.accounts[0];
  const issue = account.health.faults[0].issue;
  assert.equal(issue, `acct:${acc.accountId}:homepage_404`);

  // 悬停：故障类别 / 可核实原因 / 人工处理必要性三行都在（真实健康域记录，不是前端推断）
  const vm = mount({ accounts: [account], mode: 'row' });
  vm.hoverId = account.id;
  const tree = vm._render();
  assert.equal(textOf(byTestId(tree, 'tooltip-type')[0]), '账号主页/存在性故障');
  assert.equal(textOf(byTestId(tree, 'tooltip-reason')[0]), account.health.faults[0].detail);
  assert.match(textOf(byTestId(tree, 'tooltip-reason')[0]), /404/);
  assert.equal(textOf(byTestId(tree, 'tooltip-manual')[0]), '已进入人工处理');

  // 详细记录：右键菜单入口跳到 F13，携带同一 sharedIssueId
  const before = globalThis.location;
  globalThis.location = { hash: '' };
  try {
    vm.openMenu(vm.viewModels[0]);
    vm.openReview();
    assert.equal(globalThis.location.hash, `#/review/?issue=${encodeURIComponent(issue)}`);
    assert.deepEqual(parseHash(globalThis.location.hash), { page: 'review', issue });
  } finally {
    globalThis.location = before;
  }

  // F13 定位读面：同一 issue 取回同一条故障记录（与右栏点同一报错是同一对象）
  const readBase = await faultReadServer(t, fx);
  const detail = await getJson(readBase, `/api/accounts/faults/${encodeURIComponent(issue)}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.issue, issue);
  assert.ok(detail.body.events.length >= 1, '同一故障的事件历史随记录返回');
  // 不存在的 issue 不伪造成功（499 定位不猜测）
  const missing = await getJson(readBase, `/api/accounts/faults/${encodeURIComponent('acct:999:homepage_404')}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, 'fault_not_found');

  // 缺段核实：review_item 没有 acct: 投影，F13 的「同报错」落在账号故障原记录上（不伪造投影）
  const projected = fx.db.prepare("SELECT COUNT(*) AS n FROM review_item WHERE subject_key LIKE 'acct:%'").get().n;
  assert.equal(projected, 0);
});

test('184 原因缺失不编造：故障事件没有 detail 时 tooltip 不出现原因行', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const account = {
    id: acc.accountId,
    platform: 'p',
    accountUid: acc.accountUid,
    displayName: 'p:uid',
    status: 'active',
    homepageUrl: null,
    health: { state: 'fault', faults: [{ issue: `acct:${acc.accountId}:homepage_404`, kind: 'homepage_404', detail: '' }] },
  };
  const vm = mount({ accounts: [account], mode: 'row' });
  vm.hoverId = account.id;
  const tree = vm._render();
  assert.equal(textOf(byTestId(tree, 'tooltip-type')[0]), '账号主页/存在性故障');
  assert.equal(byTestId(tree, 'tooltip-reason').length, 0, '无可核实原因时不显示原因行');
  assert.equal(textOf(byTestId(tree, 'tooltip-manual')[0]), '已进入人工处理');
});
