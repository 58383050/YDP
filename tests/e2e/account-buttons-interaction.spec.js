// M3 账号按钮 UI 规则端到端验收（construction-plan.md §8：M3 含 seq 144—184、560）。
// 断言逐条对 02 原件 G_CURRENT_EFFECTIVE_CLEAN.json 的 G-CAND-182…192 正文；色值/尺寸按原件锁定值硬编码。
// r4（SR-M3-B06）：按钮渲染自真实本地记录（进程内真实服务 + 既有只读取面 GET /api/artist-panel），
// 七态状态矩阵在 tests/e2e/fixtures/m3-env.js（原组件内 LOCAL_ACCOUNTS 移入夹具文件）；
// 新增 seq 144/145/162/184 实际交互用例（左键面、右键正常/停用、保存成功/失败/恢复后按钮变化）；
// r6（B12/B14）：左键面不可跳转（主页待平台核实，B12 已登记移交）、详细记录入口带同一故障 ID；
// M4（184 接收）：入口改为进入审核工作台并携带同一 sharedIssueId（原「诚实提示」占位被真实路由取代）。
// 裁定三：界面操作不触发平台网络请求，页面只读本地 /api 记录；静态核验另见 egress-whitelist.test.js。
import { test, expect, shot } from './fixtures/proof.js';
import { startM3Env, seedSevenStates, profileReply, seedAccount } from './fixtures/m3-env.js';

const FAULT = 'rgb(165, 68, 56)';     // #A54438 G-CAND-183 / V01=A

let env;
let ids; // 七态账号的真实记录 id（testid = 'account-button-' + id）

let seq = 0;
const uid = (name) => `uid-${name}-${(seq += 1)}-${Date.now() % 1000000}`;

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedSevenStates(env);
});
test.afterAll(async () => {
  await env.close();
});

// P2 截图：afterEach 与 slug 实现在 fixtures/proof.js（单一实现，G2 收口补单收拢）；
// 交互步骤只调用导出的 shot()（调用≠实现），落在既有断言/等待点之后。

const tid = (name) => `account-button-${ids[name]}`;

// B05 M2 波及适配（§2.4 home 槽整行替换，登记 artifacts/B05/m2-report.md）：账号按钮面
// 现居画师侧栏行内（SourceButtons mode='row'），经 panel-toggle 打开侧栏访问；断言本体不变。
async function openPanel(page) {
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await expect(page.getByTestId('account-buttons').first()).toBeVisible();
}

async function css(locator) {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      color: s.color,
      borderTopColor: s.borderTopColor,
      borderTopWidth: s.borderTopWidth,
      borderTopStyle: s.borderTopStyle,
      backgroundColor: s.backgroundColor,
    };
  });
}

test('裁定三 界面操作零出网、只读本地记录', async ({ page }) => {
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(env.baseUrl);
  await openPanel(page);
  const baseline = requests.length;
  await page.getByTestId(tid('fault')).hover();
  await page.getByTestId(tid('dual')).click({ button: 'right' });
  await page.getByTestId(tid('identity')).hover();
  // theme-toggle 步骤随 list 模式退役（row 模式无此构件，深色触发面待 M3 主题体系 seq 128/521 重建）；
  // 零出网枚举口径不变：仍覆盖悬停/右键/悬停三类交互。
  expect(requests.length).toBe(baseline);
  // 右键只打开菜单（枚举/悬停/主题切换全程零新增请求，且全部同源本地）
  for (const url of requests) expect(url.startsWith(env.baseUrl), url).toBe(true);
});

// ---- r4 整改轮：SR-M3-B06 实际交互（左键主页、右键正常/停用、保存成功/失败/恢复后按钮变化、入口可点击） ----

