// B04 M5 新增画师轻提示生命周期端到端（385—397、400、402、411—413、420—425）。
// 触发路径＝生产路径：后台刷新（SSE crawl-changed / 可见性重取）带回新参与画师，
// 客户端对「此前未出现过且当前筛选可见」的画师逐人出提示；不注入测试专用钩子。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes, makeDataset } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

async function openResults(page, count = 10) {
  const routes = await installResultsRoutes(page, { dataset: makeDataset(count) });
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(count);
  return routes;
}

// 后台刷新：真实可见性重取路径（document.visibilityState 仍为 visible）。
function backgroundRefresh(page) {
  return page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

const withNew = (count, ids) => makeDataset(count).concat(ids.map((id, index) => ({
  artistId: id,
  name: `新画师${index + 1}`,
  participated: ['Y'],
})));

test('385/387/397 后台新增两位画师各出一条提示，按加入先后自上而下，不打断当前阅读', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 120; });
  const before = await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop);
  routes.setDataset(withNew(10, [301, 302]));
  await backgroundRefresh(page);
  const toasts = page.getByTestId('new-artist-toast');
  await expect(toasts).toHaveCount(2);
  await expect(toasts.nth(0)).toContainText('新画师1 加入本批次');
  await expect(toasts.nth(1)).toContainText('新画师2 加入本批次');
  // 不打断阅读：主列表滚动位置不变（提示区在列表内自然占位，不抢焦点/不跳转）。
  expect(await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop)).toBe(before);
  // 396：提示区位于来源筛选之后、画师分组之前。
  const filter = await page.getByTestId('results-source-filter').boundingBox();
  const region = await page.getByTestId('new-artist-toasts').boundingBox();
  const group = await page.getByTestId('artist-group').first().boundingBox();
  expect(region.y).toBeGreaterThanOrEqual(filter.y + filter.height);
  expect(group.y).toBeGreaterThanOrEqual(region.y + region.height);
});

test('386/391 点击提示定位到该画师分组并只移除这一条，不改筛选', async ({ page }) => {
  const routes = await openResults(page, 20);
  // 用两位新画师替换末尾两位：新画师仍在第 1 页内可渲染，且列表总高足以真实滚动。
  routes.setDataset(makeDataset(18).concat([
    { artistId: 301, name: '新画师1', participated: ['Y'] },
    { artistId: 302, name: '新画师2', participated: ['Y'] },
  ]));
  await backgroundRefresh(page);
  const toasts = page.getByTestId('new-artist-toast');
  await expect(toasts).toHaveCount(2);
  const before = await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop);
  await toasts.nth(1).click();
  await expect(toasts).toHaveCount(1);
  await expect(toasts.first()).toContainText('新画师1');
  // 定位到新画师2 的分组：其顶部进入滚动容器可视区。
  const group = page.locator('.rag__group[data-artist-id="302"]');
  const box = await group.boundingBox();
  const scroll = await page.getByTestId('results-scroll').boundingBox();
  // 定位真实生效：容器已滚动，且目标整组落在可视区内（末组受最大滚动量约束，不强求贴顶）。
  expect(await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  expect(box.y).toBeGreaterThanOrEqual(scroll.y - 1);
  expect(box.y + box.height).toBeLessThanOrEqual(scroll.y + scroll.height + 1);
  // 386：筛选与搜索不变。
  await expect(page.getByTestId('results-source-all')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('results-search')).toHaveValue('');
});

test('389 逐人提示 5 秒后自动消失（不是 10 秒、不需手动关闭）', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  await page.waitForTimeout(3000);
  await expect(toast).toHaveCount(1, { timeout: 1000 });
  await expect(toast).toHaveCount(0, { timeout: 3500 });
});

test('390 悬停暂停该条倒计时，移开后按剩余时间续计', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  await toast.hover();
  await page.waitForTimeout(6000);
  await expect(toast).toHaveCount(1, { timeout: 500 });
  await page.mouse.move(5, 5);
  await expect(toast).toHaveCount(0, { timeout: 6000 });
});

test('411/412 切离成果页清除已显示提示；离页期间的新增返回时不补发', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1);
  // 412：离页期间后台又新增一位。
  routes.setDataset(withNew(10, [301, 302]));
  await page.getByTestId('dashboard-tab-ports').evaluate((el) => el.click());
  await expect(page.getByTestId('results-page')).toHaveCount(0);
  await page.getByTestId('dashboard-tab-results').evaluate((el) => el.click());
  await expect(page.getByTestId('artist-group')).toHaveCount(12);
  // 411：旧提示不恢复；412：离页期间新增者也不补发（首次加载不产提示）。
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(0);
});

test('392/394/395 只在当前筛选可见时提示；改筛选不补发历史；变不可见立即移除', async ({ page }) => {
  const routes = await openResults(page);
  // 392：新增者当前可见（Y 来源）→ 出提示。
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1);
  // 395：筛选切到 P（新画师只参与 Y）→ 服务端返回的集合里没有该画师，提示立即移除。
  routes.setDataset(makeDataset(10));
  await page.getByTestId('results-source-P').click();
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(0);
  // 394：再切回全部来源使该画师重新可见，不补发过去那条加入提示。
  routes.setDataset(withNew(10, [301]));
  await page.getByTestId('results-source-all').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(11);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(0);
});

