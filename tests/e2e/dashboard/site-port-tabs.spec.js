import { test, expect } from '@playwright/test';
import { startMainServer } from '../fixtures/main-server.js';

test('仪表盘顶部页签按现有站点顺序拆开端口卡片，且移除非卡片视图与接口', async ({ page, request }, info) => {
  const server = await startMainServer(info.outputPath('site-port-tabs'));
  try {
    const portsRes = await request.get(`${server.baseUrl}/api/dashboard/ports`);
    expect(portsRes.status()).toBe(200);
    const portsData = await portsRes.json();
    const expectedOrder = ['P', ...(portsData.sources ?? []).filter(source => source !== 'P')];

    for (const removed of ['/api/dashboard/overview', '/api/dashboard/runtime', '/api/dashboard/tasks', '/api/dashboard/results']) {
      const res = await request.get(`${server.baseUrl}${removed}`);
      expect(res.status(), `${removed} should be removed`).toBe(404);
    }

    await page.goto(`${server.baseUrl}/#/dashboard`);
    await expect(page.getByTestId('dashboard-overview')).toHaveCount(0);

    const tabs = page.getByTestId('dashboard-tabs').locator('[role="tab"]');
    await expect(tabs).toHaveCount(expectedOrder.length);
    const labels = (await tabs.allTextContents()).map(text => text.trim());
    expect(labels).toEqual(expectedOrder);

    // 左侧竖向排列：各页签垂直递增，非激活页签水平对齐，当前激活页签略微探出
    const firstBox = await tabs.nth(0).boundingBox();
    const secondBox = await tabs.nth(1).boundingBox();
    const thirdBox = await tabs.nth(2).boundingBox();
    expect(secondBox.y).toBeGreaterThan(firstBox.y);
    expect(thirdBox.y).toBeGreaterThan(secondBox.y);
    expect(Math.abs(thirdBox.x - secondBox.x)).toBeLessThan(8);
    expect(firstBox.x).toBeGreaterThan(secondBox.x);

    // 平时缩在左侧且半透明，鼠标靠近后探出并变实心，周围卡片按距离平滑缩放，且直接切换到对应站点页
    const idleTab = tabs.nth(4);
    const farTab = tabs.nth(12);
    const idleOpacity = await idleTab.evaluate(el => Number(getComputedStyle(el).opacity));
    const idleBox = await idleTab.boundingBox();
    expect(idleOpacity).toBeLessThan(0.9);

    const hoverTargetX = Math.max(4, idleBox.x + idleBox.width - 12);
    const hoverTargetY = idleBox.y + idleBox.height / 2;
    await page.mouse.move(hoverTargetX, hoverTargetY);
    await page.waitForTimeout(250);
    await expect(idleTab).toHaveAttribute('aria-selected', 'true');
    const hoverOpacity = await idleTab.evaluate(el => Number(getComputedStyle(el).opacity));
    const farOpacity = await farTab.evaluate(el => Number(getComputedStyle(el).opacity));
    const hoverBox = await idleTab.boundingBox();
    expect(hoverOpacity).toBeGreaterThan(0.95);
    expect(hoverBox.x).toBeGreaterThan(idleBox.x);
    expect(hoverOpacity).toBeGreaterThan(farOpacity);
    await page.mouse.move(800, 400);
    await page.waitForTimeout(250);
    // 切回首个站点 P，继续验证点击/滚轮逻辑
    await page.getByTestId('dashboard-tab-P').click();

    await expect(page.getByTestId('dashboard-tab-P')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-site="P"]')).toBeVisible();
    await expect(page.locator('[data-site="TWITTER"]')).toHaveCount(0);

    await page.getByTestId('dashboard-tab-TWITTER').click();
    await expect(page.getByTestId('dashboard-tab-TWITTER')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-site="TWITTER"]')).toBeVisible();
    await expect(page.locator('[data-site="P"]')).toHaveCount(0);

    // 切回首个站点 P，滚到底部：轻滚一次受阻尼不跳页，继续滚过阈值才跳到下一个站点
    await page.getByTestId('dashboard-tab-P').click();
    await expect(page.locator('[data-site="P"]')).toBeVisible();
    const body = page.getByTestId('dashboard-body');
    await body.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(550);
    await body.dispatchEvent('wheel', { deltaY: 100, cancelable: true });
    await expect(page.getByTestId('dashboard-tab-P')).toHaveAttribute('aria-selected', 'true');
    await body.dispatchEvent('wheel', { deltaY: 160, cancelable: true });
    await expect(page.getByTestId(`dashboard-tab-${expectedOrder[1]}`)).toHaveAttribute('aria-selected', 'true');

    // 在顶部向上滚轮同样带阻尼，累计越过阈值后跳回上一个站点 P
    await body.evaluate((el) => { el.scrollTop = 0; });
    await page.waitForTimeout(550);
    await body.dispatchEvent('wheel', { deltaY: -100, cancelable: true });
    await expect(page.getByTestId(`dashboard-tab-${expectedOrder[1]}`)).toHaveAttribute('aria-selected', 'true');
    await body.dispatchEvent('wheel', { deltaY: -160, cancelable: true });
    await expect(page.getByTestId('dashboard-tab-P')).toHaveAttribute('aria-selected', 'true');
  } finally {
    await server.close();
  }
});
