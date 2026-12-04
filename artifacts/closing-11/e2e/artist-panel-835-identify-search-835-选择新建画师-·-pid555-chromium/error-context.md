# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: artist-panel\835-identify-search.spec.js >> 835 选择新建画师 · pid555
- Location: tests\e2e\artist-panel\835-identify-search.spec.js:7:5

# Error details

```
Error: expect(locator).toBeChecked() failed

Locator: getByTestId('artist-select-a2')
Expected: checked
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeChecked" getByTestId('artist-select-a2') with timeout 5000ms
  - waiting for getByTestId('artist-select-a2')

```

```yaml
- banner:
  - button "画师": ≡
  - text: 40 Posts - Page
  - textbox "页码": "1"
  - searchbox "当前勾选画师"
  - button "下载"
  - button "仪表盘"
  - button "暗色"
  - button "全屏"
  - button "设置"
  - button "退出"
- main:
  - text: 当前勾选画师暂无已发布作品
  - button "仅排除已下载"
  - alert: 连接异常，自动重连中
- complementary:
  - text: 画师 已选 1
  - button "异常筛选"
  - button "关闭画师侧栏": ×
  - searchbox "画师检索": pid555
  - button "搜索"
  - combobox "排序方式":
    - option "用户名" [selected]
    - option "文件夹修改日期"
  - button "导入本地目录"
  - text: 识别结果（1）
  - button "关闭"
  - list:
    - listitem:
      - text: 画师甲 P 9001 主页未核实
      - button "查看依据"
      - text: "已关联至画师 #2"
  - checkbox "勾选 null" [checked]
  - button
  - text: "--"
  - button "＋"
- button "通知"
```

# Test source

