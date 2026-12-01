import { test as base, expect } from '@playwright/test';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { startPriorityServer } from '../../integration/settings/_priority-server.mjs';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

export const test = base.extend({
  priorities: async ({ page }, use) => {
    const env = await startWaterfallEnv();
    const priority = createPriorityResolver(env.db);
    priority.registerNewSource('X');
    priority.registerNewSource('Z');
    env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
    const server = await startPriorityServer(priority, env.db);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
    });
    try {
      await page.route('**/api/settings/source-priorities', async (route) => {
        const response = await route.fetch({ url: server.url });
        await route.fulfill({ response });
      });
      await page.goto(env.baseUrl);
      await page.getByTestId('topbar-settings').click();
      await page.getByRole('button', { name: '来源优先级' }).click();
      await expect(page.getByTestId('priority-image')).toBeVisible();
      await use({ ...env, priority });
      expect(errors).toEqual([]);
    } finally {
      await page.close({ runBeforeUnload: false });
      await server.close();
      await env.close();
    }
  },
});

export { expect };
