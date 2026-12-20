// B05 M2 e2e：REQ-D019-1 卡片旋转按钮（断言 7 前半：实时 +90°、只改显示不写盘）。
// 角度单一事实＝WW/PVM:rotationState（preview-model.js）；下载时角度附着（断言 8 后半）随 M4
// 下载执行链（@B06/@B05/M4），本面不断言落盘。重启后角度归零＝「只改显示」的反向证据。
import sharp from 'sharp';
import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  await seedWaterfall(env, { linkLocalVersions: true, localOwned: 0 });
});

test.afterAll(async () => {
  await env.close();
});

test('REQ-D019-1 断言7：卡片旋转按钮实时 +90°，只改显示不写盘', async ({ page }) => {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  const item = page.locator('[data-testid^="waterfall-item-"]').first();
  await item.hover();
  // 初始无旋转（transform 为 none）
  await expect(item.getByTestId('card-cover')).toHaveCSS('transform', 'none');
  // 一次旋转：实时 +90°（matrix(0,1,-1,0,0,0)＝rotate(90deg) 的计算形态）
  await item.getByTestId('card-rotate').click();
  await expect(item.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
  // 二次旋转：180°（matrix(-1, 0, 0, -1, 0, 0)）
  await item.getByTestId('card-rotate').click();
  await expect(item.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
  // 只改显示：重启（重载）后角度归零；服务端无任何角度写入（ui-prefs 白名单无旋转键，锚点不变）
  const anchorBefore = await page.evaluate(async () => (await (await fetch('/api/ui-prefs/waterfall_anchor')).json()).value);
  await page.reload();
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  await expect(
    page.locator('[data-testid^="waterfall-item-"]').first().getByTestId('card-cover'),
  ).toHaveCSS('transform', 'none');
  const anchorAfter = await page.evaluate(async () => (await (await fetch('/api/ui-prefs/waterfall_anchor')).json()).value);
  expect(anchorAfter).toBe(anchorBefore);
});

// 冻结原件 :2469 mdiRotateRight path（与「查看大图」菜单同一图形；测试侧独立转录，不读实现）。
const MDI_ROTATE_RIGHT =
  'M16.89,15.5L18.31,16.89C19.21,15.73 19.76,14.39 19.93,13H17.91C17.77,13.87 17.43,14.72 16.89,15.5M13,17.9V19.92C14.39,19.75 15.74,19.21 16.9,18.31L15.46,16.87C14.71,17.41 13.87,17.76 13,17.9M19.93,11C19.76,9.61 19.21,8.27 18.31,7.11L16.89,8.53C17.43,9.28 17.77,10.13 17.91,11M15.55,5.55L11,1V4.07C7.06,4.56 4,7.92 4,12C4,16.08 7.05,19.44 11,19.93V17.91C8.16,17.43 6,14.97 6,12C6,9.03 8.16,6.57 11,6.09V10L15.55,5.55Z';

test('REQ-D019-1 全白与全黑封面均使用白色旋转图标及原件遮罩', async ({ page }, testInfo) => {
  for (const background of ['white', 'black']) {
    const body = await sharp({ create: { width: 80, height: 60, channels: 3, background } }).png().toBuffer();
    await page.route('**/api/cover/*', (route) => route.fulfill({ contentType: 'image/png', body }));
    await page.goto(env.baseUrl);
    const item = page.locator('[data-testid^="waterfall-item-"]').first();
    await item.hover();
    await expect.poll(() => item.getByTestId('card-cover').evaluate((img) => img.naturalWidth)).toBe(80);
    const btn = item.getByTestId('card-rotate');
    await expect(btn.locator('svg path')).toHaveAttribute('d', MDI_ROTATE_RIGHT);
    await expect(btn).toHaveAttribute('aria-label', '旋转');
    await expect(btn).toHaveCSS('color', 'rgb(255, 255, 255)');
    const actions = item.getByTestId('card-actions');
    await expect(actions).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
    await expect(actions).toHaveCSS('backdrop-filter', 'blur(10px)');
    await shot(testInfo, page, background, { fullPage: false });
    await page.unroute('**/api/cover/*');
  }
});

test('REQ-D019-1 多页：p0 旋转后 p0 为 90°、p1 仍 0°（角度按卡片身份）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    const artistId = multi.seed.artist();
    const round = multi.seed.round();
    const workId = multi.seed.work({
      source: 'Y',
      sourcePid: 100,
      originUrl: 'https://yande.re/post/show/100',
      postedAt: 1700000000000,
      tags: ['touhou'],
      pages: [{ pageKey: 'p0', resolution: '800x600' }, { pageKey: 'p1', resolution: '900x500' }],
    });
    multi.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    await page.goto(multi.baseUrl);
    const p0 = page.locator('[data-page-key="p0"]');
    const p1 = page.locator('[data-page-key="p1"]');
    await expect(p0).toHaveCount(1);
    await expect(p1).toHaveCount(1);
    await expect(p0.getByTestId('card-cover')).toHaveCSS('transform', 'none');
    await expect(p1.getByTestId('card-cover')).toHaveCSS('transform', 'none');
    // 只旋转 p0：p0 → 90°，p1 保持 0°（两张卡的角度事实互不影响）
    await p0.hover();
    await p0.getByTestId('card-rotate').click();
    await expect(p0.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
    await expect(p1.getByTestId('card-cover')).toHaveCSS('transform', 'none');
    // 再旋转 p1：各自独立累计（p1 → 90°，p0 仍 90°）
    await p1.hover();
    await p1.getByTestId('card-rotate').click();
    await expect(p1.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
    await expect(p0.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
    // p0 二次旋转 → 180°，p1 不受影响
    await p0.hover();
    await p0.getByTestId('card-rotate').click();
    await expect(p0.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
    await expect(p1.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
  } finally {
    await multi.close();
  }
});

// G-CAND-37（seq 32）＋ REQ-D019-1：旋转只作用于图片/封面本体——来源信息与动作条仍是卡片的
// 直接子节点（冻结原件 L9865 同构），不随图旋转、不被卡片裁剪（反例：来源可见面积 0、动作条被转成竖条）。
test('32 旋转后来源信息与动作条仍可见（覆盖层不随封面旋转）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  const card = page.locator('[data-testid="waterfall-card"]').first();
  const read = () =>
    card.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const visibleArea = (node) => {
        if (!node) return 0;
        const r = node.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, rect.right) - Math.max(r.left, rect.left));
        const h = Math.max(0, Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top));
        return w * h;
      };
      const cover = el.querySelector('[data-testid="card-cover"]');
      return {
        children: Array.from(el.children).map((node) => node.className),
        coverChildren: cover.children.length,
        source: visibleArea(el.querySelector('[data-testid="card-source"]')),
        actions: visibleArea(el.querySelector('[data-testid="card-actions"]')),
      };
    });
  await card.hover();
  const before = await read();
  expect(before.children).toEqual(['post-image-frame', 'posts-image-type', 'posts-image-actions']);
  expect(before.source).toBeGreaterThan(0);
  await card.getByTestId('card-rotate').click();
  await expect(card.getByTestId('card-cover')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
  const after = await read();
  expect(after.coverChildren).toBe(0); // 覆盖层不是封面子节点（旋转不会带上它们）
  expect(after.source).toBe(before.source); // 来源角标位置与可见面积不变
  expect(after.actions).toBe(before.actions); // 动作条位置与可见面积不变
});

