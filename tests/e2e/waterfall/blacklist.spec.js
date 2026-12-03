// B05 M2 e2e：黑名单 UI 段（seq 4 UI 面，M1 端点已收口的次落点接线）。
// 判定权威＝服务端 WF/FLT:applyBlacklist 与 WF/PREF:importBlacklist（M2 seq 4 接线：导入原文
// 字符串 PUT → 服务端唯一规范化）；本面只断言 UI 读写与视图重建联动（seq 4/115：名单变更后
// 按当前筛选重建一致性快照）。剪贴板经浏览器权限授予（channel chrome）。
import { openBlacklistFromSettings } from '../fixtures/blacklist.js';
import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  await seedWaterfall(env); // 12 张均带 touhou/hakurei_reimu 标签——加 touhou 入黑名单 → 全部隐藏
});

test.afterAll(async () => {
  await env.close();
});

test('4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动', async ({ page }, testInfo) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
  await page.goto(env.baseUrl);
  await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);

  await page.getByTestId('topbar-settings').click();
  const drawer = page.getByTestId('settings-drawer');
  const editor = drawer.getByRole('region', { name: '本地标签黑名单' });
  await expect(editor).toBeVisible();
  await expect(editor.getByTestId('blacklist-copy').locator('svg')).toBeVisible();
  await expect(editor.getByTestId('blacklist-import').locator('svg')).toBeVisible();
  await expect(editor.getByTestId('blacklist-field')).toHaveCSS('border-top-left-radius', '20px');
  await expect(page.getByTestId('blacklist-empty')).toContainText('名单为空');
  await shot(testInfo, page, 'from-settings', { fullPage: false });

  // 添加：chip 即现＋PATCH 持久化（JSON 数组形态）＋@changed → 视图重建（全部隐藏 → 空态）
  await page.getByTestId('blacklist-input').fill('touhou');
  await page.getByTestId('blacklist-input').press('Enter');
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  // 条目＝原件同类构件（:8810 v-chip label small outlined close）：描边可见、不借搜索框实底
  const chipLook = await page.getByTestId('blacklist-chip').first().evaluate((el) => {
    const css = getComputedStyle(el);
    return { borderWidth: css.borderTopWidth, background: css.backgroundColor, radius: css.borderRadius };
  });
  expect(Number.parseFloat(chipLook.borderWidth)).toBeGreaterThan(0);
  expect(chipLook.background).not.toBe('rgb(234, 241, 251)'); // 原 #eaf1fb（app-bar-tag-input 底色）不再被借用
  expect(chipLook.background).toBe('rgba(0, 0, 0, 0)'); // outlined chip：无实底
  await expect(page.getByTestId('waterfall-empty')).toBeVisible(); // 成功回执已触发视图重建
  const stored = await page.evaluate(async () => (await fetch('/api/ui-prefs/waterfall_blacklist')).json());
  expect(JSON.parse(stored.value)).toEqual(['touhou']);

  // Esc 关闭设置抽屉；名单与空态保留
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);
  await expect(page.getByTestId('waterfall-empty')).toBeVisible();

  // 删除：chip 消失＋视图重建复现 12 张
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('settings-drawer')).toBeVisible();
  await page.getByTestId('blacklist-chip').filter({ hasText: 'touhou' }).locator('.v-chip__close').click();
  await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);

  // 剪贴板导入：原文（多行/空白/重复）原样 PUT——按行拆分/去空白/去重保序的唯一实现＝
  // 服务端 importBlacklist（前端不复制拆分逻辑）
  await openBlacklistFromSettings(page);
  await page.evaluate(() => navigator.clipboard.writeText(' foo\nbar\nfoo\n\n baz '));
  await page.getByTestId('blacklist-import').click();
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(3);
  const chips = await page.getByTestId('blacklist-chip').allInnerTexts();
  expect(chips.map((t) => t.replace('×', '').trim())).toEqual(['foo', 'bar', 'baz']);
  const storedAfter = await page.evaluate(async () => (await fetch('/api/ui-prefs/waterfall_blacklist')).json());
  expect(JSON.parse(storedAfter.value)).toEqual(['foo', 'bar', 'baz']);

  // 复制名单：多行文本、保持顺序（WF/PREF:exportBlacklist 同语义）
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await page.getByTestId('blacklist-copy').click();
  await expect(page.getByTestId('blacklist-message')).toContainText('名单已复制到剪贴板');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  // Windows 剪贴板以 CRLF 回读（Chromium 写入规范化），语义等价
  expect(clipboard.replace(/\r\n/g, '\n')).toBe('foo\nbar\nbaz');
});

