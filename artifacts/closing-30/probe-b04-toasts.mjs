// CLOSING-30 / B04 398/399/416—419/429 通知区几何独立探针。
// 与 tests/e2e/dashboard/results-toast-region.spec.js:36 同一断言对象：
// 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px、5/8px 可视宽、
// 14px 命中宽、最短 32px。用 puppeteer-core 直连真实服务并拦截成果只读载荷。
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';

const PORT = '15199';
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROW = 40;
const GAP = 4;
const NOW = 1700000000000;
const MAIN = ['Y', 'P', 'D'];

function artist(index) {
  const id = 101 + index;
  const participated = index % 3 === 0 ? ['Y', 'P'] : index % 3 === 1 ? ['P'] : ['Y', 'D', 'K'];
  return { artistId: id, name: `画师${String(index + 1).padStart(3, '0')}`, participated };
}

const base20 = Array.from({ length: 20 }, (_, i) => artist(i));
const withSix = [
  ...Array.from({ length: 14 }, (_, i) => artist(i)),
  ...Array.from({ length: 6 }, (_, i) => ({
    artistId: 301 + i,
    name: `新画师${i + 1}`,
    participated: ['Y'],
  })),
];

function sourceRow(key, seed) {
  return {
    key,
    main: MAIN.includes(key),
    checked: 100 + seed,
    retained: 40 + seed,
    newPages: 20 + seed,
    completeWorks: 3,
    partialWorks: 2,
    pendingPages: 1,
    dupPages: 0,
  };
}

function payload(dataset) {
  return {
    batchId: 'B-E2E',
    page: 1,
    pageSize: 20,
    total: dataset.length,
    pageCount: Math.ceil(dataset.length / 20),
    sourceOptions: [{ key: 'Y' }, { key: 'P' }, { key: 'D' }, { key: 'K' }],
    overview: {
      kpis: [
        { key: 'newPages', value: 12345 },
        { key: 'completeWorks', value: 678 },
        { key: 'partialWorks', value: 90 },
      ],
      verifiedAt: NOW,
      scope: { batchId: 'B-E2E', roundId: 1, taskScopes: 45 },
      caliber: '可信去重新增（不含原图下载量/请求次数/缓存使用数）',
      sources: ['Y', 'P'],
    },
    groups: dataset.map((row, index) => ({
      artistId: row.artistId,
      name: row.name,
      participated: row.participated,
      summary: {
        newPages: 20 + index,
        completeWorks: 3,
        partialWorks: index % 2 === 0 ? 2 : null,
      },
      sources: row.participated.map((key, position) => sourceRow(key, index + position)),
    })),
  };
}

const state = { dataset: base20 };
const server = spawn(process.execPath, ['src/server/main.js'], {
  env: { ...process.env, R275_PORT: PORT },
  stdio: 'ignore',
});

async function waitHealth() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('server did not become healthy');
}

let browser;
try {
  await waitHealth();
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1000 });
  await page.setRequestInterception(true);
  page.on('request', async (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/dashboard/results' && request.method() === 'GET') {
      await request.respond({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload(state.dataset)),
      });
      return;
    }
    await request.continue();
  });

  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="dashboard-page"]', { timeout: 20000 });
  await page.click('[data-testid="dashboard-tab-results"]');
  await page.waitForFunction(
    () => document.querySelectorAll('[data-testid="artist-group"]').length === 20,
    { timeout: 20000 },
  );

  state.dataset = withSix;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForFunction(
    () => document.querySelectorAll('[data-testid="new-artist-toast"]').length === 6,
    { timeout: 5000 },
  );

  const measured = await page.evaluate(() => {
    const list = document.querySelector('[data-testid="new-artist-toast-list"]');
    const track = document.querySelector('[data-testid="new-artist-toast-track"]');
    const thumb = document.querySelector('[data-testid="new-artist-toast-thumb"]');
    const cs = getComputedStyle(list);
    return {
      toasts: document.querySelectorAll('[data-testid="new-artist-toast"]').length,
      clientHeight: list.clientHeight,
      scrollHeight: list.scrollHeight,
      paddingRight: cs.paddingRight,
      trackVisible: track != null && track.getBoundingClientRect().width > 0,
      trackWidth: track == null ? null : track.getBoundingClientRect().width,
      thumbWidth: thumb == null ? null : thumb.getBoundingClientRect().width,
      thumbHeight: thumb == null ? null : thumb.getBoundingClientRect().height,
      hitWidth: thumb == null ? null : getComputedStyle(thumb, '::before').width,
    };
  });

  const thumb = await page.$('[data-testid="new-artist-toast-thumb"]');
  await thumb.hover();
  await new Promise((resolve) => setTimeout(resolve, 350));
  const hoverWidth = await page.$eval(
    '[data-testid="new-artist-toast-thumb"]',
    (el) => el.getBoundingClientRect().width,
  );

  const checks = {
    '399 max 3 fully visible (height 128)': measured.clientHeight === 3 * ROW + 2 * GAP,
    '399 six rows content height 260': measured.scrollHeight === 6 * ROW + 5 * GAP,
    '406 overflow track visible': measured.trackVisible,
    '429 list reserves 14px': measured.paddingRight === '14px',
    '429 track width 14': measured.trackWidth === 14,
    '417 thumb normal width 5': measured.thumbWidth === 5,
    '417 thumb hover width 8': hoverWidth === 8,
    '418 hit width 14': measured.hitWidth === '14px',
    '419 thumb min height 32': measured.thumbHeight >= 32,
  };
  console.log(JSON.stringify({ measured, hoverWidth, checks }, null, 1));
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(failed.length === 0 ? 'PROBE_PASS' : `PROBE_FAIL ${JSON.stringify(failed)}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