// REQ-D019-1 后半（M4 生产链）：预览内旋转与封面同读一条角度事实；关闭预览不归零，
// 只有「退出放大」是归零写入口（冻结原件 zoomOutImg 同行为）。
test('REQ-D019-1 预览内旋转：封面/预览同源，关闭不归零，退出放大归零', async ({ page }) => {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  const item = page.locator('[data-testid^="waterfall-item-"]').first();
  const cover = item.getByTestId('card-cover');

  // 先在卡片上转 90°：打开预览时预览图像立即是同一角度（不是另存一份）
  await item.hover();
  await item.getByTestId('card-rotate').click();
  await expect(cover).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
  await cover.click();
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
  expect(await page.getByTestId('preview-image').evaluate((el) => el.style.transform)).toContain('rotate(90deg)');

  // 预览内再转一次 → 180°（累计，同一事实）
  await page.getByTestId('preview-rotate').click();
  expect(await page.getByTestId('preview-image').evaluate((el) => el.style.transform)).toContain('rotate(180deg)');

  // 关闭预览：角度保留（原件关闭路径不动角度），封面仍 180°
  await page.getByTestId('preview-close').click();
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  await expect(cover).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');

  // 重开 → 退出放大：唯一归零写入口生效，预览与封面同回 0°
  await cover.click();
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
  await page.getByTestId('preview-scale-Original').click();
  await page.getByTestId('preview-zoom-out').click();
  expect(await page.getByTestId('preview-image').evaluate((el) => el.style.transform)).toContain('rotate(0deg)');
  await page.getByTestId('preview-close').click();
  await expect(cover).toHaveCSS('transform', 'none');
});
