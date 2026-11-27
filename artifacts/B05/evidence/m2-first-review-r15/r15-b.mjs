// r15 一审增量 · 真实浏览器面（真 Chrome + 真服务 + 真库；独立探针）
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const out = (k, v) => console.log(k + '=' + JSON.stringify(v));
let fails = 0;
const check = (name, fn) => { try { fn(); console.log('RESULT ' + name + '=PASS'); } catch (e) { fails += 1; console.log('RESULT ' + name + '=FAIL ' + e.message); } };

const READY = 'document.querySelector(".waterfall-page") && document.querySelector(".waterfall-page").__vue__ && document.querySelector(".waterfall-page").__vue__.state === "ready"';
const LAYOUT = '(function(){var m=document.querySelector("[data-testid=waterfall-masonry]").__vue__;return {cols:m.cols,gridWidth:m.gridWidth,colWidth:m.colWidth,spans:m.spans,layout:m.layout.map(function(e){return {workId:e.card.workId,column:e.column,top:e.top,span:e.span,rendered:e.rendered};})};})()';
const DOM = '(function(){return Array.from(document.querySelectorAll("[data-testid^=waterfall-item-]")).map(function(el){return {workId:el.getAttribute("data-work-id"),columnStart:el.style.gridColumnStart,rowStart:el.style.gridRowStart,rowEnd:el.style.gridRowEnd,height:el.getBoundingClientRect().height,sourceText:(el.querySelector("[data-testid=card-source]")||{}).textContent||null};});})()';

const browser = await chromium.launch({ channel: 'chrome', headless: true });

// ---------- A 真实列数几何 / 长图 / 多列 / 无展示来源 ----------
const BASE = 1700000000000;
const env = await startWaterfallEnv();
const artistId = env.seed.artist();
const round = env.seed.round();
const specs = [
  { source: 'Y', sourcePid: 201, resolution: '800x600', postedAt: BASE + 0, tags: ['touhou', 'a'] },
  { source: 'Y', sourcePid: 202, resolution: '600x900', postedAt: BASE + 60000, tags: ['b'] },
  { source: 'Y', sourcePid: 203, resolution: '800x16000', postedAt: BASE + 120000, tags: ['c'] },
  { source: 'Y', sourcePid: 204, resolution: '900x500', postedAt: BASE + 180000, tags: ['d'] },
  { source: 'Y', sourcePid: 205, resolution: '800x600', postedAt: BASE + 240000, tags: ['e'] },
  { source: 'X', sourcePid: 206, resolution: '800x600', postedAt: BASE + 300000, tags: ['f'] },
];
const workIds = [];
for (const s of specs) {
  const workId = env.seed.work({ ...s, originUrl: `https://example.invalid/${s.sourcePid}` });
  env.seed.release({ roundId: round.id, artistId, source: s.source, workId });
  workIds.push(workId);
}

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
const anchorPuts = [];
page.on('console', (m) => consoleMsgs.push(m.type() + ':' + m.text()));
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('request', (r) => {
  if (r.url().includes('/api/ui-prefs/waterfall_anchor') && r.method() === 'PUT') anchorPuts.push(r.postData());
});
await page.goto(env.baseUrl);
await page.waitForFunction(READY);

const layout = await page.evaluate(LAYOUT);
const dom = await page.evaluate(DOM);
out('A_LAYOUT', layout);
out('A_DOM', dom);
out('A_CONSOLE', consoleMsgs.filter((m) => /warn|error/i.test(m)));
out('A_PAGE_ERRORS', pageErrors);
out('A_ANCHOR_PUTS', anchorPuts);

const byId = new Map(dom.map((d) => [String(d.workId), d]));
const spanOf = (wid) => layout.layout.find((e) => String(e.workId) === String(wid)).span;

