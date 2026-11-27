import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const local = (p) => import(pathToFileURL(path.join(root, p)).href);
const out = (k, v) => console.log(k + '=' + JSON.stringify(v));
const outcome = (fn) => { try { return { value: fn() }; } catch (e) { return { threw: e.constructor.name, message: String(e.message) }; } };
let fails = 0;
const check = (name, detail, ok) => { out('CHECK_' + name, { ...detail, ok }); if (!ok) { fails += 1; console.log('FAIL ' + name); } };

const wm = fs.readFileSync('src/web/waterfall/waterfall-model.js', 'utf8').split(/\r?\n/);
const lm = fs.readFileSync('src/web/waterfall/layout-model.js', 'utf8').split(/\r?\n/);
const fv = fs.readFileSync('src/web/waterfall/WaterfallMasonry.vue', 'utf8').split(/\r?\n/);
const fl = fs.readFileSync('src/server/waterfall/filter.js', 'utf8').split(/\r?\n/);
const lineOf = (arr, n) => `${n}:${arr[n - 1]}`;
out('SITE_ANCHOR_LINE', lineOf(wm, 26));
out('SITE_SOURCES_LINE', lineOf(wm, 36));
out('SITE_PROP_LINE', lineOf(fv, 40));
out('SITE_BLACKLIST_LINE', lineOf(fl, 13));
out('SITE_COLUMNS_LINE', lineOf(lm, 49));
out('SITE_COLUMNS_LOOP_LINE', lineOf(lm, 52));

const repairRes = [
  /\(\s*items\s*\?\?\s*\[\s*\]\s*\)/,
  /\(\s*card\.sources\s*\?\?\s*\[\s*\]\s*\)/,
  /items:\s*\{\s*type:\s*Array,\s*default:\s*\(\)\s*=>\s*\[\s*\]\s*\}/,
  /\(\s*blacklist\s*\?\?\s*\[\s*\]\s*\)/,
  /Math\.max\(\s*1\s*,\s*columns\s*\|\s*0\s*\)/,
  /const\s+count\s*=\s*Math\.max/,
];
const hits = [];
const four = ['src/web/waterfall/waterfall-model.js', 'src/web/waterfall/WaterfallMasonry.vue', 'src/server/waterfall/filter.js', 'src/web/waterfall/layout-model.js'];
for (const f of four) {
  fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => { if (repairRes.some((re) => re.test(line))) hits.push(`${f}:${i + 1}:${line.trim()}`); });
}
check('NO_REPAIR_EXPRESSIONS', { hits }, hits.length === 0);

const altHits = [];
for (const f of four) {
  fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/\|\|\s*\[\s*\]/.test(line) || /Array\.isArray/.test(line) || /\(\s*(items|columns|blacklist)\s*=\s*\[\s*\]\s*\)/.test(line)) altHits.push(`${f}:${i + 1}:${line.trim()}`);
  });
}
check('NO_RELOCATED_FALLBACK', { altHits }, altHits.length === 0);

const { anchorWorkOf, displaySourceRow } = await local('src/web/waterfall/waterfall-model.js');
const { applyBlacklist } = await local('src/server/waterfall/filter.js');
const { placeColumns, columnCount } = await local('src/web/waterfall/layout-model.js');
const { parseBlacklistPref, validatePrefValue } = await local('src/server/waterfall/prefs.js');

const cards = [{ tags: ['東方', 'scenery'] }, { tags: ['touhou'] }, { tags: ['landscape'] }];
const sentinel = {
  anchorNull: outcome(() => anchorWorkOf(null)),
  anchorUndefined: outcome(() => anchorWorkOf(undefined)),
  sourcesUndefined: outcome(() => displaySourceRow({ displaySource: 'Y', sources: undefined })),
  sourcesNull: outcome(() => displaySourceRow({ displaySource: 'Y', sources: null })),
  blacklistNull: outcome(() => applyBlacklist(cards, null)),
  blacklistUndefined: outcome(() => applyBlacklist(cards, undefined)),
  columnsZero: outcome(() => placeColumns([10, 20], 0)),
  columnsNegative: outcome(() => placeColumns([10, 20], -1)),
};
out('SENTINEL', sentinel);
check('SENTINEL_ALL_NOT_SILENT', sentinel, Object.entries(sentinel).every(([k, v]) => {
  if (k === 'columnsZero') return Array.isArray(v.value) && v.value.some((s) => !Number.isFinite(s.top) || !Number.isFinite(s.bottom));
  return 'threw' in v;
}));

