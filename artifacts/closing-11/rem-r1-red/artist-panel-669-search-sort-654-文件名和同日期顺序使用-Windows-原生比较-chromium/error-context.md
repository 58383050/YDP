# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: artist-panel\669-search-sort.spec.js >> 654 文件名和同日期顺序使用 Windows 原生比较
- Location: tests\e2e\artist-panel\669-search-sort.spec.js:47:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByTestId('artist-panel').getByTestId(/^artist-name-a\d+$/).filter({ hasText: /^artist[-_ ]?0*(?:2|10)$/ })
Timeout: 5000ms
- Expected  - 3
+ Received  + 3

  Array [
    "artist 2",
    "artist_2",
-   "artist002",
-   "artist02",
-   "artist2",
    "artist-2",
+   "artist2",
+   "artist02",
+   "artist002",
    "artist10",
  ]

Call log:
  - Expect "toHaveText" getByTestId('artist-panel').getByTestId(/^artist-name-a\d+$/).filter({ hasText: /^artist[-_ ]?0*(?:2|10)$/ }) with timeout 5000ms
  - waiting for getByTestId('artist-panel').getByTestId(/^artist-name-a\d+$/).filter({ hasText: /^artist[-_ ]?0*(?:2|10)$/ })
    14 × locator resolved to 7 elements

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
    - generic [ref=e39]:
      - generic [ref=e40]: 当前勾选画师暂无已发布作品
      - button "仅排除已下载" [ref=e42] [cursor=pointer]
  - complementary [ref=e43]:
    - generic [ref=e44]:
      - generic [ref=e45]:
        - generic [ref=e46]: 画师
        - generic [ref=e47]: 已选 0
        - button "异常筛选" [ref=e48] [cursor=pointer]
        - button "关闭画师侧栏" [ref=e49] [cursor=pointer]: ×
      - generic [ref=e50]:
        - searchbox "画师检索" [ref=e51]
        - button "搜索" [ref=e52] [cursor=pointer]
        - combobox "排序方式" [ref=e53]:
          - option "用户名" [selected]
          - option "文件夹修改日期"
      - button "导入本地目录" [ref=e55] [cursor=pointer]
    - generic [ref=e57]:
      - generic [ref=e59]:
        - generic [ref=e60]:
          - checkbox "勾选 4_ink" [ref=e62]
          - generic [ref=e63]:
            - button "4_ink" [ref=e64] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e65]: "--"
          - button "＋" [ref=e67] [cursor=pointer]
        - generic [ref=e68]:
          - checkbox "勾选 46_coffee" [ref=e70]
          - generic [ref=e71]:
            - button "46_coffee" [ref=e72] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e73]: "--"
          - button "＋" [ref=e75] [cursor=pointer]
        - generic [ref=e76]:
          - checkbox "勾选 Artist 2" [ref=e78]
          - generic [ref=e79]:
            - button "Artist 2" [ref=e80] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e81]: "--"
          - button "＋" [ref=e83] [cursor=pointer]
        - generic [ref=e84]:
          - checkbox "勾选 artist 2" [ref=e86]
          - generic [ref=e87]:
            - button "artist 2" [ref=e88] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e89]: "--"
          - button "＋" [ref=e91] [cursor=pointer]
        - generic [ref=e92]:
          - checkbox "勾选 Artist 10" [ref=e94]
          - generic [ref=e95]:
            - button "Artist 10" [ref=e96] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e97]: "--"
          - button "＋" [ref=e99] [cursor=pointer]
        - generic [ref=e100]:
          - checkbox "勾选 artist_2" [ref=e102]
          - generic [ref=e103]:
            - button "artist_2" [ref=e104] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e105]: "--"
          - button "＋" [ref=e107] [cursor=pointer]
        - generic [ref=e108]:
          - checkbox "勾选 artist-2" [ref=e110]
          - generic [ref=e111]:
            - button "artist-2" [ref=e112] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e113]: "--"
          - button "＋" [ref=e115] [cursor=pointer]
        - generic [ref=e116]:
          - checkbox "勾选 artist2" [ref=e118]
          - generic [ref=e119]:
            - button "artist2" [ref=e120] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e121]: "--"
          - button "＋" [ref=e123] [cursor=pointer]
        - generic [ref=e124]:
          - checkbox "勾选 artist02" [ref=e126]
          - generic [ref=e127]:
            - button "artist02" [ref=e128] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e129]: "--"
          - button "＋" [ref=e131] [cursor=pointer]
        - generic [ref=e132]:
          - checkbox "勾选 artist002" [ref=e134]
          - generic [ref=e135]:
            - button "artist002" [ref=e136] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e137]: "--"
          - button "＋" [ref=e139] [cursor=pointer]
        - generic [ref=e140]:
          - checkbox "勾选 artist10" [ref=e142]
          - generic [ref=e143]:
            - button "artist10" [ref=e144] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e145]: "--"
          - button "＋" [ref=e147] [cursor=pointer]
        - generic [ref=e148]:
          - checkbox "勾选 Local 1" [ref=e150]
          - generic [ref=e151]:
            - button "Local 1" [ref=e152] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e153]: "--"
          - button "＋" [ref=e155] [cursor=pointer]
        - generic [ref=e156]:
          - checkbox "勾选 あお" [ref=e158]
          - generic [ref=e159]:
            - button "あお" [ref=e160] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e161]: "--"
          - button "＋" [ref=e163] [cursor=pointer]
        - generic [ref=e164]:
          - checkbox "勾选 カナ" [ref=e166]
          - generic [ref=e167]:
            - button "カナ" [ref=e168] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e169]: "--"
          - button "＋" [ref=e171] [cursor=pointer]
        - generic [ref=e172]:
          - checkbox "勾选 冰芒" [ref=e174]
          - generic [ref=e175]:
            - button "冰芒" [ref=e176] [cursor=pointer]
            - generic "无可靠成功记录" [ref=e177]: "--"
          - button "＋" [ref=e179] [cursor=pointer]
      - generic [ref=e180] [cursor=pointer]
  - button "通知" [ref=e183] [cursor=pointer]