check('A_REAL_COLUMNS', () => {
  if (layout.cols !== 3) throw new Error('cols=' + layout.cols);
  if (layout.colWidth !== 416) throw new Error('colWidth=' + layout.colWidth);
  const used = new Set(layout.layout.map((e) => e.column));
  if (used.size !== 3) throw new Error('usedColumns=' + [...used].join(','));
});
check('A_REAL_SPANS', () => {
  const expect = { 0: 320, 1: 632, 2: 8328, 3: 240, 4: 320, 5: 320 };
  workIds.forEach((wid, i) => { if (spanOf(wid) !== expect[i]) throw new Error('span[' + i + ']=' + spanOf(wid) + ' expect ' + expect[i]); });
});
check('A_DOM_GEOMETRY', () => {
  layout.layout.forEach((e) => {
    const d = byId.get(String(e.workId));
    if (!d) throw new Error('missing dom ' + e.workId);
    if (d.columnStart !== String(e.column + 1)) throw new Error('colStart ' + e.workId + '=' + d.columnStart);
    if (d.rowStart !== String(e.top + 1)) throw new Error('rowStart ' + e.workId + '=' + d.rowStart);
    if (d.rowEnd !== 'span ' + e.span) throw new Error('rowEnd ' + e.workId + '=' + d.rowEnd);
    const cardH = e.span - 8;
    if (Math.abs(d.height - cardH) > 1) throw new Error('height ' + e.workId + '=' + d.height + ' expect~' + cardH);
  });
});
check('A_LONG_IMAGE_RENDERED', () => {
  const longEntry = layout.layout.find((e) => e.span === 8328);
  if (!longEntry) throw new Error('no long span');
  if (longEntry.rendered !== true) throw new Error('long not rendered at top');
  if (byId.get(String(longEntry.workId)).height < 8000) throw new Error('long height=' + byId.get(String(longEntry.workId)).height);
});
check('A_NO_DISPLAY_SOURCE_CARD', () => {
  const noSourceId = String(workIds[5]);
  const d = byId.get(noSourceId);
  if (!d) throw new Error('card missing');
  if (d.sourceText !== null) throw new Error('unexpected source text=' + d.sourceText);
  const withSource = workIds.slice(0, 5).map((wid) => byId.get(String(wid)).sourceText);
  if (withSource.some((t) => t === null)) throw new Error('legal source row lost: ' + JSON.stringify(withSource));
});
check('A_ANCHOR_FIRST_CARD', () => {
  if (anchorPuts.length !== 1) throw new Error('anchorPuts=' + anchorPuts.length);
  if (anchorPuts[0] !== JSON.stringify({ value: String(workIds[0]) })) throw new Error('anchor body=' + anchorPuts[0]);
});
check('A_NO_VUE_REQUIRED_WARNING', () => {
  const bad = consoleMsgs.filter((m) => /Missing required prop/i.test(m));
  if (bad.length) throw new Error(bad.join(' | '));
});
check('A_NO_PAGE_ERROR', () => { if (pageErrors.length) throw new Error(pageErrors.join(' | ')); });

// ---------- B 黑名单真实链路：view.js 传值恒为数组 ----------
const putPref = async (key, value) => {
  const r = await fetch(env.baseUrl + '/api/ui-prefs/' + key, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value }),
  });
  return { status: r.status, body: await r.text() };
};
const countCards = async () => {
  await page.reload();
  await page.waitForFunction(READY);
  return page.locator('[data-testid^="waterfall-item-"]').count();
};
const put1 = await putPref('waterfall_blacklist', ['touhou']);
const afterArray = await countCards();
const put2 = await putPref('waterfall_blacklist', 'touhou\nd');
const afterText = await countCards();
const put3 = await putPref('waterfall_blacklist', []);
const afterEmpty = await countCards();
out('B_BLACKLIST', { put1, afterArray, put2, afterText, put3, afterEmpty });
check('B_BLACKLIST_REAL_PATH', () => {
  if (put1.status !== 200 || afterArray !== 5) throw new Error('array put=' + JSON.stringify({ put1, afterArray }));
  if (put2.status !== 200 || afterText !== 4) throw new Error('text put=' + JSON.stringify({ put2, afterText }));
  if (put3.status !== 200 || afterEmpty !== 6) throw new Error('empty put=' + JSON.stringify({ put3, afterEmpty }));
});

// 非法名单值仍 400（上游保证数组的唯一入口）
const bad1 = await putPref('waterfall_blacklist', 3);
const bad2 = await putPref('waterfall_blacklist', { a: 1 });
out('B_BLACKLIST_BAD', { bad1, bad2 });
check('B_BLACKLIST_BAD_400', () => {
  if (bad1.status !== 400 || bad2.status !== 400) throw new Error(JSON.stringify({ bad1, bad2 }));
});

await page.close();
await env.close();

// ---------- C 真实空列表：合法 [] / 无 anchor / 空态 ----------
const env2 = await startWaterfallEnv();
env2.seed.artist();
const page2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const anchorPuts2 = [];
const errors2 = [];
page2.on('request', (r) => {
  if (r.url().includes('/api/ui-prefs/waterfall_anchor') && r.method() === 'PUT') anchorPuts2.push(r.postData());
});
page2.on('pageerror', (e) => errors2.push(String(e)));
await page2.goto(env2.baseUrl);
await page2.waitForFunction(READY);
const emptySnap = await page2.evaluate('(function(){var vm=document.querySelector(".waterfall-page").__vue__;return {items:vm.items.length,pageCount:vm.pageCount,pageCountKnown:vm.pageCountKnown,state:vm.state};})()');
const emptyState = await page2.getByTestId('waterfall-empty').count();
const gridItems = await page2.locator('[data-testid^="waterfall-item-"]').count();
out('C_EMPTY', { emptySnap, emptyState, gridItems, anchorPuts2, errors2 });
check('C_EMPTY_LIST_LEGAL', () => {
  if (emptySnap.items !== 0 || emptySnap.pageCount !== 1 || emptySnap.pageCountKnown !== true || emptySnap.state !== 'ready') throw new Error(JSON.stringify(emptySnap));
  if (emptyState !== 1 || gridItems !== 0) throw new Error('emptyState=' + emptyState + ' gridItems=' + gridItems);
  if (anchorPuts2.length !== 0) throw new Error('anchor PUT on empty page=' + JSON.stringify(anchorPuts2));
  if (errors2.length) throw new Error(errors2.join(' | '));
});
await page2.close();
await env2.close();

await browser.close();
console.log(fails === 0 ? 'R15B_BROWSER: PASS' : 'R15B_BROWSER: FAIL/' + fails);
process.exit(fails === 0 ? 0 : 1);
