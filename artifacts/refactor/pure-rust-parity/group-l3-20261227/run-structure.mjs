import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [rootArg, evidenceArg, workdirArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg || !workdirArg) {
  throw new Error('usage: node run-structure.mjs <source-root> <evidence> <workdir>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const workdir = path.resolve(workdirArg);
const isolation = JSON.parse(fs.readFileSync(path.join(evidence, 'isolation.json'), 'utf8'));
const logs = path.join(evidence, 'logs');
fs.mkdirSync(logs, { recursive: true });

function isolatedEnv() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^R275_/.test(key)) delete env[key];
  }
  for (const key of [
    'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'NODE_USE_ENV_PROXY',
    'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy',
  ]) delete env[key];
  Object.assign(env, {
    R275_SOURCE_ROOT: root,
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
  return env;
}

function runLogged(id, command, args, { cwd = workdir, env = isolatedEnv() } = {}) {
  return new Promise((resolve) => {
    const logPath = path.join(logs, `${id}.log`);
    const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
    const started = Date.now();
    const useShell = process.platform === 'win32' && /\.cmd$/i.test(command);
    const child = spawn(command, args, {
      cwd,
      env,
      shell: useShell,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let spawnError = null;
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
      log.write(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
      log.write(chunk);
    });
    child.on('error', (error) => {
      spawnError = error;
    });
    child.on('close', (code, signal) => {
      log.end();
      log.on('close', () => resolve({
        id,
        command,
        args,
        cwd,
        exitCode: code,
        signal,
        spawnError: spawnError?.message ?? null,
        durationMs: Date.now() - started,
        log: logPath,
        stdoutTail: stdout.trim().split(/\r?\n/).slice(-4).join('\n'),
        stderrTail: stderr.trim().split(/\r?\n/).slice(-4).join('\n'),
      }));
    });
  });
}

async function main() {
  const results = [];
  const push = async (...args) => {
    const result = await runLogged(...args);
    results.push(result);
    console.log(`${result.id}\t${result.exitCode ?? 'null'}`);
    return result;
  };

  await push('git-diff-check', 'git', ['diff', '--check'], { cwd: root, env: process.env });
  await push('git-diff-cached-check', 'git', ['diff', '--cached', '--check'], { cwd: root, env: process.env });
  await push('verify-batch-plan', process.execPath, ['tools/verify-batch-plan.mjs']);
  await push('verify-schedule', process.execPath, [
    'tools/verify-schedule.mjs',
    '--effective', 'artifacts/acceptance/effective-acceptance.csv',
    '--coverage', 'artifacts/acceptance/source-coverage.csv',
  ]);
  await push('verify-readers', process.execPath, ['tools/verify-readers.mjs']);
  await push('verify-decision-ledger', process.execPath, ['tools/verify-decision-ledger.mjs']);
  await push('scan-no-detail-shell', process.execPath, ['tools/scan-no-detail-shell.mjs']);
  await push('preflight-jxl', process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'preflight:jxl']);
  await push('gallery-check', process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'gallery:check']);

  const packageDir = path.join(workdir, '_intake/extracted/R275_D018');
  const packageChecker = fs.readdirSync(packageDir).find((name) => name.endsWith('R275.py'));
  if (!packageChecker) throw new Error('R275 package checker missing');
  await push('package-check', 'python', [
    '-B', path.join('_intake/extracted/R275_D018', packageChecker),
    '--zip', '_intake/R275_D018_package.zip',
  ]);

  for (const batch of ['B02', 'B04', 'B07']) {
    await push(`verify-batch-table-${batch}`, process.execPath, [
      'tools/verify-batch-table.mjs', batch,
    ]);
  }

  const sizeScript = [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "import { scanCodeSizes } from './tools/lib/validation-runner.mjs';",
    "const s = scanCodeSizes(process.cwd());",
    "const rows = fs.readFileSync(path.join(process.env.R275_SOURCE_ROOT, 'artifacts/refactor/pure-rust-parity/scope.txt'), 'utf8')",
    "  .split(/\\r?\\n/).filter(Boolean).map((line) => line.trim().split(/\\s+/));",
    "const native = rows.map(([rel, expected]) => ({ rel, expected: Number(expected), actual: fs.statSync(rel).size }));",
    "const nativeViolations = native.filter((row) => !row.rel.endsWith('Cargo.lock') && row.actual > 20000);",
    "const nativeMax = native.filter((row) => !row.rel.endsWith('Cargo.lock')).sort((a,b) => b.actual-a.actual)[0] ?? null;",
    "fs.writeFileSync(path.join(process.env.R275_VALIDATION_EVIDENCE, 'native-size.json'), JSON.stringify({ limit: 20000, files: native.length, exempt: native.filter((row) => row.rel.endsWith('Cargo.lock')), violations: nativeViolations, max: nativeMax }, null, 2) + '\\n');",
    "console.log(JSON.stringify({checked:s.checked.length,limit:s.limit,violations:s.violations,nativeChecked:native.length,nativeViolations:nativeViolations.length,nativeMax}));",
    "process.exitCode = (s.violations.length || nativeViolations.length) ? 1 : 0;",
  ].join(' ');
  await push('code-size', process.execPath, ['--input-type=module', '-e', sizeScript]);
  await push('export-contract', process.execPath, [
    'tools/export-contract.mjs',
    '--out', path.join(evidence, 'contract.json'),
  ]);
  await push('build', process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);

  const failed = results.filter((row) => row.exitCode !== 0 || row.spawnError);
  fs.writeFileSync(
    path.join(evidence, 'structure-results.json'),
    `${JSON.stringify({ results, failed: failed.map((row) => row.id), exitCode: failed.length ? 1 : 0 }, null, 2)}\n`,
    'utf8',
  );
  fs.writeFileSync(
    path.join(evidence, 'structure-exits.tsv'),
    ['id\texit_code', ...results.map((row) => `${row.id}\t${row.exitCode ?? ''}`)].join('\n') + '\n',
    'utf8',
  );
  process.exitCode = failed.length ? 1 : 0;
}

await main();
