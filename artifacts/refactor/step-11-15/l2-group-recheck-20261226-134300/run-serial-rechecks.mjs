import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [workdirArg, evidenceArg] = process.argv.slice(2);
if (!workdirArg || !evidenceArg) {
  throw new Error('usage: node run-serial-rechecks.mjs <workdir> <evidence>');
}

const workdir = path.resolve(workdirArg);
const evidence = path.resolve(evidenceArg);
const files = [
  'tests/integration/platform/step11-15.test.mjs',
  'tests/integration/platform/594-gallery-native.test.mjs',
  'tests/integration/platform/594-worker-idle.test.mjs',
  'tests/integration/platform/594-gallery-process.test.mjs',
  'tests/integration/platform/594-persistent-transport.test.mjs',
  'tests/integration/platform/821-worker-deadline.test.mjs',
  'tests/integration/platform/821-worker-rate.test.mjs',
  'tests/integration/b03/perf-step25-red.test.js',
  'tests/integration/b12/862-no-daily-global-round.test.mjs',
  'tests/integration/backup/762-manual-export-excludes.test.js',
  'tests/integration/backup/766-import-snapshot-retention.test.js',
  'tests/integration/cover/746-visible-priority-and-pool-tier.test.js',
  'tests/integration/crawl/1098-catalog-start.test.mjs',
  'tests/unit/perf/panel-and-notifications-read-perf.test.mjs',
];

function findFreePort() {
  return new Promise((resolve, reject) => {
    const tryPort = (port) => {
      const server = net.createServer();
      server.once('error', () => {
        if (port >= 16999) reject(new Error('no free isolated port in 16000-16999'));
        else tryPort(port + 1);
      });
      server.listen(port, '127.0.0.1', () => server.close(() => resolve(port)));
    };
    tryPort(16000 + Math.floor(Math.random() * 700));
  });
}

function baseEnv() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^R275_/.test(key)) delete env[key];
  }
  for (const key of [
    'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'NODE_USE_ENV_PROXY',
    'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy',
  ]) delete env[key];
  return env;
}

async function runOne(file) {
  const label = file.replace(/[\\/]/g, '__');
  const caseDir = path.join(evidence, 'serial-recheck', label);
  const dataDir = path.join(caseDir, 'data');
  const libraryRoot = path.join(dataDir, 'library');
  const screenshots = path.join(caseDir, 'screenshots');
  fs.mkdirSync(libraryRoot, { recursive: true });
  fs.mkdirSync(screenshots, { recursive: true });
  const port = await findFreePort();
  const env = {
    ...baseEnv(),
    R275_VALIDATION_ROOT: workdir,
    R275_VALIDATION_EVIDENCE: caseDir,
    R275_DATA_DIR: dataDir,
    R275_LIBRARY_ROOT: libraryRoot,
    R275_PORT: String(port),
    R275_E2E_WEB_ROOT: path.join(workdir, 'dist/web'),
    R275_E2E_RUN_ROOT: path.join(workdir, 'artifacts/e2e-run'),
    R275_E2E_SCREENSHOTS: screenshots,
    R275_CREDENTIAL_KEY: '',
    R275_GALLERY_CONFIG: '',
    R275_X_COOKIE_FILE: '',
    R275_CLASH_RUNTIME_FILE: '',
  };
  const logPath = path.join(caseDir, 'test.log');
  const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
  const started = Date.now();
  const child = spawn(process.execPath, ['--test', '--test-concurrency=1', file], {
    cwd: workdir,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  let spawnError = null;
  child.on('error', (error) => {
    spawnError = error;
  });
  const result = await new Promise((resolve) => {
    child.on('close', (code, signal) => resolve({ code, signal }));
  });
  log.end();
  await new Promise((resolve) => log.on('close', resolve));
  const record = {
    file,
    command: `${process.execPath} --test --test-concurrency=1 ${file}`,
    cwd: workdir,
    port,
    dataDir,
    durationMs: Date.now() - started,
    exitCode: result.code,
    signal: result.signal,
    spawnError: spawnError?.message ?? null,
    log: logPath,
  };
  fs.writeFileSync(path.join(caseDir, 'exit.json'), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(record));
  return record;
}

const records = [];
for (const file of files) records.push(await runOne(file));
fs.writeFileSync(
  path.join(evidence, 'serial-recheck', 'summary.json'),
  `${JSON.stringify(records, null, 2)}\n`,
  'utf8',
);
process.exitCode = records.some((record) => record.exitCode !== 0) ? 1 : 0;
