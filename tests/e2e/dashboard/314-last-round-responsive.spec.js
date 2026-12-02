import { test, expect, shot } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

async function expectStack(blocks) {
  await expect(blocks).toHaveCount(3);
  const boxes = await blocks.evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
  for (let i = 1; i < boxes.length; i += 1) {
    expect(boxes[i].x).toBeCloseTo(boxes[0].x, 0);
    expect(boxes[i].width).toBeCloseTo(boxes[0].width, 0);
    expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
  }
}

test('314 最近一轮随右栏宽度横排或纵排，当前进度始终纵排', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installTaskRoutes(page);
  await page.goto('/#/dashboard');
  await page.getByTestId('dashboard-tab-tasks').click();
  await page.getByTestId('task-row').first().click();
  const progress = page.getByTestId('task-group-head-progress');
  const lastRound = page.getByTestId('task-group-head-lastRound');
  const blocks = page.getByTestId('task-source-block');
  await lastRound.click();
  const cards = page.getByTestId('task-last-round-source');
  await expect(cards).toHaveCount(3);
  expect(await cards.evaluateAll((elements) => elements.map((el) => el.dataset.source))).toEqual(['Y', 'P', 'D']);
  const wide = await cards.evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
  for (let i = 1; i < wide.length; i += 1) {
    expect(wide[i].y).toBeCloseTo(wide[0].y, 0);
    expect(wide[i].x).toBeCloseTo(wide[i - 1].right, 0);
    await expect(cards.nth(i)).toHaveCSS('border-left-width', '1px');
    await expect(cards.nth(i)).toHaveCSS('border-top-width', '0px');
  }
  await shot(testInfo, page, 'wide');
  await progress.press('Enter');
  await expectStack(blocks);
  await lastRound.press('Enter');
  await expect(cards).toHaveCount(3);

  const root = await page.getByTestId('task-page').boundingBox();
  const handle = await page.getByTestId('task-split-handle').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(root.x + root.width - 1, handle.y + handle.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('task-page')).toHaveAttribute('data-ratio', '0.8000');
  expect(page.viewportSize().width).toBeGreaterThan(640);
  await expectStack(cards);
  for (const i of [1, 2]) {
    await expect(cards.nth(i)).toHaveCSS('border-left-width', '0px');
    await expect(cards.nth(i)).toHaveCSS('border-top-width', '1px');
  }
  expect(await cards.evaluateAll((elements) => elements.every((el) => el.scrollWidth <= el.clientWidth))).toBe(true);
  await shot(testInfo, page, 'narrow');
  await progress.press('Enter');
  await expectStack(blocks);
});