// M2S13-02（seq 4/115）：保存响应在途时关闭设置抽屉。真实 PUT 已落库、响应尚未交付浏览器时 Esc
// 关闭（抽屉随 v-if 销毁），响应到达后视图仍须重建——判据是「服务端名单 / 页面实际过滤结果」
// 一致，不靠再次打开模态、再刷新页面或加等待来补。
test('4 黑名单保存响应在途时关闭设置抽屉，响应到达后视图仍重建（M2S13-02）', async ({ page }) => {
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: ['touhou'] } });
  await page.goto(env.baseUrl);
  const items = page.locator('[data-testid^="waterfall-item-"]');
  await expect(items).toHaveCount(0); // 名单生效：12 张均带 touhou，全部隐藏
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);

  let release;
  const held = new Promise((resolve) => { release = resolve; });
  let atServer;
  const stored = new Promise((resolve) => { atServer = resolve; });
  let fulfilled;
  const delivered = new Promise((resolve) => { fulfilled = resolve; });
  let refreshes = 0;
  let clearing = false;
  page.on('request', (req) => {
    if (clearing && new URL(req.url()).pathname === '/api/waterfall/refresh') refreshes += 1;
  });
  await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
    if (route.request().method() !== 'PATCH') {
      await route.continue();
      return;
    }
    const response = await route.fetch(); // 真增量写入已在服务端成功落库
    clearing = true;
    atServer();
    await held; // 响应暂不交付浏览器
    await route.fulfill({ response });
    fulfilled();
  });

  await page.getByTestId('blacklist-chip').locator('.v-chip__close').click(); // 真实删除
  await stored;
  // 删除已落库（服务端 []），但浏览器还没收到响应；此刻 Esc 关闭，抽屉被销毁
  expect((await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value).toBe('[]');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);

  release(); // 放行真实成功响应
  await delivered;
  await expect(items).toHaveCount(12); // 视图仍按新名单重建（不是停在 0 张）
  expect(refreshes).toBe(1); // 一次保存成功 = 一次重建，没有第二订阅点
  await page.unroute('**/api/ui-prefs/waterfall_blacklist');
});

// M2S6-03（seq 4）：交错的添加/删除。第一条 PUT 在途时用真实 chip 关闭删除并完成，再放行旧 PUT。
// 终态判据＝「UI 名单 / ui_pref 存储值 / 实际过滤结果」三者一致——已完成的删除不得被较早的添加覆盖。
test('4 黑名单交错编辑终态三者一致（旧保存在途不覆盖后发的删除）', async ({ page }) => {
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: [] } });
  await page.goto(env.baseUrl);
  const items = page.locator('[data-testid^="waterfall-item-"]');
  await expect(items).toHaveCount(12);
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  let firstInFlight;
  const firstPut = new Promise((resolve) => { firstInFlight = resolve; });
  let released;
  const firstDone = new Promise((resolve) => { released = resolve; });
  let writes = 0;
  await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
    if (route.request().method() !== 'PATCH') {
      await route.continue();
      return;
    }
    const order = ++writes;
    if (order === 1) {
      firstInFlight(); // 第一条写入卡在到达服务端之前
      await held;
    }
    const response = await route.fetch();
    await route.fulfill({ response });
    if (order === 1) released();
  });
  await page.getByTestId('blacklist-input').fill('touhou');
  await page.getByTestId('blacklist-input').press('Enter');
  await firstPut;
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  await page.getByTestId('blacklist-chip').locator('.v-chip__close').click(); // 真实删除（第二条编辑）
  await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  release(); // 放行旧添加：它不得成为最终落库值
  await firstDone;
  // 终态三者一致：存储值＝[]、UI 无 chip、实际过滤回到 12 张（不是 0 张）
  await expect.poll(async () => (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value).toBe('[]');
  await expect.poll(() => items.count()).toBe(12);
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(0);
  expect(writes).toBe(2); // 两次编辑各发出一次写入，且第二条排在第一条落库之后
  await page.unroute('**/api/ui-prefs/waterfall_blacklist');
});

// R5-01：增删与剪贴板整份替换按操作先后落库，每次写入只带自己的操作。
const LIST_URL = '**/api/ui-prefs/waterfall_blacklist';
const patch = (add, remove = []) => ['PATCH', { changes: { add, remove } }];

async function openList(page, seed) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: seed } });
  await page.goto(env.baseUrl);
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(seed.length);
}

// 记录写请求；第 fail 次序（从 1 起）的请求按网络失败处理，holdFirst 时第一条停在到达服务端之前。
async function recordWrites(page, { holdFirst = false, fail = [] } = {}) {
  const writes = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await page.route(LIST_URL, async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      await route.continue();
      return;
    }
    const body = route.request().postDataJSON();
    // Windows 剪贴板以 CRLF 回读；只归一记录用的副本，请求原样发出。
    if (typeof body.value === 'string') body.value = body.value.replace(/\r\n/g, '\n');
    const order = writes.push([method, body]);
    if (holdFirst && order === 1) await gate;
    if (fail.includes(order)) await route.abort('failed');
    else await route.continue();
  });
  return { writes, release };
}

async function addWord(page, word) {
  await page.getByTestId('blacklist-input').fill(word);
  await page.getByTestId('blacklist-input').press('Enter');
}
const importText = async (page, text) => {
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await page.getByTestId('blacklist-import').click();
};
const removeWord = (page, word) =>
  page.getByTestId('blacklist-chip').filter({ hasText: word }).locator('.v-chip__close').click();
