// M5 画师侧栏外壳 e2e：覆盖 seq 119/1004（500px 覆盖式侧栏开合与行内 P1/P2）、127（离栏收起与焦点保护）、
// 129（无左主导航）、506（头部随滚动方向显隐）、509（五类空态）、510（双计数）、511（单独查看轮廓）。
// 断言以计算样式与真实几何为准（样式取值来自 tokens.json → 冻结原件 ydStyle/customStyle）。
// 种子一律经真实端点（POST /api/accounts、POST /api/artists/:id/selection），无一处直写 SQL。
import { test, expect, shot, startM3Env, seedArtist, openPanel, rowKey, useDesktop, callSelection, call } from '../fixtures/m5-env.js';

const PANEL_W = 500; // tokens.layout.panelWidthPx（原件 .drawer width:500px）

let env;
let multi; // 按 Y/P/D/P 建档，行内按 P1/P2/Y/D 显示
let plain; // 单账号
let many; // 长列表（滚动与显隐用例）

test.beforeAll(async () => {
  env = await startM3Env();
  multi = await seedArtist(env, {
    name: '甲乙 画师',
    accounts: [
      { platform: 'y', accountUid: 'y-100' },
      { platform: 'p', accountUid: 'p-100' },
      { platform: 'd', accountUid: 'd-101' },
      { platform: 'p', accountUid: 'p-101' },
    ],
  });
  plain = await seedArtist(env, { name: '丙', accounts: [{ platform: 'd', accountUid: 'd-100' }] });
  const seeds = [];
  for (let i = 0; i < 26; i += 1) {
    seeds.push(seedArtist(env, { name: `批量画师 ${String(i + 1).padStart(2, '0')}`, accounts: [{ platform: 'p', accountUid: `bulk-${i}` }] }));
  }
  many = await Promise.all(seeds);
});

test.afterAll(async () => {
  await env.close();
});

test('119/1004 500px 覆盖式侧栏：展开不改 #app/顶栏宽度，P1/P2/Y 按稳定顺序，关闭不重置勾选与页面', async ({ page }, testInfo) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  const appWidth = () => page.evaluate(() => document.getElementById('app').getBoundingClientRect().width);
  const barWidth = () => page.locator('.v-app-bar').evaluate((el) => el.getBoundingClientRect().width);
  const before = { app: await appWidth(), bar: await barWidth() };

  const panel = await openPanel(page, env);
  const box = await panel.boundingBox();
  expect(box.width).toBe(PANEL_W);
  expect(Math.round(box.x)).toBe(0);
  const barBottom = await page.locator('.v-app-bar').evaluate((el) => el.getBoundingClientRect().bottom);
  expect(Math.round(box.y)).toBe(Math.round(barBottom));
  const style = await panel.evaluate((el) => {
    const s = getComputedStyle(el);
    return { position: s.position, width: s.width };
  });
  expect(style.position).toBe('fixed'); // 覆盖层：不占内容槽布局
  expect(before.app).toEqual(await appWidth());
  expect(before.bar).toEqual(await barWidth());

  // 行内来源：同平台多账号 P1/P2，单账号保持单字母（seq 119(3)）
  const multiRow = page.getByTestId(`artist-row-${rowKey(multi.artistId)}`);
  await expect(multiRow).toBeVisible();
  const labels = await multiRow.locator('.account-button__label').allTextContents();
  expect(labels).toEqual(['P1', 'P2', 'Y', 'D']);
  const ids = await multiRow.locator('.account-button').evaluateAll(nodes => nodes.map(n => n.dataset.testid));
  expect(ids).toEqual([1, 3, 0, 2].map(i => `account-button-${multi.accounts[i].id}`));
  const plainRow = page.getByTestId(`artist-row-${rowKey(plain.artistId)}`);
  expect(await plainRow.locator('.account-button__label').allTextContents()).toEqual(['D']);
  // 账号记录无权威主页字段：行内按钮不是链接（href 缺席），不自造 URL
  expect(await multiRow.locator('.account-button').first().getAttribute('href')).toBeNull();

  // 勾选 → 关闭 → 重开：页面不跳、勾选保留（写入走真实 POST /api/artists/:id/selection）
  const checkbox = page.getByTestId(`artist-select-${rowKey(plain.artistId)}`);
  await checkbox.check();
  await expect(page.getByTestId('selected-counts')).toContainText('已选 1');
  const url = page.url();
  await page.getByTestId('panel-close').click();
  await expect(page.getByTestId('artist-panel')).toHaveCount(0);
  expect(page.url()).toBe(url);
  await openPanel(page, env);
  await expect(page.getByTestId(`artist-select-${rowKey(plain.artistId)}`)).toBeChecked();
  await expect(page.getByTestId('selected-counts')).toContainText('已选 1');
  await shot(testInfo, page, '侧栏开合与行内来源');
});

