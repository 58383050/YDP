import { createHash } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const scopeFile = path.join(sourceRoot, 'artifacts/refactor/step-24/scope.txt');
const scope = fs.readFileSync(scopeFile, 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim().split(/\s+/)[0])
  .filter(Boolean);

const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const posix = (value) => value.split(path.sep).join('/');
const writeJson = (name, value) => {
  fs.writeFileSync(path.join(evidenceDir, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

function listFiles(root, start) {
  const base = path.join(root, start);
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base, { recursive: true })
    .map((entry) => path.join(base, String(entry)))
    .filter((file) => {
      try {
        return fs.statSync(file).isFile();
      } catch {
        return false;
      }
    })
    .map((file) => posix(path.relative(root, file)))
    .sort();
}

function codeTreeDiff() {
  const differences = [];
  for (const dir of ['src', 'tests', 'tools']) {
    const all = new Set([...listFiles(sourceRoot, dir), ...listFiles(runnerRoot, dir)]);
    for (const rel of [...all].sort()) {
      const source = path.join(sourceRoot, rel);
      const runner = path.join(runnerRoot, rel);
      if (!fs.existsSync(source) || !fs.existsSync(runner) || sha256(source) !== sha256(runner)) {
        differences.push(rel);
      }
    }
  }
  return differences;
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

if (!fs.existsSync(runnerRoot) || !fs.statSync(runnerRoot).isDirectory()) {
  throw new Error(`fixed runner missing: ${runnerRoot}`);
}

const preSyncCodeDiff = codeTreeDiff();
const copied = [];
const unchanged = [];
const candidates = [];
for (const rel of scope) {
  const source = path.join(sourceRoot, rel);
  const destination = path.join(runnerRoot, rel);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
    throw new Error(`Step 24 candidate missing: ${rel}`);
  }
  const sourceSha = sha256(source);
  const destinationSha = fs.existsSync(destination) && fs.statSync(destination).isFile()
    ? sha256(destination)
    : null;
  if (sourceSha !== destinationSha) {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
    copied.push(rel);
  } else {
    unchanged.push(rel);
  }
  const runnerSha = sha256(destination);
  candidates.push({
    path: rel,
    sourceSha256: sourceSha,
    runnerSha256: runnerSha,
    matched: sourceSha === runnerSha,
  });
}

const ruleInputs = [
  'artifacts/B02/rule-table.md',
  'artifacts/B02/fill.json',
  'artifacts/B04/rule-table.md',
  'artifacts/B04/fill.json',
  'artifacts/B07/rule-table.md',
  'artifacts/B07/fill.json',
];
const rules = [];
for (const rel of ruleInputs) {
  const source = path.join(sourceRoot, rel);
  const destination = path.join(runnerRoot, rel);
  if (!fs.existsSync(destination) || !fs.statSync(destination).isFile()) {
    throw new Error(`preloaded rule input missing in runner: ${rel}`);
  }
  const sourceSha = sha256(source);
  const runnerSha = sha256(destination);
  if (sourceSha !== runnerSha) {
    throw new Error(`preloaded rule input mismatch: ${rel}`);
  }
  fs.chmodSync(destination, 0o444);
  const stat = fs.statSync(destination);
  rules.push({
    path: posix(destination),
    sourcePath: posix(source),
    bytes: stat.size,
    sha256: runnerSha,
    sourceSha256: sourceSha,
    matchedSource: true,
    readOnly: (stat.mode & 0o222) === 0,
    copiedThisRun: false,
  });
}

const postSyncCodeDiff = codeTreeDiff();
const modulesPath = path.join(runnerRoot, 'node_modules');
const modulesStat = fs.existsSync(modulesPath) ? fs.lstatSync(modulesPath) : null;
const nodeModules = modulesStat ? {
  path: modulesPath,
  linkType: modulesStat.isSymbolicLink() ? 'symbolic-link-or-junction' : 'directory',
  linkTarget: modulesStat.isSymbolicLink() ? fs.readlinkSync(modulesPath) : null,
} : null;

const port = await findFreePort();
const dataDir = path.join(evidenceDir, 'node-data');
const isolation = {
  workdir: runnerRoot,
  port,
  dataDir,
  libraryRoot: path.join(dataDir, 'library'),
  buildOutput: path.join(runnerRoot, 'dist/backend/r275_backend.node'),
  targetDir: path.join(runnerRoot, 'tmp/step24-group-target'),
  toolchain: path.join(sourceRoot, 'tmp/step22-astra'),
  node: process.version,
  availableParallelism: os.availableParallelism(),
};
const sync = {
  fixedWorkdir: runnerRoot,
  reusedExistingDirectory: true,
  initializedThisRun: false,
  scopeFile: posix(path.relative(sourceRoot, scopeFile)),
  scopeOnlySync: true,
  outsideScopeSynced: false,
  preSyncCodeDiff,
  postSyncCodeDiff,
  incremental: {
    checked: scope.length,
    copiedCount: copied.length,
    copied,
    unchanged,
    fullCopyPerformedThisRun: false,
  },
  nodeModules,
  candidates,
};

writeJson('isolation.json', isolation);
writeJson('sync.json', sync);
writeJson('preloaded-rules.json', rules);
writeJson('candidate-hashes.json', candidates);

console.log(JSON.stringify({
  checked: scope.length,
  copied: copied.length,
  unchanged: unchanged.length,
  candidatesMatched: candidates.every((item) => item.matched),
  rulesReadOnly: rules.every((item) => item.readOnly),
  rulesMatched: rules.every((item) => item.matchedSource),
  preSyncCodeDiff,
  postSyncCodeDiff,
}, null, 2));