const legal = {
  emptyPage: anchorWorkOf([]),
  firstCard: anchorWorkOf([{ workId: 7 }]),
  skipNullWorkId: anchorWorkOf([{ workId: null }, { workId: 9 }]),
  allNullWorkId: anchorWorkOf([{ workId: null }]),
  noDisplaySource: displaySourceRow({ displaySource: null, sources: [{ source: 'Y' }] }),
  undefinedDisplaySource: displaySourceRow({ sources: [{ source: 'Y' }] }),
  noMatchingRow: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'P' }] }),
  confirmedUnavailable: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'Y', status: 'unavailable_confirmed' }] }),
  pickedRow: displaySourceRow({ displaySource: 'Y', sources: [{ source: 'P' }, { source: 'Y', originUrl: 'https://y/x' }] })?.source ?? null,
  emptyBlacklistKeeps: applyBlacklist(cards, []).length,
  emptyBlacklistIdentity: JSON.stringify(applyBlacklist(cards, [])) === JSON.stringify(cards),
  caseInsensitive: applyBlacklist(cards, ['東方']).length,
  upperWord: applyBlacklist(cards, ['SCENERY']).length,
  nonHit: applyBlacklist(cards, ['r18']).length,
};
out('LEGAL', legal);
check('LEGAL_UNCHANGED', legal,
  legal.emptyPage === null && legal.firstCard === 7 && legal.skipNullWorkId === 9 && legal.allNullWorkId === null &&
  legal.noDisplaySource === null && legal.undefinedDisplaySource === null && legal.noMatchingRow === null &&
  legal.confirmedUnavailable === null && legal.pickedRow === 'Y' &&
  legal.emptyBlacklistKeeps === 3 && legal.emptyBlacklistIdentity === true && legal.caseInsensitive === 2 &&
  legal.upperWord === 2 && legal.nonHit === 3);

const one = placeColumns([16000, 300, 300, 300], 1).map((s) => [s.column, s.top, s.bottom]);
const three = placeColumns([1000, 300, 300, 300], 3).map((s) => [s.column, s.top, s.bottom]);
out('GEOM_ONE_COLUMN', one);
out('GEOM_THREE_COLUMN', three);
check('GEOMETRY_HANDWRITTEN', { one, three },
  JSON.stringify(one) === JSON.stringify([[0, 0, 16000], [0, 16000, 16300], [0, 16300, 16600], [0, 16600, 16900]]) &&
  JSON.stringify(three) === JSON.stringify([[0, 0, 1000], [1, 0, 300], [2, 0, 300], [1, 300, 600]]));
const rotate = placeColumns([100, 100, 100, 100], 3).map((s) => s.column);
out('GEOM_ROTATION', rotate);
check('SHORTEST_COLUMN_ALGO', { rotate }, JSON.stringify(rotate) === JSON.stringify([0, 1, 2, 0]));
const prod = [columnCount(null, 280), columnCount(null, 1000), columnCount(null, 1600), columnCount(null, 2000), columnCount(6, 1920), columnCount('0', 1920), columnCount(2, 1920)];
out('COLUMN_PRODUCER', prod);
check('COLUMN_PRODUCER_SEMANTICS', { prod }, JSON.stringify(prod) === JSON.stringify([1, 2, 4, 4, 6, 4, 2]));

const pref = {
  missing: parseBlacklistPref(null),
  undefinedPref: parseBlacklistPref(undefined),
  stored: parseBlacklistPref('["touhou"]'),
  storedEmpty: parseBlacklistPref('[]'),
  putArray: validatePrefValue('waterfall_blacklist', ['touhou']),
  putText: validatePrefValue('waterfall_blacklist', 'touhou\n東方'),
  putNumber: outcome(() => validatePrefValue('waterfall_blacklist', 3)),
  putObject: outcome(() => validatePrefValue('waterfall_blacklist', { a: 1 })),
  putBadElem: outcome(() => validatePrefValue('waterfall_blacklist', [1])),
};
out('BLACKLIST_PRODUCER', pref);
check('BLACKLIST_PRODUCER_ARRAY_ALWAYS', pref,
  Array.isArray(pref.missing) && pref.missing.length === 0 &&
  Array.isArray(pref.undefinedPref) && pref.undefinedPref.length === 0 &&
  JSON.stringify(pref.stored) === '["touhou"]' && JSON.stringify(pref.storedEmpty) === '[]' &&
  pref.putArray === '["touhou"]' && pref.putText === '["touhou","東方"]' &&
  pref.putNumber.threw === 'Error' && pref.putObject.threw === 'Error' && pref.putBadElem.threw === 'Error');

const propLine = fv[39];
const prop = { line: propLine, required: /required:\s*true/.test(propLine), hasDefault: /default/.test(propLine) };
out('MASONRY_ITEMS_PROP', prop);
check('MASONRY_PROP_CONTRACT', prop, prop.required === true && prop.hasDefault === false);
const hostLine = fs.readFileSync('src/web/waterfall/WaterfallPage.vue', 'utf8').split(/\r?\n/).find((l) => /:items=/.test(l));
out('MASONRY_HOST_BINDING', hostLine?.trim() ?? null);

console.log(fails === 0 ? 'R15A_CONTRACT: PASS' : 'R15A_CONTRACT: FAIL/' + fails);
process.exit(fails === 0 ? 0 : 1);
