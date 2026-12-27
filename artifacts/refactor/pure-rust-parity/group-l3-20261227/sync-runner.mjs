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

const scopeFile = path.join(root, 'artifacts/refactor/pure-rust-parity/scope.txt');
const scopeText = fs.readFileSync(scopeFile, 'utf8').replace(/^\uFEFF/, '');
const scopeRows = scopeText.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
  const [rel, bytes] = line.trim().split(/\s+/);
  return { rel, bytes: Number(bytes) };
});
if (scopeRows.length !== 110) throw new Error(`expected 110 parity scope rows, got ${scopeRows.length}`);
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

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const jsonWrite = (name, value) => fs.writeFileSync(
  path.join(evidence, name),
  `${JSON.stringify(value, null, 2)}\n`,
  'utf8',
);

function listFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(file, out);
    else if (entry.isFile()) out.push(file);
  }
  return out;
}

function treeDigest(base, relDir) {
  const dir = path.join(base, relDir);
  const rows = listFiles(dir)
    .map((file) => `${path.relative(dir, file).split(path.sep).join('/')}:${sha256(file)}`)
    .sort();
  return {
    files: rows.length,
    sha256: crypto.createHash('sha256').update(rows.join('\n')).digest('hex').toUpperCase(),
  };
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

function runGit(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

function headFileSha256(rel) {
  try {
    const bytes = execFileSync('git', ['show', `HEAD:${rel}`], {
      cwd: root,
      maxBuffer: 32 * 1024 * 1024,
    });
    return crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
  } catch {
    return null;
  }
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
    tryPort(16000 + Math.floor(Math.random() * 700));
  });
}

function runnerNativeFiles() {
  const base = path.join(workdir, 'native');
  return listFiles(base).map((file) => path.relative(workdir, file).split(path.sep).join('/')).sort();
}

function ensureReadOnly(file) {
  if (!fs.existsSync(file)) throw new Error(`missing read-only input: ${file}`);
  const before = fs.statSync(file);
  const readOnlyBefore = (before.mode & 0o222) === 0;
  fs.chmodSync(file, 0o444);
  const after = fs.statSync(file);
  return {
    readOnlyBefore,
    readOnlyAfter: (after.mode & 0o222) === 0,
    modeBefore: before.mode & 0o777,
    modeAfter: after.mode & 0o777,
  };
}

