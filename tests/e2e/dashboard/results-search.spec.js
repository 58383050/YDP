// B04 M5 成果页画师搜索端到端（348—361）：位置/独占一行、键入即时筛选、清空恢复、
// 无匹配空态与清空入口、过滤不改展开态、不显示匹配数量。
// 匹配语义（含大小写/拼音/多词 AND）在服务端：tests/integration/crawl/results-routes.test.js
// 用真实库断言；此处断言客户端只把 q 原样发出并按返回载荷渲染。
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

test('357 搜索栏在总览下方、画师分组上方并独占一行可用宽度', async ({ page }) => {
  await openResults(page);
  const kpi = await page.getByTestId('batch-kpi').boundingBox();
  const bar = await page.getByTestId('results-search-bar').boundingBox();
  const group = await page.getByTestId('artist-group').first().boundingBox();
  const scroll = await page.getByTestId('results-scroll').boundingBox();
  expect(bar.y).toBeGreaterThanOrEqual(kpi.y + kpi.height);
  expect(group.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  // 独占一行：宽度铺满内容区（不是与来源筛选并排的半宽）。
  expect(Math.abs(bar.width - scroll.width)).toBeLessThan(2);
});

test('348/349 键入即时筛选（无回车）、清空即时恢复、总览口径不变', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(makeDataset(3));
  routes.reset();
  await page.getByTestId('results-search').fill('画师00');
  await expect(page.getByTestId('artist-group')).toHaveCount(3);
  // 349：输入即请求，q 原样发送；没有提交按钮。
  expect(routes.requests.at(-1)).toEqual({ page: 1, q: '画师00', sources: '' });
  await expect(page.getByTestId('results-search-submit')).toHaveCount(0);
  // 348：顶部整批次总览口径不随搜索变化（仍是同一载荷的 45 位总量）。
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-total', '3');
  await expect(page.getByTestId('batch-kpi-card')).toHaveCount(3);
  await expect(page.getByTestId('batch-kpi-value').first()).toHaveText('12,345 页');

  routes.setDataset(makeDataset(45));
  routes.reset();
  await page.getByTestId('results-search-clear').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  expect(routes.requests.at(-1).q).toBe('');
  await expect(page.getByTestId('results-search')).toHaveValue('');
});

test('356 无匹配时在结果列表位置给空态与可操作清空入口（不冒充批次无参与）', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset([]);
  await page.getByTestId('results-search').fill('不存在的画师');
  await expect(page.getByTestId('results-search-empty')).toBeVisible();
  await expect(page.getByTestId('results-search-empty')).toContainText('本批次没有匹配的画师');
  // 不是「批次无参与」空态：两个空态互斥，只有一个出现。
  await expect(page.getByTestId('results-empty')).toHaveCount(0);
  routes.setDataset(makeDataset(45));
  await page.getByTestId('results-empty-clear').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  await expect(page.getByTestId('results-search-empty')).toHaveCount(0);
});

test('359 被搜索过滤暂时隐藏的画师再次出现时保留原展开态', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('artist-group-head').first().click();
  await expect(page.getByTestId('artist-group').first()).toHaveAttribute('data-open', '1');
  routes.setDataset(makeDataset(1));
  await page.getByTestId('results-search').fill('画师001');
  await expect(page.getByTestId('artist-group')).toHaveCount(1);
  await expect(page.getByTestId('artist-group').first()).toHaveAttribute('data-open', '1');
  routes.setDataset(makeDataset(45));
  await page.getByTestId('results-search-clear').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  await expect(page.getByTestId('artist-group').first()).toHaveAttribute('data-open', '1');
});

test('360/361 多词查询原样发出（AND 由服务端执行）、不显示匹配画师数量', async ({ page }) => {
  const routes = await openResults(page);
  routes.reset();
  await page.getByTestId('results-search').fill('画师 001');
  await expect.poll(() => routes.requests.at(-1)?.q).toBe('画师 001');
  expect(routes.requests.at(-1)).toEqual({ page: 1, q: '画师 001', sources: '' });
  await expect(page.getByTestId('results-page')).not.toContainText('匹配画师');
  await expect(page.getByTestId('results-page')).not.toContainText('个匹配');
});
