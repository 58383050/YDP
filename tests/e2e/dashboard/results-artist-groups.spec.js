// B04 M5 成果页画师分组与「其他来源」端到端（331—347、SUP-08）。
// 分组顺序/参与集合来自载荷（服务端 results.js 决定）；此处断言客户端不重排、不增列、
// 默认收起、多开与独立收起、低频来源分组的存在条件/排序/父组继承/子详情互不串用。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

// 低频来源场景：三位画师分别只有主来源、单低频、双低频（331/332/334/335/340）。
const OTHER_DATASET = [
  { artistId: 201, name: '仅主来源', participated: ['Y', 'P'] },
  { artistId: 202, name: '单低频', participated: ['Y', 'K'] },
  { artistId: 203, name: '双低频', participated: ['Y', 'K', 'S'] },
  { artistId: 204, name: '零新增', participated: ['P'] },
];

async function openResults(page, options) {
  const routes = await installResultsRoutes(page, options);
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('results-page')).toBeVisible();
  return routes;
}

test('341/342/430 总览在最上、按画师分组在其次，总览随页面滚走不常驻', async ({ page }) => {
  await openResults(page);
  const kpi = await page.getByTestId('batch-kpi').boundingBox();
  const first = await page.getByTestId('artist-group').first().boundingBox();
  expect(first.y).toBeGreaterThan(kpi.y + kpi.height);
  // 430：滚动后总览离开可视区，且不是 sticky/fixed。
  const position = await page.getByTestId('batch-kpi').evaluate((el) => getComputedStyle(el).position);
  expect(position).toBe('static');
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 500; });
  await expect.poll(async () => (await page.getByTestId('batch-kpi').boundingBox()).y).toBeLessThan(kpi.y - 100);
});

test('343 初次进入每组只显示可信摘要，点击标题才展开完整来源', async ({ page }) => {
  await openResults(page);
  const first = page.getByTestId('artist-group').first();
  await expect(first).toHaveAttribute('data-open', '0');
  await expect(first.getByTestId('artist-group-body')).toHaveCount(0);
  const summary = first.getByTestId('artist-group-summary');
  await expect(summary).toContainText('新收录图片页');
  await expect(summary).toContainText('完整收录作品');
  await expect(summary).toContainText('部分收录作品');
  await first.getByTestId('artist-group-head').click();
  await expect(first).toHaveAttribute('data-open', '1');
  await expect(first.getByTestId('artist-source')).toHaveCount(2);
});

test('344/345 多画师同时展开；再次点击同一画师只收起自身', async ({ page }) => {
  await openResults(page);
  const groups = page.getByTestId('artist-group');
  await groups.nth(0).getByTestId('artist-group-head').click();
  await groups.nth(1).getByTestId('artist-group-head').click();
  await expect(groups.nth(0)).toHaveAttribute('data-open', '1');
  await expect(groups.nth(1)).toHaveAttribute('data-open', '1');
  await groups.nth(0).getByTestId('artist-group-head').click();
  await expect(groups.nth(0)).toHaveAttribute('data-open', '0');
  await expect(groups.nth(1)).toHaveAttribute('data-open', '1');
});

test('346/347 顺序沿用载荷稳定顺序；只列真实参与画师，零新增者也保留', async ({ page }) => {
  await openResults(page);
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  const names = await page.getByTestId('artist-group-name').allTextContents();
  expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
  expect(names.at(-1)).toBe('画师020');
  await expect(page.getByTestId('artist-group-sources').first()).toHaveText('Y / P');
});

test('331/332/333/334 其他来源组：有真实低频才出现、默认收起、无低频整组不渲染', async ({ page }) => {
  await openResults(page, { dataset: OTHER_DATASET });
  const groups = page.getByTestId('artist-group');
  await expect(groups).toHaveCount(4);
  // 334：仅主来源的画师不出现空「其他来源」组。必须先展开父组，否则 body 未渲染，
  // 「空组隐藏」条件不可达（一审/二审 E03：折叠态下的 count=0 不能证明该义务）。
  await groups.nth(0).getByTestId('artist-group-head').click();
  await groups.nth(3).getByTestId('artist-group-head').click();
  await expect(groups.nth(0).getByTestId('artist-group-body')).toBeVisible();
  await expect(groups.nth(3).getByTestId('artist-group-body')).toBeVisible();
  await expect(groups.nth(0).getByTestId('artist-source')).not.toHaveCount(0);
  await expect(groups.nth(3).getByTestId('artist-source')).not.toHaveCount(0);
  await expect(groups.nth(0).getByTestId('other-sources')).toHaveCount(0);
  await expect(groups.nth(3).getByTestId('other-sources')).toHaveCount(0);
  // 333：有真实低频时默认收起，只显示标题与可核实来源数。
  await groups.nth(1).getByTestId('artist-group-head').click();
  const other = groups.nth(1).getByTestId('other-sources');
  await expect(other).toHaveAttribute('data-open', '0');
  await expect(other.getByTestId('other-sources-body')).toBeHidden();
  await expect(other.getByTestId('other-sources-count')).toHaveText('1');
});

