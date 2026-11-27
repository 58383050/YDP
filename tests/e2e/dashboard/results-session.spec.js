// B04 M5 成果页会话态端到端（378—382）：同次运行切走再回来保留来源选择、恢复滚动位置、
// 优先按离开前的画师身份定位、原画师不在时回到原位置、等待列表加载完成后再恢复。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes, makeDataset } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

async function openResults(page, options) {
  const routes = await installResultsRoutes(page, options);
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  return routes;
}

// 视口顶部正在浏览的画师（与 ResultsPage.currentAnchor 同口径：第一个未滚出顶部的组）。
function topArtist(page) {
  return page.getByTestId('results-scroll').evaluate((el) => {
    const node = [...el.querySelectorAll('.rag__group')].find((item) => item.offsetTop >= el.scrollTop - 4);
    return node == null ? null : Number(node.dataset.artistId);
  });
}

// 页签本身随内页滚动隐藏（M3 seq 275 的既有行为）：切页用元素点击事件，
// 不靠指针命中，避免把「页签显隐」混进本族断言（该行为由 task-scroll 族覆盖）。
function switchTab(page, key) {
  return page.getByTestId(`dashboard-tab-${key}`).evaluate((el) => el.click());
}

async function leaveAndReturn(page, count = 20) {
  await switchTab(page, 'ports');
  await expect(page.getByTestId('results-page')).toHaveCount(0);
  await switchTab(page, 'results');
  await expect(page.getByTestId('artist-group')).toHaveCount(count);
}

test('378/379 切走再回来保留来源选择与滚动位置（按画师身份恢复）', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-source-Y').click();
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 260; });
  const before = await topArtist(page);
  expect(before).not.toBeNull();
  routes.reset();
  await leaveAndReturn(page);
  // 378：来源选择保留（请求仍带 sources=Y，按钮仍选中）。
  expect(routes.requests.at(-1).sources).toBe('Y');
  await expect(page.getByTestId('results-source-Y')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
  // 379：滚动位置恢复到离开前浏览的画师（不是回顶）。
  await expect.poll(() => topArtist(page)).toBe(before);
  expect(await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
});

test('380 列表变化后仍优先定位离开前正在浏览的画师（不按旧像素偏移）', async ({ page }) => {
  // 矮视口保证滚动余量充足：移除两组后锚点仍在可达范围内（不被浏览器钳到末页底部）。
  await page.setViewportSize({ width: 1200, height: 520 });
  const routes = await openResults(page);
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 260; });
  const before = await topArtist(page);
  // 后台移除了列表最前面的两位画师：同一像素偏移已指向别的画师，必须按身份找回。
  routes.setDataset(makeDataset(20).slice(2));
  await leaveAndReturn(page, 18);
  await expect.poll(() => topArtist(page)).toBe(before);
  const scrollTop = await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop);
  // 身份恢复的结果必然小于原像素值（上方少了两组），证明不是机械保留 260。
  expect(scrollTop).toBeLessThan(260 - 40);
  const box = await page.locator(`.rag__group[data-artist-id="${before}"]`).boundingBox();
  const scroll = await page.getByTestId('results-scroll').boundingBox();
  expect(box.y - scroll.y).toBeLessThan(40);
});

test('381 原画师不在当前结果时回到最接近原位置（不跳顶）', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 260; });
  const before = await topArtist(page);
  routes.setDataset(makeDataset(20).filter((artist) => artist.artistId !== before));
  await leaveAndReturn(page, 19);
  const top = await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop);
  // 回到最接近原位置的有效位置：不是回顶（0），也不越过原位置（260）。
  expect(top).toBeGreaterThan(100);
  expect(top).toBeLessThanOrEqual(260);
});

test('382 返回后先显示加载提示，列表加载完成才恢复原位置', async ({ page }) => {
  await page.goto(`${BASE}/#/dashboard`);
  // 首屏用无延迟载荷进入并滚到中部。
  const routes = await installResultsRoutes(page);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 260; });
  const before = await topArtist(page);
  await switchTab(page, 'ports');

  // 重进时响应延迟 400ms：加载期间不得先按旧位置定位，加载完成后才恢复。
  await page.unroute((url) => url.pathname === '/api/dashboard/results');
  await installResultsRoutes(page, { delayMs: 400 });
  await switchTab(page, 'results');
  await expect(page.getByTestId('results-loading')).toBeVisible();
  expect(await page.getByTestId('results-scroll').evaluate((el) => el.scrollTop)).toBe(0);
  await expect(page.getByTestId('results-loading')).toHaveCount(0);
  await expect.poll(() => topArtist(page)).toBe(before);
});
