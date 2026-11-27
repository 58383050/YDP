# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: waterfall\blacklist.spec.js >> 4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动
- Location: tests\e2e\waterfall\blacklist.spec.js:19:1

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('[data-testid^="waterfall-item-"]')
Expected: 12
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" locator('[data-testid^="waterfall-item-"]') with timeout 5000ms
  - waiting for locator('[data-testid^="waterfall-item-"]')
    13 × locator resolved to 0 elements
       - unexpected value "0"

```

# Test source

```ts
  1   | // B05 M2 e2e：黑名单 UI 段（seq 4 UI 面，M1 端点已收口的次落点接线）。
  2   | // 判定权威＝服务端 WF/FLT:applyBlacklist 与 WF/PREF:importBlacklist（M2 seq 4 接线：导入原文
  3   | // 字符串 PUT → 服务端唯一规范化）；本面只断言 UI 读写与视图重建联动（seq 4/115：名单变更后
  4   | // 按当前筛选重建一致性快照）。剪贴板经浏览器权限授予（channel chrome）。
  5   | import { test, expect } from '../fixtures/proof.js';
  6   | import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';
  7   | 
  8   | let env;
  9   | 
  10  | test.beforeAll(async () => {
  11  |   env = await startWaterfallEnv();
  12  |   await seedWaterfall(env); // 12 张均带 touhou/hakurei_reimu 标签——加 touhou 入黑名单 → 全部隐藏
  13  | });
  14  | 
  15  | test.afterAll(async () => {
  16  |   await env.close();
  17  | });
  18  | 
  19  | test('4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动', async ({ page }) => {
  20  |   await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
  21  |   await page.goto(env.baseUrl);
  22  |   await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);
  23  | 
  24  |   // 打开模态：名单为空如实显示（不伪装）
  25  |   await page.getByTestId('filter-blacklist').click();
  26  |   await expect(page.getByTestId('blacklist-modal')).toBeVisible();
  27  |   await expect(page.getByTestId('blacklist-empty')).toContainText('名单为空');
  28  | 
  29  |   // 添加：chip 即现＋PUT 持久化（JSON 数组形态）＋@changed → 视图重建（全部隐藏 → 空态）
  30  |   await page.getByTestId('blacklist-input').fill('touhou');
  31  |   await page.getByTestId('blacklist-add').click();
  32  |   await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  33  |   // 条目＝原件同类构件（:8810 v-chip label small outlined close）：描边可见、不借搜索框实底
  34  |   const chipLook = await page.getByTestId('blacklist-chip').first().evaluate((el) => {
  35  |     const css = getComputedStyle(el);
  36  |     return { borderWidth: css.borderTopWidth, background: css.backgroundColor, radius: css.borderRadius };
  37  |   });
  38  |   expect(Number.parseFloat(chipLook.borderWidth)).toBeGreaterThan(0);
  39  |   expect(chipLook.background).not.toBe('rgb(234, 241, 251)'); // 原 #eaf1fb（app-bar-tag-input 底色）不再被借用
  40  |   expect(chipLook.background).toBe('rgba(0, 0, 0, 0)'); // outlined chip：无实底
  41  |   const stored = await page.evaluate(async () => (await fetch('/api/ui-prefs/waterfall_blacklist')).json());
  42  |   expect(JSON.parse(stored.value)).toEqual(['touhou']);
  43  |   await expect(page.getByTestId('waterfall-empty')).toBeVisible(); // seq 4/115 重建联动
  44  | 
  45  |   // Esc 只关模态；名单与空态保留
  46  |   await page.keyboard.press('Escape');
  47  |   await expect(page.getByTestId('blacklist-modal')).toHaveCount(0);
  48  |   await expect(page.getByTestId('waterfall-empty')).toBeVisible();
  49  | 
  50  |   // 删除：chip 消失＋视图重建复现 12 张
  51  |   await page.getByTestId('filter-blacklist').click();
  52  |   await expect(page.getByTestId('blacklist-modal')).toBeVisible();
  53  |   await page.getByTestId('blacklist-chip').filter({ hasText: 'touhou' }).locator('.v-chip__close').click();
  54  |   await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  55  |   await page.keyboard.press('Escape');
> 56  |   await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);
      |                                                                  ^ Error: expect(locator).toHaveCount(expected) failed
  57  | 
  58  |   // 剪贴板导入：原文（多行/空白/重复）原样 PUT——按行拆分/去空白/去重保序的唯一实现＝
  59  |   // 服务端 importBlacklist（前端不复制拆分逻辑）
  60  |   await page.getByTestId('filter-blacklist').click();
  61  |   await page.evaluate(() => navigator.clipboard.writeText(' foo\nbar\nfoo\n\n baz '));
  62  |   await page.getByTestId('blacklist-import').click();
  63  |   await expect(page.getByTestId('blacklist-chip')).toHaveCount(3);
  64  |   const chips = await page.getByTestId('blacklist-chip').allInnerTexts();
  65  |   expect(chips.map((t) => t.replace('×', '').trim())).toEqual(['foo', 'bar', 'baz']);
  66  |   const storedAfter = await page.evaluate(async () => (await fetch('/api/ui-prefs/waterfall_blacklist')).json());
  67  |   expect(JSON.parse(storedAfter.value)).toEqual(['foo', 'bar', 'baz']);
  68  | 
  69  |   // 复制名单：多行文本、保持顺序（WF/PREF:exportBlacklist 同语义）
  70  |   await page.evaluate(() => navigator.clipboard.writeText(''));
  71  |   await page.getByTestId('blacklist-copy').click();
  72  |   await expect(page.getByTestId('blacklist-message')).toContainText('名单已复制到剪贴板');
  73  |   const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  74  |   // Windows 剪贴板以 CRLF 回读（Chromium 写入规范化），语义等价
  75  |   expect(clipboard.replace(/\r\n/g, '\n')).toBe('foo\nbar\nbaz');
  76  | });
  77  | 
  78  | // M2S6-03（seq 4）：交错的添加/删除。第一条 PUT 在途时用真实 chip 关闭删除并完成，再放行旧 PUT。
  79  | // 终态判据＝「UI 名单 / ui_pref 存储值 / 实际过滤结果」三者一致——已完成的删除不得被较早的添加覆盖。
  80  | test('4 黑名单交错编辑终态三者一致（旧保存在途不覆盖后发的删除）', async ({ page }) => {
  81  |   await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: [] } });
  82  |   await page.goto(env.baseUrl);
  83  |   const items = page.locator('[data-testid^="waterfall-item-"]');
  84  |   await expect(items).toHaveCount(12);
  85  |   await page.getByTestId('filter-blacklist').click();
  86  |   await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  87  |   let release;
  88  |   const held = new Promise((resolve) => { release = resolve; });
  89  |   let firstInFlight;
  90  |   const firstPut = new Promise((resolve) => { firstInFlight = resolve; });
  91  |   let released;
  92  |   const firstDone = new Promise((resolve) => { released = resolve; });
  93  |   let writes = 0;
  94  |   await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
  95  |     if (route.request().method() !== 'PUT') {
  96  |       await route.continue();
  97  |       return;
  98  |     }
  99  |     const order = ++writes;
  100 |     if (order === 1) {
  101 |       firstInFlight(); // 第一条写入卡在到达服务端之前
  102 |       await held;
  103 |     }
  104 |     const response = await route.fetch();
  105 |     await route.fulfill({ response });
  106 |     if (order === 1) released();
  107 |   });
  108 |   await page.getByTestId('blacklist-input').fill('touhou');
  109 |   await page.getByTestId('blacklist-add').click();
  110 |   await firstPut;
  111 |   await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  112 |   await page.getByTestId('blacklist-chip').locator('.v-chip__close').click(); // 真实删除（第二条编辑）
  113 |   await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  114 |   release(); // 放行旧添加：它不得成为最终落库值
  115 |   await firstDone;
  116 |   // 终态三者一致：存储值＝[]、UI 无 chip、实际过滤回到 12 张（不是 0 张）
  117 |   await expect.poll(async () => (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value).toBe('[]');
  118 |   await expect.poll(() => items.count()).toBe(12);
  119 |   await expect(page.getByTestId('blacklist-chip')).toHaveCount(0);
  120 |   expect(writes).toBe(2); // 两次编辑各发出一次写入，且第二条排在第一条落库之后
  121 |   await page.unroute('**/api/ui-prefs/waterfall_blacklist');
  122 | });
  123 | 
  124 | // M2R11-02（seq 4）：一次网络层失败只影响那一次编辑。串行链若被单次 fetch 抛错掐断，后续编辑
  125 | // 就再也不发 PUT（实测：第二次编辑 puts 停在 1、持久值不变、UI 却已改）。判据＝第二次 PUT 真发出。
  126 | test('4 黑名单单次网络失败后仍可继续保存', async ({ page }) => {
  127 |   await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: [] } });
  128 |   await page.goto(env.baseUrl);
  129 |   await page.getByTestId('filter-blacklist').click();
  130 |   await expect(page.getByTestId('blacklist-empty')).toBeVisible();
  131 |   let puts = 0;
  132 |   await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
  133 |     if (route.request().method() !== 'PUT') {
  134 |       await route.continue();
  135 |       return;
  136 |     }
  137 |     puts += 1;
  138 |     if (puts === 1) {
  139 |       await route.abort('failed'); // 网络层失败（服务不可达/重启），不是 HTTP 错误
  140 |       return;
  141 |     }
  142 |     await route.continue();
  143 |   });
  144 |   await page.getByTestId('blacklist-input').fill('foo');
  145 |   await page.getByTestId('blacklist-add').click();
  146 |   await expect(page.getByTestId('blacklist-message')).toContainText('保存失败（网络异常）');
  147 |   // 第二次编辑必须真的发出：链保活，不再被上一次的失败终止
  148 |   await page.getByTestId('blacklist-input').fill('bar');
  149 |   await page.getByTestId('blacklist-add').click();
  150 |   await expect.poll(async () => (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value)
  151 |     .toBe('["foo","bar"]');
  152 |   expect(puts).toBe(2);
  153 |   await expect(page.getByTestId('blacklist-chip')).toHaveCount(2);
  154 |   await page.unroute('**/api/ui-prefs/waterfall_blacklist');
  155 | });
  156 | 
```