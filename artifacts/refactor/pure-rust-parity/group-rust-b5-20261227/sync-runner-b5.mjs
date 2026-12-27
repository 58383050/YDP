import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [rootArg, evidenceArg, workdirArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg || !workdirArg) {
  throw new Error('usage: node sync-runner-b5.mjs <source-root> <evidence> <fixed-workdir>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const workdir = path.resolve(workdirArg);
const expectedWorkdir = path.resolve('D:/tmp/r275-l2-runner');
const scopeFile = 'artifacts/refactor/pure-rust-parity/scope-b5.txt';
const expectedScopeRows = 142;

if (workdir.toLowerCase() !== expectedWorkdir.toLowerCase()) {
  throw new Error(`fixed runner must be ${expectedWorkdir}, got ${workdir}`);
}
if (root === workdir) throw new Error('isolated workdir must differ from source root');
if (!fs.existsSync(workdir)) throw new Error(`fixed runner must already exist: ${workdir}`);
fs.mkdirSync(evidence, { recursive: true });

const sha256 = (file) => crypto.createHash('sha256')
  .update(fs.readFileSync(file))
  .digest('hex')
  .toUpperCase();
const writeJson = (name, value) => fs.writeFileSync(
  path.join(evidence, name),
  `${JSON.stringify(value, null, 2)}\n`,
  'utf8',
);
const git = (args) => execFileSync('git', args, {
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

function metadata(file) {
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

const scopePath = path.join(root, scopeFile);
const scopeRows = fs.readFileSync(scopePath, 'utf8')
  .replace(/^\uFEFF/, '')
  .split(/\r?\n/)
  .filter((line) => line.trim())
  .map((line) => {
    const [rel, bytes] = line.trim().split(/\s+/);
    return { rel, bytes: Number(bytes) };
  });
if (scopeRows.length !== expectedScopeRows) {
  throw new Error(`expected ${expectedScopeRows} B5 scope rows, got ${scopeRows.length}`);
}

const seen = new Set();
for (const row of scopeRows) {
  if (!row.rel.startsWith('native/') || !Number.isInteger(row.bytes) || seen.has(row.rel)) {
    throw new Error(`invalid or duplicate scope row: ${row.rel}`);
  }
  seen.add(row.rel);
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
const prestate = {
  timestampUtc: new Date().toISOString(),
  sourceRoot: root,
  fixedWorkdir: workdir,
  reusedExistingDirectory: true,
  fullCopyPerformed: false,
  gitHead: git(['rev-parse', 'HEAD']),
  gitStatusShort: git(['status', '--short', '--branch']).split(/\r?\n/),
  production: productionState(),
  productionDbMetadata: metadata(path.join(root, '.data/r275.db')),
  scopeFile,
  scopeCount: scopePaths.length,
  runnerNativeFilesBefore: runnerNativeBefore,
};
writeJson('prestate.json', prestate);

const candidateHashesBefore = scopePaths.map((rel) => {
  const runnerFile = path.join(workdir, rel);
  return {
    path: rel,
    sourceSha256: sha256(path.join(root, rel)),
    runnerSha256: fs.existsSync(runnerFile) ? sha256(runnerFile) : null,
  };
});
writeJson('candidate-hashes-before.json', candidateHashesBefore);

const copied = [];
const unchanged = [];
for (const rel of scopePaths) {
  const from = path.join(root, rel);
  const to = path.join(workdir, rel);
  if (fs.existsSync(to) && sha256(from) === sha256(to)) {
    unchanged.push(rel);
    continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) fs.chmodSync(to, 0o666);
  fs.copyFileSync(from, to);
  copied.push(rel);
}

const candidateHashes = scopePaths.map((rel) => {
  const sourceSha256 = sha256(path.join(root, rel));
  const runnerSha256 = sha256(path.join(workdir, rel));
  return {
    path: rel,
    sourceSha256,
    runnerSha256,
    equal: sourceSha256 === runnerSha256,
  };
});
if (candidateHashes.some((row) => !row.equal)) {
  throw new Error('fixed runner hash mismatch after incremental B5 sync');
}
writeJson('candidate-hashes.json', candidateHashes);

const runnerNativeAfter = listFiles(path.join(workdir, 'native'))
  .map((file) => path.relative(workdir, file).split(path.sep).join('/'))
  .sort();
const extras = runnerNativeAfter.filter((rel) => !scopePaths.includes(rel));
const missing = scopePaths.filter((rel) => !runnerNativeAfter.includes(rel));
if (extras.length || missing.length) {
  throw new Error(`runner native file set mismatch extras=${extras.length} missing=${missing.length}`);
}

const sizeRows = scopeRows
  .filter((row) => row.rel !== 'native/Cargo.lock')
  .map((row) => ({ path: row.rel, bytes: row.bytes, over20000: row.bytes > 20_000 }))
  .sort((left, right) => right.bytes - left.bytes);
const nativeSize = {
  checkedScopeRows: scopeRows.length,
  checkedNonLockFiles: sizeRows.length,
  limitBytes: 20_000,
  exempt: ['native/Cargo.lock'],
  overLimit: sizeRows.filter((row) => row.over20000),
  largest: sizeRows[0] ?? null,
  rows: sizeRows,
};
writeJson('native-size.json', nativeSize);

const sync = {
  fixedWorkdir: workdir,
  scopeFile,
  reusedExistingDirectory: true,
  fullCopyPerformed: false,
  incremental: {
    checked: scopeRows.length,
    copiedCount: copied.length,
    copied,
    unchangedCount: unchanged.length,
    scopeOnly: true,
  },
  runnerNativeFilesBefore: runnerNativeBefore.length,
  runnerNativeFilesAfter: runnerNativeAfter.length,
  runnerNativeExtrasAfter: extras,
  runnerNativeMissingAfter: missing,
  allRunnerHashesEqualSource: candidateHashes.every((row) => row.equal),
  sizeGate: {
    checkedNonLockFiles: sizeRows.length,
    limitBytes: 20_000,
    overLimitCount: nativeSize.overLimit.length,
    largest: nativeSize.largest,
  },
};
writeJson('sync.json', sync);

console.log(JSON.stringify({
  fixedWorkdir: workdir,
  scopeFile,
  checked: scopeRows.length,
  copiedCount: copied.length,
  copied,
  unchangedCount: unchanged.length,
  runnerNativeFiles: runnerNativeAfter.length,
  extras: extras.length,
  missing: missing.length,
  overLimit: nativeSize.overLimit.length,
  largest: nativeSize.largest,
}, null, 2));
