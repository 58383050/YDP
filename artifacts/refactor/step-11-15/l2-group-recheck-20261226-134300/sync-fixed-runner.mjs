import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [rootArg, evidenceArg, workdirArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg || !workdirArg) {
  throw new Error('usage: node sync-fixed-runner.mjs <source-root> <evidence> <fixed-workdir>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const workdir = path.resolve(workdirArg);
const expectedWorkdir = path.resolve('D:/tmp/r275-l2-runner');
if (workdir.toLowerCase() !== expectedWorkdir.toLowerCase()) {
  throw new Error(`fixed runner must be ${expectedWorkdir}, got ${workdir}`);
}
if (root === workdir) throw new Error('isolated workdir must differ from source root');

const MANAGED_TREES = ['src', 'tests', 'tools', 'docs', 'ledger', 'sources', '_intake', 'misc-search'];
const ARTIFACT_COPIES = [
  'artifacts/acceptance',
  'artifacts/B01',
  'artifacts/B02/refresh-account-uid',
  'artifacts/B03/rule-table.md',
  'artifacts/B03/fill.json',
  'artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md',
  'artifacts/B03/circle-y123-20261218/dispatch-group-full-grill-acceptance-rebuild.md',
  'artifacts/B03/circle-y123-20261218/AGENTS-history-before-cleanup-20261219.md',
  'artifacts/B05/rule-table.md',
  'artifacts/B05/fill.json',
  'artifacts/B05/m2-report.md',
  'artifacts/B05/m5',
  'artifacts/B06/rule-table.md',
  'artifacts/B06/fill.json',
  'artifacts/B10/fill.json',
  'artifacts/B10/m3',
];
const RULE_INPUTS = [
  'artifacts/B02/rule-table.md',
  'artifacts/B02/fill.json',
  'artifacts/B04/rule-table.md',
  'artifacts/B04/fill.json',
  'artifacts/B07/rule-table.md',
  'artifacts/B07/fill.json',
];
const CANDIDATES = [
  'docs/validation.md',
  'src/server/platform/accounts/gallery-accounts.js',
  'src/server/platform/firstparty-catalog.js',
  'src/server/platform/gallery-catalog.js',
  'src/server/platform/gallery-process.js',
  'src/server/platform/gallery-verify.py',
  'src/server/platform/gallery-worker.py',
  'src/server/platform/http-get.js',
  'src/server/platform/node-failover.js',
  'src/server/platform/site-ports.js',
  'src/server/wiring/site-network.js',
  'tests/integration/platform/504-gallery-verification.test.mjs',
  'tests/integration/platform/594-gallery-native.test.mjs',
  'tests/integration/platform/594-worker-idle.test.mjs',
  'tests/integration/platform/step11-15.test.mjs',
];
const EXCLUDED_TOP = new Set([
  '.git',
  'node_modules',
  'dist',
  '.data',
  'artifacts',
  'config.json',
  'credential.key',
  'tmp',
  'test-results',
  '.qoder',
  '1',
  'NUL',
  'advance.js',
  'page-restore.js',
]);

const isExcludedTop = (entry) => EXCLUDED_TOP.has(entry)
  || /^\.env(?:\.|$)/.test(entry)
  || /^\.tmp-/.test(entry)
  || /\.log$/i.test(entry);

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const jsonWrite = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');

function listFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(file, out);
    else if (entry.isFile()) out.push(file);
  }
  return out;
}

function relativeFiles(rel) {
  const absolute = path.join(root, rel);
  if (!fs.existsSync(absolute)) return [];
  const stat = fs.statSync(absolute);
  if (stat.isFile()) return [rel];
  return listFiles(absolute).map((file) => path.relative(root, file).split(path.sep).join('/'));
}

function copyIfChanged(rel, copied, unchanged, { forceReadOnly = false } = {}) {
  const from = path.join(root, rel);
  const to = path.join(workdir, rel);
  if (!fs.existsSync(from)) return;
  const same = fs.existsSync(to) && fs.statSync(to).isFile() && sha256(from) === sha256(to);
  if (same && !forceReadOnly) {
    unchanged += 1;
    return unchanged;
  }
  if (!same) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.existsSync(to)) fs.chmodSync(to, 0o666);
    fs.copyFileSync(from, to);
    copied.push(rel);
  }
  if (forceReadOnly) {
    fs.chmodSync(to, 0o444);
    unchanged += 1;
  }
  return unchanged;
}

function syncTree(rel, stats) {
  for (const file of relativeFiles(rel)) {
    stats.unchanged = copyIfChanged(file, stats.copied, stats.unchanged);
    stats.checked += 1;
  }
}

function initializeFixedRunner() {
  fs.mkdirSync(workdir, { recursive: true });
  for (const entry of fs.readdirSync(root)) {
    if (isExcludedTop(entry)) continue;
    const from = path.join(root, entry);
    const to = path.join(workdir, entry);
    if (fs.statSync(from).isFile()) {
      fs.copyFileSync(from, to);
    } else {
      fs.cpSync(from, to, { recursive: true, force: true });
    }
  }
  for (const rel of ['dist', 'artifacts/B03/screenshots', 'artifacts/B10/m1', 'artifacts/B10/m2', 'artifacts/B10/m3']) {
    fs.mkdirSync(path.join(workdir, rel), { recursive: true });
  }
  const modules = path.join(root, 'node_modules');
  const linked = path.join(workdir, 'node_modules');
  if (!fs.existsSync(modules)) throw new Error(`source node_modules missing: ${modules}`);
  if (!fs.existsSync(linked)) {
    fs.symlinkSync(modules, linked, process.platform === 'win32' ? 'junction' : 'dir');
  }
}

