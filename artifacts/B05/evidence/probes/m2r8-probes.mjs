// B05 M2 整改 r11 探针（二审全量 r8 §8 的四条阻断 M2S8-01…04，逐条实测）。
// 用法（仓根）：node artifacts/B05/evidence/probes/m2r8-probes.mjs
// 每条独立成败：观测值先打印（RED/GREEN 都可读），断言按「修复后应有终态」写；任一失败 exit 1。
// p1—p3 走 src 真模块/真服务；p4 走真 Chrome（读的是 dist，需先 npm run build）。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../../../../tests/e2e/fixtures/waterfall-env.js';
import { parseBlacklistPref } from '../../../../src/server/waterfall/prefs.js';

const out = (label, value) => console.log(`${label}=${JSON.stringify(value)}`);
const head = (name) => console.log(`\n== ${name} ==`);
const results = [];

async function run(name, fn) {
  head(name);
  try {
    await fn();
    results.push([name, true]);
    console.log(`RESULT ${name}=PASS`);
  } catch (err) {
    results.push([name, false]);
    console.log(`RESULT ${name}=FAIL ${err.message}`);
  }
}

// M2S8-01：GET 只新建文档，不再接受 viewId 重建。
async function p1() {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 3 });
    const get = async (qs = '') => {
      const res = await fetch(`${env.baseUrl}/api/waterfall${qs}`);
      return { status: res.status, body: await res.json() };
    };
    const first = await get();
    const withId = await get(`?viewId=${encodeURIComponent(first.body.viewId)}`);
    out('GET_FIRST', { status: first.status, viewId: first.body.viewId, version: first.body.version });
    out('GET_WITH_VIEWID', { asked: first.body.viewId, status: withId.status, viewId: withId.body.viewId, version: withId.body.version });
    assert.equal(withId.status, 200);
    assert.notEqual(withId.body.viewId, first.body.viewId); // 不再挂回旧文档
    assert.equal(withId.body.version, 1);
    // 正对照：POST /refresh 带身份仍是同文档重建（同 id、version+1）
    const refreshed = await fetch(`${env.baseUrl}/api/waterfall/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewId: first.body.viewId }),
    });
    const payload = await refreshed.json();
    out('REFRESH_WITH_VIEWID', { status: refreshed.status, viewId: payload.viewId, version: payload.version });
    assert.equal(payload.viewId, first.body.viewId);
    assert.equal(payload.version, first.body.version + 1);
  } finally {
    await env.close();
  }
}

// M2S8-02：受控写面保证的合法 JSON 不再被读面修成空集；缺失值仍为空集。
async function p2() {
  const badJson = (() => {
    try {
      return { returned: parseBlacklistPref('[bad-json') };
    } catch (err) {
      return { threw: err.constructor.name };
    }
  })();
  out('PARSE_BLACKLIST_BAD_JSON', badJson);
  out('PARSE_BLACKLIST_MISSING', { null: parseBlacklistPref(null), empty: parseBlacklistPref(undefined) });
  assert.ok(badJson.threw, '坏 JSON 仍被回空');
  assert.deepEqual(parseBlacklistPref(null), []);
  assert.deepEqual(parseBlacklistPref(undefined), []);

  const env = await startWaterfallEnv();
  try {
    const { workIds } = await seedWaterfall(env, { count: 2 });
    env.db.prepare("UPDATE work_meta SET tags_json = '[bad-json' WHERE work_id = ?").run(workIds[0]);
    const res = await fetch(`${env.baseUrl}/api/waterfall`);
    const text = await res.text();
    out('TAGS_BAD_JSON_READ', { status: res.status, body: text.slice(0, 120) });
    assert.notEqual(res.status, 200); // 不再静默读成无标签成功载荷
  } finally {
    await env.close();
  }
}

// M2S8-03：最近快照读取链（currentHead→currentSnapshot→last）已删，源码面无读取者。
function p3() {
  const roots = ['src', 'tests'];
  const hits = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(js|mjs|vue)$/.test(entry.name)) {
        const lines = fs.readFileSync(p, 'utf8').split('\n');
        lines.forEach((line, i) => {
          if (/\b(currentHead|currentSnapshot)\b/.test(line)) hits.push(`${p.split(path.sep).join('/')}:${i + 1}`);
        });
      }
    }
  };
  roots.forEach(walk);
  out('ACCESSOR_READS', hits);
  assert.deepEqual(hits, []);
}

// M2S8-04：真实旋转只转图片/封面本体；覆盖层仍为卡片直接子节点且可见。
async function p4() {
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env);
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelectorAll('[data-testid^="waterfall-item-"]').length > 0);
    const item = page.locator('[data-testid="waterfall-card"]').first();
    const cover = item.getByTestId('card-cover');
    await item.hover();
    const before = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="waterfall-card"]');
      const rect = card.getBoundingClientRect();
      const area = (el) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, rect.right) - Math.max(r.left, rect.left));
        const h = Math.max(0, Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top));
        return Math.round(w * h * 100) / 100;
      };
      const coverEl = card.querySelector('[data-testid="card-cover"]');
      return {
        cardChildren: Array.from(card.children).map((el) => el.className),
        coverChildren: coverEl ? Array.from(coverEl.children).length : -1,
        transform: getComputedStyle(coverEl).transform,
        source: area(card.querySelector('[data-testid="card-source"]')),
        actions: area(card.querySelector('[data-testid="card-actions"]')),
      };
    });
    await item.getByTestId('card-rotate').click();
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="waterfall-card"] [data-testid="card-cover"]');
      return el && getComputedStyle(el).transform !== 'none';
    });
    const after = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="waterfall-card"]');
      const rect = card.getBoundingClientRect();
      const area = (el) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, rect.right) - Math.max(r.left, rect.left));
        const h = Math.max(0, Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top));
        return Math.round(w * h * 100) / 100;
      };
      const coverEl = card.querySelector('[data-testid="card-cover"]');
      return {
        cardChildren: Array.from(card.children).map((el) => el.className),
        coverChildren: coverEl ? Array.from(coverEl.children).length : -1,
        transform: getComputedStyle(coverEl).transform,
        source: area(card.querySelector('[data-testid="card-source"]')),
        actions: area(card.querySelector('[data-testid="card-actions"]')),
      };
    });
    out('ROTATE_OVERLAY_BEFORE', before);
    out('ROTATE_OVERLAY_AFTER', after);
    assert.deepEqual(after.cardChildren, ['post-image-v', 'posts-image-type', 'posts-image-wh', 'posts-image-actions']);
    assert.equal(after.coverChildren, 0);
    assert.equal(after.transform, 'matrix(0, 1, -1, 0, 0, 0)'); // 仅封面本体被旋转
    assert.ok(after.source > 0 && after.source === before.source, '旋转后来源信息不可见或位移');
    assert.ok(after.actions > 0 && after.actions === before.actions, '旋转后动作条不可见或位移');
  } finally {
    await browser.close();
    await env.close();
  }
}

await run('M2S8-01', p1);
await run('M2S8-02', p2);
await run('M2S8-03', p3);
await run('M2S8-04', p4);

const failed = results.filter(([, ok]) => !ok);
console.log(`\nM2R8_PROBES: ${failed.length === 0 ? 'PASS' : 'FAIL'} ${results.length - failed.length}/${results.length}`);
if (failed.length > 0) process.exitCode = 1;
