import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [workdirArg, evidenceArg, fileArg, labelArg] = process.argv.slice(2);
if (!workdirArg || !evidenceArg || !fileArg || !labelArg) {
  throw new Error('usage: node run-serial-one.mjs <workdir> <evidence> <file> <label>');
}

const workdir = path.resolve(workdirArg);
const evidence = path.resolve(evidenceArg);
const file = fileArg.replace(/\\/g, '/');
const label = labelArg.replace(/[^a-zA-Z0-9_.-]/g, '_');
const caseDir = path.join(evidence, 'serial-recheck', label);
fs.mkdirSync(caseDir, { recursive: true });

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
const dataDir = path.join(caseDir, 'data');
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
  R275_VALIDATION_EVIDENCE: caseDir,
  R275_DATA_DIR: dataDir,
  R275_LIBRARY_ROOT: path.join(dataDir, 'library'),
  R275_PORT: String(port),
  R275_E2E_WEB_ROOT: path.join(workdir, 'dist/web'),
  R275_E2E_RUN_ROOT: path.join(workdir, 'artifacts/e2e-run'),
  R275_E2E_SCREENSHOTS: path.join(caseDir, 'screenshots'),
  R275_CREDENTIAL_KEY: '',
  R275_GALLERY_CONFIG: '',
  R275_X_COOKIE_FILE: '',
  R275_CLASH_RUNTIME_FILE: '',
});
fs.mkdirSync(path.join(dataDir, 'library'), { recursive: true });
fs.mkdirSync(path.join(caseDir, 'screenshots'), { recursive: true });

const logPath = path.join(caseDir, 'test.log');
const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
const started = Date.now();
const child = spawn(
  process.execPath,
  ['--test', '--test-concurrency=1', file],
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
process.exitCode = result.code ?? 1;
