// B05 M2 整改 r9 探针（二审 m2-second-review-r6 §7 的 7 条反证，逐条重跑）。
// 用法（仓根）：node artifacts/B05/evidence/probes/m2s6-probes.mjs
// 每条探针打印 'LABEL=...' 实测；断言按「修复后应有的终态」写——反例复现时断言失败（exit≠0）。
// 全部走真实本地临时服务/真库/HTTP/Chrome；读取 __vue__ 仅用于断言，不调内部方法、不赋内部状态。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../../../../tests/e2e/fixtures/waterfall-env.js';
import { listenFree } from '../../../../tests/integration/_listen.js';

const out = (label, value) => console.log(`${label}=${JSON.stringify(value)}`);
const head = (name) => console.log(`\n== ${name} ==`);

// M2S6-01：跨度模型以实测卡宽为基准，卡高/卡宽＝h/w（误差 <1px）
async function p1() {
  head('M2S6-01 GEOMETRY');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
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
    await page.waitForFunction(() => document.querySelector('.wf-grid')?.__vue__?.viewportWidth === 1280);
    const measurements = await page.evaluate((rows) => {
      const grid = document.querySelector('.wf-grid');
      return rows.map((s) => {
        const item = document.querySelector(`[data-work-id="${s.workId}"]`);
        const rect = item.querySelector('[data-testid="card-cover"]').getBoundingClientRect();
        const [w, h] = s.resolution.split('x').map(Number);
        return {
          ...s,
          gridWidth: grid.getBoundingClientRect().width,
          cols: grid.__vue__.cols,
          cardWidth: rect.width,
          cardHeight: rect.height,
          expectedHeight: (rect.width * h) / w,
          errorPx: rect.height - (rect.width * h) / w,
          span: item.style.gridRowEnd,
          gap: getComputedStyle(item).marginBottom,
        };
      });
    }, samples);
    out('GEOMETRY', measurements);
    out('GEOMETRY_MAX_ABS_ERROR', Math.max(...measurements.map((m) => Math.abs(m.errorPx))));
    for (const m of measurements) assert.ok(Math.abs(m.errorPx) < 1, `${m.resolution} error=${m.errorPx}`);
  } finally {
    await browser.close();
    await env.close();
  }
}

// M2S6-02：已销毁首屏实例的迟到响应不回写共享视图，加载更多仍 200
async function p2() {
  head('M2S6-02 REMOUNT');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage();
    let release; let ready; let done;
    const held = new Promise((r) => { release = r; });
    const got = new Promise((r) => { ready = r; });
    const finished = new Promise((r) => { done = r; });
    let calls = 0; let oldView = null;
    await page.route((url) => url.pathname === '/api/waterfall', async (route) => {
      const order = ++calls;
      const response = await route.fetch();
      if (order === 1) {
        const body = await response.json();
        oldView = { viewId: body.viewId, version: body.version };
        ready();
        await held;
      }
      await route.fulfill({ response });
      if (order === 1) done();
    });
    await page.goto(env.baseUrl);
    await got;
    await page.getByTestId('dashboard-toggle').click();
    await page.waitForURL('**/#/dashboard');
    // 离开期间新增一件已发布作品：新文档 46 张 vs 旧文档 45 张（可区分成员）
    const artistId = env.seed.artist();
    const round = env.seed.round();
    const late = env.seed.work({ sourcePid: 999, postedAt: 1800000000000 });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: late });
    const second = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
    await page.goBack();
    const fresh = await (await second).json();
    await page.waitForFunction((v) => document.querySelector('.waterfall-page')?.__vue__?.wf.version === v, fresh.version);
    const read = () => page.evaluate(() => {
      const v = document.querySelector('.waterfall-page').__vue__;
      return { viewId: v.wf.viewId, version: v.wf.version, page: v.page, items: v.items.length, pendingPage: v.pendingPage, error: v.refreshError };
    });
    out('REMOUNT_NEW', { oldVersion: oldView.version, freshVersion: fresh.version, ...(await read()) });
    release();
    await finished;
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const stale = await read();
    out('REMOUNT_OLD_ARRIVED', stale);
    assert.equal(stale.viewId, fresh.viewId);
    assert.equal(stale.version, fresh.version);
    const next = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await page.getByTestId('waterfall-load-more').click();
    const status = (await next).status();
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.items.length === 46);
    out('REMOUNT_LOAD', { status, ...(await read()) });
    assert.equal(status, 200);
  } finally {
    await browser.close();
    await env.close();
  }
}

