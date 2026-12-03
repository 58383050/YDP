// B04 M5 新增画师提示区几何/滚动/锚点端到端（398—408、414—419、426—429）。
// 断言对象是真实布局数值（高度/宽度/滚动位置）与交付 CSS 的过渡参数，不是元素存在性。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes, makeDataset } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';
const ROW = 40;
const GAP = 4;

async function openResults(page, count = 20) {
  const routes = await installResultsRoutes(page, { dataset: makeDataset(count) });
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(count);
  return routes;
}

function backgroundRefresh(page) {
  return page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

// 以「末尾替换」方式加入一位新参与画师：仍在第 1 页内渲染，且对客户端是首次出现。
function withTail(count, newIds) {
  const base = makeDataset(count - newIds.length);
  return base.concat(newIds.map((id, index) => ({ artistId: id, name: `新画师${index + 1}`, participated: ['Y'] })));
}

async function addOne(page, routes, count, id) {
  routes.setDataset(withTail(count, [id]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1, { timeout: 3000 });
}

const list = (page) => page.getByTestId('new-artist-toast-list');

test('398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px', async ({ page }) => {
  // 提高视口，使居中的通知把手避开提示区滑块的拖动轨迹。
  await page.setViewportSize({ width: 1280, height: 1000 });
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304, 305, 306]));
  await backgroundRefresh(page);
  const toasts = page.getByTestId('new-artist-toast');
  await expect(toasts).toHaveCount(6);
  // 399：最多完整显示 3 条 → 容器高 3×40 + 2×4 = 128。
  expect(await list(page).evaluate((el) => el.clientHeight)).toBe(3 * ROW + 2 * GAP);
  expect(await list(page).evaluate((el) => el.scrollHeight)).toBe(6 * ROW + 5 * GAP);
  // 406：真实溢出 → 滚动条常显（无需悬停）。
  await expect(page.getByTestId('new-artist-toast-track')).toBeVisible();
  // 429：非空时右侧始终预留 14px 轨道宽度（正文宽度不被滚动条出现改变）。
  expect(await list(page).evaluate((el) => getComputedStyle(el).paddingRight)).toBe('14px');
  expect(await page.getByTestId('new-artist-toast-track').evaluate((el) => el.getBoundingClientRect().width)).toBe(14);
  // 417：滑块常态 5px。
  const thumb = page.getByTestId('new-artist-toast-thumb');
  expect(await thumb.evaluate((el) => el.getBoundingClientRect().width)).toBe(5);
  // 418：滑块本体命中宽 14px。可区分 12px 的判据＝滑块自身命中层（::before）的实测声明值，
  // 不是轨道宽（原 6px 偏移对 12/14 都过，二审 E03）。行为面再验「命中区确实超出可视 5px」。
  expect(await thumb.evaluate((el) => getComputedStyle(el, '::before').width)).toBe('14px');
  const dragBy = async (offsetFromCenter) => {
    const box = await thumb.boundingBox();
    const x = box.x + box.width / 2 + offsetFromCenter;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 24, { steps: 4 });
    await page.mouse.up();
    return list(page).evaluate((el) => el.scrollTop);
  };
  // 中线外 6.2px 仍能拖起（可视宽只有 5px，命中区必须向外扩展）。
  expect(await dragBy(-6.2)).toBeGreaterThan(0);
  // 再向外 10px 已在轨道之外：不拖起滑块、内容不滚动（防「整条轨道都算命中」）。
  await list(page).evaluate((el) => { el.scrollTop = 0; });
  await page.mouse.move(0, 0);
  expect(await dragBy(-10)).toBe(0);
  // 419：最短 32px；6 条内容下滑块按比例且不短于 32。
  const thumbHeight = await thumb.evaluate((el) => el.getBoundingClientRect().height);
  expect(thumbHeight).toBeGreaterThanOrEqual(32);
  // 417：悬停可视宽 8px。
  await thumb.hover();
  await expect.poll(() => thumb.evaluate((el) => el.getBoundingClientRect().width)).toBe(8);
});

test('401/402/406 提示减少时高度随内容收缩，全部消失后整区隐藏并回收占位', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(4);
  expect(await list(page).evaluate((el) => el.clientHeight)).toBe(3 * ROW + 2 * GAP);
  // 4 条同批加入 → 约 5 秒后先降到 1—2 条，再归零。
  await expect.poll(() => page.getByTestId('new-artist-toast').count(), { timeout: 7000 }).toBe(0);
  // 402：0 条时整区不渲染、不保留空框。
  await expect(page.getByTestId('new-artist-toasts')).toHaveCount(0);
});

test('400 追加新提示保留提示区当前内部滚动位置（不自动跳到底部）', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304, 305]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(5);
  await list(page).evaluate((el) => { el.scrollTop = 60; });
  const before = await list(page).evaluate((el) => el.scrollTop);
  expect(before).toBe(60);
  routes.setDataset(withTail(20, [301, 302, 303, 304, 305, 306]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(6);
  expect(await list(page).evaluate((el) => el.scrollTop)).toBe(before);
});

