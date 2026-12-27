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
if (!fs.existsSync(workdir)) throw new Error(`fixed runner must already exist: ${workdir}`);

const RULE_INPUTS = [
  'artifacts/B02/rule-table.md',
  'artifacts/B02/fill.json',
  'artifacts/B04/rule-table.md',
  'artifacts/B04/fill.json',
  'artifacts/B07/rule-table.md',
  'artifacts/B07/fill.json',
];

const scopeFile = path.join(root, 'artifacts/refactor/step-21/scope.txt');
const scopeBytes = fs.readFileSync(scopeFile);
const scopeText = scopeBytes.includes(0)
  ? scopeBytes.toString('utf16le').replace(/^\uFEFF/, '')
  : scopeBytes.toString('utf8').replace(/^\uFEFF/, '');
const candidates = scopeText
  .split(/\r?\n/)
  .map((line) => line.trim().split(/\s+/)[0])
  .filter(Boolean);
if (candidates.length !== 11) {
  throw new Error(`expected 11 Step 21 candidate paths, got ${candidates.length}`);
}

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

function syncCandidate(rel, copied) {
  const from = path.join(root, rel);
  const to = path.join(workdir, rel);
  if (!fs.existsSync(from)) throw new Error(`missing candidate: ${rel}`);
  if (fs.existsSync(to) && fs.statSync(to).isFile() && sha256(from) === sha256(to)) return true;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) fs.chmodSync(to, 0o666);
  fs.copyFileSync(from, to);
  copied.push(rel);
  return false;
}

function preloadRules() {
  return RULE_INPUTS.map((rel) => {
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
    return {
      path: to,
      sourcePath: from,
      bytes: stat.size,
      readOnly: (stat.mode & 0o222) === 0,
      sha256: sha256(to),
      sourceSha256: sha256(from),
      copiedThisRun: !same,
    };
  });
}

async function main() {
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
    sourceDistMetadata: meta(path.join(root, 'dist')),
    candidateHashesBefore: Object.fromEntries(candidates.map((rel) => [rel, sha256(path.join(root, rel))])),
  };
  jsonWrite(path.join(evidence, 'prestate.json'), prestate);

  const copied = [];
  const fileRecords = candidates.map((rel) => ({
    path: rel,
    unchanged: syncCandidate(rel, copied),
  }));
  const preloaded = preloadRules();
  const hashes = {
    files: candidates.map((rel) => {
      const sourceSha256 = sha256(path.join(root, rel));
      const isolatedSha256 = sha256(path.join(workdir, rel));
      return { path: rel, sourceSha256, isolatedSha256, equal: sourceSha256 === isolatedSha256 };
    }),
    trees: ['src', 'tests', 'tools'].map((rel) => {
      const source = treeDigest(root, rel);
      const isolated = treeDigest(workdir, rel);
      return { path: rel, source, isolated, equal: JSON.stringify(source) === JSON.stringify(isolated) };
    }),
  };
  if (hashes.files.some((row) => !row.equal) || hashes.trees.some((row) => !row.equal)) {
    throw new Error('fixed runner hash mismatch after incremental Step 21 sync');
  }

  const nodeModules = path.join(workdir, 'node_modules');
  const modulesStat = fs.lstatSync(nodeModules);
  const syncRecord = {
    fixedWorkdir: workdir,
    initializedThisRun: false,
    reusedExistingDirectory: true,
    incremental: {
      checked: fileRecords.length,
      copiedCount: copied.length,
      copied,
      unchanged: fileRecords.length - copied.length,
      fullCopyPerformedThisRun: false,
    },
    nodeModules: {
      path: nodeModules,
      linkType: modulesStat.isSymbolicLink() ? 'symbolic-link-or-junction' : 'directory',
      linkTarget: modulesStat.isSymbolicLink() ? fs.readlinkSync(nodeModules) : null,
    },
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
    initialized: false,
    port,
    checked: fileRecords.length,
    copied: copied.length,
    copiedPaths: copied,
    preloaded: preloaded.length,
    hashEqual: true,
  }, null, 2));
}

await main();
