// CLOSING-30 / B04 219（SC03=A）成果页 P 主展示层独立探针。
// 验证 P 新增 PID 合计/新收录图片在批次总览之前，完整/部分新增 PID 邻近次级，
// 且主层不含 Y 游标/下载计数；合计未知时显示未知而不以部分和冒充。
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';

const PORT = '15199';
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const NOW = 1700000000000;

const state = {
  pixiv: { newPidTotal: 7, newImages: 12, completeWorks: 5, partialWorks: 2 },
};

function payload() {
  const dataset = Array.from({ length: 3 }, (_, i) => ({
    artistId: 101 + i,
    name: `画师${i + 1}`,
    participated: ['P'],
  }));
  return {
    batchId: 'B-E2E',
    page: 1,
    pageSize: 20,
    total: dataset.length,
    pageCount: 1,
    sourceOptions: [{ key: 'P' }],
    overview: {
      kpis: [
        { key: 'newPages', value: 12 },
        { key: 'completeWorks', value: 5 },
        { key: 'partialWorks', value: 2 },
      ],
      pixiv: state.pixiv,
      verifiedAt: NOW,
      scope: { batchId: 'B-E2E', roundId: 1, taskScopes: 3 },
      caliber: '可信去重新增（不含原图下载量/请求次数/缓存使用数）',
      sources: ['P'],
    },
    groups: dataset.map((row) => ({
      artistId: row.artistId,
      name: row.name,
      participated: ['P'],
      summary: { newPages: 4, completeWorks: 2, partialWorks: 1 },
      sources: [{
        key: 'P', main: true, checked: 3, retained: 3, newPages: 4,
        completeWorks: 2, partialWorks: 1, pendingPages: 0, dupPages: 0, validDetail: 3,
      }],
    })),
  };
}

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
  await page.setViewport({ width: 1280, height: 900 });
  await page.setRequestInterception(true);
  page.on('request', async (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/dashboard/results' && request.method() === 'GET') {
      await request.respond({
        status: 200, contentType: 'application/json', body: JSON.stringify(payload()),
      });
      return;
    }
    await request.continue();
  });

  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="dashboard-page"]', { timeout: 20000 });
  await page.click('[data-testid="dashboard-tab-results"]');
  await page.waitForSelector('[data-testid="pixiv-kpi"]', { timeout: 20000 });

  const read = () => page.evaluate(() => {
    const section = document.querySelector('[data-testid="pixiv-kpi"]');
    const cards = [...section.querySelectorAll('[data-testid="pixiv-kpi-card"]')];
    const value = (key) => {
      const card = cards.find((node) => node.dataset.key === key);
      return card?.querySelector('[data-testid="pixiv-kpi-value"]')?.textContent.trim() ?? null;
    };
    return {
      cardKeys: cards.map((card) => card.dataset.key),
      primaryKeys: cards.filter((card) => card.dataset.size === 'primary').map((card) => card.dataset.key),
      secondaryKeys: cards.filter((card) => card.dataset.size !== 'primary').map((card) => card.dataset.key),
      values: Object.fromEntries(cards.map((card) => [card.dataset.key, value(card.dataset.key)])),
      text: section.innerText,
      pixivTop: section.getBoundingClientRect().top,
      batchTop: document.querySelector('[data-testid="batch-kpi"]').getBoundingClientRect().top,
    };
  });

  const live = await read();
  state.pixiv = { newPidTotal: null, newImages: 12, completeWorks: 5, partialWorks: null };
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForFunction(
    () => document.querySelector('[data-testid="pixiv-kpi"]')?.innerText.includes('未知/待核实'),
    { timeout: 5000 },
  );
  const unknown = await read();

  const checks = {
    '219 pixiv layer before batch overview': live.pixivTop < live.batchTop,
    '219 primary = newPidTotal/newImages': JSON.stringify(live.primaryKeys) === JSON.stringify(['newPidTotal', 'newImages']),
    '219 secondary = complete/partial': JSON.stringify(live.secondaryKeys) === JSON.stringify(['completeWorks', 'partialWorks']),
    '219 newPidTotal 7': live.values.newPidTotal === '7 个',
    '219 newImages 12': live.values.newImages === '12 张',
    '219 complete 5': live.values.completeWorks === '5 个',
    '219 partial 2': live.values.partialWorks === '2 个',
    '219 no Y cursor/download mixed': !live.text.includes('游标') && !live.text.includes('下载'),
    '219 unknown total stays unknown': unknown.values.newPidTotal === '未知/待核实',
    '219 partial unknown stays unknown': unknown.values.partialWorks === '未知/待核实',
  };
  console.log(JSON.stringify({ live, unknown, checks }, null, 1));
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(failed.length === 0 ? 'PROBE_PASS' : `PROBE_FAIL ${JSON.stringify(failed)}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
