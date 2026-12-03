import { expect, shot } from '../fixtures/proof.js';

export async function expectStrictSwitchRebuild(page, scrollDown, testInfo, { onDisk, deleted }) {
  const options = [
    { mode: 'strict', label: '仅看未下载', color: 'rgb(198, 40, 40)', showDeleted: true },
    { mode: 'lenient', label: '仅排除已下载', color: 'rgb(97, 97, 97)', showDeleted: false },
  ];
  const requests = [];
  const button = page.getByTestId('filter-mode');
  await expect(page.getByRole('button', { name: /^仅(看未下载|排除已下载)$/ })).toHaveCount(1);
  await expect(button).toHaveAccessibleName('仅排除已下载');
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/waterfall/refresh') requests.push(request.postDataJSON());
  });
  for (const [index, { mode, label, color, showDeleted }] of options.entries()) {
    await scrollDown(page);
    const refresh = page.waitForResponse((response) => response.url().endsWith('/api/waterfall/refresh'));
    await button.click();
    const response = await refresh;
    expect(response.ok()).toBe(true);
    expect(response.request().postDataJSON()).toMatchObject({ strict: mode });
    expect(requests).toHaveLength(index + 1);
    expect(requests[index]).not.toHaveProperty('anchorWorkId');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(button).toHaveAccessibleName(label);
    await expect(button).toHaveCSS('background-color', color);
    const capsule = await button.evaluate((element) => (
      parseFloat(getComputedStyle(element).borderTopLeftRadius) >= element.offsetHeight / 2
    ));
    expect(capsule).toBe(true);
    await expect(page.getByTestId(`waterfall-item-${onDisk}`)).toHaveCount(0);
    await expect(page.getByTestId(`waterfall-item-${deleted}`)).toHaveCount(showDeleted ? 1 : 0);
    await shot(testInfo, page, mode, { fullPage: false });
  }
}