// M2S6-03：黑名单在途添加 + 真实 chip 删除 → 终态三者一致
async function p3() {
  head('M2S6-03 BLACKLIST');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env);
    const page = await browser.newPage();
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
    await page.getByTestId('filter-blacklist').click();
    await page.getByTestId('blacklist-input').waitFor();
    let release; let ready; let done;
    const held = new Promise((r) => { release = r; });
    const got = new Promise((r) => { ready = r; });
    const finished = new Promise((r) => { done = r; });
    let writes = 0;
    const payloads = [];
    await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
      if (route.request().method() !== 'PUT') {
        await route.continue();
        return;
      }
      const order = ++writes;
      payloads.push({ order, value: route.request().postDataJSON().value });
      if (order === 1) {
        ready();
        await held;
      }
      const response = await route.fetch();
      await route.fulfill({ response });
      if (order === 1) done();
    });
    await page.getByTestId('blacklist-input').fill('touhou');
    await page.getByTestId('blacklist-add').click();
    await got;
    await page.getByTestId('blacklist-chip').locator('.v-chip__close').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="blacklist-chip"]').length === 0);
    out('BLACKLIST_REMOVE_COMMITTED', {
      chips: await page.getByTestId('blacklist-chip').count(),
      items: await page.locator('[data-testid^="waterfall-item-"]').count(),
      writes,
    });
    release();
    await finished;
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.items.length === 12);
    await page.waitForFunction(async () => (await (await fetch('/api/ui-prefs/waterfall_blacklist')).json()).value === '[]');
    const pref = await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json();
    const result = {
      writes: payloads,
      uiChips: await page.getByTestId('blacklist-chip').count(),
      stored: pref.value,
      items: await page.locator('[data-testid^="waterfall-item-"]').count(),
      message: await page.getByTestId('blacklist-message').count(),
    };
    out('BLACKLIST_LATE_ADD', result);
    assert.equal(result.uiChips, 0);
    assert.equal(result.stored, '[]');
    assert.equal(result.items, 12);
    assert.equal(result.message, 0);
  } finally {
    await browser.close();
    await env.close();
  }
}

// M2S6-04：真实重启（复制临时库 → 新 main.js 进程 → 全新浏览器）恢复上次筛选模式
async function p4() {
  head('M2S6-04 RESTART');
  const env = await startWaterfallEnv();
  const dir = fs.mkdtempSync(path.join('D:/tmp', 'b05-fix9-restart-'));
  let child = null;
  let browser = await chromium.launch({ channel: 'chrome', headless: true });
  let envClosed = false;
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage();
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
    const refreshed = page.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId('filter-strict').click();
    await refreshed;
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.wf.version === 2);
    const pref = await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_strict`)).json();
    out('BEFORE_RESTART', { stored: pref.value, strict: await page.evaluate(() => document.querySelector('.waterfall-page').__vue__.wf.strict) });
    fs.copyFileSync(path.join(env.dir, 'e2e.db'), path.join(dir, 'r275.db'));
    await browser.close();
    browser = null;
    await env.close();
    envClosed = true;
    const reserve = http.createServer();
    const port = await listenFree(reserve);
    await new Promise((r) => reserve.close(r));
    child = spawn(process.execPath, ['src/server/main.js'], {
      cwd: process.cwd(),
      env: { ...process.env, R275_DATA_DIR: dir, R275_LIBRARY_ROOT: path.join(dir, 'library'), R275_PORT: String(port) },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (b) => { stdout += b; });
    child.stderr.on('data', (b) => { stderr += b; });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`startup timeout ${stdout} ${stderr}`)), 20000);
      child.stdout.on('data', () => {
        if (stdout.includes('R275 访问地址:')) { clearTimeout(timer); resolve(); }
      });
      child.once('exit', (c) => { clearTimeout(timer); reject(new Error(`startup exit ${c} ${stderr}`)); });
    });
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const next = await browser.newPage();
    const requests = [];
    next.on('request', (r) => { if (r.url().includes('/api/ui-prefs/waterfall_strict')) requests.push(r.method()); });
    const initial = next.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
    await next.goto(`http://127.0.0.1:${port}`);
    const response = await initial;
    await next.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'ready');
    const stored = await (await next.request.get(`http://127.0.0.1:${port}/api/ui-prefs/waterfall_strict`)).json();
    const state = await next.evaluate(() => {
      const v = document.querySelector('.waterfall-page').__vue__;
      return { strict: v.wf.strict, active: document.querySelectorAll('.wf-filter__mode--active').length, items: v.items.length };
    });
    const result = {
      stored: stored.value,
      queryStrict: new URL(response.url()).searchParams.get('strict'),
      browserPreferenceRequests: requests,
      ...state,
    };
    out('NEW_PROCESS_NEW_BROWSER', result);
    assert.equal(result.stored, 'strict');
    assert.equal(result.strict, 'strict');
    assert.equal(result.queryStrict, 'strict');
    assert.equal(result.active, 1);
    assert.equal(result.items, 40);
  } finally {
    if (browser) await browser.close();
    if (child && child.exitCode === null) {
      const ended = new Promise((r) => child.once('exit', r));
      child.kill();
      await ended;
    }
    if (!envClosed) await env.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

// M2S6-05：两页签（同 context）各自冻结分页；第二页签首次加载不使第一页签 409
async function p5() {
  head('M2S6-05 TABS');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env, { count: 45 });
    const context = await browser.newContext();
    const one = await context.newPage();
    const two = await context.newPage();
    await one.goto(env.baseUrl);
    await one.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
    const read = (p) => p.evaluate(() => {
      const v = document.querySelector('.waterfall-page').__vue__;
      return { viewId: v.wf.viewId, version: v.wf.version, page: v.page, items: v.items.length, error: v.refreshError };
    });
    out('TAB_ONE', await read(one));
    await two.goto(env.baseUrl);
    await two.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
    out('TAB_TWO', await read(two));
    const next = one.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await one.getByTestId('waterfall-load-more').click();
    const response = await next;
    const payload = await response.json();
    out('TAB_ONE_LOAD', {
      status: response.status(),
      server: { viewId: payload.viewId, page: payload.page, items: payload.items.length },
      ...(await read(one)),
    });
    assert.equal(response.status(), 200);
    const after = await read(one);
    assert.deepEqual({ page: after.page, items: after.items }, { page: 2, items: 45 });
  } finally {
    await browser.close();
    await env.close();
  }
}

