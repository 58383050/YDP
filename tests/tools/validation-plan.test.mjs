import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  E2E_PORT, L0_BUDGET_MS, L1_BUDGET_MS, MAX_CODE_BYTES, NODE_TEST_GLOBS,
  batchesFromPaths, discoverNodeTestFiles, isCodePath, normalizeRepoPath, parseCli,
  parseNodeSummary, planL0, planL2Structure, usage, mapL1Tests,
} from '../../tools/lib/validation-plan.mjs';
import { ROOT, runNpmScript } from '../../tools/lib/validation-runner.mjs';

const hashOf = (value) => createHash('sha256').update(value).digest('hex');

function put(root, rel, value) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, value);
  return file;
}

function copyFixture(root, rel) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  copyFileSync(join(ROOT, rel), file);
}

function fixtureRepo() {
  const root = mkdtempSync(join(tmpdir(), 'r275-cli-fixture-'));
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: root }).status, 0);
  for (const rel of ['tools/validate.mjs', 'tools/lib/validation-plan.mjs', 'tools/lib/validation-runner.mjs', 'src/server/config.js']) {
    copyFixture(root, rel);
  }
  put(root, 'node_modules/@playwright/test/cli.js',
    "process.stdout.write(JSON.stringify({stats:{expected:1,unexpected:0,skipped:0,flaky:0}}));\n");
  for (const name of ['verify-batch-plan', 'verify-schedule', 'verify-readers', 'verify-decision-ledger', 'scan-no-detail-shell', 'verify-batch-table']) {
    put(root, `tools/${name}.mjs`, 'process.exit(0);\n');
  }
  put(root, 'tools/export-contract.mjs',
    "import fs from 'node:fs';\nconst out = process.argv[process.argv.indexOf('--out') + 1];\nfs.writeFileSync(out, '{\"modules\":0}\\n');\n");
  put(root, '_intake/extracted/R275_D018/核查R275.py', 'raise SystemExit(0)\n');
  put(root, '_intake/a.zip', 'a');
  put(root, 'sources/frozen/a.js', 'f');
  put(root, 'sources/current.js', 'c');
  put(root, 'sources/SOURCE_RECORD.json', JSON.stringify({
    requirement_authority: { archive: { stored_as: '_intake/a.zip', bytes: 1, sha256: hashOf('a') } },
    code_authority: { bytes: 1, sha256: hashOf('f'), locations: { frozen_copy: 'sources/frozen/a.js' } },
    current_ui_userscript: { path: 'sources/current.js', bytes: 1, sha256: hashOf('c') },
  }));
  put(root, 'package.json', JSON.stringify({
    name: 'r275-validation-fixture',
    private: true,
    type: 'module',
    scripts: {
      build: 'node scripts/build.mjs',
      test: 'node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"',
      'preflight:jxl': 'node scripts/noop.mjs',
      'gallery:check': 'node scripts/noop.mjs',
    },
  }));
  put(root, 'scripts/build.mjs', [
    "import fs from 'node:fs';",
    "fs.mkdirSync('dist/web',{recursive:true});",
    "fs.writeFileSync('dist/web/index.html','<html>fixture</html>');",
    "fs.appendFileSync('build-count.txt','1\\n');",
    '',
  ].join('\n'));
  put(root, 'scripts/noop.mjs', 'process.exit(0);\n');
  put(root, 'config.json', JSON.stringify({
    credentialKey: 'production-secret', dataDir: 'C:/prod-data', port: 3001, libraryRoot: 'C:/prod-lib',
  }));
  put(root, 'manual.md', 'manual evidence\n');
  put(root, 'tests/order.test.js', [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import fs from 'node:fs';",
    "test('order',()=>assert.equal(fs.readFileSync('dist/web/index.html','utf8'),'<html>fixture</html>'));",
    '',
  ].join('\n'));
  put(root, 'tests/needs-build.test.js', [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import fs from 'node:fs';",
    "test('build',()=>{assert.equal(process.cwd(),process.env.R275_VALIDATION_ROOT);",
    "assert.equal(fs.readFileSync('dist/web/index.html','utf8'),'<html>fixture</html>');});",
    '',
  ].join('\n'));
  put(root, 'tests/isolation.test.js', [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "import { loadConfig } from '../src/server/config.js';",
    "test('isolated',()=>{const env=process.env;",
    "assert.equal(env.R275_DATA_DIR,path.join(env.R275_VALIDATION_EVIDENCE,'node-data'));",
    "assert.equal(env.R275_LIBRARY_ROOT,path.join(env.R275_DATA_DIR,'library'));",
    "assert.equal(process.cwd(),env.R275_VALIDATION_ROOT);",
    "assert.equal(env.R275_E2E_WEB_ROOT,path.join(env.R275_VALIDATION_ROOT,'dist','web'));",
    "assert.equal(fs.existsSync('config.json'),false);",
    "assert.equal(env.R275_CREDENTIAL_KEY,undefined);",
    "assert.equal(env.HTTP_PROXY,undefined);",
    "assert.equal(env.HTTPS_PROXY,undefined);",
    "assert.notEqual(env.R275_PORT,'3001');",
    "const config=loadConfig();",
    "assert.equal(config.credentialKey,undefined);",
    "assert.equal(config.dataDir,env.R275_DATA_DIR);",
    "assert.equal(config.port,Number(env.R275_PORT));});",
    '',
  ].join('\n'));
  put(root, 'tests/e2e/smoke.spec.js', '// fixture spec\n');
  return root;
}

