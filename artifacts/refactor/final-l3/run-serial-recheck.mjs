import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const label = process.env.R275_SERIAL_LABEL || 'serial';
const base = path.join(evidenceDir, `serial-recheck-${label}`);
fs.mkdirSync(base, { recursive: true });

const { buildIsolatedEnv, findFreePort } = await import(
  pathToFileURL(path.join(runnerRoot, 'tools/lib/validation-runner.mjs')).href
);
const { parseNodeSummary } = await import(
  pathToFileURL(path.join(runnerRoot, 'tools/lib/validation-plan.mjs')).href
);
const files = process.argv.slice(2);
if (!files.length) throw new Error('no test files supplied');

const records = [];
for (const file of files) {
  const safe = file.replace(/[\\/]/g, '__');
  const runDir = path.join(base, safe);
  fs.mkdirSync(runDir, { recursive: true });
  const port = await findFreePort();
  const overrides = buildIsolatedEnv(runnerRoot, runDir, { port });
  const env = { ...process.env };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null || value === undefined) delete env[key];
    else env[key] = String(value);
  }
  delete env.NODE_TEST_CONTEXT;
  if (process.env.R275_REQUIRE_DESKTOP === '1') env.R275_REQUIRE_DESKTOP = '1';
  const args = ['--test', '--test-concurrency=1', file];
  const logPath = path.join(runDir, 'test.log');
  const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
  log.write(`$ ${process.execPath} ${args.join(' ')}\n`);
  log.write(`cwd=${runnerRoot}\nR275_DATA_DIR=${env.R275_DATA_DIR}\nR275_PORT=${env.R275_PORT}\n`);
  log.write(`R275_REQUIRE_DESKTOP=${env.R275_REQUIRE_DESKTOP ?? ''}\n\n`);
  const started = Date.now();
  let stdout = '';
  let stderr = '';
  const timeoutMs = 300_000;
  let timedOut = false;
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
    stdout += chunk.toString('utf8');
    log.write(chunk);
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString('utf8');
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
  log.end();
  const summary = parseNodeSummary(`${stdout}\n${stderr}`);
  const cancelledMatch = /^(?:ℹ|#)\s*cancelled\s+(\d+)/m.exec(`${stdout}\n${stderr}`);
  summary.cancelled = cancelledMatch ? Number(cancelledMatch[1]) : 0;
  records.push({
    file,
    exitCode,
    signal,
    timedOut,
    port,
    dataDir: env.R275_DATA_DIR,
    durationMs: Date.now() - started,
    log: logPath,
    summary,
  });
  console.log(`${exitCode === 0 ? 'PASS' : 'FAIL'} ${file} tests=${summary.tests} pass=${summary.pass} fail=${summary.fail} skipped=${summary.skipped}`);
}

const totals = records.reduce((out, record) => {
  out.tests += record.summary.tests ?? 0;
  out.pass += record.summary.pass ?? 0;
  out.fail += record.summary.fail ?? 0;
  out.skipped += record.summary.skipped ?? 0;
  out.cancelled += record.summary.cancelled ?? 0;
  return out;
}, { tests: 0, pass: 0, fail: 0, skipped: 0, cancelled: 0 });
const result = {
  files: records.length,
  totals,
  passedFiles: records.filter((record) => record.exitCode === 0).map((record) => record.file),
  failedFiles: records.filter((record) => record.exitCode !== 0).map((record) => record.file),
  records,
};
fs.writeFileSync(path.join(base, 'summary.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ files: result.files, totals, failedFiles: result.failedFiles }, null, 2));
if (result.failedFiles.length) process.exitCode = 1;
