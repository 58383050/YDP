import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const evidence = path.resolve(process.argv[2]);
const isolation = JSON.parse(fs.readFileSync(path.join(evidence, 'isolation.json'), 'utf8'));
const workdir = isolation.destination;
const logPath = path.join(evidence, 'node-test-full.log');
const exitPath = path.join(evidence, 'node-test-exit.json');
const args = ['--test', 'tests/**/*.test.js', 'tests/**/*.test.mjs'];
const env = { ...process.env };

for (const key of Object.keys(env)) {
  if (/^R275_/.test(key)) delete env[key];
}
for (const key of [
  'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'NODE_USE_ENV_PROXY',
  'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy',
]) delete env[key];
Object.assign(env, {
  R275_SOURCE_ROOT: isolation.sourceRoot,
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

const logFd = fs.openSync(logPath, 'w');
const started = Date.now();
const startedAt = new Date(started).toISOString();
const child = spawn(process.execPath, args, {
  cwd: workdir,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', (chunk) => fs.writeSync(logFd, chunk));
child.stderr.on('data', (chunk) => fs.writeSync(logFd, chunk));

let spawnError = null;
child.on('error', (error) => {
  spawnError = error;
});
child.on('close', (exitCode, signal) => {
  fs.closeSync(logFd);
  const result = {
    command: `${process.execPath} --test "tests/**/*.test.js" "tests/**/*.test.mjs"`,
    concurrency: 'node-default',
    availableParallelism: os.availableParallelism(),
    cwd: workdir,
    port: isolation.port,
    dataDir: isolation.dataDir,
    startedAt,
    durationMs: Date.now() - started,
    exitCode,
    signal,
    spawnError: spawnError?.message ?? null,
    log: logPath,
  };
  fs.writeFileSync(exitPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(result));
  process.exitCode = exitCode ?? 1;
});