```ts
  1   | import { test, expect, shot } from '../fixtures/proof.js';
  2   | import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
  3   | import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';
  4   | 
  5   | for (const term of ['pid555', 'yid777']) {
  6   |   for (const hasTarget of [false, true]) {
  7   |     test(`835 ${hasTarget ? '选择新建画师' : '从空库添加'} · ${term}`, async ({ page }, testInfo) => {
  8   |       const cleanup = [];
  9   |       const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
  10  |         data: {
  11  |           yTags: { 777: { first: 'artist', second: 'artist' } },
  12  |           yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
  13  |         },
  14  |       });
  15  |       try {
  16  |         const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  17  |         cleanup.push(() => env.close());
  18  |         pointAdaptersAt(env.db, platform.origin);
  19  |         const existing = hasTarget ? env.seed.artist() : null;
  20  |         await page.goto(env.baseUrl);
  21  |         await page.getByTestId('panel-toggle').click();
  22  |         const search = page.getByTestId('panel-search');
  23  |         if (!hasTarget) {
  24  |           await page.getByTestId('empty-add').click();
  25  |           await expect(search).toBeFocused();
  26  |         }
  27  |         const identifyCalls = [];
  28  |         page.on('request', (request) => {
  29  |           if (new URL(request.url()).pathname === '/api/identify') identifyCalls.push(request.postDataJSON());
  30  |         });
  31  |         const local = page.waitForResponse((response) =>
  32  |           new URL(response.url()).searchParams.get('q') === term && response.ok());
  33  |         await search.fill(term);
  34  |         await local;
  35  |         expect(identifyCalls).toHaveLength(0);
  36  |         if (term === 'yid777') await page.getByTestId('panel-search-submit').click();
  37  |         else await search.press('Enter');
  38  |         if (hasTarget) {
  39  |           const target = page.getByTestId('candidate-target');
  40  |           await target.selectOption({ label: '新建画师' });
  41  |           expect(env.identityRepo.listArtists()).toHaveLength(1);
  42  |           await shot(testInfo, page, 'new-target-selected');
  43  |           await page.getByTestId('candidate-associate').click();
  44  |         }
  45  |         if (term === 'pid555') {
  46  |           await expect(page.getByTestId('candidate-associated')).toBeVisible();
  47  |         } else {
  48  |           const buttons = page.getByTestId('candidate-confirm');
  49  |           await expect(buttons).toHaveCount(2);
  50  |           expect(env.identityRepo.listAllAccounts()).toEqual([]);
  51  |           await shot(testInfo, page, 'new-artist-pending');
  52  |           await buttons.first().click();
  53  |           await expect(page.getByTestId('search-candidates')).toHaveCount(0);
  54  |         }
  55  |         const [account] = env.identityRepo.listAllAccounts();
  56  |         expect(account.artist_id).not.toBe(existing);
  57  |         expect(account).toMatchObject(term === 'pid555'
  58  |           ? { account_uid: '9001', binding_origin: 'auto' }
  59  |           : { account_uid: '501', binding_origin: 'manual' });
  60  |         expect(env.identityRepo.getArtist(account.artist_id).status).toBe('confirmed');
  61  |         expect(env.identityRepo.listArtists()).toHaveLength(hasTarget ? 2 : 1);
  62  |         expect(env.identityRepo.listSelection()).toEqual(hasTarget ? [existing, account.artist_id] : [account.artist_id]);
> 63  |         await expect(page.getByTestId(`artist-select-a${account.artist_id}`)).toBeChecked();
      |                                                                               ^ Error: expect(locator).toBeChecked() failed
  64  |         await shot(testInfo, page, 'artist-collected');
  65  |       } finally {
  66  |         for (const close of cleanup.reverse()) await close();
  67  |       }
  68  |     });
  69  |   }
  70  | }
  71  | 
  72  | test('640/835 搜索待识别画师经来源管理首次绑定后默认勾选', async ({ page }, testInfo) => {
  73  |   const cleanup = [];
  74  |   const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
  75  |     data: {
  76  |       yTags: { 777: { first: 'artist', second: 'artist' } },
  77  |       yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
  78  |     },
  79  |   });
  80  |   try {
  81  |     const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  82  |     cleanup.push(() => env.close());
  83  |     pointAdaptersAt(env.db, platform.origin);
  84  |     await page.goto(env.baseUrl);
  85  |     await page.getByTestId('panel-toggle').click();
  86  |     const search = page.getByTestId('panel-search');
  87  |     await search.fill('yid777');
  88  |     await search.press('Enter');
  89  |     await expect(page.getByTestId('candidate-confirm')).toHaveCount(2);
  90  |     const [artist] = env.identityRepo.listArtists();
  91  |     expect(artist.status).toBe('pending_identity');
  92  |     expect(env.identityRepo.listSelection()).toEqual([]);
  93  |     await shot(testInfo, page, 'pending-identification');
  94  | 
  95  |     await page.reload();
  96  |     const manage = page.getByTestId(`manage-a${artist.id}`);
  97  |     if (!(await manage.isVisible())) await page.getByTestId('panel-toggle').click();
  98  |     await manage.click();
  99  |     await page.getByTestId('source-manager-new-platform').selectOption('Y');
  100 |     await page.getByTestId('source-manager-new-uid').fill('501');
  101 |     const written = page.waitForResponse((response) =>
  102 |       new URL(response.url()).pathname === '/api/accounts' && response.request().method() === 'POST');
  103 |     await page.getByTestId('source-manager-add').click();
  104 |     expect((await written).status()).toBe(200);
  105 |     await expect(page.getByTestId('source-manager-account')).toHaveCount(1);
  106 |     await shot(testInfo, page, 'source-bound');
  107 |     await page.getByTestId('source-manager-close').click();
  108 |     expect(env.identityRepo.getArtist(artist.id).status).toBe('confirmed');
  109 |     expect(env.identityRepo.listSelection()).toEqual([artist.id]);
  110 |     await expect(page.getByTestId(`artist-select-a${artist.id}`)).toBeChecked();
  111 |     await shot(testInfo, page, 'artist-selected');
  112 |   } finally {
  113 |     for (const close of cleanup.reverse()) await close();
  114 |   }
  115 | });
  116 | 
  117 | test('835 搜索框识别后关联唯一结果并提交多候选人工确认', async ({ page }, testInfo) => {
  118 |   const cleanup = [];
  119 |   const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
  120 |     data: {
  121 |       yTags: { 777: { first: 'artist', second: 'artist' } },
  122 |       yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
  123 |     },
  124 |   });
  125 |   try {
  126 |     const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  127 |     cleanup.push(() => env.close());
  128 |     pointAdaptersAt(env.db, platform.origin);
  129 |     const artistId = env.seed.artist();
  130 |     env.identityRepo.setCurrentName(artistId, 'Target artist', 'manual');
  131 |     await page.goto(env.baseUrl);
  132 |     await page.getByTestId('panel-toggle').click();
  133 |     const search = page.getByTestId('panel-search');
  134 |     const target = page.getByTestId('candidate-target');
  135 |     const associate = page.getByTestId('candidate-associate');
  136 |     for (const term of ['pid555', 'yid777']) {
  137 |       await search.fill(term);
  138 |       await search.press('Enter');
  139 |       await expect(target).toBeVisible();
  140 |       await expect(associate).toBeDisabled();
  141 |       await target.selectOption(String(artistId));
  142 |       await associate.click();
  143 |       if (term === 'pid555') {
  144 |         await expect(page.getByTestId('candidate-associated')).toBeVisible();
  145 |         expect(env.identityRepo.listAllAccounts()).toMatchObject([
  146 |           { artist_id: artistId, account_uid: '9001', binding_origin: 'auto' },
  147 |         ]);
  148 |       }
  149 |     }
  150 |     const buttons = page.getByTestId('candidate-confirm');
  151 |     await expect(buttons).toHaveCount(2);
  152 |     await shot(testInfo, page, 'pending-confirmation');
  153 |     const confirmed = page.waitForResponse((response) =>
  154 |       /\/api\/binding-candidates\/\d+\/confirm$/.test(response.url()) && response.ok());
  155 |     await buttons.first().click();
  156 |     const { candidate, account } = await (await confirmed).json();
  157 |     expect(candidate).toMatchObject({ status: 'confirmed', artist_id: artistId });
  158 |     expect(account).toMatchObject({ artist_id: artistId, account_uid: '501', binding_origin: 'manual' });
  159 |     await expect(page.getByTestId('search-candidates')).toHaveCount(0);
  160 |     expect(env.identityRepo.listAllAccounts()).toHaveLength(2);
  161 |   } finally {
  162 |     for (const close of cleanup.reverse()) await close();
  163 |   }
```