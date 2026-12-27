import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [rootArg, evidenceArg, workdirArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg || !workdirArg) {
  throw new Error('usage: node sync-runner.mjs <source-root> <evidence> <fixed-workdir>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const workdir = path.resolve(workdirArg);
const expectedWorkdir = path.resolve('D:/tmp/r275-l2-runner');
if (workdir.toLowerCase() !== expectedWorkdir.toLowerCase()) {
  throw new Error(`fixed runner must be ${expectedWorkdir}, got ${workdir}`);
}
if (root === workdir) throw new Error('isolated workdir must differ from source root');
if (!fs.existsSync(workdir)) throw new Error(`fixed runner must already exist: ${workdir}`);
fs.mkdirSync(evidence, { recursive: true });

const RULE_INPUTS = [
  'artifacts/B02/rule-table.md',
  'artifacts/B02/fill.json',
  'artifacts/B04/rule-table.md',
  'artifacts/B04/fill.json',
  'artifacts/B07/rule-table.md',
  'artifacts/B07/fill.json',
];
const SCOPE_FILE = 'artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt';

const sha256 = (file) => crypto.createHash('sha256')
  .update(fs.readFileSync(file))
  .digest('hex')
  .toUpperCase();
const jsonWrite = (name, value) => fs.writeFileSync(
  path.join(evidence, name),
  `${JSON.stringify(value, null, 2)}\n`,
  'utf8',
);
const runGit = (args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
}).trim();

function listFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(file, out);
    else if (entry.isFile()) out.push(file);
  }
  return out;
}

function treeMeta(dir) {
  if (!fs.existsSync(dir)) return null;
  const rows = listFiles(dir).map((file) => {
    const stat = fs.statSync(file);
    return {
      path: path.relative(dir, file).split(path.sep).join('/'),
      bytes: stat.size,
      mtimeUtc: stat.mtime.toISOString(),
    };
  }).sort((left, right) => left.path.localeCompare(right.path));
  return { path: dir, files: rows.length, rows };
}

function meta(file) {
  if (!fs.existsSync(file)) return null;
  const stat = fs.statSync(file);
  return {
    path: file,
    bytes: stat.size,
    mtimeUtc: stat.mtime.toISOString(),
    isDirectory: stat.isDirectory(),
  };
}

function productionState() {
  const script = [
    "$listener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue | Select-Object -First 1 LocalAddress,LocalPort,OwningProcess;",
    "$process = if ($listener) { Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess) | Select-Object ProcessId,Name,CommandLine } else { $null };",
    "@{ listener = $listener; process = $process } | ConvertTo-Json -Depth 4 -Compress",
  ].join(' ');
  const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], {
    cwd: root,
    encoding: 'utf8',
  }).trim().replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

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
    tryPort(16327);
  });
}

function ruleRecord(rel) {
  const sourceFile = path.join(root, rel);
  const runnerFile = path.join(workdir, rel);
  if (!fs.existsSync(sourceFile)) throw new Error(`missing source rule input: ${rel}`);
  if (!fs.existsSync(runnerFile)) throw new Error(`missing runner rule input: ${rel}`);
  const sourceHash = sha256(sourceFile);
  const runnerHash = sha256(runnerFile);
  if (sourceHash !== runnerHash) {
    throw new Error(`runner rule input differs; scope-only sync forbids copying: ${rel}`);
  }
  fs.chmodSync(sourceFile, 0o444);
  fs.chmodSync(runnerFile, 0o444);
  const sourceStat = fs.statSync(sourceFile);
  const runnerStat = fs.statSync(runnerFile);
  return {
    path: rel,
    sourcePath: sourceFile,
    runnerPath: runnerFile,
    bytes: runnerStat.size,
    sha256: runnerHash,
    sourceSha256: sourceHash,
    sourceReadOnly: (sourceStat.mode & 0o222) === 0,
    runnerReadOnly: (runnerStat.mode & 0o222) === 0,
    equal: sourceHash === runnerHash,
  };
}