function runValidate(root, args, env = {}) {
  return spawnSync(process.execPath, ['tools/validate.mjs', ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 120000,
  });
}

function walkTestFiles(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const file = join(dir, name);
    const st = statSync(file);
    if (st.isDirectory()) walkTestFiles(file, out);
    else if (/\.test\.(?:js|mjs)$/.test(name)) out.push(file);
  }
  return out;
}

test('validation-plan: CLI 入口明确区分 L0/L1/L2/L3/E2E 并拒绝缺参', () => {
  assert.match(usage(), /node tools\/validate\.mjs <l0\|l1\|l2\|l3\|e2e>/);
  assert.deepEqual(parseCli(['l0']).error, 'L0 至少需要一个 --path；如确需工作树全部变更，显式传 --path .');
  assert.match(parseCli(['l2', '--batch', 'B03', '--snapshot', 'x.json']).error, /--e2e/);
  assert.equal(parseCli(['l2', '--batch', 'B03', '--snapshot', 'x.json', '--e2e', 'none']).e2eNone, true);
  assert.equal(parseCli(['l3', '--batch', 'B03,B05,B06', '--snapshot', 'x.json']).layer, 'l3');
  assert.match(parseCli(['l3', '--batch', 'B03', '--snapshot', 'x.json', '--e2e', 'tests/e2e/smoke.spec.js']).error, /完整浏览器/);
  assert.match(parseCli(['l3', '--batch', 'B03', '--snapshot', 'x.json', '--e2e', 'none']).error, /完整浏览器/);
  assert.match(parseCli(['l2', '--batch', 'B03', '--snapshot', 'x.json', '--e2e', 'none', '--manual-evidence', 'x.md']).error, /仅适用于 L3/);
  assert.equal(parseCli(['e2e', 'tests/e2e/smoke.spec.js', '--', '--grep', 'smoke']).passthrough[0], '--grep');
  assert.match(parseCli(['wat']).error, /未知/);
});

test('validation-plan: 路径规范拒绝越界并保留仓库内相对路径', () => {
  assert.deepEqual(normalizeRepoPath('src\\web\\App.vue'), { value: 'src/web/App.vue' });
  assert.match(normalizeRepoPath('..\\src\\x.js').error, /\.\./);
  assert.match(normalizeRepoPath('D:\\x.js').error, /仓库外/);
  assert.equal(isCodePath('src/a.mjs'), true);
  assert.equal(isCodePath('docs/a.md'), false);
});

test('validation-plan: L0 只按变更域选择工具并显式保留 20 KB/双 diff', () => {
  const checks = planL0(['src/server/platform/danbooru.js', 'src/server/image/format.js', 'package.json']);
  const ids = checks.map((x) => x.id);
  assert.ok(ids.includes('git-diff-check'));
  assert.ok(ids.includes('git-diff-cached-check'));
  assert.ok(ids.includes('code-size'));
  assert.ok(ids.includes('verify-readers'));
  assert.ok(ids.includes('scan-no-detail-shell'));
  assert.ok(ids.includes('preflight-jxl'));
  assert.ok(!ids.includes('verify-schedule'));
  assert.ok(L0_BUDGET_MS <= 5000 && L1_BUDGET_MS <= 60000);
  assert.equal(MAX_CODE_BYTES, 20000);
  assert.deepEqual(batchesFromPaths(['artifacts/B03/rule-table.md', 'artifacts/B03/fill.json']), ['B03']);
});

test('validation-plan: L2 结构入口用 schedule --effective 合并矩阵校验，不重复 effective 单跑', () => {
  const checks = planL2Structure(['B03', 'B05']);
  const ids = checks.map((x) => x.id);
  assert.ok(ids.includes('verify-schedule'));
  assert.ok(ids.includes('verify-batch-table-B03'));
  assert.ok(ids.includes('verify-batch-table-B05'));
  assert.ok(!ids.includes('verify-effective-acceptance'));
  assert.ok(ids.includes('package-check'));
});

