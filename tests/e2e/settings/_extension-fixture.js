import { test as base } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { test as proof } from '../fixtures/proof.js';

export const test = base.extend({
  settings: async ({ page }, use) => {
    const env = await startWaterfallEnv();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await seedWaterfall(env, { count: 24 });
      await page.route('**/api/platform/accounts', (route) => route.fulfill({ json: [] }));
      await page.goto(env.baseUrl);
      await page.getByTestId('topbar-settings').click();
      await use(page.getByTestId('settings-drawer'));
    } finally {
      await page.close();
      await env.close();
    }
    if (errors.length) throw new Error(errors.join('\n'));
  },
});

export const platformTest = proof.extend({
  shotAfterEach: [
    async ({ page }, use, info) => {
      await use();
      await page.screenshot({ path: info.outputPath('account-settings.png') });
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
