import { test, expect } from '../fixtures/proof.js';
import { portView } from './_port-payload.js';

test('224 keeps the last reliable historical counts visible while the current window is unverified', async ({ page }) => {
  const oldAt = 1700000000000;
  const unknownWindow = {
    covered: false, ok: 0, clientError: 0, serverError: 0,
    rateLimited: 0, networkError: 0, inFlight: 0, lastError: null,
  };
  const historical = {
    asOf: oldAt, ok: 1, clientError: 0, serverError: 2, rateLimited: 0, networkError: 0,
  };
  const unverified = {
    status: 'no-data', stale: true, lastUpdateAt: oldAt, requestKind: null,
    window: unknownWindow, run: { ok: 0, '4xx': 0, '5xx': 0, '429': 0, network_error: 0 },
    states: { nodeState: 'unknown', pixivState: 'unknown', observedAt: null },
  };
  let current = portView(7911, { ...unverified, lastReliableWindow: historical });
  await page.route('**/api/dashboard/ports', (route) => route.fulfill({
    json: { pixiv: [current, portView(7912, { ...unverified, lastReliableWindow: null })], other: [] },
  }));
  await page.goto('/#/dashboard');
  const first = page.locator('[data-testid="port-card"][data-port="7911"]');
  const second = page.locator('[data-testid="port-card"][data-port="7912"]');
  await expect(first.getByTestId('port-card-stale')).toBeVisible();
  await expect(first.getByTestId('port-card-status-dual')).toHaveText('当前未知 · 当前未知');
  await expect(first.getByTestId('port-card-last-update')).toContainText('最后更新');
  const requests = first.getByTestId('port-card-section-requests');
  await expect(requests).toContainText('成功 1');
  await expect(requests).toContainText('失败（5xx） 2');
  await expect(requests).toContainText(/历史|最后可信|上次可靠/u);
  await expect(second.getByTestId('port-card-window')).toContainText('未知／未采集');
  await expect(second.getByTestId('port-card-section-requests')).not.toContainText('成功 0');

  current = portView(7911, {
    window: { ...unknownWindow, ok: 4, networkError: 3 }, lastReliableWindow: historical,
  });
  await page.reload();
  const partial = first.getByTestId('port-card-partial');
  await expect(partial).toContainText('窗口未满');
  await expect(partial).toContainText('成功 4');
  await expect(partial).toContainText('网络错误 3');
  await expect(partial).not.toContainText('失败（5xx） 0');
  await expect(requests).toContainText('上次可靠窗口');
  await expect(requests).toContainText('失败（5xx） 2');
  await expect(second.getByTestId('port-card-partial')).toHaveCount(0);

  current = portView(7911, { lastReliableWindow: historical });
  await page.reload();
  await expect(first.getByTestId('port-card-window')).toContainText('成功 3');
  await expect(partial).toHaveCount(0);
  await expect(first.getByTestId('port-card-window')).toContainText('近5分钟');
  await expect(first.getByTestId('port-card-stale')).toHaveCount(0);
});