test('413/420 超长名称单行省略且 title 提供完整名称，提示无关闭按钮', async ({ page }) => {
  await page.setViewportSize({ width: 620, height: 800 });
  const routes = await openResults(page);
  const longName = 'Very_Long_Artist_Name_Example_2026_For_Overflow_Check_With_Extra_Segments_To_Force_Ellipsis';
  routes.setDataset(withNew(10, []).concat([{ artistId: 401, name: longName, participated: ['Y'] }]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  const name = toast.getByTestId('new-artist-toast-name');
  await expect(name).toHaveAttribute('title', longName);
  const fit = await name.evaluate((el) => ({
    clipped: el.scrollWidth > el.clientWidth + 1,
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight) || 16,
    textOverflow: getComputedStyle(el).textOverflow,
  }));
  expect(fit.clipped).toBe(true);
  expect(fit.textOverflow).toBe('ellipsis');
  expect(fit.height).toBeLessThan(fit.lineHeight * 2); // 单行
  // 420：没有额外关闭按钮（提示本身可点，不是 ×）。
  await expect(toast.locator('button')).toHaveCount(0);
  await expect(toast).not.toContainText('×');
});

test('421/422/423/424 定位失败原位单行替换文案、不重置生命期、可再次点击重试', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  const name = await toast.textContent();
  // 后台刷新后该画师已不在结果集中：目标分组不存在（真实失败路径，不伪造 DOM）。
  routes.setDataset(makeDataset(10));
  await backgroundRefresh(page);
  await expect(page.locator('.rag__group[data-artist-id="301"]')).toHaveCount(0);
  await toast.click();
  await expect(toast).toHaveAttribute('data-failed', '1');
  await expect(toast).toContainText('该画师暂不可定位');
  await expect(toast).toHaveCount(1);
  // 422：原位单行替换（提示仍是一行、没有新增说明行）。
  expect(await toast.evaluate((el) => el.children.length)).toBe(1);
  // 424：仍可再次点击重试，且不新增第二条提示。
  await toast.click();
  await expect(toast).toHaveCount(1);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1);
  // 移开指针：悬停本身会暂停该条（390），不能把悬停算作生命期重启。
  await page.mouse.move(2, 2);
  // 423：失败文案维持到原生命期结束（不再有 5 秒重启）。
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(0, { timeout: 6000 });
  expect(name).not.toBe(null);
});

test('425 提示正文悬停轻微背景高亮，离开恢复', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  const idle = await toast.evaluate((el) => getComputedStyle(el).backgroundColor);
  await toast.hover();
  await expect.poll(() => toast.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(idle);
  await page.mouse.move(2, 2);
  await expect.poll(() => toast.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(idle);
});

test('423 失败态不重置生命期：剩余期从暂停点继续，不重新计满 5 秒', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301]));
  await backgroundRefresh(page);
  const toast = page.getByTestId('new-artist-toast');
  await expect(toast).toHaveCount(1);
  const t0 = await page.evaluate(() => performance.now());
  // 先自然消耗 ~2s（指针不在提示上，未被悬停暂停）。
  await page.waitForTimeout(2000);
  const tA = await page.evaluate(() => performance.now());
  // 后台刷新使目标画师离开结果集 → 点击进入真实失败路径（不伪造 DOM）。
  routes.setDataset(makeDataset(10));
  await backgroundRefresh(page);
  await expect(page.locator('.rag__group[data-artist-id="301"]')).toHaveCount(0);
  await toast.click();
  await expect(toast).toHaveAttribute('data-failed', '1');
  // 移开指针：从暂停点续算（悬停本身暂停该条，不算生命期重启）。
  await page.mouse.move(2, 2);
  const tB = await page.evaluate(() => performance.now());
  const remaining = 5000 - (tA - t0);
  // 原剩余期未到：仍在，且失败文案没有被恢复成原文。
  await page.waitForTimeout(Math.max(0, remaining - (tB - tA) - 600));
  await expect(toast).toHaveCount(1, { timeout: 500 });
  await expect(toast).toHaveAttribute('data-failed', '1');
  await expect(toast).toContainText('该画师暂不可定位');
  // 原剩余期已过：消失。若失败态把生命期重置为 5s，此刻（≈tA+4.1s）仍在 → 断言失败。
  await page.waitForTimeout(1300);
  await expect(toast).toHaveCount(0, { timeout: 500 });
});

test('411-01/411-02/411-11 视图 hidden 清除全部提示、返回不恢复、新事件可再生成', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withNew(10, [301, 302]));
  await backgroundRefresh(page);
  const toasts = page.getByTestId('new-artist-toast');
  await expect(toasts).toHaveCount(2);
  // 411-02：其中一条处于悬停暂停态——hidden 清除必须高于暂停，不被它挡住。
  await toasts.first().hover();
  const setVisibility = (state) => page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
  // 切应用／最小化：结果视图不再可见 → 立即清除全部提示并终止计时。
  await setVisibility('hidden');
  await expect(toasts).toHaveCount(0);
  // 411-01/411-11：返回可见不恢复旧提示、不遗留未完成计时。
  await setVisibility('visible');
  await expect(toasts).toHaveCount(0);
  // 411-11 后续：监听未被破坏，新的后台新增仍能正常生成提示（非「把监听一起清掉」）。
  routes.setDataset(withNew(10, [301, 302, 303]));
  await backgroundRefresh(page);
  await expect(toasts).toHaveCount(1);
  await expect(toasts.first()).toContainText('新画师3');
});