test('144 真实记录输入：按钮渲染自本地读取面、左键面不可跳转（主页待平台核实）、右键动作仅「正常」「停用」两项（r4 / SR-M3-B06；r6 / B12 已登记移交）', async ({ page }, testInfo) => {
  const requests = []; // 沿用本文件「裁定三」用例的既有 requests 记录方式（G2 二审整改一：左键动作核请求）
  page.on('request', (r) => requests.push(r.url()));
  const acc = await seedAccount(env, { accountUid: uid('plain') });
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible(); // 记录来自真实身份建档 + 既有读取面
  // 左键不可跳转（r6 / B12 已登记移交）：账号记录无权威主页字段 → 无 href、不渲染为链接，
  // 悬停提示说明「主页地址待平台核实」；真实主页打开的验收面移交 B02（候选 §2.4 / §5.3）
  expect(await btn.getAttribute('href')).toBeNull();
  // row 模式 title＝「显示名 · 主页地址待平台核实」（提示文字随显示名并置，口径不变）
  expect(await btn.getAttribute('title')).toContain('主页地址待平台核实');
  const urlBefore = page.url();
  const reqBefore = requests.length;
  await btn.click(); // 真实左键动作
  expect(page.url()).toBe(urlBefore); // 点击后 URL 不变 = 不可跳转（与用例标题一致）
  expect(requests.length).toBe(reqBefore); // 无新增请求（自然无跨源出网）
  await shot(testInfo, page, 's1-左键点击后不可跳转'); // P2 步骤 1：点击后画面（按钮列表 + 提示，未打开主页）
  // 右键菜单：动作项有且仅有「正常」「停用」两个真实按钮（seq 144 菜单项枚举）
  await btn.click({ button: 'right' });
  const menu = page.getByTestId('account-menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: '正常', exact: true })).toHaveCount(1);
  await expect(menu.getByRole('button', { name: '停用', exact: true })).toHaveCount(1);
  await expect(menu.getByRole('button', { name: /^(正常|停用)$/ })).toHaveCount(2);
  await shot(testInfo, page, 's2-右键菜单-正常态'); // P2 步骤 2
});

test('144/145 右键「停用」保存成功后按钮隐藏、刷新后仍隐藏（真实持久化）（r4 / SR-M3-B06）', async ({ page }, testInfo) => {
  const acc = await seedAccount(env, { accountUid: uid('disable') });
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await shot(testInfo, page, 's3-右键菜单-停用项待选'); // P2 步骤 3：菜单内「停用」动作可见（停用账号按钮经 G152 隐藏，无可拍停用账号菜单）
  await page.getByTestId('account-menu-disable').click();
  await expect(btn).toHaveCount(0); // G152：成功后整页重取真实读取面，停用账号隐藏
  await page.reload();
  await expect(page.getByTestId(`account-button-${acc.accountId}`)).toHaveCount(0); // 刷新后仍隐藏
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled'); // 真实持久化
  await shot(testInfo, page, 's4-保存成功后按钮态'); // P2 步骤 4
});

test('162 保存失败如实反馈：动作请求失败时按钮状态不变、错误可见（r4 / SR-M3-B06）', async ({ page }, testInfo) => {
  const acc = await seedAccount(env, { accountUid: uid('fail') });
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await page.route('**/api/accounts/*/action', (route) => route.abort());
  await page.getByTestId('account-menu-disable').click();
  await expect(page.getByTestId('account-menu-error')).toContainText('保存失败'); // 如实反馈
  await expect(btn).toBeVisible(); // 状态不变（162：保存失败保持先前已持久状态）
  await shot(testInfo, page, 's5-保存失败后按钮态'); // P2 步骤 5
  await page.unroute('**/api/accounts/*/action');
  await page.getByTestId('account-menu-disable').click(); // 重试成功
  await expect(btn).toHaveCount(0);
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled');
});

test('162 真实 DB 写失败反馈真实原因：SQLite RAISE 注入后旧状态与按钮保留、失败原因可见（r5 / SR-M3-B15）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('dbfail') });
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  // 真实持久化失败（非请求中断）：SQLite RAISE(ABORT) 使 account_check 首次 INSERT 失败。
  env.db.exec(
    "CREATE TRIGGER m3_disk_failure BEFORE INSERT ON account_check "
    + "BEGIN SELECT RAISE(ABORT, 'review_disk_failure'); END;",
  );
  await page.getByTestId('account-menu-disable').click();
  // 失败原因经既有返回（detail）与既有呈现路径可见，不再是通用内码 save_failed
  await expect(page.getByTestId('account-menu-error')).toContainText('未生效');
  await expect(page.getByTestId('account-menu-error')).toContainText('review_disk_failure');
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('active'); // 旧状态保留
  expect(env.services.repo.getRecord(acc.accountId).version).toBe(0);
  await expect(btn).toBeVisible(); // 视觉不变（162：保存失败保持先前已持久状态）
  env.db.exec('DROP TRIGGER m3_disk_failure');
  // 确定性重试（B05 M2 适配，登记 m2-report）：失败路径的 DOM 变更可能已触发 seq 127 离栏
  // 收起计时，面板可能正处于收起动画中（按钮持续位移，点击稳定性检查不过）——Esc 明确关闭
  // （seq 127：菜单先关、面板后关），待面板卸载后重开、重右键，再重试，不假设菜单仍在原位。
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('artist-panel')).toHaveCount(0, { timeout: 5000 });
  await openPanel(page);
  await page.getByTestId(`account-button-${acc.accountId}`).click({ button: 'right' });
  await page.getByTestId('account-menu-disable').click(); // 解除注入后重试成功
  await expect(btn).toHaveCount(0);
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled');
});