```

# Test source

```ts
  1   | import fs from 'node:fs';
  2   | import os from 'node:os';
  3   | import path from 'node:path';
  4   | import { execFileSync } from 'node:child_process';
  5   | import { openDatabase, migrate } from '../../../src/server/db.js';
  6   | import { createIdentityRepository } from '../../../src/server/identity/repository.js';
  7   | import { createLibraryRepository } from '../../../src/server/library/repository.js';
  8   | import { test, expect, shot } from '../fixtures/proof.js';
  9   | import { startMainServer } from '../fixtures/main-server.js';
  10  | 
  11  | function seedArtists(root, libraryRoot, extraNames = []) {
  12  |   const db = openDatabase(path.join(root, 'r275.db'));
  13  |   try {
  14  |     migrate(db);
  15  |     const identity = createIdentityRepository(db);
  16  |     const library = createLibraryRepository(db);
  17  |     library.ensureConfig(libraryRoot, path.join(root, 'backup'));
  18  |     const rows = [
  19  |       { name: 'Artist 10', date: new Date('2026-11-10T00:00:00Z') },
  20  |       { name: 'Artist 2', date: new Date('2026-11-02T00:00:00Z') },
  21  |       { name: 'Local 1' },
  22  |       { name: '冰芒' },
  23  |       { name: 'カナ' },
  24  |       { name: 'あお' },
  25  |       { name: '46_coffee' },
  26  |       { name: '4_ink' },
  27  |       ...extraNames.map((name) => ({ name })),
  28  |     ];
  29  |     for (const [index, row] of rows.entries()) {
  30  |       const artistId = identity.createArtist({ status: 'confirmed' });
  31  |       identity.setCurrentName(artistId, row.name, 'manual');
  32  |       if (row.date) {
  33  |         // 实际目录名与显示名不同，以图库的登记路径为准。
  34  |         const relPath = `folder-${index}`;
  35  |         const dir = path.join(libraryRoot, relPath);
  36  |         fs.mkdirSync(dir, { recursive: true });
  37  |         fs.utimesSync(dir, row.date, row.date);
  38  |         library.upsertFolder({ artistId, relPath });
  39  |       }
  40  |     }
  41  |     return Object.fromEntries(rows.map(({ name, date }) => [name, date?.getTime() ?? null]));
  42  |   } finally {
  43  |     db.close();
  44  |   }
  45  | }
  46  | 
  47  | test('654 文件名和同日期顺序使用 Windows 原生比较', async ({ page }, testInfo) => {
  48  |   test.skip(process.platform !== 'win32', 'Windows Shell 对照');
  49  |   const nativeNames = ['artist-2', 'artist2', 'artist_2', 'artist 2', 'artist10', 'artist02', 'artist002'];
  50  |   const expected = JSON.parse(execFileSync('python', ['-c', [
  51  |     'import ctypes, functools, json, sys',
  52  |     'compare = ctypes.WinDLL("shlwapi").StrCmpLogicalW',
  53  |     'compare.argtypes = [ctypes.c_wchar_p] * 2',
  54  |     'print(json.dumps(sorted(json.loads(sys.stdin.read()), key=functools.cmp_to_key(compare))))',
  55  |   ].join('\n')], { input: JSON.stringify(nativeNames), encoding: 'utf8' }));
  56  |   const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-shell-sort-'));
  57  |   let server;
  58  |   try {
  59  |     seedArtists(root, path.join(root, 'library'), nativeNames);
  60  |     server = await startMainServer(root);
  61  |     await page.goto(server.baseUrl);
  62  |     await page.getByTestId('panel-toggle').click();
  63  |     const panel = page.getByTestId('artist-panel');
  64  |     const rows = panel.getByTestId(/^artist-name-a\d+$/).filter({ hasText: /^artist[-_ ]?0*(?:2|10)$/ });
> 65  |     await expect(rows).toHaveText(expected);
      |                        ^ Error: expect(locator).toHaveText(expected) failed
  66  |     await shot(testInfo, page, 'windows-name-order');
  67  |     await panel.getByTestId('panel-sort').selectOption('date');
  68  |     await expect(rows).toHaveText(expected);
  69  |   } finally {
  70  |     await server?.close();
  71  |     fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  72  |   }
  73  | });
  74  | 
  75  | test('669 R-20 同一输入框实时筛本地画师，右侧切换用户名与真实文件夹日期排序', async ({ page }, testInfo) => {
  76  |   const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-panel-sort-'));
  77  |   const libraryRoot = path.join(root, 'library');
  78  |   let server;
  79  |   try {
  80  |     const expectedDates = seedArtists(root, libraryRoot);
  81  |     server = await startMainServer(root);
  82  |     await page.goto(server.baseUrl);
  83  |     const panelResponse = page.waitForResponse(`${server.baseUrl}/api/artist-panel`);
  84  |     await page.getByTestId('panel-toggle').click();
  85  |     const { artists } = await (await panelResponse).json();
  86  |     expect(Object.fromEntries(artists.map(({ name, folderModifiedAt }) => [name, folderModifiedAt]))).toEqual(expectedDates);
  87  |     const panel = page.getByTestId('artist-panel');
  88  |     const search = panel.getByRole('searchbox');
  89  |     const sort = panel.getByRole('combobox', { name: '排序方式' });
  90  |     const names = panel.getByTestId(/^artist-name-a\d+$/);
  91  |     await expect(search).toHaveCount(1);
  92  |     expect((await search.boundingBox()).x).toBeLessThan((await sort.boundingBox()).x);
  93  |     await expect(sort.locator('option')).toHaveText(['用户名', '文件夹修改日期']);
  94  |     await expect(names).toHaveText(['4_ink', '46_coffee', 'Artist 2', 'Artist 10', 'Local 1', 'あお', 'カナ', '冰芒']);
  95  |     await shot(testInfo, page, 'username');
  96  | 
  97  |     await sort.selectOption('date');
  98  |     const byDate = ['Artist 10', 'Artist 2', '4_ink', '46_coffee', 'Local 1', 'あお', 'カナ', '冰芒'];
  99  |     await expect(names).toHaveText(byDate);
  100 |     await shot(testInfo, page, 'folder-date');
  101 | 
  102 |     await search.fill('aRtIsT');
  103 |     await expect(names).toHaveText(['Artist 10', 'Artist 2']);
  104 |     await shot(testInfo, page, 'live-filter');
  105 | 
  106 |     await search.clear();
  107 |     await expect(names).toHaveText(byDate);
  108 |     await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(0);
  109 |   } finally {
  110 |     await server?.close();
  111 |     fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  112 |   }
  113 | });
  114 | 
```