// r13 一审增量探针 B：M2S8-04 真实旋转前后覆盖层几何（真 Chrome，读 dist 当前包）
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log(`RESULT ${name}=PASS`); } catch (e) { failures += 1; console.log(`RESULT ${name}=FAIL ${e.message}`); }
};
try {
  await seedWaterfall(env);
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(env.baseUrl);
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
  const card = page.locator('[data-testid="waterfall-card"]').first();
  await card.hover();
  const read = () => card.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const area = (node) => {
      if (!node) return 0;
      const r = node.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, rect.right) - Math.max(r.left, rect.left));
      const h = Math.max(0, Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top));
      return w * h;
    };
    const box = (node) => {
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2), visibleArea: +area(node).toFixed(2) };
    };
    const cover = el.querySelector('[data-testid="card-cover"]');
    const source = el.querySelector('[data-testid="card-source"]');
    const actions = el.querySelector('[data-testid="card-actions"]');
    return {
      card: { width: +rect.width.toFixed(2), height: +rect.height.toFixed(2) },
      cardChildren: [...el.children].map((n) => n.className),
      coverChildren: [...cover.children].map((n) => n.className),
      coverCount: cover.children.length,
      coverTransform: getComputedStyle(cover).transform,
      cardTransform: getComputedStyle(el).transform,
      sourceTransform: source ? getComputedStyle(source).transform : null,
      source: box(source),
      actions: box(actions),
    };
  });
  const before = await read();
  console.log('P4_BEFORE=' + JSON.stringify(before));
  await card.getByTestId('card-rotate').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-testid="waterfall-card"] [data-testid="card-cover"]')).transform === 'matrix(0, 1, -1, 0, 0, 0)');
  const after = await read();
  console.log('P4_AFTER=' + JSON.stringify(after));

  check('P4_CARD_CHILDREN_FLAT', () => {
    const want = ['post-image-v', 'posts-image-type', 'posts-image-wh', 'posts-image-actions'];
    if (JSON.stringify(after.cardChildren) !== JSON.stringify(want)) throw new Error('cardChildren=' + JSON.stringify(after.cardChildren));
  });
  check('P4_COVER_EMPTY', () => { if (after.coverCount !== 0) throw new Error('coverCount=' + after.coverCount); });
  check('P4_TRANSFORM_ONLY_COVER', () => {
    if (after.coverTransform !== 'matrix(0, 1, -1, 0, 0, 0)') throw new Error('cover=' + after.coverTransform);
    if (after.cardTransform !== 'none') throw new Error('card=' + after.cardTransform);
    if (after.sourceTransform !== 'none') throw new Error('source=' + after.sourceTransform);
  });
  check('P4_SOURCE_VISIBLE_AFTER', () => { if (!(after.source.visibleArea > 0)) throw new Error('area=' + after.source.visibleArea); });
  check('P4_SOURCE_GEOMETRY_SAME', () => {
    if (after.source.visibleArea !== before.source.visibleArea) throw new Error(`${before.source.visibleArea} -> ${after.source.visibleArea}`);
    if (after.source.x !== before.source.x || after.source.y !== before.source.y) throw new Error('pos moved');
  });
  check('P4_ACTIONS_GEOMETRY_SAME', () => {
    if (after.actions.visibleArea !== before.actions.visibleArea) throw new Error(`${before.actions.visibleArea} -> ${after.actions.visibleArea}`);
  });
} finally {
  await browser.close();
  await env.close();
}
console.log('\nR13B_FAILURES=' + failures);
process.exit(failures === 0 ? 0 : 1);