test('335/340 组内逐源纵向一行一个，按登记稳定顺序（D 先于 K/S）', async ({ page }) => {
  await openResults(page, { dataset: OTHER_DATASET });
  const group = page.getByTestId('artist-group').nth(2);
  await group.getByTestId('artist-group-head').click();
  await group.getByTestId('other-sources-header').click();
  const rows = group.getByTestId('other-source-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('K');
  await expect(rows.nth(1)).toContainText('S');
  const a = await rows.nth(0).boundingBox();
  const b = await rows.nth(1).boundingBox();
  expect(Math.abs(a.x - b.x)).toBeLessThan(1); // 同一列
  expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1); // 纵向逐行
});

test('336/337/338 低频来源详情可同时展开，再次点击只收自身，子详情不跨画师继承', async ({ page }) => {
  await openResults(page, { dataset: OTHER_DATASET });
  const groups = page.getByTestId('artist-group');
  await groups.nth(2).getByTestId('artist-group-head').click();
  await groups.nth(2).getByTestId('other-sources-header').click();
  const rows = groups.nth(2).getByTestId('other-source-row');
  await rows.nth(0).click();
  await rows.nth(1).click();
  await expect(groups.nth(2).getByTestId('other-source-detail')).toHaveCount(2);
  await rows.nth(0).click();
  await expect(groups.nth(2).getByTestId('other-source-detail')).toHaveCount(1);
  // 338：换到另一位有低频来源的画师，子详情从收起开始（不继承上一位的展开）。
  await groups.nth(1).getByTestId('artist-group-head').click();
  await expect(groups.nth(1).getByTestId('other-sources')).toHaveAttribute('data-open', '1');
  await expect(groups.nth(1).getByTestId('other-source-detail')).toHaveCount(0);
});

test('339 父组开合跨画师继承（单一会话值），子详情仍各自收起', async ({ page }) => {
  await openResults(page, { dataset: OTHER_DATASET });
  const groups = page.getByTestId('artist-group');
  await groups.nth(1).getByTestId('artist-group-head').click();
  await groups.nth(1).getByTestId('other-sources-header').click();
  await expect(groups.nth(1).getByTestId('other-sources')).toHaveAttribute('data-open', '1');
  await groups.nth(2).getByTestId('artist-group-head').click();
  await expect(groups.nth(2).getByTestId('other-sources')).toHaveAttribute('data-open', '1');
  await groups.nth(2).getByTestId('other-sources-header').click();
  await expect(groups.nth(1).getByTestId('other-sources')).toHaveAttribute('data-open', '0');
});

test('SUP-08 翻页后返回原页，该页此前展开的画师组全部收起', async ({ page }) => {
  await openResults(page);
  const groups = page.getByTestId('artist-group');
  await groups.nth(0).getByTestId('artist-group-head').click();
  await groups.nth(1).getByTestId('artist-group-head').click();
  await expect(groups.nth(0)).toHaveAttribute('data-open', '1');
  // SUP-08：离开第 1 页前滚到非顶部并记下位置（DECISION_LEDGER.md:100「返回不强制定位到顶部」）。
  const scroller = page.getByTestId('results-scroll');
  await scroller.evaluate((el) => { el.scrollTop = 260; });
  const leftAt = await scroller.evaluate((el) => el.scrollTop);
  expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
  // 直接派发真实 DOM click（不经 Playwright 自动 scrollIntoView，避免点击前把 260 改成末页位置）。
  await page.getByTestId('results-page-2').evaluate((el) => el.click());
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '2');
  await page.getByTestId('results-page-1').evaluate((el) => el.click());
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '1');
  // 返回已访问过的原页不强制置顶：恢复离开时的滚动位置（≠0）。
  const backAt = await scroller.evaluate((el) => el.scrollTop);
  expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
  expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
  await expect(groups.nth(0)).toHaveAttribute('data-open', '0');
  await expect(groups.nth(1)).toHaveAttribute('data-open', '0');
  // 同页语义不变：返回后仍可再次多开。
  await groups.nth(0).getByTestId('artist-group-head').click();
  await groups.nth(1).getByTestId('artist-group-head').click();
  await expect(groups.nth(0)).toHaveAttribute('data-open', '1');
  await expect(groups.nth(1)).toHaveAttribute('data-open', '1');
});

test('384 已展开画师的可信成果在后台刷新后原位更新', async ({ page }) => {
  const routes = await openResults(page);
  const first = page.getByTestId('artist-group').first();
  await first.getByTestId('artist-group-head').click();
  await expect(first.getByTestId('artist-source')).toHaveCount(2);
  const changed = [{ artistId: 101, name: '画师001', participated: ['Y', 'P', 'D'] }];
  routes.setDataset(changed);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(first.getByTestId('artist-source')).toHaveCount(3);
  await expect(first).toHaveAttribute('data-open', '1');
});