function syncManagedContent() {
  const stats = { checked: 0, copied: [], unchanged: 0 };
  for (const entry of fs.readdirSync(root)) {
    if (isExcludedTop(entry)) continue;
    const from = path.join(root, entry);
    if (fs.statSync(from).isFile()) {
      stats.unchanged = copyIfChanged(entry, stats.copied, stats.unchanged);
      stats.checked += 1;
    }
  }
  for (const rel of MANAGED_TREES) syncTree(rel, stats);
  for (const rel of ARTIFACT_COPIES) syncTree(rel, stats);
  return stats;
}

function preloadRules() {
  const records = [];
  for (const rel of RULE_INPUTS) {
    const from = path.join(root, rel);
    const to = path.join(workdir, rel);
    if (!fs.existsSync(from)) throw new Error(`missing rule input: ${rel}`);
    const same = fs.existsSync(to) && fs.statSync(to).isFile() && sha256(from) === sha256(to);
    if (!same) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      if (fs.existsSync(to)) fs.chmodSync(to, 0o666);
      fs.copyFileSync(from, to);
    }
    fs.chmodSync(to, 0o444);
    const stat = fs.statSync(to);
    records.push({
      path: to,
      sourcePath: from,
      bytes: stat.size,
      readOnly: (stat.mode & 0o222) === 0,
      sha256: sha256(to),
      sourceSha256: sha256(from),
      copiedThisRun: !same,
    });
  }
  return records;
}

function treeDigest(base, relDir) {
  const dir = path.join(base, relDir);
  if (!fs.existsSync(dir)) return null;
  const rows = listFiles(dir)
    .map((file) => `${path.relative(dir, file).split(path.sep).join('/')}:${sha256(file)}`)
    .sort();
  return {
    files: rows.length,
    sha256: crypto.createHash('sha256').update(rows.join('\n')).digest('hex').toUpperCase(),
  };
}

function candidateHashes() {
  return {
    files: CANDIDATES.map((rel) => {
      const source = path.join(root, rel);
      const isolated = path.join(workdir, rel);
      const sourceSha256 = fs.existsSync(source) ? sha256(source) : null;
      const isolatedSha256 = fs.existsSync(isolated) ? sha256(isolated) : null;
      return { path: rel, sourceSha256, isolatedSha256, equal: sourceSha256 === isolatedSha256 };
    }),
    trees: ['src', 'tests', 'tools'].map((rel) => {
      const source = treeDigest(root, rel);
      const isolated = treeDigest(workdir, rel);
      return { path: rel, source, isolated, equal: JSON.stringify(source) === JSON.stringify(isolated) };
    }),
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

function runGit(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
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
  }).trim();
  return JSON.parse(text);
}

function ensureFreePort() {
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

async function main() {
  fs.mkdirSync(evidence, { recursive: true });
  const initialized = !fs.existsSync(workdir);
  const port = await ensureFreePort();
  const prestate = {
    timestampUtc: new Date().toISOString(),
    sourceRoot: root,
    fixedWorkdir: workdir,
    initializedThisRun: initialized,
    isolatedPort: port,
    nodeVersion: process.version,
    availableParallelism: os.availableParallelism(),
    gitHead: runGit(['rev-parse', 'HEAD']),
    gitStatus: runGit(['status', '--short', '--branch']).split(/\r?\n/),
    production: productionState(),
    productionDbMetadata: meta(path.join(root, '.data/r275.db')),
    sourceDistMetadata: meta(path.join(root, 'dist')),
  };
  jsonWrite(path.join(evidence, 'prestate.json'), prestate);

  if (initialized) initializeFixedRunner();
  const sync = syncManagedContent();
  const preloaded = preloadRules();
  const hashes = candidateHashes();
  if (hashes.files.some((row) => !row.equal) || hashes.trees.some((row) => !row.equal)) {
    throw new Error('fixed runner hash mismatch after incremental sync');
  }
  const nodeModules = path.join(workdir, 'node_modules');
  const modulesLink = fs.lstatSync(nodeModules).isSymbolicLink()
    ? fs.readlinkSync(nodeModules)
    : null;
  const syncRecord = {
    fixedWorkdir: workdir,
    initializedThisRun: initialized,
    reusedExistingDirectory: !initialized,
    incremental: {
      checked: sync.checked,
      copiedCount: sync.copied.length,
      copied: sync.copied,
      unchanged: sync.unchanged,
      fullCopyPerformedThisRun: initialized,
    },
    nodeModules: { path: nodeModules, linkTarget: modulesLink },
    preloadedRules: preloaded,
  };
  jsonWrite(path.join(evidence, 'sync.json'), syncRecord);
  jsonWrite(path.join(evidence, 'candidate-hashes.json'), hashes);
  jsonWrite(path.join(evidence, 'preloaded-rules.json'), preloaded);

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
    sourceDistUntouched: meta(path.join(root, 'dist')),
    excludedSensitiveTopLevel: ['config.json', '.data', '.env*', 'credential.key'],
  };
  jsonWrite(path.join(evidence, 'isolation.json'), isolation);
  console.log(JSON.stringify({
    workdir,
    initialized,
    port,
    copied: sync.copied.length,
    preloaded: preloaded.length,
    hashEqual: true,
  }));
}

await main();