async function main() {
  const prestatePath = path.join(evidence, 'prestate.json');
  const existingPrestate = fs.existsSync(prestatePath)
    ? JSON.parse(fs.readFileSync(prestatePath, 'utf8'))
    : null;
  const port = existingPrestate?.isolatedPort ?? await findFreePort();
  const scopePaths = scopeRows.map((row) => row.rel);
  const runnerBefore = existingPrestate?.runnerNativeFilesBefore ?? runnerNativeFiles();
  const prestate = existingPrestate ?? {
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
    runnerNativeFilesBefore: runnerBefore,
    scopeCount: scopePaths.length,
    candidateHashesBefore: Object.fromEntries(scopePaths.map((rel) => [rel, sha256(path.join(root, rel))])),
  };
  if (!existingPrestate) jsonWrite('prestate.json', prestate);

  const copiedThisInvocation = [];
  const fileRecords = scopeRows.map(({ rel, bytes }) => {
    const from = path.join(root, rel);
    const to = path.join(workdir, rel);
    const existed = fs.existsSync(to);
    const unchanged = existed && sha256(from) === sha256(to);
    if (!unchanged) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      if (existed) fs.chmodSync(to, 0o666);
      fs.copyFileSync(from, to);
      copiedThisInvocation.push(rel);
    }
    return {
      path: rel,
      expectedBytes: bytes,
      sourceBytes: fs.statSync(from).size,
      runnerBytes: fs.statSync(to).size,
      existedBefore: existed,
      unchanged,
    };
  });

  const ruleRecords = [];
  for (const rel of RULE_INPUTS) {
    const sourceFile = path.join(root, rel);
    const runnerFile = path.join(workdir, rel);
    if (!fs.existsSync(runnerFile)) throw new Error(`missing fixed runner rule input: ${rel}`);
    const sourceSha256 = sha256(sourceFile);
    const runnerSha256 = sha256(runnerFile);
    if (sourceSha256 !== runnerSha256) {
      throw new Error(`fixed runner rule input differs; scope-only sync forbids copying: ${rel}`);
    }
    const sourceAccess = ensureReadOnly(sourceFile);
    const runnerAccess = ensureReadOnly(runnerFile);
    const stat = fs.statSync(runnerFile);
    ruleRecords.push({
      path: rel,
      sourcePath: sourceFile,
      runnerPath: runnerFile,
      bytes: stat.size,
      sha256: runnerSha256,
      sourceSha256,
      sourceAccess,
      runnerAccess,
    });
  }

  const hashes = {
    files: scopePaths.map((rel) => {
      const sourceSha256 = sha256(path.join(root, rel));
      const isolatedSha256 = sha256(path.join(workdir, rel));
      return { path: rel, sourceSha256, isolatedSha256, equal: sourceSha256 === isolatedSha256 };
    }),
    trees: ['src', 'tests', 'tools'].map((rel) => {
      const source = treeDigest(root, rel);
      const isolated = treeDigest(workdir, rel);
      const sourceFiles = listFiles(path.join(root, rel))
        .map((file) => path.relative(root, file).split(path.sep).join('/'))
        .sort();
      const isolatedFiles = listFiles(path.join(workdir, rel))
        .map((file) => path.relative(workdir, file).split(path.sep).join('/'))
        .sort();
      const onlySource = sourceFiles.filter((file) => !isolatedFiles.includes(file));
      const onlyRunner = isolatedFiles.filter((file) => !sourceFiles.includes(file));
      const different = sourceFiles.filter((file) => (
        isolatedFiles.includes(file)
        && sha256(path.join(root, file)) !== sha256(path.join(workdir, file))
      ));
      return {
        path: rel,
        source,
        isolated,
        exactEqual: JSON.stringify(source) === JSON.stringify(isolated),
        sourceCovered: onlySource.length === 0 && different.length === 0,
        onlySource,
        onlyRunner,
        different,
      };
    }),
  };
  const runnerAfter = runnerNativeFiles();
  const extrasAfter = runnerAfter.filter((rel) => !scopePaths.includes(rel));
  const missingAfter = scopePaths.filter((rel) => !runnerAfter.includes(rel));
  if (hashes.files.some((row) => !row.equal) || hashes.trees.some((row) => !row.sourceCovered)) {
    throw new Error('fixed runner hash mismatch after incremental parity sync');
  }
  if (extrasAfter.length || missingAfter.length) {
    throw new Error(`runner native file set mismatch extras=${extrasAfter.length} missing=${missingAfter.length}`);
  }

  const nodeModules = path.join(workdir, 'node_modules');
  const modulesStat = fs.lstatSync(nodeModules);
  const copiedFromHeadBaseline = scopePaths.filter((rel) => (
    !runnerBefore.includes(rel) || headFileSha256(rel) !== sha256(path.join(root, rel))
  ));
  const syncRecord = {
    fixedWorkdir: workdir,
    initializedThisRun: false,
    reusedExistingDirectory: true,
    incremental: {
      checked: fileRecords.length,
      copiedCount: copiedFromHeadBaseline.length,
      copied: copiedFromHeadBaseline,
      unchanged: fileRecords.length - copiedFromHeadBaseline.length,
      copiedDuringVerificationInvocation: copiedThisInvocation.length,
      baseline: `runner native file set before parity sync contained ${runnerBefore.length} files`,
      fullCopyPerformedThisRun: false,
      scopeOnly: true,
    },
    runnerNativeFilesBefore: runnerBefore.length,
    runnerNativeFilesAfter: runnerAfter.length,
    runnerNativeExtrasAfter: extrasAfter,
    runnerNativeMissingAfter: missingAfter,
    nodeModules: {
      path: nodeModules,
      linkType: modulesStat.isSymbolicLink() ? 'symbolic-link-or-junction' : 'directory',
      linkTarget: modulesStat.isSymbolicLink() ? fs.readlinkSync(nodeModules) : null,
    },
    preloadedRules: ruleRecords,
    fileRecords,
  };
  jsonWrite('sync.json', syncRecord);
  jsonWrite('candidate-hashes.json', hashes);
  jsonWrite('preloaded-rules.json', ruleRecords);

  for (const rel of ['node-data/library', 'screenshots', 'serial-recheck', 'logs']) {
    fs.mkdirSync(path.join(evidence, rel), { recursive: true });
  }
  const isolation = {
    sourceRoot: root,
    destination: workdir,
    nodeModules,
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
    workdir,
    initialized: false,
    port,
    checked: fileRecords.length,
    copied: copiedFromHeadBaseline.length,
    unchanged: fileRecords.length - copiedFromHeadBaseline.length,
    copiedDuringVerificationInvocation: copiedThisInvocation.length,
    runnerNativeFiles: runnerAfter.length,
    preloaded: ruleRecords.length,
    hashEqual: true,
  }, null, 2));
}

await main();
