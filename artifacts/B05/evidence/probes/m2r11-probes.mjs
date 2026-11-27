// B05 M2 整改 r10 探针（一审增量 r11 §5 的 M2R11-01／M2R11-02 反证，逐条重跑）。
// 用法（仓根）：node artifacts/B05/evidence/probes/m2r11-probes.mjs
// 断言按「修复后应有的终态」写——反例复现时断言失败（exit≠0）。全部走真实本地临时服务/真库/HTTP/Chrome。
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../../../../tests/e2e/fixtures/waterfall-env.js';

const out = (label, value) => console.log(`${label}=${JSON.stringify(value)}`);
const head = (name) => console.log(`\n== ${name} ==`);

// M2R11-01：刷新必须指出所属文档——缺 viewId 与「文档不存在」同一原因码，且不静默新建文档。
async function p1() {
  head('M2R11-01 refresh 缺 viewId → 409，且不新建文档');
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 3 });
    const post = async (body) => {
      const res = await fetch(`${env.baseUrl}/api/waterfall/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    };
    const get = async () => (await fetch(`${env.baseUrl}/api/waterfall`)).json();
    const first = await get();
    out('P1_FIRST_GET', { viewId: first.viewId, version: first.version });
    const empty = await post({});
    out('P1_REFRESH_EMPTY_BODY', { status: empty.status, ...empty.body });
    const noId = await post({ strict: null });
    out('P1_REFRESH_NO_VIEWID', { status: noId.status, ...noId.body });
    // 文档 id 计数器只在真正建文档时递增：两次被拒之后新建的文档应是第 2 份（wf-2），不是 wf-4
    const next = await get();
    out('P1_NEXT_GET', { viewId: next.viewId, version: next.version });
    const ok = await post({ viewId: first.viewId });
    out('P1_REFRESH_WITH_VIEWID', { status: ok.status, viewId: ok.body.viewId, version: ok.body.version });
    assert.equal(empty.status, 409);
    assert.equal(empty.body.error, 'stale_view');
    assert.equal(noId.status, 409);
    assert.equal(noId.body.error, 'stale_view');
    assert.ok(next.viewId.startsWith('wf-2-'), `被拒刷新占用了文档配额：next=${next.viewId}`);
    assert.equal(ok.body.viewId, first.viewId);
    assert.equal(ok.body.version, first.version + 1);
  } finally {
    await env.close();
  }
}

// M2R11-02：一次网络层失败只影响那一次编辑——写入链保活，第二次编辑仍发出 PUT 且终态一致。
async function p2() {
  head('M2R11-02 单次 fetch 失败后第二次编辑仍发出 PUT');
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await seedWaterfall(env);
    const page = await browser.newPage();
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
    await page.getByTestId('filter-blacklist').click();
    await page.getByTestId('blacklist-input').waitFor();
    let puts = 0;
    await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
      if (route.request().method() !== 'PUT') {
        await route.continue();
        return;
      }
      puts += 1;
      if (puts === 1) {
        await route.abort('failed'); // 网络层失败，不是 HTTP 错误
        return;
      }
      await route.continue();
    });
    await page.getByTestId('blacklist-input').fill('touhou');
    await page.getByTestId('blacklist-add').click();
    await page.getByTestId('blacklist-message').waitFor();
    const failed = await page.evaluate(() => ({
      chips: document.querySelectorAll('[data-testid="blacklist-chip"]').length,
      message: document.querySelector('[data-testid="blacklist-message"]')?.textContent,
    }));
    out('P2_AFTER_FAILED_WRITE', { puts, ...failed });
    await page.getByTestId('blacklist-input').fill('hakurei_reimu');
    await page.getByTestId('blacklist-add').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="blacklist-chip"]').length === 2);
    let stored = null;
    for (let i = 0; i < 40; i += 1) {
      stored = (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_blacklist`)).json()).value;
      if (stored === '["touhou","hakurei_reimu"]') break;
      await page.waitForTimeout(50);
    }
    const chips = await page.getByTestId('blacklist-chip').allInnerTexts();
    out('P2_AFTER_SECOND_EDIT', { puts, stored, chips: chips.map((t) => t.replace('×', '').trim()) });
    assert.equal(puts, 2); // 第二次编辑真的发出（链未被上一次的失败掐断）
    assert.equal(stored, '["touhou","hakurei_reimu"]');
  } finally {
    await browser.close();
    await env.close();
  }
}

await p1();
await p2();
console.log('\nM2R11_PROBES: PASS 2/2');
