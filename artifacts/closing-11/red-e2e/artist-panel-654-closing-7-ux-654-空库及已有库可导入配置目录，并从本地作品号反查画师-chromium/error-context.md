# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: artist-panel\654-closing-7-ux.spec.js >> 654 空库及已有库可导入配置目录，并从本地作品号反查画师
- Location: tests\e2e\artist-panel\654-closing-7-ux.spec.js:56:1

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByRole('button', { name: '本地反查', exact: true })
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" getByRole('button', { name: '本地反查', exact: true }) with timeout 5000ms
  - waiting for getByRole('button', { name: '本地反查', exact: true })
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e6]:
      - generic [ref=e7]:
        - button "画师" [active] [ref=e8] [cursor=pointer]: ≡
        - generic [ref=e9]:
          - generic [ref=e10]: 40 Posts - Page
          - generic [aria-hidden] [ref=e11]: "["
          - textbox "页码" [ref=e12]: "1"
          - generic [aria-hidden] [ref=e13]: "]"
      - searchbox "当前勾选画师" [ref=e15]
      - generic [ref=e17]:
        - button "下载" [ref=e18] [cursor=pointer]
        - button "仪表盘" [ref=e21] [cursor=pointer]
        - button "暗色" [ref=e24] [cursor=pointer]
        - button "全屏" [ref=e27] [cursor=pointer]
        - button "设置" [ref=e30] [cursor=pointer]
        - button "退出" [ref=e33] [cursor=pointer]
  - main [ref=e36]:
    - generic [ref=e37]:
      - generic [ref=e39]:
        - generic [ref=e40]: 当前勾选画师暂无已发布作品
        - button "仅排除已下载" [ref=e42] [cursor=pointer]
      - alert [ref=e43]: 连接异常，自动重连中
  - complementary [ref=e44]:
    - generic [ref=e45]:
      - generic [ref=e46]:
        - generic [ref=e47]: 画师
        - generic [ref=e48]: 已选 0
        - button "异常筛选" [ref=e49] [cursor=pointer]
        - button "关闭画师侧栏" [ref=e50] [cursor=pointer]: ×
      - generic [ref=e51]:
        - searchbox "画师检索" [ref=e52]
        - button "搜索" [ref=e53] [cursor=pointer]
        - button "本地反查" [ref=e54] [cursor=pointer]
        - combobox "排序方式" [ref=e55]:
          - option "用户名" [selected]
          - option "文件夹修改日期"
      - button "导入本地目录" [ref=e57] [cursor=pointer]
    - generic [ref=e59]:
      - generic:
        - paragraph: 尚未添加画师
        - button "用搜索框添加" [ref=e61] [cursor=pointer]
  - button "通知" [ref=e63] [cursor=pointer]