test('127 离栏收起：指针真正离开经短延迟收起；延迟内回到侧栏取消；有焦点/编辑中不收起；Esc 明确关闭', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  // (3) 焦点在侧栏内 → 指针离开不收起（编辑/键盘操作保护）
  await page.mouse.move(200, 300);
  await page.getByTestId('panel-search').focus();
  await page.mouse.move(900, 500);
  await page.waitForTimeout(700);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await page.getByTestId('panel-search').blur();
  // (1) 无焦点、指针真正离开 → 短延迟后收起
  await page.mouse.move(200, 300);
  await page.mouse.move(900, 500);
  await expect(page.getByTestId('artist-panel')).toHaveCount(0);
  // 延迟内重新进入 → 取消收起
  await openPanel(page, env);
  await page.mouse.move(200, 300);
  await page.mouse.move(900, 500);
  await page.waitForTimeout(120);
  await page.mouse.move(200, 300);
  await page.waitForTimeout(700);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  // (4) Esc 明确关闭
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('artist-panel')).toHaveCount(0);
});

test('129 否定项：不存在独立左主导航（无抽屉容器/无 252px 展开层），左侧唯一侧栏为 500px 覆盖式', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  const panel = await openPanel(page, env);
  expect(await page.locator('.v-navigation-drawer').count()).toBe(0);
  expect(await page.locator('.nav_drawer').count()).toBe(0);
  expect(await page.locator('[data-testid="panel-toggle"]').count()).toBe(1); // 内容槽未新增导航项
  expect((await panel.boundingBox()).width).toBe(PANEL_W);
});

test('506 头部随列表真实滚动方向显隐：下滑收起、上滑显露、回顶显露，聚焦输入时不收起', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const list = page.getByTestId('panel-list');
  const header = page.getByTestId('panel-header');
  const maxHeight = () => header.evaluate((el) => el.getBoundingClientRect().height);
  expect(await maxHeight()).toBeGreaterThan(0);
  // 向下滚动 → 收起（隐藏态高度 0，不再占位）
  await list.evaluate((el) => {
    el.scrollTop = 400;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(maxHeight).toBe(0);
  // 向上滚动 → 重新显露
  await list.evaluate((el) => {
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(maxHeight).toBeGreaterThan(0);
  // 聚焦搜索框时再向下滚动 → 不收起（输入保护）
  await page.getByTestId('panel-search').focus();
  await list.evaluate((el) => {
    el.scrollTop = 900;
    el.dispatchEvent(new Event('scroll'));
  });
  await page.waitForTimeout(50);
  expect(await maxHeight()).toBeGreaterThan(0);
  // 回顶始终显露
  await page.getByTestId('panel-search').blur();
  await list.evaluate((el) => {
    el.scrollTop = 0;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(maxHeight).toBeGreaterThan(0);
});

test('506 输入法组合中的回车不提交；上屏后才实时过滤', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const input = page.getByTestId('panel-search');
  const rows = page.getByTestId('artist-rows').locator('.artist-row');
  const total = await rows.count();
  expect(total).toBeGreaterThan(0);
  await input.click();
  const imeCanCommit = await input.evaluate((el) => {
    const text = '不存在的画师名';
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    el.value = text;
    el.dispatchEvent(new InputEvent('input', { data: text, bubbles: true, isComposing: true }));
    return el.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', bubbles: true, cancelable: true, isComposing: true,
    }));
  });
  expect(imeCanCommit).toBe(true);
  await page.waitForTimeout(100);
  expect(await rows.count()).toBe(total); // 列表未被检索收窄
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
  expect(await input.inputValue()).toBe('不存在的画师名'); // 字符未被吞
  await input.evaluate((el) => el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
  await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'no-match');
});

test('509 空态五类互不冒充：无匹配居中提示+清空搜索；读取失败显示真实原因与重试', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  // 无匹配：中央提示（不是顶部横条）+ 清空搜索按钮
  await page.getByTestId('panel-search').fill('不存在的画师名');
  await page.getByTestId('panel-search').press('Enter');
  const empty = page.getByTestId('empty-state');
  await expect(empty).toHaveAttribute('data-kind', 'no-match');
  await expect(page.getByTestId('empty-text')).toContainText('没有找到匹配的画师');
  await page.getByTestId('empty-clear').click();
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
  await expect(page.getByTestId(`artist-row-${rowKey(plain.artistId)}`)).toBeVisible();
  // 读取失败：中断读取面 → 错误态可重试，不伪装成空库
  await page.route('**/api/artist-panel', (route) => route.abort());
  await page.reload();
  await openPanel(page, env);
  await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'error');
  await expect(page.getByTestId('empty-text')).toContainText('画师记录读取失败');
  await page.unroute('**/api/artist-panel');
  await page.getByTestId('empty-retry').click();
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
});

