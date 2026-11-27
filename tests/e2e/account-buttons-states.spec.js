// B05 M3 来源按钮状态 e2e（seq 461/463/464）：正常按钮悬停轻高亮、按住再深一档、松开即恢复，
// 故障/待确认专用状态不被悬停覆盖，不产生持续选中态；悬停不打开主页、不改布局。
import { test, expect } from './fixtures/proof.js';
import { startM3Env, seedSevenStates } from './fixtures/m3-env.js';

const HOVER = 'rgb(241, 244, 248)'; // tokens.accountButtons.hover.light #F1F4F8
const ACTIVE = 'rgb(228, 233, 241)'; // tokens.accountButtons.active.light #E4E9F1
const FAULT = 'rgb(165, 68, 56)'; // #A54438
const IDENTITY = 'rgb(102, 80, 155)'; // #66509B
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

let env;
let ids;

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedSevenStates(env);
});
test.afterAll(async () => {
  await env.close();
});

const btn = (page, name) => page.getByTestId(`account-button-${ids[name]}`);
const style = (locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      background: s.backgroundColor,
      borderColor: s.borderTopColor,
      borderWidth: s.borderTopWidth,
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
    };
  });
const luminance = (rgb) => {
  const c = rgb.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => v / 255);
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
};

async function openPanel(page) {
  await page.goto(env.baseUrl);
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await expect(page.getByTestId('account-buttons').first()).toBeVisible();
}

test('461 正常按钮悬停轻高亮；不改尺寸/位置/边框；不打开主页、不产生跳转', async ({ page, context }) => {
  await openPanel(page);
  const normal = btn(page, 'normal');
  const before = await style(normal);
  const urlBefore = page.url();

  await normal.hover();
  await expect.poll(async () => (await style(normal)).background).toBe(HOVER);
  const after = await style(normal);
  expect({ x: after.x, y: after.y, w: after.w, h: after.h }).toEqual({ x: before.x, y: before.y, w: before.w, h: before.h });
  expect(after.borderColor).toBe(before.borderColor);
  expect(after.borderWidth).toBe(before.borderWidth);
  expect(context.pages().length).toBe(1); // 悬停不打开主页
  expect(page.url()).toBe(urlBefore);

  await page.getByTestId('panel-header').hover(); // 指针离开按钮即恢复
  await expect.poll(async () => (await style(normal)).background).toBe(TRANSPARENT);
});

test('463 按住背景比悬停再深一档；布局不位移；松开恢复；不自动确认/切换', async ({ page }) => {
  await openPanel(page);
  const normal = btn(page, 'normal');
  const rect = await normal.boundingBox();

  await normal.hover();
  const hovered = await style(normal);
  expect(hovered.background).toBe(HOVER);

  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect.poll(async () => (await style(normal)).background).toBe(ACTIVE);
  const pressed = await style(normal);
  expect(luminance(pressed.background)).toBeLessThan(luminance(HOVER)); // 再深一档
  expect({ x: pressed.x, y: pressed.y, w: pressed.w, h: pressed.h }).toEqual({
    x: hovered.x,
    y: hovered.y,
    w: hovered.w,
    h: hovered.h,
  });

  await page.mouse.up();
  await expect.poll(async () => (await style(normal)).background).toBe(HOVER); // 松开恢复悬停态
  await expect(page.getByTestId('account-menu')).toHaveCount(0); // 左键不自动确认/切换
  await expect(page.getByTestId('exit-confirm-dialog')).toHaveCount(0);
});

test('464 无持续选中态；故障红/身份紫的边框与底色不被悬停覆盖', async ({ page }) => {
  await openPanel(page);
  const normal = btn(page, 'normal');
  const fault = btn(page, 'fault');
  const identity = btn(page, 'identity');

  const faultBase = await style(fault);
  const identityBase = await style(identity);
  expect(faultBase.borderColor).toBe(FAULT);
  expect(identityBase.borderColor).toBe(IDENTITY);

  await fault.hover();
  await identity.hover();
  const faultHover = await style(fault);
  const identityHover = await style(identity);
  expect(faultHover.borderColor).toBe(FAULT);
  expect(faultHover.background).toBe(faultBase.background);
  expect(identityHover.borderColor).toBe(IDENTITY);
  expect(identityHover.background).toBe(identityBase.background);

  // 左键点击正常按钮后不留选中态（点击不是状态切换）。
  await normal.click();
  await page.getByTestId('panel-header').hover();
  await expect.poll(async () => (await style(normal)).background).toBe(TRANSPARENT);
  const faultAfter = await style(fault);
  expect(faultAfter.background).toBe(faultBase.background); // 故障态照常保留
});
