import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ROOT, buildIsolatedEnv, copyIsolatedRepo, ensurePortFree, fileRecord, findFreePort, manualChecks,
  parsePlaywrightLog, rewriteE2EPort, runCommand, scanCodeSizes, verifyOriginalRecord,
} from '../../tools/lib/validation-runner.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');

test('validation-runner: 子进程退出码原样传播并写独立日志', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-runner-'));
  try {
    const failed = await runCommand({
      id: 'exit-seven',
      command: process.execPath,
      args: ['-e', 'process.exit(7)'],
      cwd: dir,
      logDir: join(dir, 'logs'),
    });
    assert.equal(failed.status, 7);
    assert.ok(failed.durationMs >= 0);
    assert.equal(statSync(failed.log).isFile(), true);
    assert.match(readFileSync(failed.log, 'utf8'), /exit=7/);

    const ok = await runCommand({
      id: 'stdout',
      command: process.execPath,
      args: ['-e', "process.stdout.write('hello')"],
      cwd: dir,
      logDir: join(dir, 'logs'),
    });
    assert.equal(ok.status, 0);
    assert.equal(ok.stdout, 'hello');

    const cleared = await runCommand({
      id: 'env-null',
      command: process.execPath,
      args: ['-e', "process.stdout.write(String(process.env.R275_TEST_NULL ?? 'missing'))"],
      cwd: dir,
      env: { R275_TEST_NULL: null },
      logDir: join(dir, 'logs'),
    });
    assert.equal(cleared.stdout, 'missing');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 20 KB 检查按扩展名生效且不误伤普通文件', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-size-'));
  try {
    mkdirSync(join(dir, 'src'), { recursive: true });
    writeFileSync(join(dir, 'src/ok.js'), 'x'.repeat(20000));
    writeFileSync(join(dir, 'src/bad.mjs'), 'x'.repeat(20001));
    writeFileSync(join(dir, 'src/ignored.md'), 'x'.repeat(30000));
    const result = scanCodeSizes(dir, ['src']);
    assert.deepEqual(result.violations.map((x) => x.path), ['src/bad.mjs']);
    assert.equal(result.limit, 20000);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 隔离副本复制源与必要只读夹具，排除共享运行物', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-copy-'));
  const source = join(dir, 'source');
  const dest = join(dir, 'dest');
  try {
    mkdirSync(join(source, 'src'), { recursive: true });
    mkdirSync(join(source, 'node_modules'), { recursive: true });
    mkdirSync(join(source, '.git'), { recursive: true });
    mkdirSync(join(source, 'dist'), { recursive: true });
    mkdirSync(join(source, '.data'), { recursive: true });
    mkdirSync(join(source, 'artifacts/acceptance'), { recursive: true });
    mkdirSync(join(source, 'artifacts/skip'), { recursive: true });
    mkdirSync(join(source, 'tmp'), { recursive: true });
    mkdirSync(join(source, 'test-results'), { recursive: true });
    mkdirSync(join(source, '.tmp-old'), { recursive: true });
    writeFileSync(join(source, 'package.json'), '{"type":"module"}');
    writeFileSync(join(source, 'config.json'), '{"credentialKey":"production-secret"}');
    writeFileSync(join(source, '.env.local'), 'R275_CREDENTIAL_KEY=production-secret\n');
    writeFileSync(join(source, 'src/a.js'), 'export {};');
    writeFileSync(join(source, 'artifacts/acceptance/a.csv'), 'x');
    writeFileSync(join(source, 'artifacts/skip/b.txt'), 'x');
    writeFileSync(join(source, 'tmp/keep.txt'), 'x');
    writeFileSync(join(source, 'test-results/x.json'), 'x');
    writeFileSync(join(source, '.tmp-old/x.txt'), 'x');
    writeFileSync(join(source, 'debug.log'), 'x');
    const copied = copyIsolatedRepo(source, dest);
    assert.equal(statSync(join(dest, 'src/a.js')).isFile(), true);
    assert.equal(statSync(join(dest, 'artifacts/acceptance/a.csv')).isFile(), true);
    assert.equal(existsSync(join(dest, 'artifacts/skip/b.txt')), false);
    assert.equal(existsSync(join(dest, 'tmp')), false);
    assert.equal(existsSync(join(dest, 'test-results')), false);
    assert.equal(existsSync(join(dest, '.tmp-old')), false);
    assert.equal(existsSync(join(dest, 'debug.log')), false);
    assert.equal(lstatSync(join(dest, 'node_modules')).isSymbolicLink(), true);
    assert.equal(existsSync(join(dest, '.git')), false);
    assert.equal(existsSync(join(dest, 'config.json')), false);
    assert.equal(existsSync(join(dest, '.env.local')), false);
    assert.equal(statSync(join(dest, 'dist')).isDirectory(), true);
    assert.equal(copied.nodeModules, join(dest, 'node_modules'));

    mkdirSync(join(source, 'nested'), { recursive: true });
    writeFileSync(join(source, 'nested/keep.txt'), 'x');
    const nestedDest = join(source, 'nested/dest');
    copyIsolatedRepo(source, nestedDest);
    assert.equal(existsSync(join(nestedDest, 'nested/dest')), false);
    assert.equal(existsSync(join(nestedDest, 'src/a.js')), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 隔离环境自动给出独立数据/库/截图/构建根与测试口', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-env-'));
  try {
    const env = buildIsolatedEnv(dir, dir, { e2e: true });
    assert.equal(env.R275_PORT, '15199');
    assert.equal(env.R275_DATA_DIR, join(dir, 'data'));
    assert.equal(env.R275_E2E_SCREENSHOTS, join(dir, 'screenshots'));
    assert.equal(env.R275_E2E_WEB_ROOT, join(dir, 'dist/web'));
    assert.equal(statSync(env.R275_DATA_DIR).isDirectory(), true);
    assert.equal(statSync(env.R275_E2E_SCREENSHOTS).isDirectory(), true);
    const nodeEnv = buildIsolatedEnv(dir, dir);
    assert.equal(nodeEnv.R275_DATA_DIR, join(dir, 'node-data'));
    assert.equal(nodeEnv.R275_LIBRARY_ROOT, join(dir, 'node-data/library'));
    assert.equal(nodeEnv.R275_CREDENTIAL_KEY, null);
    assert.equal(nodeEnv.R275_GALLERY_CONFIG, null);
    assert.equal(statSync(nodeEnv.R275_LIBRARY_ROOT).isDirectory(), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 原件记录按字节与 SHA-256 核验，不等即失败', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-original-'));
  try {
    const archive = Buffer.from('archive');
    const frozen = Buffer.from('frozen');
    const current = Buffer.from('current');
    mkdirSync(join(dir, '_intake'), { recursive: true });
    mkdirSync(join(dir, 'sources/frozen'), { recursive: true });
    writeFileSync(join(dir, '_intake/a.zip'), archive);
    writeFileSync(join(dir, 'sources/frozen/a.js'), frozen);
    writeFileSync(join(dir, 'sources/current.js'), current);
    writeFileSync(join(dir, 'sources/SOURCE_RECORD.json'), JSON.stringify({
      requirement_authority: { archive: { stored_as: '_intake/a.zip', bytes: archive.length, sha256: hash(archive) } },
      code_authority: { bytes: frozen.length, sha256: hash(frozen), locations: { frozen_copy: 'sources/frozen/a.js' } },
      current_ui_userscript: { path: 'sources/current.js', bytes: current.length, sha256: hash(current) },
    }));
    const good = verifyOriginalRecord(dir);
    assert.equal(good.ok, true);
    assert.deepEqual(good.checks.map((x) => x.id), ['requirement-archive', 'frozen-code', 'current-ui-userscript']);
    writeFileSync(join(dir, 'sources/frozen/a.js'), 'changed');
    const frozenBad = verifyOriginalRecord(dir);
    assert.equal(frozenBad.ok, false);
    assert.ok(frozenBad.checks.some((x) => x.id === 'frozen-code' && x.status === 1));
    writeFileSync(join(dir, 'sources/frozen/a.js'), frozen);
    writeFileSync(join(dir, 'sources/current.js'), 'changed');
    const currentBad = verifyOriginalRecord(dir);
    assert.equal(currentBad.ok, false);
    assert.ok(currentBad.checks.some((x) => x.id === 'current-ui-userscript' && x.status === 1));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 仓库原件同时核验冻结 0.37.5 与当前 0.39.2 的真实字节/SHA', () => {
  const result = verifyOriginalRecord(ROOT);
  assert.equal(result.ok, true, JSON.stringify(result.checks, null, 2));
  assert.deepEqual(result.checks.map((x) => x.id), ['requirement-archive', 'frozen-code', 'current-ui-userscript']);
  const current = result.checks.find((x) => x.id === 'current-ui-userscript');
  assert.equal(current.rel, 'sources/Yande.re 瀑布流浏览-0.39.2.user.js');
  assert.equal(current.bytes, 723781);
  assert.equal(current.sha256, '38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e');
});