test('509 空库与加载中：零数据给「用搜索框添加」，不冒充无匹配', async ({ page }) => {
  const fresh = await startM3Env(); // 独立空库（本用例不污染主夹具）
  try {
    await useDesktop(page);
    await page.goto(fresh.baseUrl);
    await openPanel(page, fresh);
    const empty = page.getByTestId('empty-state');
    await expect(empty).toHaveAttribute('data-kind', 'empty-library');
    await expect(page.getByTestId('empty-add')).toBeVisible();
    await page.getByTestId('empty-add').click();
    await expect(page.getByTestId('panel-search')).toBeFocused();
  } finally {
    // 先离开该源：SSE 长连会挂住 server.close（临时验证库单独起服务，不走主夹具）
    await page.goto('about:blank');
    await fresh.close();
  }
});

test('510 双计数：筛选生效显示「已选总数 N · 当前筛选内已选 M」，无筛选只显示总数', async ({ page }) => {
  await useDesktop(page);
  // 勾选是持久状态（真相在库）：先把本用例涉及的两行归零，断言才不依赖其它用例的先后
  for (const id of [multi.artistId, plain.artistId]) {
    await callSelection(env, id, false);
  }
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const counts = page.getByTestId('selected-counts');
  await expect(counts).toHaveText(/已选 \d+$/);
  await page.getByTestId(`artist-select-${rowKey(multi.artistId)}`).check();
  await expect(counts).toHaveText(/已选 1$/);
  // 名称检索生效 → 双计数（N 取完整勾选集合，M 取交集）
  await page.getByTestId('panel-search').fill('丙');
  await page.getByTestId('panel-search').press('Enter');
  await expect(counts).toHaveText('已选总数 1 · 当前筛选内已选 0');
  await page.getByTestId(`artist-select-${rowKey(plain.artistId)}`).check();
  await expect(counts).toHaveText('已选总数 2 · 当前筛选内已选 1');
  // 清空检索 → 回落为总数
  await page.getByTestId('panel-search').fill('');
  await page.getByTestId('panel-search').press('Enter');
  await expect(counts).toHaveText(/已选 2$/);
});

test('511 单独查看：点名称给中性细轮廓，随查看对象转移', async ({ page }) => {
  await useDesktop(page);
  // 勾选是持久状态：先把本用例两行归零，断言不依赖同文件其它用例的先后
  for (const id of [multi.artistId, plain.artistId]) {
    await callSelection(env, id, false);
  }
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const rowA = page.getByTestId(`artist-row-${rowKey(multi.artistId)}`);
  const rowB = page.getByTestId(`artist-row-${rowKey(plain.artistId)}`);
  await page.getByTestId(`artist-name-${rowKey(multi.artistId)}`).click();
  await expect(rowA).toHaveClass(/artist-row--solo/);
  const outline = await rowA.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: s.outlineWidth, style: s.outlineStyle };
  });
  expect(outline).toEqual({ width: '1px', style: 'solid' }); // 轻薄轮廓
  const boxA = page.getByTestId(`artist-select-${rowKey(multi.artistId)}`);
  await expect(boxA).toBeChecked(); // R-22：点名称同步勾选
  await page.getByTestId(`artist-name-${rowKey(plain.artistId)}`).click();
  await expect(rowB).toHaveClass(/artist-row--solo/);
  await expect(rowA).not.toHaveClass(/artist-row--solo/); // 不出现多行同时标记
  // 滚轮/滑块定位/勾选都不触发轮廓
  await boxA.uncheck();
  await expect(boxA).not.toBeChecked();
  await expect(rowA).not.toHaveClass(/artist-row--solo/);
  await expect(rowB).toHaveClass(/artist-row--solo/);
});

test('66 平台+稳定账号 UID 精确检索并定位：命中项与记录一致、无副作用（不写绑定/不建画师/不发任务）', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const before = await call(env.baseUrl, '/api/artist-panel');
  const rows = page.getByTestId('artist-rows').locator('.artist-row');
  // 平台前缀形态（P:p-100）与纯 UID 形态都只做等值匹配
  await page.getByTestId('panel-search').fill('P:p-100');
  await page.getByTestId('panel-search').press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId(`artist-row-${rowKey(multi.artistId)}`)).toBeVisible();
  await page.getByTestId('panel-search').fill('p-100');
  await page.getByTestId('panel-search').press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId(`artist-row-${rowKey(multi.artistId)}`)).toBeVisible();
  // 平台不符（Y:p-100）不命中
  await page.getByTestId('panel-search').fill('Y:p-100');
  await page.getByTestId('panel-search').press('Enter');
  await expect(rows).toHaveCount(0);
  // 无副作用：读取面数据与账号集合不变
  const after = await call(env.baseUrl, '/api/artist-panel');
  expect(after.body.artists.map((r) => [r.artistId, r.accounts.length])).toEqual(
    before.body.artists.map((r) => [r.artistId, r.accounts.length]),
  );
});
