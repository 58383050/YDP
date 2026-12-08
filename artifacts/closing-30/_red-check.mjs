// 一次性红态取证：逐条把已修复点退回旧行为，跑对应回归用例，记录失败；随后恢复源文件。
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const cases = [
  {
    name: 'F-01 冻结边界',
    file: 'src/server/crawl/source-progress.js',
    from: '    boundary: previous?.boundary ?? (platform === \'P\' ? null : (records[0]?.sourcePid ?? null)),',
    to: '    boundary: platform === \'P\' ? null : (records[0]?.sourcePid ?? null),',
    test: 'tests/integration/crawl/135-y-resume-boundary.test.mjs',
  },
  {
    name: 'F-01 Y 整目录',
    file: 'src/server/platform/works/record-fetcher.js',
    from: '    if (platform === \'D\' || platform === \'Y\') options.fullCatalog = true;',
    to: '    if (platform === \'D\') options.fullCatalog = true;',
    test: 'tests/integration/crawl/135-y-resume-boundary.test.mjs',
  },
  {
    name: 'F-02 部分 UID 聚合',
    file: 'src/server/crawl/source-progress.js',
    from: '  if (observed.length < list.length) {',
    to: '  if (observed.length < 0) {',
    test: 'tests/integration/crawl/137-pixiv-partial-observation.test.mjs',
  },
  {
    name: 'F-02 无授权证据/原因',
    file: 'src/server/crawl/fetch-facts.js',
    from: '      outcome: err?.outcome ?? err?.reason ?? \'error\',',
    to: '      outcome: err?.outcome ?? \'error\',',
    test: 'tests/integration/crawl/137-pixiv-partial-observation.test.mjs',
  },
  {
    name: 'F-02 无授权证据',
    file: 'src/server/crawl/fetch-facts.js',
    from: '      evidence: platform === \'P\' && (catalogSeen || err?.outcome != null) ? \'profile_all\' : null,',
    to: '      evidence: platform === \'P\' ? \'profile_all\' : null,',
    test: 'tests/integration/crawl/137-pixiv-partial-observation.test.mjs',
  },
  {
    name: 'F-02 候选先到',
    file: 'src/server/crawl/engine.js',
    from: '            onCatalog: (illustIds) => {\n              catalogSeen = true;\n              return facts.catalog(factKey, illustIds);\n            },',
    to: '            onCatalog: () => {\n              catalogSeen = true;\n            },',
    test: 'tests/integration/crawl/137-pixiv-partial-observation.test.mjs',
  },
  {
    name: 'F-03 已知页总数',
    file: 'src/server/platform/works/record-fetcher.js',
    from: '    record.pagesTotal = pagesPending ? null : (declaredPages ?? pages.length);',
    to: '    record.pagesTotal = pagesPending ? null : pages.length;',
    test: 'tests/integration/crawl/203-page-info-fetcher.test.mjs',
  },
  {
    name: 'F-04 复查计入检查数',
    file: 'src/server/crawl/engine.js',
    from: '    await stage(\'save\', () => gates.submitCandidate({\n      roundId: task.round_id,\n      source: record.source,\n      workId: result.workId,\n      artistId: task.artist_id,\n    }));',
    to: '    if (result.result !== \'revisited\') await stage(\'save\', () => gates.submitCandidate({\n      roundId: task.round_id,\n      source: record.source,\n      workId: result.workId,\n      artistId: task.artist_id,\n    }));',
    test: 'tests/integration/crawl/136-y-recheck-count.test.mjs',
  },
  {
    name: 'F-05 挂载不 observe 注释节点',
    file: 'src/web/dashboard/PixivKpiCards.vue',
    from: '      const el = this.$refs.root;',
    to: '      const el = this.$refs.root ?? this.$el;',
    test: 'tests/unit/web/211-pixiv-kpi-mount.test.js',
  },
  {
    name: 'F-08 生产账号接线',
    file: 'src/server/crawl/dashboard-services.js',
    from: '      accountsOf: (artistId) => identity.listAccounts(artistId),',
    to: '      accountsOf: () => [],',
    test: 'tests/integration/crawl/139-task-account-wiring.test.mjs',
  },
  {
    name: 'F-08 排序助手回退',
    file: 'src/server/artist-panel/name-order.js',
    from: '      .catch(() => localizedIndices(names))',
    to: '      .catch((error) => { throw error; })',
    test: 'tests/unit/b12/832-name-order-host-fallback.test.mjs',
  },
];

let failed = 0;
for (const item of cases) {
  const original = readFileSync(item.file, 'utf8');
  const hits = original.split(item.from).length - 1;
  if (hits !== 1) {
    console.log(`SKIP ${item.name}: 目标片段出现 ${hits} 次`);
    failed += 1;
    continue;
  }
  writeFileSync(item.file, original.replace(item.from, item.to));
  try {
    const run = spawnSync(process.execPath, [
      '--test', '--test-concurrency=1', '--test-reporter=tap', item.test,
    ], { encoding: 'utf8' });
    const notOk = run.stdout.split('\n').filter((line) => line.startsWith('not ok')).length;
    const red = run.status !== 0 && notOk > 0;
    console.log(`${red ? 'RED_OK' : 'RED_MISSING'} ${item.name}: exit=${run.status} not_ok=${notOk}`);
    if (!red) failed += 1;
  } finally {
    writeFileSync(item.file, original);
  }
}
process.exit(failed === 0 ? 0 : 1);
