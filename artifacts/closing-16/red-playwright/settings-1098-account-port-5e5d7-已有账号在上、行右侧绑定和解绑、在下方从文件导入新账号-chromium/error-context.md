# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\1098-account-port-binding.spec.js >> 1098 已有账号在上、行右侧绑定和解绑、在下方从文件导入新账号
- Location: tests\e2e\settings\1098-account-port-binding.spec.js:4:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('account-new-login').getByTestId('login-P')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('account-new-login').getByTestId('login-P') with timeout 5000ms
  - waiting for getByTestId('account-new-login').getByTestId('login-P')

```

```yaml
- banner:
  - button "画师": ≡
  - searchbox "当前勾选画师"
  - button "下载"
  - button "仪表盘"
  - button "暗色"
  - button "全屏"
  - button "设置"
  - button "退出"
- dialog "扩展设置":
  - banner:
    - heading "扩展设置" [level=2]
    - button "关闭扩展设置": 关闭
  - tablist "扩展设置分区":
    - tab "平台账号管理" [selected]
    - tab "来源优先级"
    - tab "数据管理"
  - tabpanel "平台账号管理":
    - region "Pixiv":
      - heading "Pixiv" [level=3]
      - text: 尚未登录
      - link "Pixiv 登录（受控浏览器）":
        - /url: "#"
    - region "Danbooru":
      - heading "Danbooru" [level=3]
      - text: Danbooru d1 dan 登录有效
      - link "重新登录":
        - /url: "#"
      - link "停用":
        - /url: "#"
      - link "Danbooru 登录":
        - /url: "#"
      - textbox "Danbooru Cookie":
        - /placeholder: 粘贴 Danbooru Cookie
      - button "导入 Cookie" [disabled]
- main:
  - text: 瀑布流读取失败：HTTP 404
  - button "仅排除已下载"
- button "通知"
```

```
Error: page.screenshot: Target page, context or browser has been closed
```

# Test source

```ts
  1  | // prove-it 控制台守卫 + P2 截图设施：单一实现（预置单 §1 P1/P2）。
  2  | // 职责只有两条：
  3  | // 1. 守卫：测试前收集 page 的 console error 与 pageerror；测试结束后断言数组为空，
  4  | //    失败信息逐条列出原文与所在 URL。三份 spec（visual/interaction/smoke）统一从本文件导入
  5  | //    test/expect（SR-TIDY-P14-B02：单一实现、三处调用）；禁止在各 spec 里另写一份监听。
  6  | // 2. 截图（预置单 §1 P2）：每例结束后按 testInfo.title slug 落
  7  | //    artifacts/B03/screenshots/<spec 名>/；交互步骤经导出的 shot(testInfo, page, tag, { fullPage = true } = {})
  8  | //    落同一目录（slug、序号、目录推导只此一处实现）。只观测，不改断言/等待/交互顺序。
  9  | //    落图与守卫同为 auto fixture：ESM 模块在 worker 内只求值一次，顶层 test.afterEach
  10 | //    只对触发求值的 spec 生效（一审 PVR-E01），故随 base.extend 全局生效，不在各 spec 另写。
  11 | import { test as base, expect } from '@playwright/test';
  12 | import path from 'node:path';
  13 | 
  14 | export { expect };
  15 | 
  16 | // 序号按 spec 文件各自累计；交互步骤截图与 afterEach 截图共用（步骤在前、afterEach 在后）。
  17 | const SN = new Map();
  18 | 
  19 | const specName = (testInfo) => path.basename(testInfo.file).replace(/\.spec\.js$/, '');
  20 | 
  21 | export function shot(testInfo, page, tag, { fullPage = true } = {}) {
  22 |   const sn = (SN.get(testInfo.file) ?? 0) + 1;
  23 |   SN.set(testInfo.file, sn);
> 24 |   return page.screenshot({
     |               ^ Error: page.screenshot: Target page, context or browser has been closed
  25 |     path: `${process.env.R275_E2E_SCREENSHOTS ?? 'artifacts/B03/screenshots'}/${specName(testInfo)}/${String(sn).padStart(2, '0')}-${testInfo.title.replace(/[\\/:*?"<>|\s]+/g, '-')}${tag ? `-${tag}` : ''}.png`,
  26 |     fullPage,
  27 |     animations: 'disabled',
  28 |   });
  29 | }
  30 | 
  31 | export const test = base.extend({
  32 |   consoleGuard: [
  33 |     async ({ page }, use) => {
  34 |       const errors = [];
  35 |       page.on('console', (m) => {
  36 |         // 浏览器网络资源类自动报错（如 /favicon.ico 404）不计：该类失败反馈由各用例功能断言如实覆盖；
  37 |         // pageerror 全收；console error 为排除 `Failed to load resource` 前缀后的范围全收（P4 反向验证口径不变）。
  38 |         if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
  39 |       });
  40 |       page.on('pageerror', (e) => errors.push(e.message));
  41 |       await use();
  42 |       if (errors.length > 0) {
  43 |         const detail = errors.map((t) => `  - ${t}`).join('\n');
  44 |         throw new Error(`控制台/页面错误 ${errors.length} 条（URL: ${page.url()}）：\n${detail}`);
  45 |       }
  46 |     },
  47 |     { auto: true },
  48 |   ],
  49 |   shotAfterEach: [
  50 |     async ({ page }, use, testInfo) => {
  51 |       await use();
  52 |       await shot(testInfo, page);
  53 |     },
  54 |     { auto: true },
  55 |   ],
  56 | });
  57 | 
```