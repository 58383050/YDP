import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const [evidenceArg, filesArg] = process.argv.slice(2);
if (!evidenceArg || !filesArg) {
  throw new Error('usage: node run-serial-recheck.mjs <evidence> <files-json>');
}

const evidence = path.resolve(evidenceArg);
const isolation = JSON.parse(fs.readFileSync(path.join(evidence, 'isolation.json'), 'utf8'));
const files = JSON.parse(fs.readFileSync(path.resolve(filesArg), 'utf8'));
const workdir = isolation.destination;
const summaryRoot = path.join(evidence, 'serial-recheck');
fs.mkdirSync(summaryRoot, { recursive: true });

function findFreePort(start) {
  return new Promise((resolve, reject) => {
    const tryPort = (port) => {
      const server = net.createServer();
      server.once('error', () => {
        if (port >= 16999) reject(new Error('no free isolated port in 16000-16999'));
        else tryPort(port + 1);
      });
      server.listen(port, '127.0.0.1', () => server.close(() => resolve(port)));
    };
    tryPort(start);
  });
}

function isolatedEnv(port, caseDir) {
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
    R275_SOURCE_ROOT: isolation.sourceRoot,
    R275_VALIDATION_ROOT: workdir,
    R275_VALIDATION_EVIDENCE: evidence,
    R275_DATA_DIR: dataDir,
    R275_LIBRARY_ROOT: path.join(dataDir, 'library'),
    R275_PORT: String(port),
    R275_E2E_WEB_ROOT: path.join(workdir, 'dist/web'),
    R275_E2E_RUN_ROOT: path.join(workdir, 'artifacts/e2e-run'),
    R275_E2E_SCREENSHOTS: isolation.screenshots,
    R275_CREDENTIAL_KEY: '',
    R275_GALLERY_CONFIG: '',
    R275_X_COOKIE_FILE: '',
    R275_CLASH_RUNTIME_FILE: '',
  });
  return { env, dataDir };
}

function runCase(file, port, caseDir, dataDir) {
  return new Promise((resolve) => {
    const logPath = path.join(caseDir, 'test.log');
    const logFd = fs.openSync(logPath, 'w');
    const started = Date.now();
    const child = spawn(process.execPath, ['--test', '--test-concurrency=1', file], {
      cwd: workdir,
      env: isolatedEnv(port, caseDir).env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (chunk) => fs.writeSync(logFd, chunk));
    child.stderr.on('data', (chunk) => fs.writeSync(logFd, chunk));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === 'win32') {
        spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
          stdio: 'ignore',
        });
      } else {
        child.kill('SIGKILL');
      }
    }, 120_000);
    child.on('close', (exitCode, signal) => {
      clearTimeout(timer);
      fs.closeSync(logFd);
      const result = {
        file,
        command: `${process.execPath} --test --test-concurrency=1 ${file}`,
        cwd: workdir,
        port,
        dataDir,
        durationMs: Date.now() - started,
        exitCode,
        signal,
        timedOut,
        log: logPath,
      };
      fs.writeFileSync(
        path.join(caseDir, 'exit.json'),
        `${JSON.stringify(result, null, 2)}\n`,
        'utf8',
      );
      resolve(result);
    });
  });
}

const records = [];
for (const [index, file] of files.entries()) {
  const slug = file.replace(/[^a-zA-Z0-9._-]+/g, '__');
  const caseDir = path.join(summaryRoot, slug);
  fs.mkdirSync(caseDir, { recursive: true });
  const port = await findFreePort(16000 + index * 97);
  const dataDir = path.join(caseDir, 'data');
  const result = await runCase(file, port, caseDir, dataDir);
  records.push(result);
  console.log(JSON.stringify(result));
}

fs.writeFileSync(
  path.join(summaryRoot, 'summary.json'),
  `${JSON.stringify(records, null, 2)}\n`,
  'utf8',
);
process.exitCode = records.some((row) => row.exitCode !== 0) ? 1 : 0;
