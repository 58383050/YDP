import { expect } from '../fixtures/proof.js';

export async function expectStrictSwitchRebuild(page, scrollDown) {
  for (const mode of ['strict', 'lenient']) {
    await scrollDown(page);
    const refresh = page.waitForResponse((response) => response.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId(`filter-${mode}`).click();
    const response = await refresh;
    expect(response.ok()).toBe(true);
    expect(response.request().postDataJSON()).toMatchObject({ strict: mode });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  }
}
