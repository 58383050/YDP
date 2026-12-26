#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanCodeSizes } from '../../../../tools/lib/validation-runner.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const workspace = path.resolve(here, '../../../..');
const runner = 'D:\\tmp\\r275-l2-runner';
const logs = path.join(here, 'logs');
fs.mkdirSync(logs, { recursive: true });

function runCheck(id, cwd, command, args, extraEnv = {}) {
  const started = Date.now();
  const shell = command.endsWith('.cmd') || command.endsWith('.bat');
  const res = spawnSync(command, args, {
    cwd,
    shell,
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
    env: { ...process.env, ...extraEnv },
  });
  const durationMs = Date.now() - started;
  const stdout = res.stdout ?? '';
  const stderr = res.stderr ?? '';
  const logPath = path.join(logs, `${id}.log`);
  fs.writeFileSync(logPath, `$ ${command} ${args.join(' ')}\n[stdout]\n${stdout}\n[stderr]\n${stderr}\n`, 'utf8');
  const tail = (stdout + (stderr ? `\n[stderr]\n${stderr}` : '')).trim().split(/\r?\n/).slice(-14);
  const entry = {
    id,
    command: [command, ...args],
    cwd,
    status: res.status ?? (res.error ? 1 : 0),
    durationMs,
    stdoutBytes: Buffer.byteLength(stdout),
    stderrBytes: Buffer.byteLength(stderr),
    tail,
    log: logPath,
  };
  console.log(`${entry.status === 0 ? 'PASS' : 'FAIL'} ${id} (${durationMs} ms)`);
  return entry;
}

const scope = fs
  .readFileSync(path.join(workspace, 'artifacts/refactor/pure-rust-r3-r5/scope.txt'), 'utf8')
  .split(/\r?\n/)
  .filter(Boolean)
  .map((row) => row.replace(/\s+\d+$/, ''));

const checks = [
  ['git-diff-check', workspace, 'git', ['diff', '--check']],
  ['git-diff-cached-check', workspace, 'git', ['diff', '--cached', '--check']],
  ['verify-batch-plan', runner, process.execPath, ['tools/verify-batch-plan.mjs']],
  ['verify-schedule', runner, process.execPath, ['tools/verify-schedule.mjs', '--effective', 'artifacts/acceptance/effective-acceptance.csv', '--coverage', 'artifacts/acceptance/source-coverage.csv']],
  ['verify-readers', runner, process.execPath, ['tools/verify-readers.mjs']],
  ['verify-decision-ledger', runner, process.execPath, ['tools/verify-decision-ledger.mjs']],
  ['scan-no-detail-shell', runner, process.execPath, ['tools/scan-no-detail-shell.mjs']],
  ['preflight-jxl', runner, 'npm.cmd', ['run', 'preflight:jxl']],
  ['gallery-check', runner, 'npm.cmd', ['run', 'gallery:check']],
  ['package-check', runner, 'python', ['-B', '_intake/extracted/R275_D018/核查R275.py', '--zip', '_intake/R275_D018_package.zip']],
  ['verify-batch-table-B02', runner, process.execPath, ['tools/verify-batch-table.mjs', 'B02']],
  ['verify-batch-table-B04', runner, process.execPath, ['tools/verify-batch-table.mjs', 'B04']],
  ['verify-batch-table-B07', runner, process.execPath, ['tools/verify-batch-table.mjs', 'B07']],
  ['export-contract', runner, process.execPath, ['tools/export-contract.mjs', '--out', path.join(here, 'export-contract.json')]],
];

const results = [];
for (const [id, cwd, command, args] of checks) {
  results.push(runCheck(id, cwd, command, args));
}

const l0Evidence = path.join(here, 'l0');
const l0Args = ['tools/validate.mjs', 'l0'];
for (const rel of scope) l0Args.push('--path', rel);
l0Args.push('--evidence', l0Evidence);
results.push(runCheck('validate-l0', workspace, process.execPath, l0Args));

const codeSize = scanCodeSizes(runner, []);
fs.writeFileSync(
  path.join(here, 'code-size.json'),
  JSON.stringify(
    {
      root: runner,
      limit: codeSize.limit,
      checked: codeSize.checked.length,
      violations: codeSize.violations,
      maxBytes: Math.max(...codeSize.checked.map((x) => x.bytes)),
      maxPath: codeSize.checked.reduce((a, b) => (b.bytes > a.bytes ? b : a), { path: '', bytes: 0 }).path,
      files: codeSize.checked,
    },
    null,
    2,
  ),
  'utf8',
);
console.log(`code-size checked=${codeSize.checked.length} violations=${codeSize.violations.length}`);

const nativeFiles = scope
  .filter((rel) => /\.(rs|toml|tsv)$/.test(rel))
  .map((rel) => {
    const bytes = fs.statSync(path.join(runner, rel)).size;
    return { path: rel, bytes };
  })
  .sort((a, b) => b.bytes - a.bytes);
const nativeViolations = nativeFiles.filter((x) => x.bytes > 20000);
fs.writeFileSync(
  path.join(here, 'native-size.json'),
  JSON.stringify(
    {
      files: nativeFiles.length,
      maxBytes: nativeFiles[0]?.bytes ?? 0,
      maxPath: nativeFiles[0]?.path ?? null,
      limit: 20000,
      violations: nativeViolations,
      largest: nativeFiles.slice(0, 8),
      exempt: scope.filter((rel) => rel === 'native/Cargo.lock'),
    },
    null,
    2,
  ),
  'utf8',
);
console.log(`native-size files=${nativeFiles.length} max=${nativeFiles[0]?.bytes} violations=${nativeViolations.length}`);

fs.writeFileSync(path.join(here, 'structure-results.json'), JSON.stringify(results, null, 2), 'utf8');
const failed = results.filter((x) => x.status !== 0);
console.log(`structure checks: ${results.length} total, ${failed.length} failed`);
for (const f of failed) console.log(`  FAILED: ${f.id}`);
process.exitCode = failed.length ? 1 : 0;
