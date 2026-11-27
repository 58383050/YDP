// r13 探针 C：rotate-download.spec.js 的锚点断言是否由 undefined 变为真实值
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env);
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(env.baseUrl);
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
  const readAnchor = () => page.evaluate(async () => (await (await fetch('/api/ui-prefs/waterfall_anchor')).json()).value);
  const before = await readAnchor();
  await page.locator('[data-testid="waterfall-card"]').first().hover();
  await page.locator('[data-testid="waterfall-card"]').first().getByTestId('card-rotate').click();
  await page.reload();
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
  const after = await readAnchor();
  console.log('C_ANCHOR_BEFORE=' + JSON.stringify(before));
  console.log('C_ANCHOR_AFTER=' + JSON.stringify(after));
  console.log('C_ANCHOR_TYPES=' + JSON.stringify({ before: typeof before, after: typeof after }));
  console.log('C_OLD_EXPR_WOULD_BE=' + JSON.stringify({ before: undefined, after: undefined }));
  const ok = typeof before === 'string' && before !== '' && before === after;
  console.log('RESULT C_ANCHOR_REAL_VALUE=' + (ok ? 'PASS' : 'FAIL'));
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
  await env.close();
}
