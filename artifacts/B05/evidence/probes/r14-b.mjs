// r14 一审增量探针 B：store 初值 / setter 直传 / 提交端无第二种兜底（隔离 Node 进程）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getWaterfallUi, setWaterfallView, setWaterfallStrict } from 'file:///D:/program%20files/tools/codeg-YDP/src/web/shell/store.js';

const out = (k, v) => console.log(k + '=' + JSON.stringify(v));
let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log('RESULT ' + name + '=PASS'); }
  catch (e) { failures += 1; console.log('RESULT ' + name + '=FAIL ' + e.message); }
};

// 1) 启动初值（未被任何成功提交触碰）
const init = { ...getWaterfallUi() };
out('B_STORE_INITIAL', init);
check('B_STORE_INITIAL_USABLE', () => {
  assert.deepEqual(init, { viewId: null, version: 0, page: 1, strict: '' });
});

// 2) 合法值直传（逐字段恒等）
const legal = { viewId: 'wf-9-1700000000000', version: 7, page: 3 };
setWaterfallView(legal);
const afterLegal = { ...getWaterfallUi() };
out('B_SETTER_LEGAL', afterLegal);
check('B_SETTER_LEGAL_IDENTITY', () => {
  assert.equal(afterLegal.viewId, legal.viewId);
  assert.equal(afterLegal.version, legal.version);
  assert.equal(afterLegal.page, legal.page);
});

// 3) 合成坏值原样落地（证伪「换皮成校验/默认参数」：没有第二层修补）
setWaterfallView({ viewId: undefined, version: 'bad', page: 0 });
const raw = { viewId: String(getWaterfallUi().viewId), version: getWaterfallUi().version, page: getWaterfallUi().page };
out('B_SETTER_RAW_PASSTHROUGH', raw);
check('B_SETTER_NO_REPAIR', () => {
  assert.equal(raw.viewId, 'undefined');
  assert.equal(raw.version, 'bad');
  assert.equal(raw.page, 0);
});

// 4) 缺参调用不再补默认（旧实现会补 null/0/1；现应原样 undefined）
setWaterfallView({});
const empty = { viewId: String(getWaterfallUi().viewId), version: String(getWaterfallUi().version), page: String(getWaterfallUi().page) };
out('B_SETTER_NO_ARGS', empty);
check('B_SETTER_NO_DEFAULTS', () => {
  assert.deepEqual(empty, { viewId: 'undefined', version: 'undefined', page: 'undefined' });
});

// 5) setWaterfallStrict 的 typeof 判定保留（真实可非字符串事实，不在本轮射程）
setWaterfallStrict(3);
const strictNum = getWaterfallUi().strict;
setWaterfallStrict('strict');
const strictStr = getWaterfallUi().strict;
out('B_STRICT_KEEP', { fromNumber: strictNum, fromString: strictStr });
check('B_STRICT_UNTOUCHED', () => {
  assert.equal(strictNum, '');
  assert.equal(strictStr, 'strict');
});

// 6) 源码面：提交端与写入口无第二套兜底
const pageSrc = fs.readFileSync('src/web/waterfall/WaterfallPage.vue', 'utf8');
const storeSrc = fs.readFileSync('src/web/shell/store.js', 'utf8');
const applyView = pageSrc.slice(pageSrc.indexOf('applyView(payload'), pageSrc.indexOf('// 位置锚点回写'));
const setter = storeSrc.slice(storeSrc.indexOf('export function setWaterfallView'), storeSrc.indexOf('export function setWaterfallStrict'));
const patterns = {
  nullishArray: /\?\?\s*\[\]/.test(applyView),
  nullishZero: /\?\?\s*0\b/.test(applyView),
  numberOr: /Number\([^)]*\)\s*\|\|\s*0/.test(setter),
  isInteger: /Number\.isInteger/.test(setter),
  throwInApply: /throw\s/.test(applyView),
  devAssert: /console\.assert|invariant|__DEV__/.test(applyView + setter),
  defaultParam: /=\s*(null|0|1|\{\})\s*[,)]/.test(setter),
  setterWrites: (setter.match(/wf\.\w+\s*=/g) || []),
};
out('B_SOURCE_SCAN', { patterns, applyViewLen: applyView.length, setterLen: setter.length });
check('B_NO_SECOND_FALLBACK', () => {
  assert.equal(patterns.nullishArray, false);
  assert.equal(patterns.nullishZero, false);
  assert.equal(patterns.numberOr, false);
  assert.equal(patterns.isInteger, false);
  assert.equal(patterns.throwInApply, false);
  assert.equal(patterns.devAssert, false);
  assert.equal(patterns.defaultParam, false);
  assert.deepEqual(patterns.setterWrites, ['wf.viewId =', 'wf.version =', 'wf.page =']);
});

// 7) 唯一写入口（全仓 grep）
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = dir + '/' + e.name;
  return e.isDirectory() ? walk(p) : [p];
});
const files = [...walk('src'), ...walk('tests')].filter((f) => /\.(js|mjs|vue)$/.test(f));
const hits = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
  .map((line, i) => ({ f, i: i + 1, line }))
  .filter((x) => /setWaterfallView\s*\(/.test(x.line) && !/export function/.test(x.line))
  .map((x) => x.f + ':' + x.i));
out('B_SETTER_CALLERS', hits);
check('B_SINGLE_WRITE_ENTRY', () => {
  assert.deepEqual(hits, ['src/web/waterfall/WaterfallPage.vue:150']);
});

// 8) applyView 内的字段来源逐行（无第二份分页事实）
const lines = pageSrc.split('\n').slice(139, 153).map((l, i) => (140 + i) + ': ' + l);
out('B_APPLYVIEW_LINES', lines);

console.log('');
console.log('R14B_FAILURES=' + failures);
process.exit(failures === 0 ? 0 : 1);
