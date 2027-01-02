// B05 M3 侧栏多选与快捷键 e2e（seq 85）：真实鼠标事件（click + shiftKey/ctrlKey）、真实写端点
// POST /api/artists/{id}/selection、真实 ui-prefs 持久化；不 dispatch 合成 change。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let ids = [];

const COUNT = 30; // 超出侧栏视口高度：Ctrl+A 必须覆盖未渲染/未滚动到的行

let TOTAL = COUNT; // 可选条目总数（播种画师 + 瀑布流夹具画的画师）
let ownerId; // 持有 45 张作品的画师（唯一能出瀑布流画面的勾选）

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  const seeded = await seedWaterfall(env, { count: 45 }); // 45 张 → 2 页，页码翻页可判定
  ownerId = seeded.artistId;
  env.identityRepo.setCurrentName(ownerId, 'A00', 'manual');
  TOTAL = COUNT + 1;
  for (let i = 1; i <= COUNT; i += 1) {
    const artistId = env.identityRepo.createArtist({ status: 'confirmed' });
    env.identityRepo.setCurrentName(artistId, `A${String(i).padStart(2, '0')}`, 'manual');
    ids.push(artistId);
  }
  env.identityRepo.createSociety({
    name: 'A02', sourceUrl: null, status: 'confirmed', evidence: [{ kind: 'homepage_link' }],
  });
});

test.afterAll(async () => {
  await env.close();
});

// 关掉上次浏览锚点恢复（seq 651）：否则首屏会把画面滚到锚点、顶栏随之收起，点击控件不可达。
async function gotoHome(page) {
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_anchor`, { data: { value: '' } });
  await page.goto(env.baseUrl);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function panel(page) {
  await gotoHome(page);
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  return page.getByTestId('artist-panel');
}

const box = (page, artistId) => page.getByTestId(`artist-select-a${artistId}`);
const rows = (page) => page.getByTestId('artist-rows').locator('[data-kind="artist"]');
async function selectedIds(page) {
  const res = await page.request.get(`${env.baseUrl}/api/artist-panel`);
  const body = await res.json();
  return body.artists.filter((a) => a.selected === true).map((a) => a.artistId);
}
// 勾选集合是持久事实：经真实写端点归零后重载（重载丢会话态，故随后重新开面板）。
async function clearAll(page) {
  for (const artistId of await selectedIds(page)) {
    await page.request.post(`${env.baseUrl}/api/artists/${artistId}/selection`, { data: { selected: false } });
  }
  await gotoHome(page);
  if ((await page.getByTestId('artist-panel').count()) === 0) await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
}

test('85 Ctrl+A 选中当前结果全部可选条目（含视口外行）并逐条回写', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  await expect(page.getByTestId(`artist-row-a${ids[1]}`).locator('.artist-row__society')).toHaveText('社团');
  const posts = [];
  page.on('request', (req) => {
    if (/\/api\/artists\/\d+\/selection$/.test(new URL(req.url()).pathname)) posts.push(req.url());
  });

  await box(page, ids[0]).click(); // 让焦点落在侧栏内（Ctrl+A 由面板根 keydown 解析）
  await expect.poll(() => selectedIds(page)).toEqual([ids[0]]);
  posts.length = 0;

  await page.keyboard.press('Control+a');
  await expect(rows(page).first()).toBeVisible();
  await expect.poll(async () => (await selectedIds(page)).length).toBe(TOTAL); // 全部可选行，含视口外
  expect(posts.length).toBe(TOTAL); // 结果集逐条回写（既有单项端点，不造批量端点）
});

test('85 Shift+点击以锚点连选闭区间（两个方向）；锚点随每次动作前移', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  await box(page, ids[0]).click();
  await expect.poll(() => selectedIds(page)).toEqual([ids[0]]);

  await box(page, ids[3]).click({ modifiers: ['Shift'] }); // 1→4：闭区间 1..4
  await expect.poll(() => selectedIds(page)).toEqual(ids.slice(0, 4));
  const anchorAfterFirst = await page.getByTestId('panel-list').evaluate((el) => el.parentElement.__vue__.anchorId);
  expect(anchorAfterFirst).toBe(ids[3]); // 第二次的起点＝第一次的目标行

  await clearAll(page);
  await box(page, ids[5]).click();
  await box(page, ids[2]).click({ modifiers: ['Shift'] }); // 反方向 6→3：3..6
  await expect.poll(() => selectedIds(page)).toEqual(ids.slice(2, 6));
});

test('85 Ctrl+点击单项切换/取消；Space 单项勾选只发一次事件', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  const posts = [];
  page.on('request', (req) => {
    if (/\/api\/artists\/\d+\/selection$/.test(new URL(req.url()).pathname)) posts.push(req.url());
  });

  await box(page, ids[1]).click({ modifiers: ['Control'] }); // 勾选
  await expect.poll(() => selectedIds(page)).toEqual([ids[1]]);
  await box(page, ids[2]).click({ modifiers: ['Control'] }); // 另一项独立勾选
  await expect.poll(() => selectedIds(page)).toEqual([ids[1], ids[2]]);
  await box(page, ids[1]).click({ modifiers: ['Control'] }); // 再点一次取消
  await expect.poll(() => selectedIds(page)).toEqual([ids[2]]);

  posts.length = 0;
  await box(page, ids[4]).focus();
  await page.keyboard.press('Space'); // 原生 checkbox 一次激活 → 只发一次写回
  await expect.poll(() => selectedIds(page)).toEqual([ids[2], ids[4]]);
  expect(posts.length).toBe(1);
});

test('85 写回失败如实提示「勾选未保存」，持久态与控件都不改', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  const target = ids[0];
  await page.route(`**/api/artists/${target}/selection`, (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' }),
  );

  await box(page, target).click();
  await expect(page.getByTestId('panel-search-message')).toHaveText('勾选未保存');
  expect(await selectedIds(page)).toEqual([]); // 持久态未改
  await expect(box(page, target)).not.toBeChecked(); // 控件已回退
});

test('654 solo loads one scoped view without a second refresh', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  const calls = [];
  await page.route('**/api/artist-panel', route => {
    calls.push('/api/artist-panel');
    return route.continue();
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (['/api/waterfall', '/api/waterfall/refresh'].includes(url.pathname)) calls.push(url.pathname);
  });
  await page.getByTestId(`artist-name-a${ownerId}`).click();
  await expect(box(page, ownerId)).toBeChecked();
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
  expect(calls).toEqual(['/api/waterfall']);
});

test('1046 target opens the artist without saving selection', async ({ page }) => {
  const calls = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/selection') || url.pathname === '/api/waterfall') calls.push(url.searchParams.get('artistId'));
  });
  await page.goto(`${env.baseUrl}/#/artist/${ownerId}`);
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
  expect(calls).toEqual([String(ownerId)]);
});