const storedList = async (page) => JSON.parse(
  (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value,
);
const chipWords = async (page) =>
  (await page.getByTestId('blacklist-chip').allInnerTexts()).map((text) => text.replace('×', '').trim());

test('4 黑名单排队的添加跨剪贴板替换：先后语义保持，替换后的添加不丢', async ({ page }) => {
  await openList(page, []);
  const { writes, release } = await recordWrites(page, { holdFirst: true });
  await addWord(page, 'first');
  await addWord(page, 'before_import');
  await importText(page, 'replacement');
  await addWord(page, 'after_import');
  release();

  await expect.poll(() => writes.length).toBe(4);
  expect(writes).toEqual([
    patch(['first']), patch(['before_import']), ['PUT', { value: 'replacement' }], patch(['after_import']),
  ]);
  await expect.poll(() => storedList(page)).toEqual(['replacement', 'after_import']);
  await expect.poll(() => chipWords(page)).toEqual(['replacement', 'after_import']);
});

test('4 黑名单排队的删除跨剪贴板替换：替换后的删除作用于替换结果', async ({ page }) => {
  await openList(page, ['keep', 'drop']);
  const { writes, release } = await recordWrites(page, { holdFirst: true });
  await removeWord(page, 'keep');
  await importText(page, 'drop\nnew');
  await removeWord(page, 'drop');
  release();

  await expect.poll(() => writes.length).toBe(3);
  expect(writes).toEqual([patch([], ['keep']), ['PUT', { value: 'drop\nnew' }], patch([], ['drop'])]);
  await expect.poll(() => storedList(page)).toEqual(['new']);
  await expect.poll(() => chipWords(page)).toEqual(['new']);
});

test('4 黑名单添加失败后整份替换成功：失败的添加作废，不随后续重发', async ({ page }) => {
  await openList(page, []);
  const { writes } = await recordWrites(page, { fail: [1] });
  await addWord(page, 'foo');
  await expect(page.getByTestId('blacklist-message')).toContainText('保存失败（网络异常）');
  await importText(page, 'replacement');
  await expect.poll(() => chipWords(page)).toEqual(['replacement']);
  await addWord(page, 'bar');

  await expect.poll(() => storedList(page)).toEqual(['replacement', 'bar']);
  expect(writes.at(-1)).toEqual(patch(['bar']));
});

test('4 黑名单整份替换失败：此前失败的添加仍随下一次重发', async ({ page }) => {
  await openList(page, []);
  const { writes } = await recordWrites(page, { fail: [1, 2] });
  await addWord(page, 'foo');
  await expect.poll(() => writes.length).toBe(1);
  await importText(page, 'replacement');
  await expect.poll(() => writes.length).toBe(2);
  await addWord(page, 'bar');

  await expect.poll(() => storedList(page)).toEqual(['foo', 'bar']);
  expect(writes.at(-1)).toEqual(patch(['foo', 'bar']));
  await expect(page.getByTestId('blacklist-message')).toHaveCount(0);
});

test('4 黑名单剪贴板读取失败只作废那次导入，后续编辑照常保存', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.readText = () => Promise.reject(new Error('denied'));
  });
  await openList(page, []);
  await page.getByTestId('blacklist-import').click();
  await expect(page.getByTestId('blacklist-message')).toContainText('读取剪贴板失败');
  await addWord(page, 'foo');

  await expect.poll(() => storedList(page)).toEqual(['foo']);
});

// M2R11-02（seq 4）：一次网络层失败只影响那一次编辑。串行链若被单次 fetch 抛错掐断，后续编辑
// 就再也不发 PUT（实测：第二次编辑 puts 停在 1、持久值不变、UI 却已改）。判据＝第二次 PUT 真发出。
test('4 黑名单单次网络失败后仍可继续保存', async ({ page }) => {
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: [] } });
  await page.goto(env.baseUrl);
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  let puts = 0;
  await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
    if (route.request().method() !== 'PATCH') {
      await route.continue();
      return;
    }
    puts += 1;
    if (puts === 1) {
      await route.abort('failed'); // 网络层失败（服务不可达/重启），不是 HTTP 错误
      return;
    }
    await route.continue();
  });
  await page.getByTestId('blacklist-input').fill('foo');
  await page.getByTestId('blacklist-input').press('Enter');
  await expect(page.getByTestId('blacklist-message')).toContainText('保存失败（网络异常）');
  // 第二次编辑必须真的发出：链保活，不再被上一次的失败终止
  await page.getByTestId('blacklist-input').fill('bar');
  await page.getByTestId('blacklist-input').press('Enter');
  await expect.poll(async () => (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value)
    .toBe('["foo","bar"]');
  expect(puts).toBe(2);
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(2);
  await page.unroute('**/api/ui-prefs/waterfall_blacklist');
});
