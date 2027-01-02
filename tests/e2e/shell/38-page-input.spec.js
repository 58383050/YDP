// B05 M3 页码 e2e（seq 111—118 / 996—1003）：真实进程内服务＋临时真库＋dist/web。
// 跳页通道（两阶段解析 → seekRequest → WaterfallPage 三道判定 → 服务端夹取）全程走真实界面与真实 API。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let workIds = [];

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  // 85 张已发布 → 3 逻辑页（40/40/5）：末页不足、多页跳转与迟到响应都可判定。
  const seeded = await seedWaterfall(env, { count: 85 });
  workIds = seeded.workIds; // postedAt 递增 → 倒序展示，页内容可精确推得
});

test.afterAll(async () => {
  await env.close();
});

const pageState = (page) => page.getByTestId('topbar-page-state');
const cards = (page) => page.locator('[data-work-id]');
const inputOf = (page) => page.getByTestId('page-input');

async function open(page) {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(cards(page).first()).toBeVisible();
  // 锚点恢复会把画面滚到上次浏览位置（seq 651），顶栏随之收起：先回顶让页码框可达。
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByTestId('topbar')).not.toHaveClass(/sv-hidden/);
  // 起始页可能被「上次浏览锚点」恢复（seq 651，同一 env 内跨用例共享库）：先归到第 1 页。
  if (await pageState(page).getAttribute('data-page') !== '1') {
    await inputOf(page).click();
    await inputOf(page).fill('1');
    await inputOf(page).press('Enter');
    await expect(pageState(page)).toHaveAttribute('data-page', '1');
  }
}

// 只统计真实发出的页请求（跳页/加载更多共用同一端点，按目标页区分）。
function trackPageRequests(page, out) {
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.pathname === '/api/waterfall/page') out.push(Number(url.searchParams.get('page')));
  });
}

test('112/113/997/998 每页固定 40、末页不足照常显示、页数恒已知且末页无「加载更多」', async ({ page }) => {
  await open(page);
  const root = page.getByTestId('waterfall-page');
  await expect(root).toHaveAttribute('data-wf-count', '40');
  await expect(inputOf(page)).toHaveAttribute('aria-description', '共 3 页');
  await expect(page.getByTestId('waterfall-load-more')).toBeVisible();

  await inputOf(page).click();
  await inputOf(page).fill('2');
  await inputOf(page).press('Enter');
  await expect(pageState(page)).toHaveAttribute('data-page', '2');
  await expect(root).toHaveAttribute('data-wf-count', '40');

  await inputOf(page).fill('3');
  await inputOf(page).press('Enter');
  await expect(pageState(page)).toHaveAttribute('data-page', '3');
  await expect(root).toHaveAttribute('data-wf-count', '5');
  await expect(cards(page)).toHaveCount(5); // 末页不足照常显示
  await expect(page.getByTestId('waterfall-load-more')).toHaveCount(0);
});

test('111/996 输入页码提交跳转；不改筛选模式、不跨页串项', async ({ page }) => {
  await open(page);
  const filterBefore = await page.getByTestId('view-filter-control').evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
  const page1 = await cards(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-work-id')));
  // 页序＝按发布时间稳定的连续 40 段：第 2 页＝workIds[40..79]（seq 112）。
  const expected2 = workIds.slice(40, 80).map(String);

  const page2Response = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall/page');
  await inputOf(page).click();
  await inputOf(page).fill('2');
  await inputOf(page).press('Enter');
  const payload2 = await (await page2Response).json();
  await expect(pageState(page)).toHaveAttribute('data-page', '2');
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
  const filterAfter = await page.getByTestId('view-filter-control').evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
  expect(filterAfter).toBe(filterBefore);
  const payload2Ids = payload2.items.map((item) => String(item.workId));
  expect([...payload2Ids].sort()).toEqual([...expected2].sort());
  const page2Dom = await cards(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-work-id')));
  expect(page2Dom.length).toBeGreaterThan(0);
  expect(page2Dom.every((id) => expected2.includes(id))).toBe(true);
  expect(page2Dom.some((id) => page1.includes(id))).toBe(false); // 两页不相交
});

test('111/114 加载更多在途时提交跳页不被丢弃；连发 2→3 只落最新意图', async ({ page }) => {
  await open(page);
  // 只放慢 page=2：制造「加载更多在途期间又提交第 3 页」的竞态。
  await page.route('**/api/waterfall/page?*', async (route) => {
    const target = new URL(route.request().url()).searchParams.get('page');
    if (target === '2') await new Promise((r) => setTimeout(r, 700));
    return route.continue();
  });

  await page.getByTestId('waterfall-load-more').click(); // page=2 在途
  // 点底部按钮会把顶栏滚出视口（seq 106 显隐），回顶后顶栏重现再操作页码框。
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByTestId('topbar')).not.toHaveClass(/sv-hidden/);
  await inputOf(page).click();
  await inputOf(page).fill('3');
  await inputOf(page).press('Enter'); // 在途期间提交：必须排队而不是静默丢弃
  await expect(pageState(page)).toHaveAttribute('data-page', '3');
  await expect(cards(page)).toHaveCount(5);
  await expect(page.getByTestId('waterfall-seek-notice')).toHaveCount(0);
});

test('114/999 8 位与 16 位大页码走同一夹取；等待期草稿不改写且显示准备提示', async ({ page }) => {
  await open(page);
  await page.route('**/api/waterfall/page?*', async (route) => {
    await new Promise((r) => setTimeout(r, 450));
    return route.continue();
  });

  await inputOf(page).click();
  await inputOf(page).fill('99999999'); // 8 位
  await inputOf(page).press('Enter');
  await expect(page.getByTestId('page-pending')).toHaveText('正在准备第 99999999 页');
  await expect(inputOf(page)).toHaveValue('99999999'); // 等待期不被服务端结果改写
  await expect(pageState(page)).toHaveAttribute('data-page', '3');
  await expect(page.getByTestId('page-pending')).toHaveCount(0);
  await expect(inputOf(page)).toHaveValue('3');

  await inputOf(page).fill('9007199254740991'); // 16 位安全整数上限：同一条夹取，不判非法
  await inputOf(page).press('Enter');
  await expect(page.getByTestId('page-input-error')).toHaveCount(0);
  await expect(pageState(page)).toHaveAttribute('data-page', '3');
  // B-01：夹取结果与当前页同值（已在真末页，第 3 页）时，页码框同样回写为真实末页——
  // 不失焦、也不依赖「页码变化」触发（等待期仍显示提交值，故此断言只在清槽后成立）。
  await expect(inputOf(page)).toHaveValue('3');
});

test('114 空结果视图提交：不发请求、不清已提交页、如实提示无可跳转页', async ({ page }) => {
  await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: ['touhou'] } });
  try {
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-empty')).toBeVisible();
    const committed = await pageState(page).getAttribute('data-page');
    const requests = [];
    trackPageRequests(page, requests);

    await inputOf(page).click();
    await inputOf(page).fill('2');
    await inputOf(page).press('Enter');
    await expect(page.getByTestId('waterfall-seek-notice')).toHaveText('当前筛选无结果，无可跳转页');
    await expect(pageState(page)).toHaveAttribute('data-page', committed); // 已提交页不被清
    expect(requests).toEqual([]);
    await page.getByTestId('topbar-page-state').click(); // 失焦后回到真实已提交页
    await expect(inputOf(page)).toHaveValue(committed);
  } finally {
    await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, { data: { value: [] } });
  }
});