test('654 / R-22 单点画师名保存失败时保留单独查看并提示', async ({ page }) => {
  await panel(page);
  await clearAll(page);
  await page.route(`**/api/artists/${ownerId}/selection`, (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' }),
  );

  await page.getByTestId(`artist-name-a${ownerId}`).click();
  await expect(page.getByTestId('panel-search-message')).toHaveText('勾选未保存');
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
  await expect(box(page, ownerId)).not.toBeChecked();
  expect(await selectedIds(page)).toEqual([]);
});

test('85 改键生效：保存后两消费端立即按新键响应、旧键失效、重启恢复', async ({ page }) => {
  // 上一条把勾选清零后瀑布流为空（无勾选画师即无可浏览作品）：先恢复一位，保证页码有页可翻。
  await page.request.post(`${env.baseUrl}/api/artists/${ownerId}/selection`, { data: { selected: true } });
  await panel(page);
  await page.getByTestId('topbar-settings').click();
  const dialog = page.getByTestId('settings-drawer');
  await dialog.getByTestId('binding-pageInput.prev').press('PageUp');
  await dialog.getByTestId('binding-list.selectAll').press('Control+Shift+A');
  await dialog.getByTestId('settings-save').click();
  await expect(dialog.getByTestId('settings-message')).toHaveText('键位已保存');
  await dialog.getByTestId('settings-close').click();
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);

  // 作用域一：页码框。先到第 2 页，再验旧键无效、新键生效。
  console.log('PROBE-a cards', await page.locator('[data-work-id]').count(), 'state', await page.getByTestId('topbar-page-state').textContent());
  await page.getByTestId('page-input').click();
  await expect(page.getByTestId('page-input')).toBeFocused();
  console.log('PROBE-b cards', await page.locator('[data-work-id]').count(), (await page.getByTestId('page-input').locator('..').textContent()).trim());
  await page.getByTestId('page-input').fill('2');
  await expect(page.getByTestId('page-input')).toHaveValue('2');
  await page.getByTestId('page-input').press('Enter');
  await expect(page.getByTestId('topbar-page-state')).toHaveAttribute('data-page', '2');
  await page.getByTestId('page-input').press('ArrowUp'); // 旧键：不再翻页
  await expect(page.getByTestId('topbar-page-state')).toHaveAttribute('data-page', '2');
  await page.getByTestId('page-input').press('PageUp'); // 新键：立即生效
  await expect(page.getByTestId('topbar-page-state')).toHaveAttribute('data-page', '1');

  // 作用域二：侧栏全选。旧组合不再触发，新组合生效。
  await clearAll(page);
  await box(page, ids[0]).click();
  await page.keyboard.press('Control+a');
  await expect.poll(async () => (await selectedIds(page)).length).toBe(1);
  await page.keyboard.press('Control+Shift+A');
  await expect.poll(async () => (await selectedIds(page)).length).toBe(TOTAL);

  // 重启恢复已存绑定（同一写点：initBindings 在根实例前完成）。
  await page.reload();
  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('settings-drawer').getByTestId('binding-pageInput.prev')).toHaveValue('PageUp');
});

