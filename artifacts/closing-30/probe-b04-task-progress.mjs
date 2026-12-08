// CLOSING-30 / B04 135—142/203 任务详情来源进度同屏探针。
// 只读真实页面；任务详情载荷按 src/server/crawl/source-progress.js 的投影同形注入，
// 验证 Y 游标/边界/状态、P 候选进度/聚合状态/原因/证据/核对时间/逐 UID/基本详情 4/5 同屏。
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { taskList, taskDetail } from '../../tests/e2e/dashboard/_task-payload.js';

const PORT = '15199';
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const detail = taskDetail(1);
detail.sourceProgress = [
  {
    key: 'Y', main: true, checked: 3, retained: 2, cursor: '9001', boundary: '9003',
    candidates: null, processed: null, done: 'finished', aggregateState: 'ok',
    reason: null, evidence: null, checkedAt: null, uidStates: [], hasAnomaly: true,
  },
  {
    key: 'P', main: true, checked: 8, retained: 5, candidates: 10, processed: 4, percent: 40,
    done: 'unfinished', aggregateState: 'all_404', reason: 'http_404', evidence: 'profile_all',
    checkedAt: 1700000000000,
    uidStates: [{ uid: '42', state: 'dead' }, { uid: '43', state: 'pending' }],
    validDetail: 1, basicDetail: 2, pageInfo: { complete: 4, total: 5 }, hasAnomaly: false,
  },
  {
    key: 'D', main: true, checked: null, retained: null, cursor: null, boundary: null,
    candidates: null, processed: null, done: null, aggregateState: 'unknown',
    reason: null, evidence: null, checkedAt: null, uidStates: [], hasAnomaly: false,
  },
];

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
    const json = (value) => request.respond({
      status: 200, contentType: 'application/json', body: JSON.stringify(value),
    });
    if (url.pathname === '/api/dashboard/tasks') return json(taskList());
    if (url.pathname === '/api/dashboard/tasks/1') return json(detail);
    if (/^\/api\/ui-prefs\//.test(url.pathname)) {
      return json({ key: 'task_split_ratio', value: 0.35 });
    }
    return request.continue();
  });

  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="dashboard-page"]', { timeout: 20000 });
  await page.click('[data-testid="dashboard-tab-tasks"]');
  await page.waitForSelector('[data-testid="task-page"]', { timeout: 20000 });
  await page.click('[data-testid="task-row"]');
  await page.waitForSelector('[data-testid="task-group-head-progress"]', { timeout: 20000 });
  await page.click('[data-testid="task-group-head-progress"]');
  await page.waitForSelector('[data-testid="task-source-head-Y"]', { timeout: 10000 });

  const y = await page.evaluate(() => {
    const read = (key) => document.querySelector(`[data-testid="task-source-value-${key}"]`)?.textContent.trim() ?? null;
    return { cursor: read('cursor'), boundary: read('boundary'), done: read('done') };
  });
  await page.click('[data-testid="task-source-head-P"]');
  await page.waitForSelector('[data-testid="task-source-body-P"]', { timeout: 10000 });
  const p = await page.evaluate(() => {
    const read = (key) => document.querySelector(`[data-testid="task-source-value-${key}"]`)?.textContent.trim() ?? null;
    return {
      candidates: read('candidates'),
      processed: read('processed'),
      percent: read('percent'),
      done: read('done'),
      aggregateState: read('aggregateState'),
      reason: read('reason'),
      evidence: read('evidence'),
      checkedAt: read('checkedAt'),
      uidStates: read('uidStates'),
      validDetail: read('validDetail'),
      basicDetail: read('basicDetail'),
      pageInfo: read('pageInfo'),
      impact: read('impact'),
    };
  });

  const checks = {
    '135 Y cursor 9001': y.cursor === '9001',
    '135 Y boundary 9003': y.boundary === '9003',
    '135 Y traversal finished': y.done === '遍历结束',
    '137 P candidates 10': p.candidates === '10',
    '137 P processed 4': p.processed === '4',
    '137 P percent 40%': p.percent === '40%',
    '137 P traversal unfinished': p.done === '未结束',
    '139 P aggregate all_404': p.aggregateState === '列表接口全 404',
    '139 P reason http_404': p.reason === '列表接口返回 404',
    '139 P evidence profile_all': p.evidence === 'Pixiv profile/all 列表接口',
    '139 P checkedAt formatted': /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(p.checkedAt ?? ''),
    '141 P uid states three-state': p.uidStates === 'UID 42 · 列表 404 · UID 43 · 待确认',
    '203 P valid detail 1': p.validDetail === '1',
    '203 P basic detail 2': p.basicDetail === '2',
    '203 P page info 4/5': p.pageInfo === '4/5',
    '140 P impact not logout': /不等于账号注销/.test(p.impact ?? ''),
  };
  console.log(JSON.stringify({ y, p, checks }, null, 1));
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(failed.length === 0 ? 'PROBE_PASS' : `PROBE_FAIL ${JSON.stringify(failed)}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
