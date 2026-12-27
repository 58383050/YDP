import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { build } from 'vite';
import { chromium, expect } from '@playwright/test';

const image = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="12"><rect width="16" height="12" fill="red"/></svg>';
const count = 2400;
const rows = 2000;
const assets = new Map();
let browser;

before(async t => {
  const quiet = { logger: { warn() {}, debug() {} } };
  const bundle = await build({ logLevel: 'error', build: { write: false },
    css: { preprocessorOptions: { sass: quiet, scss: quiet } } });
  for (const part of bundle.output) assets.set('/' + part.fileName, part.code ?? part.source);
  browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
});

async function open(t, { layout = 'masonry', size = count, artists = 1, anchor, pages = 1, multi = false, stall = false } = {}) {
  const people = Array.from({ length: artists }, (_, i) => ({
    artistId: i + 1, name: 'Artist' + (i + 1), nameRank: i, accounts: [], selected: false,
  }));
  const preferences = {
    waterfall_columns: 3, waterfall_justified_base_width: 240, waterfall_masonry_layout: layout,
    waterfall_anchor: anchor, waterfall_thumb_sample: false,
  };
  const schedules = [];
  const reads = [];
  const selections = [];
  const errors = [];
  const server = createServer(async (req, res) => {
    const { pathname: path, searchParams: query } = new URL(req.url, 'http://127.0.0.1');
    const asset = path === '/' ? '/index.html' : path;
    if (assets.has(asset)) {
      res.setHeader('Content-Type', asset.endsWith('.js') ? 'text/javascript' : asset.endsWith('.css') ? 'text/css' : 'text/html');
      return res.end(assets.get(asset));
    }
    let data = '';
    for await (const chunk of req) data += chunk;
    const json = value => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(value));
    };
    if (path === '/api/artist-panel/stream') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      return res.write(': ready\n\n');
    }
    if (path.startsWith('/api/notifications')) return json([]);
    if (path === '/api/artist-panel') return json({ artists: people, societies: [], counts: { total: artists } });
    if (path.endsWith('/selection')) {
      const id = Number(path.split('/')[3]);
      const { selected, exclusive } = JSON.parse(data);
      if (exclusive) for (const person of people) person.selected = false;
      people[id - 1].selected = selected;
      selections.push(id);
      return json({ ok: true });
    }
    if (path.startsWith('/api/ui-prefs/')) return json({ value: preferences[path.split('/').pop()] ?? null });
    if (['/api/waterfall', '/api/waterfall/page', '/api/waterfall/refresh'].includes(path)) {
      const artistId = Number(query.get('artistId') ?? query.get('viewId')?.split('-')[1] ?? (data && JSON.parse(data).artistId)) || 0;
      const page = Number(query.get('page') || 1);
      const items = Array.from({ length: size }, (_, index) => ({
        workId: artistId * 10000 + (page - 1) * size + index + 1, artistId: artistId || 1,
        resolution: page === 1 && index === 0 ? '400x2800' : '400x300', displaySource: 'Y',
      }));
      if (multi) {
        items[1].pageKey = 'p0';
        items[2].workId = items[1].workId;
        items[2].pageKey = 'p1';
      }
      return json({ items, page, pageCount: pages, pageSize: size, version: 1,
        viewId: query.get('viewId') || 'scope-' + artistId, anchor: anchor && { workId: anchor } });
    }
    if (path === '/api/waterfall/download-states') return json({ states: [] });
    if (path === '/api/cover/schedule') {
      schedules.push(JSON.parse(data));
      return json({ ok: true });
    }
    if (/^\/api\/(cover|preview\/hd)\/\d+/.test(path)) {
      reads.push(req.url);
      if (stall && /^\/api\/cover\/\d{1,2}$/.test(path)) return;
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.end(image);
    }
    if (path === '/api/logs/ui') errors.push(data);
    json({ items: [], value: null });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    server.closeAllConnections();
    server.close();
    assert.deepEqual(errors, []);
  });
  await page.goto('http://127.0.0.1:' + server.address().port);
  const by = id => page.getByTestId(id);
  await expect(by('waterfall-card').first()).toBeVisible();
  return { page, by, schedules, selections, reads };
}

async function sample(t, page, container) {
  const session = await page.context().newCDPSession(page);
  await session.send('HeapProfiler.collectGarbage');
  const { usedSize } = await session.send('Runtime.getHeapUsage');
  const metrics = await container.evaluate(el => ({
    children: el.childElementCount, descendants: el.querySelectorAll('*').length, height: el.scrollHeight,
  }));
  t.diagnostic(JSON.stringify({ ...metrics, jsHeapBytes: usedSize }));
  await session.detach();
  return metrics;
}

