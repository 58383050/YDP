import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [workdirArg, evidenceArg] = process.argv.slice(2);
if (!workdirArg || !evidenceArg) {
  throw new Error('usage: node run-node-rerun.mjs <workdir> <evidence>');
}

const workdir = path.resolve(workdirArg);
const evidence = path.resolve(evidenceArg);
const dataDir = path.join(evidence, 'node-data-rerun');
const libraryRoot = path.join(dataDir, 'library');
const screenshots = path.join(evidence, 'screenshots-rerun');
fs.mkdirSync(libraryRoot, { recursive: true });
fs.mkdirSync(screenshots, { recursive: true });

function findFreePort() {
  return new Promise((resolve, reject) => {
    const tryPort = (port) => {
      const server = net.createServer();
      server.once('error', () => {
        if (port >= 16999) reject(new Error('no free isolated port in 16000-16999'));
        else tryPort(port + 1);
      });
      server.listen(port, '127.0.0.1', () => {
        server.close(() => resolve(port));
      });
    };
    tryPort(16000 + Math.floor(Math.random() * 700));
  });
}

const port = await findFreePort();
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
});

const logPath = path.join(evidence, 'node-test-full-rerun.log');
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
  availableParallelism: (await import('node:os')).availableParallelism(),
  cwd: workdir,
  port,
  dataDir,
  startedAt: new Date(started).toISOString(),
  durationMs: Date.now() - started,
  exitCode: result.code,
  signal: result.signal,
  spawnError: spawnError?.message ?? null,
  log: logPath,
};
fs.writeFileSync(path.join(evidence, 'node-test-exit-rerun.json'), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(record));
process.exitCode = result.code ?? 1;