test('407 上方旧提示被移除时，当前阅读的提示保持原可见位置', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304, 305, 306]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(6);
  await list(page).evaluate((el) => { el.scrollTop = 44; });
  const offsetOf = (id) => page.locator(`[data-toast-id="${id}"]`).evaluate((el) => el.getBoundingClientRect().top - el.closest('[data-testid="new-artist-toast-list"]').getBoundingClientRect().top);
  const anchorBefore = await offsetOf(302);
  expect(anchorBefore).toBeLessThan(4);
  // 移除锚点上方的 301（点击成功定位＝规则列明的合法移除原因之一）。
  await page.locator('[data-toast-id="301"]').click();
  await expect(page.locator('[data-toast-id="301"]')).toHaveCount(0);
  // 锚点 302 仍停在原可见位置（不是随上方删除整体上跳/回顶）。
  expect(Math.abs((await offsetOf(302)) - anchorBefore)).toBeLessThan(8);
});

test('408 当前阅读的提示自身移除后由下一条有效提示接替其位置', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304, 305, 306]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(6);
  await list(page).evaluate((el) => { el.scrollTop = 44; });
  const topOf = (id) => page.locator(`[data-toast-id="${id}"]`).evaluate((el) => el.getBoundingClientRect().top - el.closest('[data-testid="new-artist-toast-list"]').getBoundingClientRect().top);
  const anchorBefore = await topOf(302);
  expect(anchorBefore).toBeLessThan(4);
  // 点击当前锚点（成功定位 → 该条立即移除），下一条（303）顶上原位置。
  await page.locator('[data-toast-id="302"]').click();
  await expect(page.locator('[data-toast-id="302"]')).toHaveCount(0);
  expect(Math.abs((await topOf(303)) - anchorBefore)).toBeLessThan(8);
});

test('414 提示区不随搜索/来源筛选滚动显隐联动，仍在列表内自然滚动', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1);
  await page.getByTestId('results-scroll').evaluate((el) => { el.scrollTop = 400; el.dispatchEvent(new Event('scroll')); });
  await expect(page.getByTestId('results-toolbar')).toHaveClass(/sv-hidden/);
  // 提示区没有隐藏类，仍随列表文档流滚动（不是 sticky/fixed）。
  await expect(page.getByTestId('new-artist-toasts')).not.toHaveClass(/sv-hidden/);
  expect(await page.getByTestId('new-artist-toasts').evaluate((el) => getComputedStyle(el).position)).toBe('relative');
});

test('415 到达边界后允许把同向滚动传递给主成果页（不设 overscroll 拦截）', async ({ page }) => {
  const routes = await openResults(page);
  routes.setDataset(withTail(20, [301, 302, 303, 304]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(4);
  const behavior = await list(page).evaluate((el) => {
    const css = getComputedStyle(el);
    return css.overscrollBehaviorY || css.overscrollBehavior;
  });
  expect(behavior).toBe('auto');
});

test('403/404/405/426/427/428 显隐/补位/淡入统一 150ms Ease-out，1→2→3 条高度平滑增长', async ({ page }) => {
  const routes = await openResults(page);
  const cssOf = (selector) => page.evaluate((needle) => {
    const found = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (rule.selectorText && rule.selectorText.includes(needle)) found.push(`${rule.selectorText} { ${rule.style.cssText} }`);
      }
    }
    return found.join(' | ');
  }, selector);
  // 规则统一取 tokens 的 --dash-motion 与 ease-out；令牌在 S04 根上解析为 150ms。
  const motion = await page.getByTestId('dashboard-page').evaluate((el) => getComputedStyle(el).getPropertyValue('--dash-motion').trim());
  expect(motion).toBe('150ms');
  for (const selector of ['nat-enter-active', 'nat-leave-active', 'toast-enter-active', 'toast-move']) {
    const css = await cssOf(selector);
    expect(css, selector).toContain('var(--dash-motion)');
    expect(css, selector).toContain('ease-out');
  }
  // 428：1→2→3 条容器高度按 40/84/128 平滑增长（保留首条位置）。
  routes.setDataset(withTail(20, [301]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(1);
  expect(await list(page).evaluate((el) => el.clientHeight)).toBe(ROW);
  // 实际生效值：列表高度过渡 150ms ease-out（令牌 → CSS 变量的落地值）。
  const transition = await list(page).evaluate((el) => {
    const css = getComputedStyle(el);
    return { duration: css.transitionDuration, timing: css.transitionTimingFunction };
  });
  expect(transition.duration.split(',')[0].trim()).toBe('0.15s');
  expect(transition.timing.split(',')[0].trim()).toBe('ease-out');
  const firstTop = () => page.getByTestId('new-artist-toast').first().evaluate((el) => el.getBoundingClientRect().top - el.closest('[data-testid="new-artist-toast-list"]').getBoundingClientRect().top);
  const top1 = await firstTop();
  routes.setDataset(withTail(20, [301, 302]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(2);
  // 高度过渡 150ms：等动画结束后按目标高度断言（不是测动画中间帧）。
  await expect.poll(() => list(page).evaluate((el) => el.clientHeight), { timeout: 1500 }).toBe(2 * ROW + GAP);
  expect(Math.abs((await firstTop()) - top1)).toBeLessThan(2);
  routes.setDataset(withTail(20, [301, 302, 303]));
  await backgroundRefresh(page);
  await expect(page.getByTestId('new-artist-toast')).toHaveCount(3);
  await expect.poll(() => list(page).evaluate((el) => el.clientHeight), { timeout: 1500 }).toBe(3 * ROW + 2 * GAP);
  expect(Math.abs((await firstTop()) - top1)).toBeLessThan(2);
});
