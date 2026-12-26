// seq 84 受控夹具：临时真库＋真实偏好包路由（createSettingsRoutes），页面的 /api/settings/**
// 转发到该服务；/api/ui-prefs 仍由 waterfall-env 读写同一个库。不连接生产、不含凭据。
import { createServer } from 'node:http';
import { test as base, expect } from '@playwright/test';
import { createHandler } from '../../../src/server/http.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { validatePrefValue } from '../../../src/server/platform/ui-pref-catalog.js';
import { listenFree } from '../../integration/_listen.js';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

// 页面发起的、会碰管理数据或偏好的非 GET 请求。浏览位置锚点由瀑布流自行写入，不属本面。
const WATCHED = /^\/api\/(ui-prefs\/(?!waterfall_anchor)|settings\/|backup|import|library)/;

export const test = base.extend({
  prefs: async ({ page }, use) => {
    const env = await startWaterfallEnv();
    const priority = createPriorityResolver(env.db);
    priority.registerNewSource('X');
    env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
    const store = createUiPrefs(env.db);
    const server = createServer(createHandler({
      routes: createSettingsRoutes({ priority, db: env.db, prefs: store }),
    }));
    const port = await listenFree(server);
    const errors = [];
    const writes = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (request.method() !== 'GET' && WATCHED.test(pathname)) writes.push(`${request.method()} ${pathname}`);
    });
    const drawer = page.getByTestId('settings-drawer');
    const panel = drawer.getByTestId('preference-package');
    const orders = () => ({
      image: priority.orderFor('image'),
      name: priority.orderFor('name'),
      tag: priority.orderFor('tag'),
    });
    try {
      await seedWaterfall(env);
      await page.route('**/api/settings/**', async (route) => {
        const { pathname } = new URL(route.request().url());
        const response = await route.fetch({ url: `http://127.0.0.1:${port}${pathname}` });
        await route.fulfill({ response });
      });
      await page.route('**/api/platform/accounts', (route) => route.fulfill({ json: [] }));
      await use({
        priority,
        writes,
        drawer,
        panel,
        preview: panel.getByTestId('preference-preview'),
        file: panel.getByLabel('偏好设置包文件'),
        orders,
        // 落库前走既有唯一规范化，与 PUT /api/ui-prefs/:key 同值。
        setLocal(values) {
          for (const [key, value] of Object.entries(values)) store.set(key, validatePrefValue(key, value));
        },
        stored: (key) => store.get(key),
        snapshot: () => ({
          prefs: env.db.prepare("SELECT key, value FROM ui_pref WHERE key <> 'waterfall_anchor' ORDER BY key").all(),
          orders: orders(),
        }),
        pack: (preferences, sourcePriorities = orders()) => {
          const classified = priority.classifiedSources();
          const tag = sourcePriorities.image.toSorted((a, b) => Number(classified.has(b)) - Number(classified.has(a)));
          return {
            format: 'grill-me-preferences', formatVersion: 1, preferences,
            sourcePriorities: { ...sourcePriorities, tag },
          };
        },
        async open() {
          await page.goto(env.baseUrl);
          await expect(page.getByTestId('waterfall-masonry').locator('[data-work-id]')).toHaveCount(12);
          await page.getByTestId('topbar-settings').click();
          await expect(drawer).toBeVisible();
        },
        choose(content, name = 'preferences.json') {
          const text = typeof content === 'string' ? content : JSON.stringify(content);
          return this.file.setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
        },
      });
      expect(errors).toEqual([]);
    } finally {
      await page.close({ runBeforeUnload: false });
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
      await env.close();
    }
  },
});

export { expect };