function treeCoverage(rel) {
  const sourceFiles = listFiles(path.join(root, rel))
    .map((file) => path.relative(root, file).split(path.sep).join('/'))
    .sort();
  const runnerFiles = listFiles(path.join(workdir, rel))
    .map((file) => path.relative(workdir, file).split(path.sep).join('/'))
    .sort();
  const onlySource = sourceFiles.filter((file) => !runnerFiles.includes(file));
  const onlyRunner = runnerFiles.filter((file) => !sourceFiles.includes(file));
  const different = sourceFiles.filter((file) => (
    runnerFiles.includes(file)
    && sha256(path.join(root, file)) !== sha256(path.join(workdir, file))
  ));
  return {
    path: rel,
    sourceFiles: sourceFiles.length,
    runnerFiles: runnerFiles.length,
    sourceCovered: onlySource.length === 0 && different.length === 0,
    onlySource,
    onlyRunner,
    different,
  };
}

async function main() {
  const scopePath = path.join(root, SCOPE_FILE);
  const scopeRows = fs.readFileSync(scopePath, 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const [rel, bytes] = line.trim().split(/\s+/);
      return { rel, bytes: Number(bytes) };
    });
  if (scopeRows.length !== 110) {
    throw new Error(`expected 110 parity scope rows, got ${scopeRows.length}`);
  }
  for (const row of scopeRows) {
    if (!row.rel.startsWith('native/') || !Number.isInteger(row.bytes)) {
      throw new Error(`invalid scope row: ${row.rel}`);
    }
    const sourceFile = path.join(root, row.rel);
    if (!fs.existsSync(sourceFile)) throw new Error(`missing candidate: ${row.rel}`);
    const actual = fs.statSync(sourceFile).size;
    if (actual !== row.bytes) {
      throw new Error(`scope size mismatch: ${row.rel} expected=${row.bytes} actual=${actual}`);
    }
  }

  const scopePaths = scopeRows.map((row) => row.rel);
  const runnerNativeBefore = listFiles(path.join(workdir, 'native'))
    .map((file) => path.relative(workdir, file).split(path.sep).join('/'))
    .sort();
  const port = await findFreePort();
  const prestate = {
    timestampUtc: new Date().toISOString(),
    sourceRoot: root,
    fixedWorkdir: workdir,
    initializedThisRun: false,
    reusedExistingDirectory: true,
    isolatedPort: port,
    nodeVersion: process.version,
    availableParallelism: os.availableParallelism(),
    gitHead: runGit(['rev-parse', 'HEAD']),
    gitStatus: runGit(['status', '--short', '--branch']).split(/\r?\n/),
    production: productionState(),
    productionDbMetadata: meta(path.join(root, '.data/r275.db')),
    sourceDistMetadata: treeMeta(path.join(root, 'dist')),
    runnerNativeFilesBefore: runnerNativeBefore,
    scopeFile: SCOPE_FILE,
    scopeCount: scopePaths.length,
  };
  jsonWrite('prestate.json', prestate);

  const rulesBefore = RULE_INPUTS.map(ruleRecord);
  jsonWrite('preloaded-rules-before.json', rulesBefore);

  const candidateHashesBefore = scopePaths.map((rel) => ({
    path: rel,
    sourceSha256: sha256(path.join(root, rel)),
    runnerSha256: sha256(path.join(workdir, rel)),
  }));
  jsonWrite('candidate-hashes-before.json', candidateHashesBefore);

  const copied = [];
  const unchanged = [];
  for (const rel of scopePaths) {
    const from = path.join(root, rel);
    const to = path.join(workdir, rel);
    if (sha256(from) === sha256(to)) {
      unchanged.push(rel);
      continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.chmodSync(to, 0o666);
    fs.copyFileSync(from, to);
    copied.push(rel);
  }

  const candidateHashesAfter = scopePaths.map((rel) => ({
    path: rel,
    sourceSha256: sha256(path.join(root, rel)),
    runnerSha256: sha256(path.join(workdir, rel)),
    equal: sha256(path.join(root, rel)) === sha256(path.join(workdir, rel)),
  }));
  if (candidateHashesAfter.some((row) => !row.equal)) {
    throw new Error('fixed runner hash mismatch after incremental parity sync');
  }
  jsonWrite('candidate-hashes.json', candidateHashesAfter);

  const runnerNativeAfter = listFiles(path.join(workdir, 'native'))
    .map((file) => path.relative(workdir, file).split(path.sep).join('/'))
    .sort();
  const extras = runnerNativeAfter.filter((rel) => !scopePaths.includes(rel));
  const missing = scopePaths.filter((rel) => !runnerNativeAfter.includes(rel));
  if (extras.length || missing.length) {
    throw new Error(`runner native file set mismatch extras=${extras.length} missing=${missing.length}`);
  }

  const treeCoverageRows = ['src', 'tests', 'tools'].map(treeCoverage);
  if (treeCoverageRows.some((row) => !row.sourceCovered)) {
    throw new Error('fixed runner source tree is missing or differs from source workspace');
  }

  const rulesAfter = RULE_INPUTS.map(ruleRecord);
  if (rulesAfter.some((row, index) => row.sha256 !== rulesBefore[index].sha256)) {
    throw new Error('read-only rule input changed during sync');
  }
  jsonWrite('preloaded-rules-after-sync.json', rulesAfter);

  const sync = {
    fixedWorkdir: workdir,
    initializedThisRun: false,
    reusedExistingDirectory: true,
    scopeFile: SCOPE_FILE,
    incremental: {
      checked: scopeRows.length,
      copiedCount: copied.length,
      copied,
      unchangedCount: unchanged.length,
      fullCopyPerformedThisRun: false,
      scopeOnly: true,
    },
    runnerNativeFilesBefore: runnerNativeBefore.length,
    runnerNativeFilesAfter: runnerNativeAfter.length,
    runnerNativeExtrasAfter: extras,
    runnerNativeMissingAfter: missing,
    sourceTrees: treeCoverageRows,
    preloadedRules: rulesAfter,
    allRuleInputsReadOnly: rulesAfter.every((row) => row.sourceReadOnly && row.runnerReadOnly),
    allRuleInputsUnchanged: rulesAfter.every((row, index) => row.sha256 === rulesBefore[index].sha256),
  };
  jsonWrite('sync.json', sync);

  for (const rel of ['node-data/library', 'screenshots', 'serial-recheck', 'logs']) {
    fs.mkdirSync(path.join(evidence, rel), { recursive: true });
  }
  const isolation = {
    sourceRoot: root,
    destination: workdir,
    nodeModules: path.join(workdir, 'node_modules'),
    port,
    dataDir: path.join(evidence, 'node-data'),
    libraryRoot: path.join(evidence, 'node-data/library'),
    screenshots: path.join(evidence, 'screenshots'),
    dist: path.join(workdir, 'dist'),
    sourceDistMetadata: treeMeta(path.join(root, 'dist')),
    rustTargetDir: path.join(workdir, 'tmp', 'pure-rust-parity-target'),
    rustTempDir: path.join(workdir, 'tmp', 'pure-rust-parity-temp'),
    excludedSensitiveTopLevel: ['config.json', '.data', '.env*', 'credential.key'],
  };
  jsonWrite('isolation.json', isolation);

  console.log(JSON.stringify({
    fixedWorkdir: workdir,
    scopeFile: SCOPE_FILE,
    checked: scopeRows.length,
    copiedCount: copied.length,
    copied,
    unchangedCount: unchanged.length,
    runnerNativeFiles: runnerNativeAfter.length,
    rulesReadOnly: sync.allRuleInputsReadOnly,
    rulesUnchanged: sync.allRuleInputsUnchanged,
    sourceTreesCovered: treeCoverageRows.every((row) => row.sourceCovered),
  }, null, 2));
}

await main();