test('validation-runner: 文件摘要、人工门与 Playwright JSON 记录可复核', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-record-'));
  try {
    const file = join(dir, 'x.txt');
    writeFileSync(file, 'x');
    const record = fileRecord(file);
    assert.equal(record.bytes, 1);
    assert.equal(record.sha256, hash('x'));
    assert.equal(fileRecord(dir).isFile, false);
    assert.match(manualChecks('l2').join('\n'), /五项最高要求/);
    assert.match(manualChecks('l3').join('\n'), /真实桌面|T\+0/);
    const log = join(dir, 'playwright.log');
    writeFileSync(log, '--- stdout ---\n{"stats":{"expected":1,"unexpected":0,"skipped":0}}\n--- stderr ---\n');
    assert.equal(parsePlaywrightLog(log).stats.expected, 1);
    assert.deepEqual(await ensurePortFree(0), { ok: true, port: 0 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validation-runner: 空闲端口在合法范围，E2E 端口改写只动隔离副本的测试代码', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-port-'));
  try {
    const port = await findFreePort();
    assert.equal(Number.isInteger(port), true);
    assert.ok(port >= 15199 && port < 15499);

    mkdirSync(join(dir, 'tests/e2e'), { recursive: true });
    writeFileSync(join(dir, 'tests/e2e/smoke.spec.js'), "const BASE = 'http://127.0.0.1:15199'; const port = 15199;\n");
    writeFileSync(join(dir, 'tests/e2e/notes.txt'), '15199\n');
    writeFileSync(join(dir, 'playwright.config.js'), 'const testPort = Number(process.env.R275_E2E_PORT ?? 15199);\n');
    const changed = rewriteE2EPort(dir, 52333);
    assert.deepEqual(changed, ['tests/e2e/smoke.spec.js', 'playwright.config.js']);
    assert.equal(readFileSync(join(dir, 'tests/e2e/smoke.spec.js'), 'utf8'), "const BASE = 'http://127.0.0.1:52333'; const port = 52333;\n");
    assert.equal(readFileSync(join(dir, 'playwright.config.js'), 'utf8'), 'const testPort = Number(process.env.R275_E2E_PORT ?? 52333);\n');
    assert.equal(readFileSync(join(dir, 'tests/e2e/notes.txt'), 'utf8'), '15199\n');
    assert.deepEqual(rewriteE2EPort(dir, 15199), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
