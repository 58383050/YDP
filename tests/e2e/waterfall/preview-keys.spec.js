// B05 M4 e2e：预览内导航与键/轮前导门、四档缩放与旋转（seq 692/698/701）。
// 打开/取图/关闭/缺席族用例见 preview.spec.js（单文件 20 KB 上限按功能拆分）。
// 口径来源：方案 §6 断言；原件预览段 :9464—:9568 与工具条 :9573—:9688 的行为基线。

import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let ids;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  ids = await seedWaterfall(env);
});

test.afterAll(async () => {
  await env.close();
});

async function openHome(page) {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
}

async function openPreview(page, workId = ids.workIds[0]) {
  await page.locator(`[data-testid="waterfall-item-${workId}"]`).getByTestId('card-cover').click();
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
}

async function indexText(page) {
  return (await page.getByTestId('preview-index').textContent()).trim();
}

test('692 上一张/下一张严格按当前瀑布流顺序：首尾停住，不循环', async ({ page }) => {
  await openHome(page);
  const total = ids.workIds.length;
  await openPreview(page, ids.workIds[0]);
  expect(await indexText(page)).toBe(`1 / ${total}`);
  await page.waitForTimeout(550); // 键通道前导门

  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);

  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${total}`);

  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowLeft'); // 首张再向前：停住
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${total}`);

  // 直达末张再向后：停住
  await page.getByTestId('preview-close').click();
  await openPreview(page, ids.workIds[total - 1]);
  expect(await indexText(page)).toBe(`${total} / ${total}`);
  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`${total} / ${total}`);
});
test('698 固定别名 a/A/d/D 与可改键并存；未登记键不动作', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);

  await page.waitForTimeout(550);
  await page.keyboard.press('d'); // 固定别名：下一个
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${ids.workIds.length}`);

  await page.waitForTimeout(550);
  await page.keyboard.press('a'); // 固定别名：上一个
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${ids.workIds.length}`);

  // 原件负向清单：f/F 收藏不实现；q 等未登记键不动作（不新增按键）
  for (const key of ['f', 'F', 'q']) {
    await page.waitForTimeout(550);
    await page.keyboard.press(key);
    await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${ids.workIds.length}`);
  }

  // Escape 关闭（preview.close 默认绑定）
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
});
test('698 键/轮各持 500 ms 前导门：窗口内连按只走一步', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight'); // 同一 500 ms 窗口内：被门挡下
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${ids.workIds.length}`);
});
test('698/701 放大态（非 FitToPage）不换图；退出放大归零角度', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);

  // 旋转一次（90°），再进「原始」放大
  await page.getByTestId('preview-rotate').click();
  expect(await page.getByTestId('preview-image').evaluate((el) => el.style.transform)).toContain('rotate(90deg)');
  await page.getByTestId('preview-scale-Original').click();
  await expect(page.getByTestId('preview-canvas')).toHaveClass(/img_scale_scroll/);

  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowRight'); // 放大非 FitToPage：不换图
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${ids.workIds.length}`);
  await page.mouse.wheel(0, 300); // 滚轮通道同样被守卫拦下
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${ids.workIds.length}`);

  await page.getByTestId('preview-zoom-out').click();
  await expect(page.getByTestId('preview-canvas')).toHaveClass(/img_scale_normal/);
  expect(await page.getByTestId('preview-image').evaluate((el) => el.style.transform)).toContain('rotate(0deg)');

  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowRight'); // 退出放大后恢复导航
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${ids.workIds.length}`);
});
test('701 四档缩放按原件 scaleImgStyleMap 取值', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const img = page.getByTestId('preview-image');

  await page.getByTestId('preview-scale-FitToWidth').click();
  expect(await img.evaluate((el) => ({ w: el.style.width, mw: el.style.maxWidth }))).toEqual({ w: '100vw', mw: '' });

  await page.getByTestId('preview-scale-FitToHeight').click();
  expect(await img.evaluate((el) => ({ h: el.style.height, mh: el.style.maxHeight }))).toEqual({ h: '100vh', mh: '' });

  await page.getByTestId('preview-scale-FitToPage').click();
  expect(await img.evaluate((el) => ({ mw: el.style.maxWidth, mh: el.style.maxHeight }))).toEqual({
    mw: '100vw',
    mh: '100vh',
  });

  await page.getByTestId('preview-scale-Original').click();
  expect(await img.evaluate((el) => ({ w: el.style.width, h: el.style.height, mw: el.style.maxWidth }))).toEqual({
    w: '',
    h: '',
    mw: '',
  });
});

// 701-b（施工整改 r1 · F-2）：放大拖动位移是视觉瞬态——退出放大与角度归零同一写点归零；
// 同时回归 698：Original 档放大态仍禁止换图（切图不再重置档位也未放宽该守卫）。
test('701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const total = ids.workIds.length;
  const img = page.getByTestId('preview-image');
  await expect(img).toBeVisible();

  await page.getByTestId('preview-scale-FitToPage').click();
  await expect(page.getByTestId('preview-canvas')).toHaveClass(/img_scale_scroll/);

  await page.waitForTimeout(550); // 键通道前导门
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);
  // 切图后仍是 FitToPage 放大态（档位未被重置为 Original，放大也未退出）
  await expect(page.getByTestId('preview-scale-FitToPage')).toHaveClass(/pt_btn--active/);
  await expect(page.getByTestId('preview-canvas')).toHaveClass(/img_scale_scroll/);

  // 滚轮通道（独立前导门）同样放行
  await page.mouse.wheel(0, 300);
  await expect(page.getByTestId('preview-index')).toHaveText(`3 / ${total}`);
});
// S-01（整改 r2）：请求生命周期闭合——切图后旧请求的迟到失败不得污染当前图；
// 关闭销毁后迟到的成功不得新建无人 revoke 的 blob URL。706 的服务端继续获取不受影响（不 abort）。
test('701-b 退出放大归零位移与角度；Original 放大态仍禁止换图', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const total = ids.workIds.length;
  const img = page.getByTestId('preview-image');
  await expect(img).toBeVisible();

  // 进放大（FitToPage）后拖动 80/60 px
  await page.getByTestId('preview-scale-FitToPage').click();
  // 2 px 种子的缩略图命中区过小，直接在图像元素上派发同型鼠标事件（走的仍是组件自己的
  // onMouseDown/onMouseMove/endDrag 三个处理器，不绕过拖动逻辑）
  const box = await img.boundingBox();
  await img.evaluate(
    (el, { x, y }) => {
      el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y }));
      window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x + 80, clientY: y + 60 }));
      window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    },
    { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) },
  );
  expect(await img.evaluate((el) => el.style.transform)).toContain('translate(80px, 60px)');

  await page.getByTestId('preview-rotate').click(); // 带一个角度，验证角度与位移同一写点归零
  expect(await img.evaluate((el) => el.style.transform)).toContain('rotate(90deg)');

  await page.getByTestId('preview-zoom-out').click();
  await expect(page.getByTestId('preview-canvas')).toHaveClass(/img_scale_normal/);
  const tf = await img.evaluate((el) => el.style.transform);
  expect(tf).toContain('rotate(0deg)');
  expect(tf).toContain('translate(0px, 0px)'); // 无残留位移

  // 回归 698 契约：Original 档放大态仍不换图
  await page.getByTestId('preview-scale-Original').click();
  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`1 / ${total}`);
});
// S-01（整改 r3）：资格按「请求代号」而非「card 身份」——A→B→A 回到同一张卡不是同一代请求，
// 旧代的迟到失败／成功都不得提交（不改提示、不替换当前图、不新建未回收 URL）。
test('698 持续输入只放行首发，静默 500 ms 后恢复放行', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const total = ids.workIds.length;

  await page.keyboard.press('ArrowRight'); // 首发：放行
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);

  await page.waitForTimeout(400);
  await page.keyboard.press('ArrowRight'); // 窗口内：不放行，且把静默窗口重设为此刻 +500ms
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight'); // 距上一次 200ms：仍关门（固定节流会在此放行）
  await page.waitForTimeout(100);
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);

  await page.waitForTimeout(700); // 最后一次事件后静默 ≥500ms：重新武装
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`3 / ${total}`);
});
test('698 混合键序列：无动作键同样重设静默窗口，静默 500 ms 后恢复导航', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const total = ids.workIds.length;

  await page.keyboard.press('ArrowRight'); // 首发：导航
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);

  await page.waitForTimeout(400);
  await page.keyboard.press('q'); // 无动作键：不导航，但把静默窗口重设到此刻 +500ms
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight'); // 距上一次 keyup 仅 200ms：不得导航
  await page.waitForTimeout(150);
  await expect(page.getByTestId('preview-index')).toHaveText(`2 / ${total}`);

  await page.waitForTimeout(700); // 最后一次 keyup 后静默 ≥500ms：重新武装
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('preview-index')).toHaveText(`3 / ${total}`);
});
