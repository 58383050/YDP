// B04 M5 成果页来源筛选端到端（362—377）：候选来源、多选 OR 请求、全部来源互斥与自动回归、
// 计数文案与位置、窄屏换行、无最大高度/无内部滚动、不显示匹配画师数量。
// 客户端义务＝把选择如实变成 sources 查询并渲染计数；匹配结果集属服务端（integration 覆盖）。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

async function openResults(page, options) {
  const routes = await installResultsRoutes(page, options);
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  return routes;
}

test('366/376 首次进入默认「全部来源」：全部按钮选中、计数显示「全部来源」、请求不带 sources', async ({ page }) => {
  const routes = await openResults(page);
  await expect(page.getByTestId('results-source-all')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('results-source-count')).toHaveText('全部来源');
  expect(routes.requests[0].sources).toBe('');
  // 362：候选只含已验收来源（Y/P/D/K 四个真实登记项）。
  await expect(page.getByTestId('results-source-filter').locator('.rsf__chip')).toHaveCount(5);
});

test('367/373 具体来源与「全部」互斥，计数显示已选个数', async ({ page }) => {
  const routes = await openResults(page);
  routes.reset();
  await page.getByTestId('results-source-Y').click();
  await expect(page.getByTestId('results-source-all')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('results-source-Y')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y');

  await page.getByTestId('results-source-P').click();
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 2 个来源');
  // 363/364：多选＝OR，两个来源一次带齐（不拆成两次请求）。
  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y,P');
});

test('368 取消最后一个具体来源后自动回到「全部来源」', async ({ page }) => {
  const routes = await openResults(page);
  await page.getByTestId('results-source-Y').click();
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
  routes.reset();
  await page.getByTestId('results-source-Y').click();
  await expect(page.getByTestId('results-source-all')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('results-source-count')).toHaveText('全部来源');
  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('');
});

test('374/369/370 计数在标题右侧、筛选在搜索框下一行、两者随滚动同步显隐', async ({ page }) => {
  await openResults(page);
  const title = page.locator('.rsf__title');
  const count = page.getByTestId('results-source-count');
  const titleBox = await title.boundingBox();
  const countBox = await count.boundingBox();
  // 374：计数在标题右侧且同一行（基线行高内）。
  expect(countBox.x).toBeGreaterThan(titleBox.x + titleBox.width - 1);
  expect(Math.abs(countBox.y - titleBox.y)).toBeLessThan(8);
  // 369：来源筛选整体位于搜索框下方一行（不与搜索框并排）。
  const searchBox = await page.getByTestId('results-search-bar').boundingBox();
  const filterBox = await page.getByTestId('results-source-filter').boundingBox();
  expect(filterBox.y).toBeGreaterThanOrEqual(searchBox.y + searchBox.height);
  // 370：下滑隐藏、上滑立即重现（同一 sv-hidden 类，与搜索栏同组）。
  const scroll = page.getByTestId('results-scroll');
  await scroll.evaluate((el) => { el.scrollTop = 400; el.dispatchEvent(new Event('scroll')); });
  await expect(page.getByTestId('results-toolbar')).toHaveClass(/sv-hidden/);
  await scroll.evaluate((el) => { el.scrollTop = 200; el.dispatchEvent(new Event('scroll')); });
  await expect(page.getByTestId('results-toolbar')).not.toHaveClass(/sv-hidden/);
});

test('371/375/372 窄屏来源按钮与计数自动换行，区域不限高、无内部滚动', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 800 });
  // 八个已验收来源（真实登记可扩展）：430px 下必然折行，验证的是「随可用宽度换行」而非凑数。
  const eight = ['Y', 'P', 'D', 'K', 'S', 'G', 'E', 'F'].map((key) => ({ key }));
  await openResults(page, { sourceOptions: eight });
  const chips = page.locator('.rsf__chips .rsf__chip');
  const boxes = [];
  for (let i = 0; i < 9; i += 1) boxes.push(await chips.nth(i).boundingBox());
  const rows = new Set(boxes.map((box) => Math.round(box.y)));
  // 371：9 个来源按钮在 430px 下必然换行（至少两行），不是单行横向滚动。
  expect(rows.size).toBeGreaterThan(1);
  // 375：标题行允许换行（flex-wrap），计数文本不被截断/省略。
  // 先在宽屏选完 8 个来源，随后缩窄检验计数折行。窄屏切源时工具栏会随列表滚动暂时收起。
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const key of ['Y', 'P', 'D', 'K', 'S', 'G', 'E', 'F']) {
    await page.getByTestId(`results-source-${key}`).click();
  }
  await expect(page.getByTestId('results-source-count')).toHaveText('已选 8 个来源');
  const head = await page.locator('.rsf__head').evaluate((el) => {
    const css = getComputedStyle(el);
    const count = el.querySelector('[data-testid="results-source-count"]');
    return {
      wrap: css.flexWrap,
      whiteSpace: getComputedStyle(count).whiteSpace,
      truncated: count.scrollWidth > count.clientWidth + 1,
      text: count.textContent,
    };
  });
  expect(head.wrap).toBe('wrap');
  expect(head.whiteSpace).not.toBe('nowrap');
  expect(head.truncated).toBe(false);
  expect(head.text).toBe('已选 8 个来源');
  // 真实极窄宽度下计数确实落到标题下一行（不是被裁掉）。
  await page.setViewportSize({ width: 150, height: 800 });
  await page.waitForTimeout(100);
  const titleBox = await page.locator('.rsf__title').boundingBox();
  const countBox = await page.getByTestId('results-source-count').boundingBox();
  expect(countBox.y).toBeGreaterThan(titleBox.y + 2);
  // 372：筛选区不设最大高度、无内部滚动。
  const style = await page.locator('.rsf__chips').evaluate((el) => {
    const css = getComputedStyle(el);
    return { maxHeight: css.maxHeight, overflowY: css.overflowY };
  });
  expect(style.maxHeight).toBe('none');
  expect(style.overflowY).not.toBe('auto');
  expect(style.overflowY).not.toBe('scroll');
});

test('377 不显示匹配画师数量或「匹配数/参与总数」提示', async ({ page }) => {
  await openResults(page);
  await page.getByTestId('results-search').fill('画师');
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  await expect(page.getByTestId('results-page')).not.toContainText('匹配画师');
  await expect(page.getByTestId('results-page')).not.toContainText('位匹配');
  await expect(page.getByTestId('results-page')).not.toContainText('/45');
});
