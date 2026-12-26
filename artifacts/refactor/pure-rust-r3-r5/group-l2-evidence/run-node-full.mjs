#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIsolatedEnv, ensurePortFree } from '../../../../tools/lib/validation-runner.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const runner = 'D:\\tmp\\r275-l2-runner';
const port = 15358;
const free = await ensurePortFree(port);
if (!free.ok) {
  console.error(`FAIL isolated port ${port} not free: ${free.detail}`);
  process.exit(2);
}

const isolated = buildIsolatedEnv(runner, here, { port });
const env = { ...process.env };
for (const [key, value] of Object.entries(isolated)) {
  if (value === null) delete env[key];
  else env[key] = value;
}

const args = ['--test', 'tests/**/*.test.js', 'tests/**/*.test.mjs'];
const startedAt = new Date().toISOString();
const started = Date.now();
const child = spawn(process.execPath, args, { cwd: runner, env, stdio: ['ignore', 'pipe', 'pipe'] });
const outChunks = [];
const errChunks = [];
child.stdout.on('data', (chunk) => outChunks.push(chunk));
child.stderr.on('data', (chunk) => errChunks.push(chunk));
const code = await new Promise((resolve) => child.on('close', resolve));
const durationMs = Date.now() - started;
const stdout = Buffer.concat(outChunks).toString('utf8');
const stderr = Buffer.concat(errChunks).toString('utf8');
const log = `${stdout}\n--- stderr ---\n${stderr}\n`;
const logPath = path.join(here, 'node-test-full.log');
fs.writeFileSync(logPath, log, 'utf8');

const summary = {};
for (const line of stdout.split(/\r?\n/)) {
  const m = line.match(/^ℹ\s+(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\s+([\d.]+)/);
  if (m) summary[m[1]] = Number(m[2]);
}

const failedTests = [];
const lines = stdout.split(/\r?\n/);
for (let i = 0; i < lines.length; i += 1) {
  const loc = lines[i].match(/^test at (.+):(\d+):(\d+)$/);
  if (!loc) continue;
  const nameLine = lines[i + 1] ?? '';
  const nameMatch = nameLine.match(/^✖ (.+?)(?: \(([\d.]+)ms\))?$/);
  failedTests.push({
    file: loc[1].replaceAll('\\', '/'),
    line: Number(loc[2]),
    column: Number(loc[3]),
    name: nameMatch ? nameMatch[1] : nameLine,
    durationMs: nameMatch?.[2] ? Number(nameMatch[2]) : null,
  });
}
const failedFiles = [...new Set(failedTests.map((x) => x.file))];

const result = {
  command: ['node', ...args],
  concurrencyOption: null,
  availableParallelism: (await import('node:os')).availableParallelism(),
  cwd: runner,
  isolationPort: port,
  dataDir: isolated.R275_DATA_DIR,
  startedAt,
  durationMs,
  status: code,
  summary,
  failedFiles,
  stdoutBytes: Buffer.byteLength(stdout),
  stderrBytes: Buffer.byteLength(stderr),
  log: logPath,
  failedTests,
};
fs.writeFileSync(path.join(here, 'node-test-exit.json'), JSON.stringify(result, null, 2), 'utf8');
console.log(`exit=${code} tests=${summary.tests} pass=${summary.pass} fail=${summary.fail} skipped=${summary.skipped} cancelled=${summary.cancelled} durationMs=${durationMs}`);
console.log(`failedFiles=${failedFiles.length}`);
for (const f of failedFiles) console.log(`  ${f}`);
process.exitCode = 0;
