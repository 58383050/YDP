import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [workdirArg, evidenceArg] = process.argv.slice(2);
if (!workdirArg || !evidenceArg) {
  throw new Error('usage: node run-node-tests.mjs <workdir> <evidence>');
}

const workdir = path.resolve(workdirArg);
const evidence = path.resolve(evidenceArg);
const isolation = JSON.parse(fs.readFileSync(path.join(evidence, 'isolation.json'), 'utf8'));

const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^R275_/.test(key)) delete env[key];
}
for (const key of [
  'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'NODE_USE_ENV_PROXY',
  'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy',
]) delete env[key];
Object.assign(env, {
  R275_VALIDATION_ROOT: workdir,
  R275_VALIDATION_EVIDENCE: evidence,
  R275_DATA_DIR: isolation.dataDir,
  R275_LIBRARY_ROOT: isolation.libraryRoot,
  R275_PORT: String(isolation.port),
  R275_E2E_WEB_ROOT: path.join(workdir, 'dist/web'),
  R275_E2E_RUN_ROOT: path.join(workdir, 'artifacts/e2e-run'),
  R275_E2E_SCREENSHOTS: isolation.screenshots,
  R275_CREDENTIAL_KEY: '',
  R275_GALLERY_CONFIG: '',
  R275_X_COOKIE_FILE: '',
  R275_CLASH_RUNTIME_FILE: '',
});

const logPath = path.join(evidence, 'node-test-full.log');
const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
const started = Date.now();
const child = spawn(
  process.execPath,
  ['--test', 'tests/**/*.test.js', 'tests/**/*.test.mjs'],
  { cwd: workdir, env, stdio: ['ignore', 'pipe', 'pipe'] },
);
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
  command: `${process.execPath} --test "tests/**/*.test.js" "tests/**/*.test.mjs"`,
  concurrency: 'node-default',
  availableParallelism: os.availableParallelism(),
  cwd: workdir,
  port: isolation.port,
  dataDir: isolation.dataDir,
  startedAt: new Date(started).toISOString(),
  durationMs: Date.now() - started,
  exitCode: result.code,
  signal: result.signal,
  spawnError: spawnError?.message ?? null,
  log: logPath,
};
fs.writeFileSync(path.join(evidence, 'node-test-exit.json'), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(record));
process.exitCode = result.code ?? 1;
