import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const label = process.argv[2] ?? 'state';
const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const posix = (value) => value.split(path.sep).join('/');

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

function powershellJson(script) {
  const output = execFileSync('powershell.exe', [
    '-NoProfile',
    '-Command',
    `ConvertTo-Json -InputObject @(${script}) -Compress`,
  ], { cwd: sourceRoot, encoding: 'utf8' }).trim();
  return output ? JSON.parse(output) : [];
}

const dbPath = path.join(sourceRoot, '.data/r275.db');
const dbStat = fs.existsSync(dbPath) ? fs.statSync(dbPath) : null;
const rulePaths = [
  'artifacts/B02/rule-table.md',
  'artifacts/B02/fill.json',
  'artifacts/B04/rule-table.md',
  'artifacts/B04/fill.json',
  'artifacts/B07/rule-table.md',
  'artifacts/B07/fill.json',
];
const rules = rulePaths.map((rel) => {
  const file = path.join(runnerRoot, rel);
  const stat = fs.statSync(file);
  return {
    path: file,
    bytes: stat.size,
    sha256: sha256(file),
    readOnly: (stat.mode & 0o222) === 0,
  };
});
const sourceRules = rulePaths.map((rel) => {
  const file = path.join(sourceRoot, rel);
  const stat = fs.statSync(file);
  return { path: file, bytes: stat.size, sha256: sha256(file) };
});
const isolationPath = path.join(evidenceDir, 'isolation.json');
const isolation = fs.existsSync(isolationPath)
  ? JSON.parse(fs.readFileSync(isolationPath, 'utf8'))
  : null;

const state = {
  label,
  capturedAt: new Date().toISOString(),
  head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: sourceRoot, encoding: 'utf8' }).trim(),
  gitStatus: execFileSync('git', ['status', '--short', '--branch'], { cwd: sourceRoot, encoding: 'utf8' }),
  database: dbStat ? {
    path: dbPath,
    bytes: dbStat.size,
    mtimeMs: dbStat.mtimeMs,
    ctimeMs: dbStat.ctimeMs,
  } : null,
  sourceDist: listFiles(sourceRoot, 'dist').map((rel) => ({
    path: rel,
    bytes: fs.statSync(path.join(sourceRoot, rel)).size,
    sha256: sha256(path.join(sourceRoot, rel)),
  })),
  runnerDist: listFiles(runnerRoot, 'dist').map((rel) => ({
    path: rel,
    bytes: fs.statSync(path.join(runnerRoot, rel)).size,
    sha256: sha256(path.join(runnerRoot, rel)),
  })),
  rules,
  sourceRules,
  productionPort: {
    port: 3001,
    listeners: powershellJson('Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,OwningProcess'),
  },
  isolatedPort: isolation ? {
    port: isolation.port,
    listeners: powershellJson(`Get-NetTCPConnection -State Listen -LocalPort ${Number(isolation.port)} -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,OwningProcess`),
  } : null,
  runnerProcesses: powershellJson("Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -match 'r275-l2-runner' } | Select-Object ProcessId,Name,CommandLine"),
};

const target = path.join(evidenceDir, `${label}.json`);
fs.writeFileSync(target, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({
  target,
  head: state.head,
  sourceDistFiles: state.sourceDist.length,
  runnerDistFiles: state.runnerDist.length,
  rulesReadOnly: rules.every((item) => item.readOnly),
  productionListeners: state.productionPort.listeners.length,
  isolatedListeners: state.isolatedPort?.listeners.length ?? null,
  runnerProcesses: state.runnerProcesses.length,
}, null, 2));
