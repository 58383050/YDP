import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [rootArg, evidenceArg, workdirArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg || !workdirArg) {
  throw new Error('usage: node verify-post-b3.mjs <source-root> <evidence> <fixed-workdir>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const workdir = path.resolve(workdirArg);
const sha256 = (file) => crypto.createHash('sha256')
  .update(fs.readFileSync(file))
  .digest('hex')
  .toUpperCase();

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

const prestate = JSON.parse(fs.readFileSync(path.join(evidence, 'prestate.json'), 'utf8'));
const sync = JSON.parse(fs.readFileSync(path.join(evidence, 'sync.json'), 'utf8'));
const expected = JSON.parse(fs.readFileSync(path.join(evidence, 'candidate-hashes.json'), 'utf8'));
const postRows = expected.map((row) => {
  const sourceSha256 = sha256(path.join(root, row.path));
  const runnerSha256 = sha256(path.join(workdir, row.path));
  return {
    path: row.path,
    sourceSha256,
    runnerSha256,
    sourceUnchanged: sourceSha256 === row.sourceSha256,
    runnerUnchanged: runnerSha256 === row.runnerSha256,
    equal: sourceSha256 === runnerSha256,
  };
});
const production = productionState();
const poststate = {
  timestampUtc: new Date().toISOString(),
  sourceRoot: root,
  fixedWorkdir: workdir,
  production,
  productionDbMetadata: metadata(path.join(root, '.data/r275.db')),
  productionDbUnchanged: JSON.stringify(metadata(path.join(root, '.data/r275.db')))
    === JSON.stringify(prestate.productionDbMetadata),
  productionListenerUnchanged: JSON.stringify(production)
    === JSON.stringify(prestate.production),
  candidateCount: postRows.length,
  sourceUnchangedCount: postRows.filter((row) => row.sourceUnchanged).length,
  runnerUnchangedCount: postRows.filter((row) => row.runnerUnchanged).length,
  equalCount: postRows.filter((row) => row.equal).length,
  mismatches: postRows.filter((row) => !row.sourceUnchanged || !row.runnerUnchanged || !row.equal),
  runnerNativeFileCount: sync.runnerNativeFilesAfter,
};
fs.writeFileSync(
  path.join(evidence, 'poststate.json'),
  `${JSON.stringify(poststate, null, 2)}\n`,
  'utf8',
);

console.log(JSON.stringify({
  productionDbUnchanged: poststate.productionDbUnchanged,
  productionListenerUnchanged: poststate.productionListenerUnchanged,
  sourceUnchangedCount: poststate.sourceUnchangedCount,
  runnerUnchangedCount: poststate.runnerUnchangedCount,
  equalCount: poststate.equalCount,
  mismatches: poststate.mismatches.length,
}, null, 2));
