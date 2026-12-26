import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const scopeFile = path.join(sourceRoot, 'artifacts/refactor/step-22/scope-final.txt');
const scope = fs.readFileSync(scopeFile, 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim().split(/\s+/)[0])
  .filter(Boolean);

const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const posix = (value) => value.split(path.sep).join('/');
const writeJson = (name, value) => {
  fs.writeFileSync(path.join(evidenceDir, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

if (!fs.existsSync(runnerRoot) || !fs.statSync(runnerRoot).isDirectory()) {
  throw new Error(`固定 runner 不存在：${runnerRoot}`);
}

const copied = [];
const unchanged = [];
const candidates = [];
for (const rel of scope) {
  const source = path.join(sourceRoot, rel);
  const destination = path.join(runnerRoot, rel);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
    throw new Error(`Step 22 候选文件不存在：${rel}`);
  }
  const sourceSha = sha256(source);
  let destinationSha = null;
  if (fs.existsSync(destination) && fs.statSync(destination).isFile()) destinationSha = sha256(destination);
  if (sourceSha !== destinationSha) {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
    copied.push(rel);
  } else {
    unchanged.push(rel);
  }
  const finalSha = sha256(destination);
  candidates.push({
    path: rel,
    sourceSha256: sourceSha,
    runnerSha256: finalSha,
    matched: sourceSha === finalSha,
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
  const sourceSha = sha256(source);
  let copiedThisRun = false;
  if (!fs.existsSync(destination) || sha256(destination) !== sourceSha) {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
    copiedThisRun = true;
  }
  fs.chmodSync(destination, 0o444);
  const stat = fs.statSync(destination);
  rules.push({
    path: posix(destination),
    sourcePath: posix(source),
    bytes: stat.size,
    sha256: sha256(destination),
    sourceSha256: sourceSha,
    matchedSource: sha256(destination) === sourceSha,
    readOnly: (stat.mode & 0o222) === 0,
    copiedThisRun,
  });
}

function treeHashes(root, start) {
  const out = new Map();
  const visit = (directory) => {
    for (const name of fs.readdirSync(directory).sort()) {
      const absolute = path.join(directory, name);
      const stat = fs.lstatSync(absolute);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        if (['node_modules', 'dist', '.git', '.data', 'tmp'].includes(name)) continue;
        visit(absolute);
      } else if (stat.isFile()) {
        out.set(posix(path.relative(root, absolute)), sha256(absolute));
      }
    }
  };
  visit(path.join(root, start));
  return out;
}

const treeComparison = {};
for (const start of ['src', 'tests', 'tools']) {
  const source = treeHashes(sourceRoot, start);
  const runner = treeHashes(runnerRoot, start);
  const missingInRunner = [...source.keys()].filter((rel) => !runner.has(rel));
  const extraInRunner = [...runner.keys()].filter((rel) => !source.has(rel));
  const different = [...source.keys()].filter((rel) => runner.has(rel) && runner.get(rel) !== source.get(rel));
  treeComparison[start] = {
    sourceFiles: source.size,
    runnerFiles: runner.size,
    missingInRunner,
    extraInRunner,
    different,
    matched: missingInRunner.length === 0 && extraInRunner.length === 0 && different.length === 0,
  };
}

let nodeModules = null;
const modulesPath = path.join(runnerRoot, 'node_modules');
if (fs.existsSync(modulesPath)) {
  const stat = fs.lstatSync(modulesPath);
  nodeModules = {
    path: modulesPath,
    linkType: stat.isSymbolicLink() ? 'symbolic-link-or-junction' : 'directory',
    linkTarget: stat.isSymbolicLink() ? fs.readlinkSync(modulesPath) : null,
  };
}

const sync = {
  fixedWorkdir: runnerRoot,
  initializedThisRun: false,
  reusedExistingDirectory: true,
  incremental: {
    checked: scope.length,
    copiedCount: copied.length,
    copied,
    unchanged,
    fullCopyPerformedThisRun: false,
  },
  nodeModules,
  candidates,
  treeComparison,
};
writeJson('sync.json', sync);
writeJson('preloaded-rules.json', rules);
writeJson('candidate-hashes.json', candidates);

console.log(JSON.stringify({
  checked: scope.length,
  copied: copied.length,
  unchanged: unchanged.length,
  candidatesMatched: candidates.every((item) => item.matched),
  treesMatched: Object.values(treeComparison).every((item) => item.matched),
  rulesReadOnly: rules.every((item) => item.readOnly),
  rulesMatched: rules.every((item) => item.matchedSource),
}, null, 2));