test('validation-plan: 全量 Node 发现覆盖 tests 下 .test.js 与 .test.mjs，排除 artifacts', () => {
  const discovered = discoverNodeTestFiles(ROOT);
  const expected = walkTestFiles(join(ROOT, 'tests')).map((file) => file.slice(ROOT.length + 1).replace(/\\/g, '/')).sort();
  assert.deepEqual(discovered, expected);
  assert.ok(discovered.some((file) => file.endsWith('.test.js')));
  assert.ok(discovered.some((file) => file.endsWith('.test.mjs')));
  assert.ok(discovered.some((file) => file.startsWith('tests/tools/')));
  assert.ok(discovered.every((file) => !file.startsWith('artifacts/')));
  assert.deepEqual(NODE_TEST_GLOBS, ['tests/**/*.test.js', 'tests/**/*.test.mjs']);
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.test, /tests\/\*\*\/\*\.test\.js/);
  assert.match(pkg.scripts.test, /tests\/\*\*\/\*\.test\.mjs/);
  assert.match(pkg.scripts.test, /--test-concurrency=1/);
  assert.equal(parseCli(['e2e']).e2e.length, 0);
  assert.equal(E2E_PORT, 15199);
});

test('validation-plan: npm test 在 Windows 下按双 glob 真实发现 js/mjs 与嵌套用例，不误跑非测试文件', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-npm-glob-'));
  try {
    mkdirSync(join(dir, 'tests/nested'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({
      name: 'r275-glob-sample',
      private: true,
      type: 'module',
      scripts: { test: 'node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"' },
    }));
    writeFileSync(join(dir, 'tests/a.test.js'), "import test from 'node:test';\ntest('a',()=>{});\n");
    writeFileSync(join(dir, 'tests/nested/b.test.mjs'), "import test from 'node:test';\ntest('b',()=>{});\n");
    writeFileSync(join(dir, 'tests/notes.js'), "throw new Error('non-test file must not run');\n");
    const result = await runNpmScript(dir, 'test', {}, join(dir, 'logs'));
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const summary = parseNodeSummary(result.stdout);
    assert.equal(summary.tests, 2);
    assert.equal(summary.pass, 2);
    assert.equal(summary.fail, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-plan: L1 从直接 import 与同域用例映射，并支持显式负例', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-plan-'));
  try {
    mkdirSync(join(dir, 'src/server/foo'), { recursive: true });
    mkdirSync(join(dir, 'tests/unit/foo'), { recursive: true });
    mkdirSync(join(dir, 'tests/integration/foo'), { recursive: true });
    mkdirSync(join(dir, 'tests/tools'), { recursive: true });
    writeFileSync(join(dir, 'src/server/foo/bar.js'), 'export const x = 1;\n');
    writeFileSync(join(dir, 'tests/unit/foo/bar.test.mjs'), "import test from 'node:test';\nimport {x} from '../../../src/server/foo/bar.js';\ntest('x',()=>{});\n");
    writeFileSync(join(dir, 'tests/integration/foo/other.test.js'), "const test=require('node:test');\ntest('other',()=>{});\n");
    writeFileSync(join(dir, 'tests/tools/tool.test.mjs'), "import test from 'node:test';\ntest('tool',()=>{});\n");
    const mapped = mapL1Tests(dir, ['src/server/foo/bar.js'], [], []);
    assert.ok(mapped.tests.includes('tests/unit/foo/bar.test.mjs'));
    assert.ok(mapped.tests.includes('tests/integration/foo/other.test.js'));
    assert.deepEqual(mapped.problems, []);
    const toolMapped = mapL1Tests(dir, ['tools/lib/x.mjs'], [], []);
    assert.ok(toolMapped.tests.includes('tests/tools/tool.test.mjs'));
    const negative = mapL1Tests(dir, [], ['tests/unit/foo/bar.test.mjs'], ['tests/integration/foo/other.test.js']);
    assert.deepEqual(negative.negatives, ['tests/integration/foo/other.test.js']);
    const missing = mapL1Tests(dir, ['src/server/nope/missing.js'], [], []);
    assert.ok(missing.problems.some((x) => /没有映射/.test(x)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-plan: Node 汇总与 Playwright 参数不把 0 测试/未知参数当成通过', () => {
  assert.deepEqual(parseNodeSummary('ℹ tests 12\nℹ pass 10\nℹ fail 1\nℹ skipped 1\nℹ duration_ms 88.2'), {
    tests: 12, pass: 10, fail: 1, skipped: 1, todo: null, durationMs: 88.2,
  });
  assert.deepEqual(parseNodeSummary('garbage'), { tests: null, pass: null, fail: null, skipped: null, todo: null, durationMs: null });
  assert.match(parseCli(['l1', '--test', 'tests/tools/x.test.mjs', '--bad']).error, /未知参数/);
});

test('validation-cli: L1 在隔离副本运行并清除继承的配置、数据目录与代理', () => {
  const root = fixtureRepo();
  const evidence = mkdtempSync(join(tmpdir(), 'r275-cli-evidence-'));
  const work = mkdtempSync(join(tmpdir(), 'r275-cli-work-'));
  try {
    const result = runValidate(root, [
      'l1', '--test', 'tests/isolation.test.js', '--evidence', evidence, '--workdir', work, '--keep',
    ], {
      R275_DATA_DIR: 'C:/prod-data', R275_LIBRARY_ROOT: 'C:/prod-lib', R275_PORT: '3001',
      R275_CREDENTIAL_KEY: 'production-secret', R275_E2E_WEB_ROOT: 'C:/prod-dist',
      HTTP_PROXY: 'http://127.0.0.1:9', HTTPS_PROXY: 'http://127.0.0.1:9',
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const validation = JSON.parse(readFileSync(join(evidence, 'validation.json'), 'utf8'));
    assert.equal(validation.workdir, work);
    assert.ok(validation.checks.some((x) => x.id === 'l1-isolation'));
    const testCommand = validation.commands.find((x) => x.id === 'node-test-l1');
    assert.equal(testCommand.cwd, work);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(evidence, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
  }
});

test('validation-cli: L1 依赖构建物时只在隔离副本先构建一次', () => {
  const root = fixtureRepo();
  const evidence = mkdtempSync(join(tmpdir(), 'r275-cli-evidence-'));
  const work = mkdtempSync(join(tmpdir(), 'r275-cli-work-'));
  try {
    const result = runValidate(root, [
      'l1', '--test', 'tests/needs-build.test.js', '--evidence', evidence, '--workdir', work, '--keep',
    ]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const validation = JSON.parse(readFileSync(join(evidence, 'validation.json'), 'utf8'));
    const ids = validation.commands.map((x) => x.id);
    assert.ok(ids.indexOf('build') >= 0 && ids.indexOf('build') < ids.indexOf('node-test-l1'), ids.join(','));
    assert.equal(readFileSync(join(work, 'build-count.txt'), 'utf8').trim(), '1');
    assert.equal(existsSync(join(root, 'dist/web/index.html')), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(evidence, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
  }
});

test('validation-cli: L2 先唯一构建再跑全量 Node，构建物复用不重复打包', () => {
  const root = fixtureRepo();
  const evidence = mkdtempSync(join(tmpdir(), 'r275-cli-evidence-'));
  const work = mkdtempSync(join(tmpdir(), 'r275-cli-work-'));
  try {
    const result = runValidate(root, [
      'l2', '--batch', 'B03', '--snapshot', join(evidence, 'contract.json'), '--e2e', 'none',
      '--evidence', evidence, '--workdir', work, '--keep',
    ]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const validation = JSON.parse(readFileSync(join(evidence, 'validation.json'), 'utf8'));
    const ids = validation.commands.map((x) => x.id);
    assert.ok(ids.indexOf('build') >= 0 && ids.indexOf('build') < ids.indexOf('node-test-full'), ids.join(','));
    assert.equal(readFileSync(join(work, 'build-count.txt'), 'utf8').trim(), '1');
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(evidence, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
  }
});

test('validation-cli: L3 人工证据只登记，不以人工文件冒充真实实机通过', () => {
  const root = fixtureRepo();
  const evidence = mkdtempSync(join(tmpdir(), 'r275-cli-evidence-'));
  const work = mkdtempSync(join(tmpdir(), 'r275-cli-work-'));
  try {
    const result = runValidate(root, [
      'l3', '--batch', 'B03', '--snapshot', join(evidence, 'contract.json'),
      '--manual-evidence', 'manual.md', '--evidence', evidence, '--workdir', work, '--keep',
    ]);
    assert.equal(result.status, 3, result.stdout + result.stderr);
    assert.match(result.stdout, /INCOMPLETE L3/);
    const validation = JSON.parse(readFileSync(join(evidence, 'validation.json'), 'utf8'));
    assert.equal(validation.status, 'manual-required');
    assert.equal(validation.manualEvidence.sha256, hashOf('manual evidence\n'));
    const ids = validation.commands.map((x) => x.id);
    assert.ok(ids.indexOf('build') < ids.indexOf('node-test-full'));
    assert.ok(ids.indexOf('node-test-full') < ids.indexOf('playwright'), ids.join(','));
    assert.equal(readFileSync(join(work, 'build-count.txt'), 'utf8').trim(), '1');
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(evidence, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
  }
});
