// M2S13-01 判据：cardOf 不再为「上游已填入的 Map 值」补空数组。
// 运行：node D:/tmp/m2s13-01-probe.mjs（仓根）。
// 断言方向＝修后状态；修前红于「?? [] 仍在」一组，合法空集合/无文件/有文件结果另测。
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const local = (p) => import(pathToFileURL(path.resolve(p)).href);
const log = (k, v) => console.log(k + '=' + JSON.stringify(v));
const checks = [];
const check = (name, detail, ok) => {
  checks.push({ name, ok });
  log('CHECK_' + name, { ...detail, ok });
};

const { createWaterfallEnv } = await local('tests/integration/waterfall/_waterfall-fixture.js');
let close;
const env = createWaterfallEnv({ after(fn) { close = fn; } });
try {
  // ---- ① 源码：Map 值上的补空清点（只看 cardOf 的那一行） ----
  const source = fs.readFileSync('src/server/waterfall/repository.js', 'utf8');
  const hits = source
    .split(/\r?\n/)
    .map((line, i) => ({ line: i + 1, text: line.trim() }))
    .filter(({ text }) => /filesByArtist\.get\(row\.artist_id\)/.test(text))
    .filter(({ text }) => /\?\?|Array\.isArray|\|\|/.test(text));
  check('REPOSITORY_MAP_REPAIR_SITES', { hits }, hits.length === 0);

  // ---- ② 真实两条调用路径：读到的 Map 值本来就是数组 ----
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: 500, postedAt: 1, tags: null });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });

  const raw = Map.prototype.get;
  const has = Map.prototype.has;
  const observed = [];
  let phase;
  Map.prototype.get = function (key) {
    const value = Reflect.apply(raw, this, [key]);
    const stack = new Error().stack;
    if (stack.includes('at cardOf') && stack.includes('/waterfall/repository.js:')) {
      observed.push({ phase, key, present: Reflect.apply(has, this, [key]), array: Array.isArray(value), length: value?.length });
    }
    return value;
  };
  let cards, noFile, withFile, wrongPage;
  try {
    phase = 'listCards-no-file';
    cards = env.repository.listCards();
    phase = 'reveal-no-file';
    noFile = env.repository.revealTarget(workId);
    phase = 'reveal-wrong-page';
    wrongPage = env.repository.revealTarget(workId, 'p2'); // 页级定位：该页无文件 → null（端点 404）
    env.seed.localFile({ artistId, relPath: 'artistA/500 artistA.png', present: 1, owned: 1 });
    phase = 'reveal-with-file';
    withFile = env.repository.revealTarget(workId);
  } finally {
    Map.prototype.get = raw;
  }
  check(
    'MAP_VALUE_ALWAYS_PRESENT_ARRAY',
    { observed },
    observed.length === 4 && observed.every((x) => x.present && x.array) &&
      JSON.stringify(observed.map((x) => x.length)) === JSON.stringify([0, 0, 0, 1]),
  );

  // ---- ③ 合法结果：空文件集合、无文件、有文件、页级不误取同作品其他页 ----
  const legal = {
    cards: cards.length,
    tags: cards[0].tags,
    relPath: cards[0].relPath,
    present: cards[0].present,
    noFileTarget: noFile,
    wrongPageTarget: wrongPage,
    withFileTarget: withFile,
  };
  check(
    'LEGAL_NO_FILE_AND_WITH_FILE',
    legal,
    cards.length === 1 &&
      JSON.stringify(legal.tags) === '[]' &&
      legal.relPath === null &&
      legal.present === null &&
      noFile === null &&
      wrongPage === null &&
      legal.withFileTarget?.relPath === 'artistA/500 artistA.png',
  );

  const failed = checks.filter((c) => !c.ok);
  log('CHECKS', checks);
  assert.deepEqual(failed.map((c) => c.name), []);
  console.log('M2S13_01_CONTRACT: PASS');
} finally {
  await close();
}
