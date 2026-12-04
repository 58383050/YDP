# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: artist-panel\sup-13-restart-search-empty.spec.js >> SUP-13 同源同库重启保留五类持久数据并清空搜索
- Location: tests\e2e\artist-panel\sup-13-restart-search-empty.spec.js:77:1

# Error details

```
Error: expect(received).toHaveLength(expected)

Expected length: 1
Received length: 2
Received array:  [{"artist_id": 1}, {"artist_id": 3}]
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
      - searchbox "当前勾选画师" [ref=e15]
      - generic [ref=e17]:
        - button "下载" [ref=e18] [cursor=pointer]
        - button "仪表盘" [ref=e21] [cursor=pointer]
        - button "亮色" [pressed] [ref=e24] [cursor=pointer]
        - button "全屏" [ref=e27] [cursor=pointer]
        - button "设置" [ref=e30] [cursor=pointer]
        - button "退出" [ref=e33] [cursor=pointer]
  - main [ref=e36]:
    - generic [ref=e39]:
      - generic [ref=e40]: 当前勾选画师暂无已发布作品
      - button "仅看未下载" [ref=e42] [cursor=pointer]
  - complementary [ref=e43]:
    - generic [ref=e44]:
      - generic [ref=e45]:
        - generic [ref=e46]: 画师
        - generic [ref=e47]: 已选总数 2 · 当前筛选内已选 0
        - button "异常筛选" [active] [pressed] [ref=e48] [cursor=pointer]
        - button "关闭画师侧栏" [ref=e49] [cursor=pointer]: ×
      - generic [ref=e50]:
        - searchbox "画师检索" [ref=e51]
        - button "搜索" [ref=e52] [cursor=pointer]
        - combobox "排序方式" [ref=e53]:
          - option "用户名" [selected]
          - option "文件夹修改日期"
      - button "导入本地目录" [ref=e55] [cursor=pointer]
    - generic [ref=e57]:
      - generic [ref=e58]: 待人工确认 1 位画师
      - button "退出筛选" [ref=e59] [cursor=pointer]
    - generic [ref=e63]:
      - checkbox "勾选 Another artist" [ref=e65]
      - generic [ref=e66]:
        - button "Another artist" [ref=e67] [cursor=pointer]
        - generic "无可靠成功记录" [ref=e68]: "--"
        - generic [ref=e69]: 账号待确认
      - generic [ref=e71]:
        - generic "主页地址待平台核实" [ref=e74]: P
        - button "＋" [ref=e76] [cursor=pointer]
  - button "通知" [ref=e78] [cursor=pointer]:
    - text: 通知
    - generic [ref=e79]: "2"
```

# Test source