test('145 恢复后按钮变化：停用隐藏的账号经后台核验恢复后按钮重现，不刷新页面即生效（r5 / SR-M3-B13）', async ({ page }, testInfo) => {
  const acc = await seedAccount(env, { accountUid: uid('recover') });
  env.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...acc }); // 真实可信 404 → 故障态
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await page.getByTestId('account-menu-disable').click();
  await expect(btn).toHaveCount(0); // 停用隐藏
  await page.waitForLoadState('load'); // 右键成功路径自带的整页重取（S10＝reload）先落定
  // row 面适配（登记 m2-report）：面板开合是会话态，reload 后复位——重开面板并继续在本会话内验收
  // 「后台恢复不刷新即生效」；指针停到面板持久区（头部），避免恢复重取移除行时 Chromium 重算
  // hover 触发 seq 127 离栏自动收起。
  await openPanel(page);
  await page.getByTestId('artist-panel').hover({ position: { x: 250, y: 16 } });
  // 无刷新标记：后台恢复后若页面发生 reload，该标记即消失（SR-M3-B13 判别断言）
  await page.evaluate(() => { window.__m3NoReload = 'alive'; });
  // 后台核验恢复（真实 runProbe：假平台转 200）→ 状态 active、当次故障解决
  env.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await env.services.runner.runProbe({ ...acc });
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('active');
  // 既有 §5.2 消费面：panel-changed → 前端重取读取面 → 按钮重现（全程无 reload）
  await expect(page.getByTestId(`account-button-${acc.accountId}`)).toBeVisible({ timeout: 5000 }); // 145 plan(3)
  expect(await page.evaluate(() => window.__m3NoReload)).toBe('alive'); // 未 reload 也能恢复
  const s = await css(page.getByTestId(`account-button-${acc.accountId}`));
  expect(s.borderTopColor).not.toBe(FAULT); // 恢复后非故障色
  await shot(testInfo, page, 's6-恢复后按钮态'); // P2 步骤 6
});

test('184 详细记录入口为真实可点控件、点击进入审核工作台（r4 控件性断言保留；行为随 M4 接收改造）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  await page.getByTestId(tid('fault')).click({ button: 'right' });
  const entry = page.getByTestId('account-menu-entry');
  const info = await entry.evaluate((el) => ({
    tag: el.tagName,
    pointerEvents: getComputedStyle(el).pointerEvents,
  }));
  expect(info.tag).toBe('BUTTON');                 // 真实控件（原缺陷：pointer-events:none 的 DIV）
  expect(info.pointerEvents).not.toBe('none');
  await entry.click();                              // 可点击可用
  // 行为随接收改造（notes[18]，非回退）：点击即进入工作台路由并携带同一故障 ID
  expect(new URL(page.url()).hash).toBe(`#/review/?issue=${encodeURIComponent(`acct:${ids.fault}:homepage_404`)}`);
  await expect(page.getByTestId('review-workbench')).toBeVisible();
});

