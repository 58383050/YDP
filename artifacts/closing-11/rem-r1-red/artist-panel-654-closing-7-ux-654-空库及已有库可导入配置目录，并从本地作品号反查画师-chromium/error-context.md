# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: artist-panel\654-closing-7-ux.spec.js >> 654 空库及已有库可导入配置目录，并从本地作品号反查画师
- Location: tests\e2e\artist-panel\654-closing-7-ux.spec.js:56:1

# Error details

```
Error: expect(received).toMatchObject(expected)

- Expected  - 1
+ Received  + 5

  Object {
    "scan": Object {
      "added": Array [
        "artist-2",
      ],
-     "unattributed": Array [],
+     "unattributed": Array [
+       "artist-2/555 p0 artist-2.jpg",
+       "artist-2/D_1234 artist-2.jpg",
+       "artist-2/D_888 artist-2.jpg",
+     ],
    },
  }
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e6]:
      - generic [ref=e7]:
        - button "画师" [ref=e8] [cursor=pointer]: ≡
        - generic [ref=e9]:
          - generic [ref=e10]: 40 Posts - Page
          - generic [aria-hidden] [ref=e11]: "["
          - textbox "页码" [ref=e12]: "1"
          - generic [aria-hidden] [ref=e13]: "]"
      - searchbox "当前勾选画师" [ref=e15]: artist-2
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
        - generic [ref=e48]: 已选 1
        - button "异常筛选" [ref=e49] [cursor=pointer]
        - button "关闭画师侧栏" [ref=e50] [cursor=pointer]: ×
      - generic [ref=e51]:
        - searchbox "画师检索" [ref=e52]
        - button "搜索" [ref=e53] [cursor=pointer]
        - combobox "排序方式" [ref=e54]:
          - option "用户名" [selected]
          - option "文件夹修改日期"
      - generic [ref=e55]:
        - generic [ref=e56]: 当前图库目录：D:\tmp\r275-wf-e2e-qdybnV\lib-root
        - generic [ref=e57]: 扫描会收录新目录，并同步移除已从磁盘删除的画师目录记录。
        - generic [ref=e58]:
          - button "扫描并导入" [ref=e59] [cursor=pointer]
          - button "关闭目录导入" [ref=e61] [cursor=pointer]:
            - generic [ref=e62]: 关闭
        - status [ref=e63]: 扫描完成，新增 1 个画师目录。
    - generic [ref=e67]:
      - checkbox "勾选 artist-2" [checked] [ref=e69]
      - generic [ref=e70]:
        - button "artist-2" [ref=e71] [cursor=pointer]
        - generic "无可靠成功记录" [ref=e72]: "--"
      - button "＋" [ref=e74] [cursor=pointer]
  - button "通知" [ref=e76] [cursor=pointer]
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
  58  |   const platform = await fakePlatform835({ after: (close) => cleanup.push(close) }, {
  59  |     data: {
  60  |       illust: { 5550: { userId: '9001', userName: '画师甲' } },
  61  |       dPosts: { 8880: { tag_string_artist: '画师甲' } },
  62  |     },
  63  |   });
  64  |   const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  65  |   try {
  66  |     pointAdaptersAt(env.db, platform.origin);
  67  |     fs.mkdirSync(env.libRoot, { recursive: true });
  68  |     const scans = [];
  69  |     const remote = [];
  70  |     page.on('request', (request) => {
  71  |       if (request.url().endsWith('/api/library/rescan')) scans.push(request.method());
  72  |       if (request.url().endsWith('/api/identify')) remote.push(request.postDataJSON());
  73  |     });
  74  |     await page.goto(env.baseUrl);
  75  |     await page.getByTestId('panel-toggle').click();
  76  |     await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'empty-library');
  77  |     const openImport = page.getByRole('button', { name: '导入本地目录', exact: true });
  78  |     const lookup = page.getByRole('button', { name: '本地反查', exact: true });
  79  |     const search = page.getByTestId('panel-search');
  80  |     await expect(openImport).toBeVisible();
  81  |     await expect(lookup).toHaveCount(0);
  82  |     for (const [index, name] of ['artist-2', '本地画师乙'].entries()) {
  83  |       const folder = path.join(env.libRoot, name);
  84  |       fs.mkdirSync(folder);
  85  |       if (index === 0) {
  86  |         for (const fileName of [
  87  |           '555 p0 artist-2.jpg', '555 p0 artist-2-1.jpg', 'D_888 artist-2.jpg',
  88  |           'D_1234 artist-2.jpg', 'yande.re 1234.jpg',
  89  |         ]) {
  90  |           fs.writeFileSync(path.join(folder, fileName), 'fixture');
  91  |         }
  92  |       }
  93  |       await openImport.click();
  94  |       await expect(page.getByTestId('local-library-root')).toHaveText(env.libRoot);
  95  |       expect(scans).toHaveLength(index);
  96  |       await shot(testInfo, page, `导入-${name}`);
  97  |       const scanned = page.waitForResponse((response) =>
  98  |         response.url().endsWith('/api/library/rescan') && response.request().method() === 'POST');
  99  |       await page.getByRole('button', { name: '扫描并导入' }).click();
> 100 |       expect(await (await scanned).json()).toMatchObject({ scan: { added: [name], unattributed: [] } });
      |                                            ^ Error: expect(received).toMatchObject(expected)
  101 |       await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  102 |       await page.getByRole('button', { name: '关闭目录导入' }).click();
  103 |     }
  104 |     expect(scans).toEqual(['POST', 'POST']);
  105 |     const otherArtist = env.identityRepo.listArtists().find(({ id }) =>
  106 |       env.identityRepo.currentName(id) === '本地画师乙');
  107 |     env.identityRepo.addAccount({ artistId: otherArtist.id, platform: 'P', accountUid: '555' });
  108 |     await page.reload();
  109 |     if (!(await search.isVisible())) await page.getByTestId('panel-toggle').click();
  110 |     const owner = page.getByRole('button', { name: 'artist-2', exact: true });
  111 |     const other = page.getByRole('button', { name: '本地画师乙', exact: true });
  112 |     const submit = page.getByTestId('panel-search-submit');
  113 |     for (const term of ['pid555', 'yid1234', 'did888']) {
  114 |       await search.fill(term);
  115 |       await expect(other).toHaveCount(0);
  116 |       await expect(owner).toBeVisible();
  117 |       await search.press('Enter');
  118 |       await expect(owner).toBeVisible();
  119 |       await expect(submit).toBeEnabled();
  120 |       expect(remote).toHaveLength(0);
  121 |     }
  122 |     await shot(testInfo, page, '本地作品号命中画师');
  123 |     await search.fill('uid555');
  124 |     await expect(owner).toHaveCount(0);
  125 |     await expect(other).toBeVisible();
  126 |     expect(remote).toHaveLength(0);
  127 |     const crossSite = page.waitForResponse((response) =>
  128 |       new URL(response.url()).searchParams.get('q') === 'pid1234');
  129 |     await search.fill('pid1234');
  130 |     expect(await (await crossSite).json()).toMatchObject({ artists: [] });
  131 |     await search.fill('pid5550');
  132 |     const identified = page.waitForResponse((response) =>
  133 |       response.url().endsWith('/api/identify') && response.request().method() === 'POST');
  134 |     await search.press('Enter');
  135 |     expect(await (await identified).json()).toMatchObject({ outcome: 'ok', candidates: [{ accountUid: '9001' }] });
  136 |     expect(remote).toEqual([{ text: 'pid5550' }]);
  137 |     await expect(page.getByTestId('search-candidates')).toBeVisible();
  138 |     await shot(testInfo, page, '本地未命中后提交-Pixiv');
  139 |     await search.fill('did8880');
  140 |     const danbooru = page.waitForResponse((response) => response.url().endsWith('/api/identify'));
  141 |     await submit.click();
  142 |     expect(await (await danbooru).json()).toMatchObject({ outcome: 'ok', candidates: [{ accountUid: '601' }] });
  143 |     expect(remote).toEqual([{ text: 'pid5550' }, { text: 'did8880' }]);
  144 |     await expect(page.getByTestId('search-candidates')).toBeVisible();
  145 |     await shot(testInfo, page, '本地未命中后提交-Danbooru');
  146 |   } finally {
  147 |     await env.close();
  148 |     for (const close of cleanup.reverse()) await close();
  149 |   }
  150 | });
  151 | 
```