test('116/1001 方向键翻页、光标键只移光标、首页不造第 0 页、IME/按住不重复发请求', async ({ page }) => {
  await open(page);
  const requests = [];
  trackPageRequests(page, requests);

  await inputOf(page).click();
  await inputOf(page).press('ArrowDown');
  await expect(pageState(page)).toHaveAttribute('data-page', '2');
  await inputOf(page).press('ArrowUp');
  await expect(pageState(page)).toHaveAttribute('data-page', '1');

  const before = requests.length;
  await inputOf(page).press('ArrowUp'); // 首页 ↑ 不造第 0 页、不发请求
  await expect(pageState(page)).toHaveAttribute('data-page', '1');
  await inputOf(page).press('ArrowRight');
  await inputOf(page).press('ArrowLeft');
  await expect(pageState(page)).toHaveAttribute('data-page', '1');
  expect(requests.length).toBe(before);

  // IME 组合期间与按住重复键：均不翻页（合成事件是这两条语义唯一可复现的入口）。
  await inputOf(page).evaluate((el) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', repeat: true, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(200);
  await expect(pageState(page)).toHaveAttribute('data-page', '1');
  expect(requests.length).toBe(before);
});

test('117/1002 非法文本整段拒绝有提示；长前导零有效；overflow 不报格式非法', async ({ page }) => {
  await open(page);
  const requests = [];
  trackPageRequests(page, requests);

  for (const bad of ['1e3', '1,000', '第12页', '1 2', '１２', '−2']) {
    await inputOf(page).click();
    await inputOf(page).fill(bad);
    await expect(inputOf(page)).toHaveValue('1');
    await inputOf(page).press('Enter');
    await expect(page.getByTestId('page-input-error')).toHaveText('请输入正整数页码');
    await expect(pageState(page)).toHaveAttribute('data-page', '1');
  }
  await inputOf(page).fill('');
  await inputOf(page).press('Enter');
  await expect(page.getByTestId('page-input-error')).toHaveText('请输入页码'); // 临时空串允许但不提交
  expect(requests).toEqual([]);

  await inputOf(page).fill('000003'); // 长前导零 → valid(3)
  await inputOf(page).press('Enter');
  await expect(pageState(page)).toHaveAttribute('data-page', '3');

  await inputOf(page).fill('99999999999999999'); // 17 位 → overflow → 交服务端夹末页，不判「格式非法」
  await inputOf(page).press('Enter');
  await expect(page.getByTestId('page-input-error')).toHaveCount(0);
  await expect(pageState(page)).toHaveAttribute('data-page', '3');
});

test('118/1003 Esc 只丢草稿不冒泡、不触发退出确认；失焦丢草稿；编辑期滚动不失焦', async ({ page }) => {
  await open(page);
  const requests = [];
  trackPageRequests(page, requests);
  // 起始页可能被「上次浏览锚点」恢复成非 1 页（seq 651），以实际已提交页为基准。
  const committed = await pageState(page).getAttribute('data-page');
  const draft = committed === '2' ? '3' : '2';

  await inputOf(page).click();
  await inputOf(page).fill(draft);
  await inputOf(page).press('Escape');
  await expect(inputOf(page)).toHaveValue(committed);
  await expect(pageState(page)).toHaveAttribute('data-page', committed);
  await expect(page.getByTestId('exit-confirm-dialog')).toHaveCount(0); // 不抢 S12 优先级
  expect(requests).toEqual([]);

  await inputOf(page).fill(draft);
  await pageState(page).click(); // 自然失焦
  await expect(inputOf(page)).toHaveValue(committed);

  await inputOf(page).click();
  await inputOf(page).fill(draft);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(inputOf(page)).toBeFocused(); // 编辑期滚动不造失焦
  await expect(inputOf(page)).toHaveValue(draft);
  await inputOf(page).press('Escape');
  expect(requests).toEqual([]);
});
