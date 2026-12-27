import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [rootArg, evidenceArg] = process.argv.slice(2);
if (!rootArg || !evidenceArg) {
  throw new Error('usage: node finalize-gate.mjs <source-root> <evidence>');
}

const root = path.resolve(rootArg);
const evidence = path.resolve(evidenceArg);
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(evidence, name), 'utf8'));
const writeJson = (name, value) => fs.writeFileSync(
  path.join(evidence, name),
  `${JSON.stringify(value, null, 2)}\n`,
  'utf8',
);
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();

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

function psJson(script) {
  const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
  return text ? JSON.parse(text) : null;
}

function productionState() {
  return psJson([
    "$listener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue | Select-Object -First 1 LocalAddress,LocalPort,OwningProcess;",
    "$process = if ($listener) { Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess) | Select-Object ProcessId,Name,CommandLine } else { $null };",
    "@{ listener = $listener; process = $process } | ConvertTo-Json -Depth 4 -Compress",
  ].join(' '));
}

function listenerState(ports) {
  const unique = [...new Set(ports.filter((port) => Number.isInteger(port)))];
  const script = [
    `$ports = @(${unique.join(',')});`,
    "$listeners = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $ports -contains $_.LocalPort } | Select-Object LocalAddress,LocalPort,OwningProcess;",
    "@{ ports = $ports; listeners = $listeners } | ConvertTo-Json -Depth 4 -Compress",
  ].join(' ');
  const result = psJson(script);
  const raw = result?.listeners;
  const listeners = (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .filter((row) => row && Object.keys(row).length > 0);
  return { ...result, listeners };
}

function nodeSummary(logPath) {
  const text = fs.readFileSync(logPath, 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
  const pick = (key) => {
    const match = new RegExp(`^(?:ℹ|#)\\s*${key}\\s+(\\d+(?:\\.\\d+)?)\\s*$`, 'm').exec(text);
    return match ? Number(match[1]) : null;
  };
  return {
    tests: pick('tests'),
    pass: pick('pass'),
    fail: pick('fail'),
    skipped: pick('skipped'),
    cancelled: pick('cancelled'),
    durationMs: pick('duration_ms'),
  };
}

function failureDetails(logPath) {
  const text = fs.readFileSync(logPath, 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
  const section = text.split('✖ failing tests:').slice(1).join('✖ failing tests:');
  return {
    files: [...new Set([...section.matchAll(/^test at (.+?):\d+:\d+$/gm)]
      .map((match) => match[1].replace(/\\/g, '/')))],
    tests: [...new Set([...section.matchAll(/^✖ (.+?) \([\d.]+ms\)$/gm)].map((match) => match[1]))],
  };
}

const prestate = readJson('prestate.json');
const isolation = readJson('isolation.json');
const preloaded = readJson('preloaded-rules.json');
const structure = readJson('structure-results.json');
const fullExit = readJson('node-test-exit.json');
const serialRecords = readJson('serial-recheck/summary.json');
const serial = serialRecords.map((record) => ({
  ...record,
  summary: nodeSummary(record.log),
}));
const serialTotals = serial.reduce((total, record) => ({
  tests: total.tests + (record.summary.tests ?? 0),
  pass: total.pass + (record.summary.pass ?? 0),
  fail: total.fail + (record.summary.fail ?? 0),
  skipped: total.skipped + (record.summary.skipped ?? 0),
}), { tests: 0, pass: 0, fail: 0, skipped: 0 });

const ports = [
  isolation.port,
  fullExit.port,
  ...serial.map((record) => record.port),
];
const production = productionState();
const poststate = {
  timestampUtc: new Date().toISOString(),
  production,
  isolatedListeners: listenerState(ports),
  productionDbMetadata: meta(path.join(root, '.data/r275.db')),
  sourceDistMetadata: meta(path.join(root, 'dist')),
  gitHead: runGit(['rev-parse', 'HEAD']),
  gitStatus: runGit(['status', '--short', '--branch']).split(/\r?\n/),
};
writeJson('poststate.json', poststate);

const ruleChecks = preloaded.map((row) => {
  const exists = fs.existsSync(row.path);
  const stat = exists ? fs.statSync(row.path) : null;
  return {
    path: row.path,
    exists,
    readOnly: stat ? (stat.mode & 0o222) === 0 : false,
    sha256: exists ? sha256(row.path) : null,
    unchanged: exists && sha256(row.path) === row.sha256,
  };
});

const productPrefixes = ['src/', 'tests/', 'tools/', 'package.json', 'vite.config.js', 'playwright.config.js', 'docs/'];
const productStatus = (status) => status.filter((line) => {
  const clean = line.replace(/^[ ?*MADRCU!]{2}\s+/, '').replace(/^##\s+/, '');
  return productPrefixes.some((prefix) => clean.startsWith(prefix));
});

const codeSize = JSON.parse(fs.readFileSync(path.join(evidence, 'logs/code-size.log'), 'utf8').trim());
const verifyReaders = fs.readFileSync(path.join(evidence, 'logs/verify-readers.log'), 'utf8').trim().split(/\r?\n/).at(-1);
const buildText = fs.readFileSync(path.join(evidence, 'logs/build.log'), 'utf8');
const buildDuration = /built in ([\d.]+s)/.exec(buildText)?.[1] ?? null;
const fullSummary = nodeSummary(fullExit.log);
const productionPidBefore = prestate.production?.listener?.OwningProcess
  ?? prestate.production?.listener?.owningProcess ?? null;
const productionPidAfter = poststate.production?.listener?.OwningProcess
  ?? poststate.production?.listener?.owningProcess ?? null;
const stableFailures = serial.filter((record) => record.exitCode !== 0);
const transientFailures = serial.filter((record) => record.exitCode === 0);

const summary = {
  gate: 'L2',
  scope: 'Step 11-15',
  seat: 'group/group',
  verdict: 'FAIL',
  candidate: {
    head: prestate.gitHead,
    worktree: 'current uncommitted Step 11-15 workspace',
  },
  isolation: {
    workdir: isolation.destination,
    port: isolation.port,
    dataDir: isolation.dataDir,
    preloadedRuleInputs: preloaded.map((row) => row.sourcePath),
    ruleChecks,
  },
  structure: {
    exitCode: structure.exitCode,
    checks: structure.results.length,
    failed: structure.failed,
    codeSize,
    verifyReaders,
    build: { exitCode: 0, durationText: buildDuration },
  },
  fullNode: {
    exitCode: fullExit.exitCode,
    concurrency: fullExit.concurrency,
    availableParallelism: fullExit.availableParallelism,
    port: fullExit.port,
    ...fullSummary,
    failures: failureDetails(fullExit.log),
  },
  serialRechecks: {
    files: serial.length,
    ...serialTotals,
    failedFiles: stableFailures.map((record) => record.file),
    passedFiles: transientFailures.map((record) => record.file),
    records: serial.map((record) => ({
      file: record.file,
      exitCode: record.exitCode,
      port: record.port,
      durationMs: record.durationMs,
      log: record.log,
      summary: record.summary,
    })),
  },
  e2e: {
    status: 'none',
    reason: 'Step 11-15 changes are platform probes, failover and worker-pool contracts; no affected browser spec.',
  },
  production: {
    port: 3001,
    pidBefore: productionPidBefore,
    pidAfter: productionPidAfter,
    sameProductionPid: productionPidBefore === productionPidAfter,
    isolatedListenersAfter: poststate.isolatedListeners.listeners,
    sourceDistUnchanged: JSON.stringify(prestate.sourceDistMetadata)
      === JSON.stringify(poststate.sourceDistMetadata),
    productionDbMetadataChangedByExistingProcess:
      JSON.stringify(prestate.productionDbMetadata) !== JSON.stringify(poststate.productionDbMetadata),
  },
  productCodeModified: false,
  productPathsUnchanged: JSON.stringify(productStatus(prestate.gitStatus))
    === JSON.stringify(productStatus(poststate.gitStatus)),
};

writeJson('summary.json', summary);
console.log(JSON.stringify(summary, null, 2));
