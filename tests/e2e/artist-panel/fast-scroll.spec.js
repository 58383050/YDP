// M5 快速定位滑块 e2e（seq 122/1007）：几何（命中区 14px、可视宽 8px、悬停 12px、滑块下限 40px）、
// 拖动/点轨道与真实 scrollTop 双向同步、名称排序拖动浮窗（非字母数字不显示、非名称排序不显示）、
// 只滚侧栏列表（不牵动页面/瀑布流/勾选/排序）。
import { test, expect, shot, startM3Env, seedArtist, openPanel, rowKey, useDesktop, callSelection } from '../fixtures/m5-env.js';

const HIT_W = 14; // tokens.fastScroll.hitWidthPx
const THUMB_W = 8; // tokens.fastScroll.thumbWidthPx
const HOVER_W = 12; // tokens.fastScroll.hoverWidthPx
const MIN_THUMB_H = 40; // tokens.fastScroll.thumbMinPx

let env;
let anchors = [];

test.beforeAll(async () => {
  env = await startM3Env();
  // 40 位画师（名称排序稳定：A01…A40）→ 列表必然溢出，滑块与浮窗可判定
  anchors = await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      seedArtist(env, { name: `A${String(i + 1).padStart(2, '0')}`, accounts: [{ platform: 'p', accountUid: `fs-${i}` }] }),
    ),
  );
});

test.afterAll(async () => {
  await env.close();
});

async function openWithList(page) {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await expect(page.getByTestId('fast-track')).toBeVisible();
  return page.getByTestId('panel-list');
}

test('122/1007 滑块几何：轨道命中区 14px、可视宽 8px、悬停 12px、长度按下限与比例计算', async ({ page }) => {
  const list = await openWithList(page);
  const track = page.getByTestId('fast-track');
  const thumb = page.getByTestId('fast-track-thumb');
  const geom = await page.evaluate(() => {
    const track = document.querySelector('[data-testid="fast-track"]');
    const thumb = document.querySelector('[data-testid="fast-track-thumb"]');
    const list = document.querySelector('[data-testid="panel-list"]');
    return {
      trackWidth: track.getBoundingClientRect().width,
      thumbWidth: thumb.getBoundingClientRect().width,
      thumbHeight: thumb.getBoundingClientRect().height,
      scrollHeight: list.scrollHeight,
      clientHeight: list.clientHeight,
    };
  });
  expect(geom.trackWidth).toBe(HIT_W); // 命中区约 14px
  expect(geom.thumbWidth).toBe(THUMB_W); // 常态可视宽 8px
  // 过渡时长只有一处表示（tokens.layout.motionMs=150，G-CAND-527/422 锁定值）
  const durations = await thumb.evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(durations.split(',').map((s) => s.trim()).every((s) => s === '0.15s')).toBe(true);
  const ratio = (geom.clientHeight * geom.clientHeight) / geom.scrollHeight;
  expect(geom.thumbHeight).toBeCloseTo(Math.max(MIN_THUMB_H, ratio), 0);
  expect(geom.thumbHeight).toBeGreaterThanOrEqual(MIN_THUMB_H);
  // 悬停整条轨道 → 滑块变宽 12px
  await track.hover();
  await expect.poll(() => thumb.evaluate((el) => el.getBoundingClientRect().width)).toBe(HOVER_W);
  // 位置与真实 scrollTop 同步：先滚列表再读滑块位移
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => thumb.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(0);
  const top = await thumb.evaluate((el) => el.getBoundingClientRect().top);
  const trackTop = await track.evaluate((el) => el.getBoundingClientRect().top);
  expect(top - trackTop).toBeGreaterThan(0);
});

test('122/1007 拖动滑块连续移动列表；拖动时名称排序显示首位字符浮窗，非名称排序不显示', async ({ page }, info) => {
  const list = await openWithList(page);
  await callSelection(env, anchors[0].artistId, false); // 勾选起点归零（本用例断言不被滑块改动）
  const thumb = page.getByTestId('fast-track-thumb');
  const box = await thumb.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 260, box.y + box.height / 2 + 160, { steps: 8 });
  // 拖动中：名称排序且有可见行 → 首位字符浮窗
  const tooltip = page.getByTestId('fast-track-tooltip');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveText(/^[0-9A-Z]$/);
  const during = await list.evaluate((el) => el.scrollTop);
  expect(during).toBeGreaterThan(0);
  expect(await page.evaluate(() => getSelection().isCollapsed)).toBe(true);
  await shot(info, page, 'drag-without-text-selection');
  await page.mouse.up();
  await expect(tooltip).toHaveCount(0); // 松开即不残留
  // 只滚列表：页面与内容槽不动、勾选不变、排序不变
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.getByTestId(`artist-select-${rowKey(anchors[0].artistId)}`).isChecked()).toBe(false);
  expect(await page.getByTestId('panel-sort').inputValue()).toBe('name');
  // 非名称排序 → 拖动不显示浮窗
  await page.getByTestId('panel-sort').selectOption('date');
  const box2 = await thumb.boundingBox();
  await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2 + 40, { steps: 4 });
  await expect(page.getByTestId('fast-track-tooltip')).toHaveCount(0);
  await page.mouse.up();
});