```

# Test source

```ts
  1   | import fs from 'node:fs';
  2   | import path from 'node:path';
  3   | import { test, expect, shot } from '../fixtures/proof.js';
  4   | import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
  5   | import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';
  6   | 
  7   | for (const { name, id, edge, inside } of [
  8   |   { name: '左缘画师', id: 'artist-panel', edge: 0, inside: 150 },
  9   |   { name: '右缘通知', id: 'notification-panel', edge: 1199, inside: 1050 },
  10  | ]) {
  11  |   for (const [exit, x, y] of [['回到内容区', 600, 130], ['上移离开触发区', edge, 63]]) {
  12  |     test(`654 ${name}触发后直接${exit}，400ms 后收起`, async ({ page }, testInfo) => {
  13  |       const env = await startWaterfallEnv();
  14  |       try {
  15  |         await page.setViewportSize({ width: 1200, height: 800 });
  16  |         await page.goto(env.baseUrl);
  17  |         const drawer = page.getByTestId(id);
  18  |         await page.mouse.move(edge, 63);
  19  |         await page.mouse.move(edge, 65);
  20  |         await drawer.waitFor({ state: 'visible', timeout: 3000 });
  21  |         const leftAt = performance.now();
  22  |         await page.mouse.move(x, y);
  23  |         await drawer.waitFor({ state: 'hidden', timeout: 1500 });
  24  |         expect(performance.now() - leftAt).toBeGreaterThanOrEqual(400);
  25  |         await shot(testInfo, page, 'edge-closed');
  26  |       } finally {
  27  |         await env.close();
  28  |       }
  29  |     });
  30  |   }
  31  | 
  32  |   test(`654 ${name}悬停展开，进入栏内保持，移出后收起`, async ({ page }, testInfo) => {
  33  |     const env = await startWaterfallEnv();
  34  |     try {
  35  |       await page.setViewportSize({ width: 1200, height: 800 });
  36  |       await page.goto(env.baseUrl);
  37  |       const drawer = page.getByTestId(id);
  38  |       await expect(drawer).toHaveCount(0);
  39  |       await page.mouse.move(600, 180);
  40  |       await page.mouse.move(edge, 180);
  41  |       await expect(drawer).toBeVisible();
  42  |       await page.mouse.move(inside, 240);
  43  |       await page.mouse.move(600, 240);
  44  |       await page.mouse.move(inside, 240);
  45  |       await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 450)));
  46  |       await expect(drawer).toBeVisible();
  47  |       await shot(testInfo, page, id);
  48  |       await page.mouse.move(600, 240);
  49  |       await expect(drawer).toHaveCount(0);
  50  |     } finally {
  51  |       await env.close();
  52  |     }
  53  |   });
  54  | }
  55  | 
  56  | test('654 空库及已有库可导入配置目录，并从本地作品号反查画师', async ({ page }, testInfo) => {
  57  |   const cleanup = [];
  58  |   const platform = await fakePlatform835({ after: (close) => cleanup.push(close) });
  59  |   const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  60  |   try {
  61  |     pointAdaptersAt(env.db, platform.origin);
  62  |     fs.mkdirSync(env.libRoot, { recursive: true });
  63  |     const scans = [];
  64  |     const remote = [];
  65  |     page.on('request', (request) => {
  66  |       if (request.url().endsWith('/api/library/rescan')) scans.push(request.method());
  67  |       if (request.url().endsWith('/api/identify')) remote.push(request.postDataJSON());
  68  |     });
  69  |     await page.goto(env.baseUrl);
  70  |     await page.getByTestId('panel-toggle').click();
  71  |     await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'empty-library');
  72  |     const openImport = page.getByRole('button', { name: '导入本地目录', exact: true });
  73  |     const lookup = page.getByRole('button', { name: '本地反查', exact: true });
  74  |     const search = page.getByTestId('panel-search');
  75  |     await expect(openImport).toBeVisible();
> 76  |     await expect(lookup).toHaveCount(0);
      |                          ^ Error: expect(locator).toHaveCount(expected) failed
  77  |     for (const [index, name] of ['本地画师甲', '本地画师乙'].entries()) {
  78  |       const folder = path.join(env.libRoot, name);
  79  |       fs.mkdirSync(folder);
  80  |       if (index === 0) {
  81  |         for (const fileName of [`152239526 p0 ${name}.jpg`, 'yande.re 1234.jpg', `D_1234 ${name}.jpg`]) {
  82  |           fs.writeFileSync(path.join(folder, fileName), 'fixture');
  83  |         }
  84  |       }
  85  |       await openImport.click();
  86  |       await expect(page.getByTestId('local-library-root')).toHaveText(env.libRoot);
  87  |       expect(scans).toHaveLength(index);
  88  |       await shot(testInfo, page, `导入-${name}`);
  89  |       const scanned = page.waitForResponse((response) =>
  90  |         response.url().endsWith('/api/library/rescan') && response.request().method() === 'POST');
  91  |       await page.getByRole('button', { name: '扫描并导入' }).click();
  92  |       expect(await (await scanned).json()).toMatchObject({ scan: { added: [name] } });
  93  |       await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  94  |       await page.getByRole('button', { name: '关闭目录导入' }).click();
  95  |     }
  96  |     expect(scans).toEqual(['POST', 'POST']);
  97  |     const owner = page.getByRole('button', { name: '本地画师甲', exact: true });
  98  |     const other = page.getByRole('button', { name: '本地画师乙', exact: true });
  99  |     for (const term of ['pid152239526', 'yid1234', 'did1234']) {
  100 |       await search.fill(term);
  101 |       await expect(other).toHaveCount(0);
  102 |       await expect(owner).toBeVisible();
  103 |       await search.press('Enter');
  104 |       await expect(owner).toBeVisible();
  105 |       expect(remote).toHaveLength(0);
  106 |     }
  107 |     await shot(testInfo, page, '本地作品号命中画师');
  108 |     for (const term of ['pid1234', 'uid152239526']) {
  109 |       await search.fill(term);
  110 |       await expect(owner).toHaveCount(0);
  111 |       expect(remote).toHaveLength(0);
  112 |     }
  113 |     await search.fill('pid555');
  114 |     const identified = page.waitForResponse((response) =>
  115 |       response.url().endsWith('/api/identify') && response.request().method() === 'POST');
  116 |     await search.press('Enter');
  117 |     expect(await (await identified).json()).toMatchObject({ outcome: 'ok', candidates: [{ accountUid: '9001' }] });
  118 |     expect(remote).toEqual([{ text: 'pid555' }]);
  119 |     await expect(page.getByTestId('search-candidates')).toBeVisible();
  120 |     await shot(testInfo, page, '本地作品号反查结果');
  121 |   } finally {
  122 |     await env.close();
  123 |     for (const close of cleanup.reverse()) await close();
  124 |   }
  125 | });
  126 | 
```