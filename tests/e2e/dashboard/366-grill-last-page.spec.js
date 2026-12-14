import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes } from './_results-payload.js';

test('366 D012 末页画师仍能直接查看本组来源，不改变批次总览', async ({ page }) => {
  await installResultsRoutes(page);
  await page.goto('/#/dashboard');
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  const overview = await page.getByTestId('batch-kpi').innerText();
  await page.getByTestId('results-page-3').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(5);
  const last = page.getByTestId('artist-group').last();
  await last.getByTestId('artist-group-head').click();
  await expect(last.getByTestId('artist-source')).toHaveCount(2);
  await expect(last.getByTestId('other-sources')).toHaveAttribute('data-open', '0');
  expect(await page.getByTestId('batch-kpi').innerText()).toBe(overview);
});
