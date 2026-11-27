import assert from 'node:assert/strict';
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const measure = (page, samples) => page.evaluate((rows) => {
  const grid = document.querySelector('.wf-grid');
  const vm = grid.__vue__;
  return rows.map((s) => {
    const item = document.querySelector('[data-work-id="' + s.workId + '"]');
    const rect = item.querySelector('[data-testid="card-cover"]').getBoundingClientRect();
    const [w, h] = s.resolution.split('x').map(Number);
    return {
      workId: s.workId, resolution: s.resolution,
      innerWidth: window.innerWidth, gridWidth: grid.getBoundingClientRect().width,
      cols: vm.cols, colWidth: vm.colWidth,
      cardWidth: rect.width, cardHeight: rect.height,
      expectedHeight: (rect.width * h) / w,
      errorPx: rect.height - (rect.width * h) / w,
      span: item.style.gridRowEnd, gap: getComputedStyle(item).marginBottom,
    };
  });
}, samples);
try {
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const samples = [];
  for (const [i, resolution] of ['800x600', '600x900', '800x16000'].entries()) {
    const workId = env.seed.work({ sourcePid: 100 + i, resolution, postedAt: 1700000000000 + i });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    samples.push({ workId, resolution });
  }
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(env.baseUrl);
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 3);
  await page.waitForFunction(() => document.querySelector('.wf-grid')?.__vue__?.gridWidth > 0);
  const a = await measure(page, samples);
  console.log('A_1280=' + JSON.stringify(a));
  console.log('A_1280_MAX_ABS_ERROR=' + Math.max(...a.map((m) => Math.abs(m.errorPx))));
  // span 与实测高的一致性：卡高 + 间距 = 跨度（grid 1px 行高 + marginBottom）
  console.log('A_SPAN_MINUS=' + JSON.stringify(a.map((m) => Number(m.span.replace('span ', '')) - parseFloat(m.gap) - m.cardHeight)));
  for (const m of a) assert.ok(Math.abs(m.errorPx) < 1, m.resolution + ' error=' + m.errorPx);
  assert.equal(a[0].cols, 3);
  assert.equal(a[0].gridWidth, 1264); // 1280 视口 − 页面左右各 8px
  assert.equal(a[0].cardWidth, 416);
  // 换列数：1000 视口 → 2 列（<1500 且 <1050 否，断点表 2 列）；同一公式、同一误差界
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.waitForFunction(() => document.querySelector('.wf-grid').__vue__.cols === 2);
  await page.waitForTimeout(120);
  const b = await measure(page, samples);
  console.log('B_1000=' + JSON.stringify(b));
  console.log('B_1000_MAX_ABS_ERROR=' + Math.max(...b.map((m) => Math.abs(m.errorPx))));
  for (const m of b) assert.ok(Math.abs(m.errorPx) < 1, '2col ' + m.resolution + ' error=' + m.errorPx);
  assert.equal(b[0].cols, 2);
} finally { await browser.close(); await env.close(); }
