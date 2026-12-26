import { createServer } from 'node:http';
import { test as base, expect } from '@playwright/test';
import { createHandler } from '../../../src/server/http.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { listenFree } from '../../integration/_listen.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

export const test = base.extend({
  priorities: async ({ page }, use) => {
    const env = await startWaterfallEnv();
    const priority = createPriorityResolver(env.db);
    priority.registerNewSource('X');
    priority.registerNewSource('Z');
    env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
    const server = createServer(createHandler({
      routes: createSettingsRoutes({ priority, db: env.db }),
    }));
    const port = await listenFree(server);
    const priorityUrl = `http://127.0.0.1:${port}/api/settings/source-priorities`;
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
    });
    try {
      await page.route('**/api/settings/source-priorities', async (route) => {
        const response = await route.fetch({ url: priorityUrl });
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
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
      await env.close();
    }
  },
});

export { expect };