```ts
  18  |     return read(db);
  19  |   } finally {
  20  |     db.close();
  21  |   }
  22  | }
  23  | 
  24  | const libraryRoot = (root) => path.join(root, 'library');
  25  | const snapshot = (root) => withDb(root, (db) => persistentSnapshot(db, libraryRoot(root)));
  26  | 
  27  | async function stop(child) {
  28  |   if (child.exitCode !== null || child.signalCode !== null) return;
  29  |   const exited = new Promise((resolve) => child.once('exit', resolve));
  30  |   child.kill();
  31  |   await exited;
  32  | }
  33  | 
  34  | function start(root, port) {
  35  |   const child = spawn(process.execPath, ['src/server/main.js'], {
  36  |     cwd: root,
  37  |     env: {
  38  |       ...process.env,
  39  |       R275_DATA_DIR: path.join(root, 'data'),
  40  |       R275_LIBRARY_ROOT: libraryRoot(root),
  41  |       R275_PLATFORM_BASE_URL: 'http://127.0.0.1:9',
  42  |       R275_PORT: String(port),
  43  |     },
  44  |     stdio: ['ignore', 'pipe', 'pipe'],
  45  |     windowsHide: true,
  46  |   });
  47  |   let output = '';
  48  |   child.stdout.on('data', (chunk) => { output += chunk; });
  49  |   child.stderr.on('data', (chunk) => { output += chunk; });
  50  |   return { child, output: () => output };
  51  | }
  52  | 
  53  | function seed(root) {
  54  |   return withDb(root, (db) => {
  55  |     migrate(db);
  56  |     const repo = createIdentityRepository(db);
  57  |     const normal = repo.createArtist({ status: 'confirmed' });
  58  |     const exceptional = repo.createArtist({ status: 'confirmed' });
  59  |     repo.setCurrentName(normal, 'Previous keyword', 'manual');
  60  |     repo.setCurrentName(exceptional, 'Another artist', 'manual');
  61  |     const { account } = writeBinding(repo, {
  62  |       artistId: exceptional, platform: 'P', accountUid: '12345', origin: 'manual',
  63  |     });
  64  |     repo.updateAccount(account.id, { status: 'pending_archive' });
  65  |     // 历史轮与下载均已完成。异常筛选所需账号不参加抓取，启动只登记并续用空增量轮。
  66  |     repo.removeFetchScope(exceptional);
  67  |     repo.setSelection(normal, true);
  68  |     const review = createAttributionRepository(db);
  69  |     const item = review.createItem({ kind: 'source_conflict', subjectKey: 'resolved-before-restart' });
  70  |     review.addDecision({ itemId: item.id, verdict: 'confirm' });
  71  |     review.setItemStatus(item.id, 'resolved');
  72  |     seedCrawlDownloadAndPrefs(db, libraryRoot(root), normal);
  73  |     return { normal, exceptional };
  74  |   });
  75  | }
  76  | 
  77  | test('SUP-13 同源同库重启保留五类持久数据并清空搜索', async ({ page }, testInfo) => {
  78  |   const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-sup13-app-'));
  79  |   let run;
  80  |   try {
  81  |     fs.cpSync('src/server', path.join(root, 'src/server'), { recursive: true });
  82  |     fs.cpSync('src/shared', path.join(root, 'src/shared'), { recursive: true });
  83  |     fs.writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
  84  |     fs.symlinkSync(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
  85  |     fs.cpSync(process.env.R275_E2E_WEB_ROOT ?? 'dist/web', path.join(root, 'dist/web'), { recursive: true });
  86  |     const ids = seed(root);
  87  |     const reserve = http.createServer();
  88  |     const port = await listenFree(reserve);
  89  |     await new Promise((resolve) => reserve.close(resolve));
  90  |     const origin = `http://127.0.0.1:${port}`;
  91  |     const search = page.getByTestId('panel-search');
  92  |     const row = (id) => page.getByTestId(`artist-row-a${id}`);
  93  |     async function open() {
  94  |       await expect.poll(() => run.output(), { message: 'server startup' }).toContain(origin);
  95  |       await page.goto(origin);
  96  |       await page.getByTestId('panel-toggle').click();
  97  |       await expect(row(ids.normal)).toBeVisible();
  98  |       await expect(row(ids.exceptional)).toBeVisible();
  99  |     }
  100 | 
  101 |     run = start(root, port);
  102 |     await open();
  103 |     await expect.poll(() => withDb(root, (db) => createCrawlRepository(db).findResumableIncrementalRound()))
  104 |       .toMatchObject({ kind: 'incremental' });
  105 |     await search.fill('Previous keyword');
  106 |     await search.press('Enter');
  107 |     await expect(row(ids.exceptional)).toHaveCount(0);
  108 |     await shot(testInfo, page, 'applied-before-restart');
  109 |     await page.getByTestId('exception-entry').click();
  110 |     await expect(page.getByTestId('exception-bar')).toBeVisible();
  111 |     await page.getByTestId('exception-exit').click();
  112 |     await expect(search).toHaveValue('Previous keyword');
  113 |     await expect(row(ids.exceptional)).toHaveCount(0);
  114 |     await page.getByTestId('exception-entry').click();
  115 |     await expect(page.getByTestId('exception-bar')).toBeVisible();
  116 |     await stop(run.child);
  117 |     const before = snapshot(root);
> 118 |     expect(before.selection).toHaveLength(1);
      |                              ^ Error: expect(received).toHaveLength(expected)
  119 |     expect(before.review.items).toHaveLength(1);
  120 |     expect(before.review.decisions).toHaveLength(1);
  121 |     expect(before.crawl.rounds).toHaveLength(2);
  122 |     expect(before.crawl.tasks).toHaveLength(1);
  123 |     expect(before.download.tasks).toHaveLength(1);
  124 |     expect(before.download.files).toHaveLength(1);
  125 |     expect(before.prefs).toEqual(expect.arrayContaining([
  126 |       { key: 'task_split_ratio', value: '0.8' },
  127 |       { key: 'waterfall_theme', value: 'dark' },
  128 |     ]));
  129 | 
  130 |     const searched = [];
  131 |     page.on('request', (request) => {
  132 |       const url = new URL(request.url());
  133 |       if (url.pathname === '/api/artist-panel' && url.searchParams.has('q')) searched.push(url.searchParams.get('q'));
  134 |     });
  135 |     run = start(root, port);
  136 |     await open();
  137 |     await expect(search).toHaveValue('');
  138 |     await expect(page.getByTestId('exception-bar')).toHaveCount(0);
  139 |     await page.getByTestId('exception-entry').click();
  140 |     await expect(page.getByTestId('exception-bar')).toBeVisible();
  141 |     await page.getByTestId('exception-exit').click();
  142 |     await expect(search).toHaveValue('');
  143 |     await expect(row(ids.normal)).toBeVisible();
  144 |     await expect(row(ids.exceptional)).toBeVisible();
  145 |     expect(searched).toEqual([]);
  146 |     await shot(testInfo, page, 'empty-after-restart');
  147 |     await stop(run.child);
  148 |     expect(snapshot(root)).toEqual(before);
  149 |   } finally {
  150 |     if (run) await stop(run.child);
  151 |     fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  152 |   }
  153 | });
  154 | 
```