import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const isolation = JSON.parse(fs.readFileSync(path.join(evidenceDir, 'isolation.json'), 'utf8'));
const label = process.argv[2] ?? 'r2';
const runDir = path.join(evidenceDir, `node-run-${label}`);
fs.mkdirSync(runDir, { recursive: true });
const { buildIsolatedEnv } = await import(
  pathToFileURL(path.join(runnerRoot, 'tools/lib/validation-runner.mjs')).href
);
const { parseNodeSummary } = await import(
  pathToFileURL(path.join(runnerRoot, 'tools/lib/validation-plan.mjs')).href
);

const overrides = buildIsolatedEnv(runnerRoot, runDir, { port: isolation.port });
const env = { ...process.env };
for (const [key, value] of Object.entries(overrides)) {
  if (value === null || value === undefined) delete env[key];
  else env[key] = String(value);
}
delete env.NODE_TEST_CONTEXT;
const logPath = path.join(evidenceDir, `node-test-full-${label}.log`);
const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
const args = ['--test', 'tests/**/*.test.js', 'tests/**/*.test.mjs'];
const startedAt = new Date();
const start = Date.now();
const timeoutMs = 1_200_000;
let timedOut = false;
log.write(`$ ${process.execPath} ${args.join(' ')}\n`);
log.write(`cwd=${runnerRoot}\n`);
log.write(`R275_DATA_DIR=${env.R275_DATA_DIR}\n`);
log.write(`R275_PORT=${env.R275_PORT}\n`);
log.write('test-concurrency=<node-default>\n\n');

let stdout = '';
let stderr = '';
const child = spawn(process.execPath, args, {
  cwd: runnerRoot,
  env,
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
});
const watchdog = setTimeout(() => {
  timedOut = true;
  log.write(`\n[watchdog] ${timeoutMs} ms elapsed; terminating test process tree\n`);
  spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
}, timeoutMs);
child.stdout.on('data', (chunk) => {
  const text = chunk.toString('utf8');
  stdout += text;
  log.write(chunk);
});
child.stderr.on('data', (chunk) => {
  const text = chunk.toString('utf8');
  stderr += text;
  log.write(chunk);
});
const [exitCode, signal] = await new Promise((resolve) => {
  child.once('close', (code, closeSignal) => resolve([code ?? 1, closeSignal]));
  child.once('error', (error) => {
    stderr += `\nspawn error: ${error.message}\n`;
    resolve([1, null]);
  });
});
clearTimeout(watchdog);
const durationMs = Date.now() - start;
log.end();

const combined = `${stdout}\n${stderr}`;
const summary = parseNodeSummary(combined);
const cancelledMatch = /^(?:ℹ|#)\s*cancelled\s+(\d+)/m.exec(combined);
summary.cancelled = cancelledMatch ? Number(cancelledMatch[1]) : 0;
const failureFiles = [...combined.matchAll(/^test at (tests[^\s:]+):/gm)]
  .map((match) => match[1].replace(/\\/g, '/'));
const failureTests = [...combined.matchAll(/^✖ (.+?) \(\d+(?:\.\d+)?ms\)$/gm)]
  .map((match) => match[1]);

const result = {
  command: `${process.execPath} ${args.join(' ')}`,
  cwd: runnerRoot,
  startedAt: startedAt.toISOString(),
  exitCode,
  signal,
  timedOut,
  timeoutMs,
  durationMs,
  concurrency: 'node-default',
  availableParallelism: os.availableParallelism(),
  port: isolation.port,
  dataDir: env.R275_DATA_DIR,
  summary,
  failures: {
    files: [...new Set(failureFiles)].sort(),
    tests: failureTests,
  },
  log: logPath,
};
fs.writeFileSync(path.join(evidenceDir, `node-test-exit-${label}.json`), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
