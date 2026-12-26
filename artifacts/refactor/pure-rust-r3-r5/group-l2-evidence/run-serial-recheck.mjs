#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIsolatedEnv, findFreePort } from '../../../../tools/lib/validation-runner.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const runner = 'D:\\tmp\\r275-l2-runner';
const logs = path.join(here, 'logs');
const base = path.join(here, 'serial-recheck');
fs.mkdirSync(logs, { recursive: true });
fs.mkdirSync(base, { recursive: true });

const full = JSON.parse(fs.readFileSync(path.join(here, 'node-test-exit.json'), 'utf8'));
const files = full.failedFiles ?? [];

function parseSummary(text) {
  const summary = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^ℹ\s+(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\s+([\d.]+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  return summary;
}

const results = [];
let index = 0;
for (const file of files) {
  index += 1;
  const caseDir = path.join(base, String(index));
  fs.mkdirSync(caseDir, { recursive: true });
  const port = await findFreePort();
  const isolated = buildIsolatedEnv(runner, caseDir, { port });
  const env = { ...process.env };
  for (const [key, value] of Object.entries(isolated)) {
    if (value === null) delete env[key];
    else env[key] = value;
  }
  const args = ['--test', '--test-concurrency=1', file];
  const started = Date.now();
  const res = spawnSync(process.execPath, args, {
    cwd: runner,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 15 * 60 * 1000,
  });
  const durationMs = Date.now() - started;
  const stdout = res.stdout ?? '';
  const stderr = res.stderr ?? '';
  const logPath = path.join(logs, `serial-recheck-${index}.log`);
  fs.writeFileSync(logPath, `${stdout}\n--- stderr ---\n${stderr}\n`, 'utf8');
  const summary = parseSummary(stdout);
  results.push({
    file,
    command: ['node', ...args],
    cwd: runner,
    isolationPort: port,
    dataDir: isolated.R275_DATA_DIR,
    status: res.status,
    durationMs,
    summary,
    timedOut: res.error?.code === 'ETIMEDOUT',
    log: logPath,
  });
  console.log(`${res.status === 0 ? 'PASS' : 'FAIL'} ${file} tests=${summary.tests} pass=${summary.pass} fail=${summary.fail} (${durationMs} ms)`);
}

const total = {
  files: results.length,
  tests: results.reduce((n, r) => n + (r.summary.tests ?? 0), 0),
  pass: results.reduce((n, r) => n + (r.summary.pass ?? 0), 0),
  fail: results.reduce((n, r) => n + (r.summary.fail ?? 0), 0),
  cancelled: results.reduce((n, r) => n + (r.summary.cancelled ?? 0), 0),
  skipped: results.reduce((n, r) => n + (r.summary.skipped ?? 0), 0),
  todo: results.reduce((n, r) => n + (r.summary.todo ?? 0), 0),
  filesPassed: results.filter((r) => r.status === 0).length,
  filesFailed: results.filter((r) => r.status !== 0).length,
};
fs.writeFileSync(
  path.join(here, 'serial-recheck-summary.json'),
  JSON.stringify({ total, results }, null, 2),
  'utf8',
);
console.log(`serial total: files=${total.files} tests=${total.tests} pass=${total.pass} fail=${total.fail} filesPassed=${total.filesPassed}`);