test('85 启动竞态④：首次 GET 未返回前无可交互根实例；释放后按已存绑定启动', async ({ page }) => {
  const stored = {
    'list.selectAll': 'Ctrl+A',
    'pageInput.prev': 'PageUp',
    'pageInput.next': 'PageDown',
    'pageInput.caretLeft': 'ArrowLeft',
    'pageInput.caretRight': 'ArrowRight',
    'pageInput.selectText': 'Ctrl+A',
    'pageInput.submit': 'Enter',
    'preview.prev': 'ArrowLeft',
    'preview.next': 'ArrowRight',
    'preview.close': 'Escape',
  };
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_hotkeys`, { data: { value: stored } });

  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/api/ui-prefs/waterfall_hotkeys', async (route) => {
    await gate;
    return route.continue();
  });

  await gotoHome(page);
  await page.waitForTimeout(300);
  expect(await page.getByTestId('topbar').count()).toBe(0); // 扣住期间根实例未创建：不可进入可保存设置的交互期
  expect(await page.locator('#app *').count()).toBe(0);

  release();
  await expect(page.getByTestId('topbar')).toBeVisible();
  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('settings-drawer').getByTestId('binding-pageInput.prev')).toHaveValue('PageUp');

  // 释放后保存 B：current 立即为 B，再重载仍是 B（启动加载不会迟到回滚）。
  const dialog = page.getByTestId('settings-drawer');
  await dialog.getByTestId('binding-pageInput.prev').press('Home');
  await dialog.getByTestId('settings-save').click();
  await expect(dialog.getByTestId('settings-message')).toHaveText('键位已保存');
  await dialog.getByTestId('settings-close').click();
  await page.reload();
  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('settings-drawer').getByTestId('binding-pageInput.prev')).toHaveValue('Home');
});

test('85 瀑布流内三种组合键均不产生多选/批量下载；预览键只在预览作用域生效', async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator('[data-work-id]').first()).toBeVisible();
  const writes = [];
  page.on('request', (req) => {
    const p = new URL(req.url()).pathname;
    if (/\/api\/artists\/\d+\/selection$/.test(p) || p.startsWith('/api/download')) writes.push(p);
  });

  await page.keyboard.press('Control+a');
  const item = page.locator('[data-work-id]').first();
  await item.click({ modifiers: ['Shift'] });
  // M4 起封面点击有真实消费者（seq 690）：组合键点击同样会开预览，先关掉再验键盘面
  if (await page.getByTestId('preview-dialog').count()) {
    await page.getByTestId('preview-close').click();
    await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  }
  await item.click({ modifiers: ['Control'] });
  if (await page.getByTestId('preview-dialog').count()) {
    await page.getByTestId('preview-close').click();
    await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  }
  // 列表作用域不解析预览键：ArrowLeft 不打开预览、不产生任何写入
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  expect(await page.getByTestId('preview-dialog').count()).toBe(0);
  expect(writes).toEqual([]);
  expect(new URL(page.url()).hash).toBe('');

  // 预览三项已登记在改键表（M4 生效），但只在预览作用域解析
  await page.getByTestId('topbar-settings').click();
  const dialog = page.getByTestId('settings-drawer');
  await expect(dialog.locator('[data-testid^="binding-preview."]')).toHaveCount(3);
});
