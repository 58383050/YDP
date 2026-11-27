// M2S12-01 判据：数组已被上游保证之后的消费端不再补空。
// 运行：node D:/tmp/m2s12-01-probe.mjs（仓根）。
// 断言方向＝修后状态；修前红于「修补表达式仍在」「缺失数组仍得到正常空结果」两组。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const local = (p) => import(pathToFileURL(path.join(root, p)).href);
const log = (k, v) => console.log(k + '=' + JSON.stringify(v));

const checks = [];
const check = (name, detail, ok) => {
  checks.push({ name, ok });
  log('CHECK_' + name, { ...detail, ok });
};
const outcome = (fn) => {
  try {
    return { value: fn() };
  } catch (e) {
    return { threw: e.constructor.name };
  }
};

// ---- ① 源码：修补表达式清点 ----
const files = ['src/web/waterfall/waterfall-model.js', 'src/web/waterfall/WaterfallMasonry.vue', 'src/server/waterfall/filter.js'];
const hits = [];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  text.split(/\r?\n/).forEach((line, i) => {
    if (/\(\s*(items|card\.sources|blacklist)\s*\?\?\s*\[\s*\]\s*\)/.test(line) || /items:\s*\{\s*type:\s*Array,\s*default:\s*\(\)\s*=>\s*\[\s*\]\s*\}/.test(line)) {
      hits.push(`${f}:${i + 1}:${line.trim()}`);
    }
  });
}
check('ARRAY_REPAIR_SITES', { hits }, hits.length === 0);

// ---- ② 哨兵：缺失数组不再被解释成「正常空结果」 ----
const { anchorWorkOf, displaySourceRow } = await local('src/web/waterfall/waterfall-model.js');
const { applyBlacklist } = await local('src/server/waterfall/filter.js');
const cards = [{ tags: ['東方', 'scenery'] }, { tags: ['touhou'] }, { tags: ['landscape'] }];

const anchorNull = outcome(() => anchorWorkOf(null));
const anchorUndef = outcome(() => anchorWorkOf(undefined));
check('SENTINEL_ANCHOR_MISSING_ARRAY', { null: anchorNull, undefined: anchorUndef }, 'threw' in anchorNull && 'threw' in anchorUndef);

const sourceMissing = outcome(() => displaySourceRow({ displaySource: 'Y', sources: undefined }));
check('SENTINEL_SOURCES_MISSING_ARRAY', { sourcesUndefined: sourceMissing }, 'threw' in sourceMissing);

const blacklistNull = outcome(() => applyBlacklist(cards, null));
const blacklistUndef = outcome(() => applyBlacklist(cards, undefined));
check(
  'SENTINEL_BLACKLIST_MISSING_ARRAY',
  { null: blacklistNull, undefined: blacklistUndef },
  'threw' in blacklistNull && 'threw' in blacklistUndef,
);

const masonry = fs.readFileSync('src/web/waterfall/WaterfallMasonry.vue', 'utf8');
const itemsPropLine = masonry.split(/\r?\n/).find((l) => /^\s*items:\s*\{/.test(l)) ?? null;
check('MASONRY_ITEMS_PROP_NO_DEFAULT', { line: itemsPropLine?.trim() ?? null }, itemsPropLine != null && !/default/.test(itemsPropLine));

// ---- ③ 合法输入：行为逐值不变 ----
const legal = {
  emptyPage: anchorWorkOf([]),
  firstCard: anchorWorkOf([{ workId: 7 }]),
  skipNullWorkId: anchorWorkOf([{ workId: null }, { workId: 9 }]),
  noDisplaySource: displaySourceRow({ displaySource: null, sources: [{ source: 'Y' }] }),
  noMatchingRow: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'P' }] }),
  confirmedUnavailable: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'Y', status: 'unavailable_confirmed' }] }),
  pickedRow: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'P' }, { source: 'Y', originUrl: 'https://y/x' }] })?.source ?? null,
  noBlacklistFiltering: applyBlacklist(cards, []).length,
  caseInsensitive: applyBlacklist(cards, ['東方']).length,
  uppercaseWord: applyBlacklist(cards, ['SCENERY']).length,
  nonHitWord: applyBlacklist(cards, ['r18']).length,
};
log('LEGAL_INPUTS', legal);
check(
  'LEGAL_INPUTS_UNCHANGED',
  legal,
  legal.emptyPage === null &&
    legal.firstCard === 7 &&
    legal.skipNullWorkId === 9 &&
    legal.noDisplaySource === null &&
    legal.noMatchingRow === null &&
    legal.confirmedUnavailable === null &&
    legal.pickedRow === 'Y' &&
    legal.noBlacklistFiltering === 3 &&
    legal.caseInsensitive === 2 &&
    legal.uppercaseWord === 2 &&
    legal.nonHitWord === 3,
);

const failed = checks.filter((c) => !c.ok);
log('CHECKS', checks);
assert.deepEqual(failed.map((c) => c.name), []);
console.log('M2S12_01_CONTRACT: PASS');