for (const layout of ['masonry', 'justified']) {
  test('664/746 ' + layout + ' · 海量作品双向滚动，卡片和占位节点总量有界', async t => {
    const { page, by, schedules } = await open(t, { layout });
    const grid = by('waterfall-masonry');
    await expect(by('waterfall-item-2').locator('img')).toBeVisible();
    const first = await sample(t, page, grid);
    assert.ok(first.height > 100000);
    const cost = await page.evaluate(async () => {
      const start = performance.now();
      for (let i = 1; i <= 16; i++) {
        scrollTo(0, i * 90);
        await new Promise(requestAnimationFrame);
      }
      return performance.now() - start;
    });
    t.diagnostic('16 scroll frames (ms) ' + cost);
    if (layout === 'masonry') await expect(by('waterfall-item-1').getByTestId('waterfall-card')).toBeInViewport();
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(by('waterfall-item-' + count).locator('img')).toBeInViewport();
    const last = await sample(t, page, grid);
    assert.equal(first.height, last.height);
    await expect.poll(() => schedules.some(s => s.visible.some(card => card.workId === count))).toBe(true);
    assert.ok(schedules.find(s => s.viewId)?.rest.length > count / 2);
    assert.equal(schedules.at(-1).rest.length, 0);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(by('waterfall-item-2').locator('img')).toBeInViewport();
    assert.ok(Math.max(first.children, last.children) < 100);
    assert.ok(Math.max(first.descendants, last.descendants) < 1000);
  });
}

test('85/122/506 画师轨道、跨窗口 Shift 连选和勾选回显', async t => {
  const { page, by, selections } = await open(t, { size: 40, artists: rows });
  await page.mouse.move(0, 320);
  await expect(by('artist-select-a1')).toBeVisible();
  const list = by('panel-list');
  const before = await sample(t, page, by('artist-rows'));
  await by('artist-select-a1').click();
  await expect.poll(() => selections.length).toBe(1);
  await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(by('artist-select-a' + rows)).toBeInViewport();
  assert.equal(await page.evaluate(() => scrollY), 0);
  const end = await sample(t, page, by('artist-rows'));
  assert.ok(Math.max(before.children, end.children) < 100);
  assert.ok(Math.max(before.descendants, end.descendants) < 1600);
  await list.evaluate(el => { el.scrollTop = el.scrollHeight * 59 / 2000; });
  await expect(by('artist-select-a65')).toBeInViewport();
  await by('artist-select-a65').click({ modifiers: ['Shift'] });
  await expect.poll(() => selections.length, { timeout: 15000 }).toBe(66);
  assert.deepEqual(selections.slice(1), Array.from({ length: 65 }, (_, i) => i + 1));
  await list.evaluate(el => { el.scrollTop = 0; });
  await expect(by('artist-select-a1')).toBeChecked();
  await expect(by('artist-select-a2')).toBeChecked();
});

