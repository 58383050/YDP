// B04 M5 成果页分页端到端（SUP-04 任一有效页一次直达 / SUP-10 越界钳到末页、不渲染不存在页）。
// 载荷由 _results-payload.js 唯一提供（与 crawl/results.js 投影同形）；断言对象是
// 「客户端发了哪一次请求 + 收到载荷后渲染了哪些画师与哪个页号」。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes, makeDataset } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

async function openResults(page, options) {
  const routes = await installResultsRoutes(page, options);
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('results-page')).toBeVisible();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  return routes;
}

test('SUP-04 45 位画师分 3 页：点第 3 页一次直达，只发一次 page=3，渲染末页 5 位', async ({ page }) => {
  const routes = await openResults(page);
  await expect(page.getByTestId('results-pager').locator('button')).toHaveCount(3);
  routes.reset();

  await page.getByTestId('results-page-3').click();
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '3');
  // 一次直达：点击到落地只有一次请求，且页号就是 3（不经过 2 页、不做本地切片）。
  expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }]);
  await expect(page.getByTestId('artist-group')).toHaveCount(5);
  await expect(page.getByTestId('artist-group-name').first()).toHaveText('画师041');
  await expect(page.getByTestId('artist-group-name').last()).toHaveText('画师045');
  // 末页按真实剩余数：data-total 仍是 45，不是按整页 20 伪造。
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-total', '45');
  await expect(page.getByTestId('results-page-3')).toHaveAttribute('aria-current', 'page');
});

test('SUP-10 批次缩小后原第 3 页被钳到末页：显示第 1 页、只 1 个页号、无空白页与假画师', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-page-3').click();
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '3');

  // 真实批次变化：参与画师降到 5 位（总页数 1），客户端仍带 page=3 重取。
  routes.setDataset(makeDataset(5));
  routes.reset();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '1');
  expect(routes.requests.at(-1).page).toBe(3);
  await expect(page.getByTestId('artist-group')).toHaveCount(5);
  // 只剩 1 页：页号条不渲染（不显示第 0 页、第 2 页或空白页），载荷页数就是 1。
  await expect(page.getByTestId('results-pager')).toHaveCount(0);
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page-count', '1');
  await expect(page.getByTestId('results-page-0')).toHaveCount(0);
  await expect(page.getByTestId('results-page-2')).toHaveCount(0);
});

test('SUP-04/SUP-10 回到第 1 页：重新请求 page=1 并恢复 20 位，页号集合始终与载荷一致', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-page-2').click();
  await expect(page.getByTestId('artist-group-name').first()).toHaveText('画师021');
  routes.reset();
  await page.getByTestId('results-page-1').click();
  await expect(page.getByTestId('artist-group-name').first()).toHaveText('画师001');
  expect(routes.requests).toEqual([{ page: 1, q: '', sources: '' }]);
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page-count', '3');
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
});