// M2S6-06：M2 无 open 事件的终端消费者，封面无无动作的可交互外观
async function p6() {
  head('M2S6-06 OPEN');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env);
    const page = await browser.newPage();
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
    const pub = await page.evaluate(() => {
      const m = document.querySelector('.wf-grid').__vue__;
      const c = document.querySelector('.posts-image-card').__vue__;
      const cover = document.querySelector('[data-testid="card-cover"]');
      return {
        cardListeners: Object.keys(c.$listeners),
        masonryListeners: Object.keys(m.$listeners),
        coverRole: cover.getAttribute('role'),
        coverTabindex: cover.getAttribute('tabindex'),
        coverCursor: getComputedStyle(cover).cursor,
      };
    });
    out('OPEN_EVENT_CONSUMERS', pub);
    assert.equal(pub.masonryListeners.includes('open'), false);
    assert.equal(pub.cardListeners.includes('open'), false);
    assert.equal(pub.coverRole, null);
    assert.equal(pub.coverTabindex, null);
    assert.equal(pub.coverCursor, 'auto');
  } finally {
    await browser.close();
    await env.close();
  }
}

// M2S6-07：坏 JSON 回空分支已删，缺失值分支仍在（上游写入全部经唯一规范化）
async function p7() {
  head('M2S6-07 PREF');
  const env = await startWaterfallEnv();
  try {
    const accepted = [];
    for (const value of ['', 'not-json', '[bad-json', ['touhou', 'hakurei_reimu'], []]) {
      const put = await fetch(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value }),
      });
      assert.equal(put.status, 200);
      const get = await (await fetch(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json();
      assert.ok(Array.isArray(JSON.parse(get.value)));
      accepted.push({ input: value, stored: get.value });
    }
    const rejected = [];
    for (const value of [3, [3], {}]) {
      const r = await fetch(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value }),
      });
      assert.equal(r.status, 400);
      rejected.push({ input: value, status: r.status });
    }
    const text = fs.readFileSync('src/web/waterfall/BlacklistModal.vue', 'utf8');
    const badJsonFallback = /try\s*\{\s*this\.list = body\.value \? JSON\.parse\(body\.value\) : \[\];\s*\} catch \{\s*this\.list = \[\]/.test(text);
    const missingValueBranch = /this\.list = body\.value \? JSON\.parse\(body\.value\) : \[\];/.test(text);
    out('PREF_WRITER', {
      accepted,
      rejected,
      malformedJsonFromAcceptedWrites: 0,
      uiBadJsonFallbackPresent: badJsonFallback,
      missingValueBranchPresent: missingValueBranch,
    });
    assert.equal(badJsonFallback, false);
    assert.equal(missingValueBranch, true);
  } finally {
    await env.close();
  }
}

for (const probe of [p1, p2, p3, p4, p5, p6, p7]) await probe();
console.log('\nM2S6_PROBES: PASS 7/7');