test('650/651 屏外锚点恢复，调整窗口后仍能浏览同一件作品', async t => {
  const { page, by } = await open(t, { anchor: 1700 });
  const anchor = by('waterfall-item-1700');
  await expect(anchor.locator('img')).toBeInViewport();
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(anchor.locator('img')).toBeInViewport();
  await expect.poll(() => anchor.evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(300);
  await expect(anchor).toBeInViewport();
});

test('646/690/707/750 单独查看画师、封面、详情和连续翻页', async t => {
  const { page, by, schedules } = await open(t, { size: 40, artists: 3, pages: 2 });
  await page.mouse.move(0, 320);
  const start = performance.now();
  await by('artist-name-a3').click();
  await by('panel-close').click();
  await expect(by('artist-panel')).toHaveCount(0);
  await expect(by('waterfall-item-30002').locator('img')).toBeInViewport();
  const coverMs = performance.now() - start;
  await expect.poll(() => schedules.some(s => s.viewId === 'scope-3' && s.visible[0].workId === 30001)).toBe(true);
  const detail = performance.now();
  await by('waterfall-item-30002').getByTestId('card-cover').click();
  await expect(by('preview-image')).toBeVisible();
  const detailMs = performance.now() - detail;
  const next = page.waitForRequest(req => req.url().includes('/api/preview/hd/30003'));
  await by('preview-next').click();
  await next;
  await expect(by('preview-image')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(by('preview-dialog')).toHaveCount(0);
  const append = performance.now();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(by('waterfall-page')).toHaveAttribute('data-wf-page', '2');
  await expect(by('waterfall-item-30040')).toBeInViewport();
  t.diagnostic(JSON.stringify({ coverMs, detailMs, appendMs: performance.now() - append }));
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(by('waterfall-item-30080').locator('img')).toBeInViewport();
});

test('72/508 变高行展开、滚出、返回和收起均保留正确高度和状态', async t => {
  const { page, by } = await open(t, { size: 40, artists: 500 });
  await page.mouse.move(0, 320);
  const list = by('panel-list');
  const name = by('artist-name-a2');
  const row = by('artist-row-a2');
  const next = by('artist-row-a3');
  await expect(row).toBeVisible();
  const original = (await row.boundingBox()).height;
  const gap = async () => {
    const bounds = await row.boundingBox();
    return (await next.boundingBox()).y - bounds.y - bounds.height;
  };
  await name.press('F2');
  await expect(by('name-history')).toBeVisible();
  await expect.poll(async () => (await row.boundingBox()).height).toBeGreaterThan(original);
  await expect.poll(gap).toBe(0);
  await by('artist-name-a3').focus();
  await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(by('artist-row-a500')).toBeInViewport();
  await list.evaluate(el => { el.scrollTop = 0; });
  await expect(by('name-history')).toBeVisible();
  await expect.poll(gap).toBe(0);
  await by('name-history-close').click();
  await expect.poll(async () => (await row.boundingBox()).height).toBe(original);
  await expect.poll(gap).toBe(0);
});

test('646/701/746 同作品不同页独立旋转，滚回后恢复，缓冲卡不抢读', async t => {
  const { page, by, reads, schedules } = await open(t, { size: 400, multi: true });
  const pair = by('waterfall-item-2');
  const first = pair.first();
  const second = pair.last();
  await expect(first.locator('img')).toBeInViewport();
  await expect(second.locator('img')).toBeInViewport();
  await expect.poll(() => schedules.length).toBeGreaterThan(0);
  const imminent = schedules.at(-1).imminent;
  t.diagnostic(JSON.stringify({ reads: reads.slice(0, 24), groups: schedules.map(s => [s.visible.length, s.imminent.length]) }));
  assert.ok(imminent.length);
  assert.ok(imminent.every(({ workId }) => !reads.some(url => url.split('?')[0] === '/api/cover/' + workId)));
  await first.hover();
  await first.getByTestId('card-rotate').click();
  await expect(first.locator('img')).not.toHaveCSS('transform', 'none');
  await expect(second.locator('img')).toHaveCSS('transform', 'none');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(by('waterfall-item-400').locator('img')).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(first.locator('img')).toBeInViewport();
  await expect(first.locator('img')).not.toHaveCSS('transform', 'none');
  await expect(second.locator('img')).toHaveCSS('transform', 'none');
});

test('122/1007 快速定位轨道仅改变列表位置，回到顶部仍是原顺序', async t => {
  const { page, by, selections } = await open(t, { size: 40, artists: 900 });
  await page.mouse.move(0, 320);
  const track = by('fast-track');
  await expect(track).toBeVisible();
  const rect = await track.boundingBox();
  const list = by('panel-list');
  await track.click({ position: { x: 7, y: rect.height * 0.85 } });
  await expect.poll(() => list.evaluate(el => el.scrollTop / el.scrollHeight)).toBeGreaterThan(0.8);
  await expect(by('artist-row-a1')).toHaveCount(0);
  await by('fast-track').click({ position: { x: 7, y: 1 } });
  await expect(by('artist-row-a1')).toBeInViewport();
  await expect(by('artist-select-a1')).not.toBeChecked();
  assert.equal(await page.evaluate(() => scrollY), 0);
  assert.deepEqual(selections, []);
});

test('746/750 前一个画师的封面请求挂起时仍可切换、出图和打开详情', async t => {
  const { page, by, reads } = await open(t, { size: 40, artists: 3, stall: true });
  await expect.poll(() => reads.length).toBeGreaterThanOrEqual(3);
  await page.mouse.move(0, 320);
  await by('artist-name-a3').click();
  const cover = by('waterfall-item-30002').locator('img');
  await expect(cover).toBeInViewport();
  await by('panel-close').click();
  await cover.click();
  await expect(by('preview-image')).toBeVisible();
  assert.ok(reads.includes('/api/preview/hd/30002'));
});

for (const layout of ['masonry', 'justified']) {
  test('532/656 ' + layout + ' · 分页追加与整批输入的末行尺寸、间距和总高度一致', async t => {
    const run = async pages => {
      const { page, by } = await open(t, { layout, size: 80 / pages, pages });
      const grid = by('waterfall-masonry');
      if (layout === 'justified') await expect(grid).toHaveClass(/justified-container/);
      if (pages === 2) {
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
        await expect(by('waterfall-page')).toHaveAttribute('data-wf-page', '2');
      }
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await expect(by('waterfall-item-80').locator('img')).toBeInViewport();
      const last = await by('waterfall-item-80').boundingBox();
      const prev = await by('waterfall-item-79').boundingBox();
      if (last.y === prev.y) assert.ok(Math.abs(last.x - prev.x - prev.width - 8) < 0.1);
      return { last, prev, height: await grid.evaluate(el => el.scrollHeight) };
    };
    assert.deepEqual(await run(2), await run(1));
  });
}