test('122/1007 点击轨道空白按比例定位；定位不改勾选、不重排、不触发抓取', async ({ page }) => {
  const list = await openWithList(page);
  const track = page.getByTestId('fast-track');
  const box = await track.boundingBox();
  const writes = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`);
  });
  const before = await page.getByTestId('artist-rows').evaluate((el) => [...el.children].map((row) => row.dataset.testid));
  // 点轨道 85% 处（远低于滑块当前位置）→ 列表跳到接近底部
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.85);
  const state = await page.evaluate(() => {
    const list = document.querySelector('[data-testid="panel-list"]');
    return { top: list.scrollTop, max: list.scrollHeight - list.clientHeight };
  });
  expect(state.top).toBeGreaterThan(state.max * 0.6);
  expect(state.top).toBeLessThanOrEqual(state.max);
  // 不重排、不改勾选、不发写请求（虚拟滚动窗口随滚动移动；回到顶部恢复原序）
  const atBottom = await page.getByTestId('artist-rows').evaluate((el) => [...el.children].map((row) => row.dataset.testid));
  expect(atBottom.length).toBeGreaterThan(0);
  await list.evaluate((el) => {
    el.scrollTop = 0;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() =>
    page.getByTestId('artist-rows').evaluate((el) => [...el.children].map((row) => row.dataset.testid)),
  ).toEqual(before);
  expect(writes).toEqual([]);
  expect(await page.getByTestId(`artist-select-${rowKey(anchors[0].artistId)}`).isChecked()).toBe(false);
});

test('122 无溢出时不渲染滑块（不保留不可交互控件）', async ({ page }) => {
  const fresh = await startM3Env(); // 两位画师 → 列表不溢出
  try {
    await seedArtist(fresh, { name: 'A01', accounts: [{ platform: 'p', accountUid: 'tiny-1' }] });
    await seedArtist(fresh, { name: 'A02', accounts: [{ platform: 'p', accountUid: 'tiny-2' }] });
    await useDesktop(page);
    await page.goto(fresh.baseUrl);
    await openPanel(page, fresh);
    await expect(page.getByTestId('artist-row-a1')).toBeVisible();
    expect(await page.getByTestId('fast-track').count()).toBe(0);
  } finally {
    await page.goto('about:blank');
    await fresh.close();
  }
});

// seq 122：拖动结束只有一个出口（pointerup / pointercancel / 窗口失焦 / 组件销毁），
// 取消与销毁都不得留下半开状态或 window 残留回调。
test('122 拖动取消与销毁：pointercancel 结束拖动并注销监听；组件销毁后 window 无残留回调', async ({ page }) => {
  await page.addInitScript(() => {
    const tracked = ['pointermove', 'pointerup', 'pointercancel', 'blur'];
    const live = new Map(tracked.map((type) => [type, new Set()]));
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    window.addEventListener = function (type, fn, options) {
      if (live.has(type) && typeof fn === 'function') live.get(type).add(fn);
      return add(type, fn, options);
    };
    window.removeEventListener = function (type, fn, options) {
      if (live.has(type)) live.get(type).delete(fn);
      return remove(type, fn, options);
    };
    // 只数本组件注册的 window 回调：Vue 绑定方法名为 `bound onDragMove/onDragEnd`。
    // B05 M3 起 shell 顶栏也常驻 pointerup/pointercancel 监听（下拉/按压守卫），故过滤器收窄到
    // 拖动回调本身（bound onDrag*），与本用例「FastScroll 不留残留回调」的判定面一致。
    window.__winCount = (type) =>
      live.has(type) ? [...live.get(type)].filter((fn) => fn.name.startsWith('bound onDrag')).length : -1;
  });
  const list = await openWithList(page);
  const thumb = page.getByTestId('fast-track-thumb');
  const counts = () =>
    page.evaluate(() => ['pointermove', 'pointerup', 'pointercancel', 'blur'].map((type) => window.__winCount(type)));
  expect(await counts()).toEqual([0, 0, 0, 0]); // 未拖动时无监听
  const box = await thumb.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  expect(await counts()).toEqual([1, 1, 1, 1]);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 120, { steps: 5 });
  await expect(page.getByTestId('fast-track-tooltip')).toBeVisible();
  const during = await list.evaluate((el) => el.scrollTop);
  expect(during).toBeGreaterThan(0);
  // pointercancel：与 pointerup 共用同一个结束函数 → dragging=false（浮窗消失）、监听注销
  await thumb.evaluate((el) => el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true })));
  await expect(page.getByTestId('fast-track-tooltip')).toHaveCount(0);
  expect(await counts()).toEqual([0, 0, 0, 0]);
  const stopped = await list.evaluate((el) => el.scrollTop);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 240, { steps: 5 });
  expect(await list.evaluate((el) => el.scrollTop)).toBe(stopped); // 已注销，不再跟随指针
  await page.mouse.up();
  // 再次拖起后销毁组件（Esc 关侧栏）→ 销毁时走同一结束路径
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId('fast-track-tooltip')).toBeVisible();
  expect(await counts()).toEqual([1, 1, 1, 1]);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('artist-panel')).toHaveCount(0);
  expect(await counts()).toEqual([0, 0, 0, 0]);
  await page.mouse.up();
});