// ---- r6 整改轮：主控裁定处置 B12/B14（登记移交 + 停止伪造）；B13/B15 闭合用例逐字未动 ----

test('144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('nohome') });
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  // 无 href（r5 仍以探活模板拼本地 URL，此处真 FAIL）、不渲染为链接；悬停提示如实说明
  expect(await btn.getAttribute('href')).toBeNull();
  expect(await btn.getAttribute('title')).toContain('主页地址待平台核实');
  // 页面不输出伪造主页 URL：探活模板形状（/profile/…）不再进入 UI，含本机 origin 的假链接不存在
  expect(await page.content()).not.toContain('/profile/');
});

test('184 详细记录打开同一持久故障证据并经工作台完成处置', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  await page.getByTestId(tid('fault')).click({ button: 'right' });
  const entry = page.getByTestId('account-menu-entry');
  const issue = `acct:${ids.fault}:homepage_404`;
  await expect(entry).toBeVisible();
  expect(await entry.getAttribute('data-issue')).toBe(issue);
  await entry.click();
  expect(new URL(page.url()).hash).toBe(`#/review/?issue=${encodeURIComponent(issue)}`);
  await expect(page.getByTestId('review-workbench')).toBeVisible();
  await expect(page.getByTestId('account-menu-entry-note')).toHaveCount(0);
  const detail = page.getByTestId('review-account-fault');
  await expect(detail).toContainText(issue);
  await expect(detail).toContainText('可信主页 404');
  await expect(detail).toContainText('待处理');
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toHaveCount(0);
  const action = page.waitForResponse((res) =>
    res.url() === `${env.baseUrl}/api/accounts/${ids.fault}/action` && res.request().method() === 'POST');
  await detail.getByTestId('review-fault-normal').click();
  expect((await (await action).json()).applied).toBe(true);
  await expect(detail).toContainText('已解决');
  await expect(detail.getByTestId('review-fault-normal')).toHaveCount(0);
});

test('184 未找到的共享标识显示精确反馈并可回审核列表', async ({ page }) => {
  const issue = 'acct:999999:homepage_404';
  await page.goto(`${env.baseUrl}#/review/?issue=${encodeURIComponent(issue)}`);
  const missing = page.getByTestId('review-not-found');
  await expect(missing).toBeVisible();
  await expect(missing).toContainText(issue);
  await expect(page.getByTestId('review-list')).toBeVisible();
  await page.getByTestId('review-notfound-back').click();
  expect(new URL(page.url()).hash).toBe('#/review');
});

test('184 菜单点击外部关闭：不跳转、不改账号状态、不误发写请求', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const btn = page.getByTestId(tid('fault'));
  await btn.click({ button: 'right' });
  const menu = page.getByTestId('account-menu');
  await expect(menu).toBeVisible();
  const list = page.getByTestId('panel-list');
  const before = {
    url: page.url(),
    scroll: await list.evaluate((el) => el.scrollTop),
    state: env.services.repo.getRecord(ids.fault).state,
  };
  const writes = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) writes.push(`${request.method()} ${request.url()}`);
  });
  await page.getByTestId('panel-title').click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  expect(page.url()).toBe(before.url);
  expect(await list.evaluate((el) => el.scrollTop)).toBe(before.scroll);
  expect(env.services.repo.getRecord(ids.fault).state).toBe(before.state);
  expect(writes).toEqual([]);
});

test('184 真实鼠标悬停另一账号即关闭菜单，随后该账号可正常右键打开', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const first = page.getByTestId(tid('fault'));
  const second = page.getByTestId(tid('identity'));
  await first.click({ button: 'right' });
  const menu = page.getByTestId('account-menu');
  await expect(menu).toBeVisible();
  const box = await second.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await expect(menu).toHaveCount(0);
  await second.click({ button: 'right' });
  await expect(page.getByTestId('account-menu')).toBeVisible();
});
