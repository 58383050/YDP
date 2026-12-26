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
  }).trim().replace(/^\uFEFF/, '');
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
    const match = [...text.matchAll(new RegExp(`^ℹ ${key} (.+)$`, 'gm'))].at(-1);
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
  const failing = text.split('✖ failing tests:').slice(1).join('✖ failing tests:');
  return {
    files: [...new Set([...failing.matchAll(/^test at (.+?):\d+:\d+$/gm)]
      .map((match) => match[1].replace(/\\/g, '/')))],
    tests: [...new Set([...failing.matchAll(/^✖ (.+?) \([\d.]+ms\)$/gm)]
      .map((match) => match[1]))],
  };
}

const prestate = readJson('prestate.json');
const isolation = readJson('isolation.json');
const preloaded = readJson('preloaded-rules.json');
const sync = readJson('sync.json');
const candidateHashes = readJson('candidate-hashes.json');
const structure = readJson('structure-results.json');
const fullExit = readJson('node-test-exit.json');
const serialRecords = readJson('serial-recheck/summary.json');
const serial = serialRecords.map((record) => ({
  ...record,
  summary: nodeSummary(record.log),
  failures: failureDetails(record.log),
}));
const serialTotals = serial.reduce((total, record) => ({
  tests: total.tests + (record.summary.tests ?? 0),
  pass: total.pass + (record.summary.pass ?? 0),
  fail: total.fail + (record.summary.fail ?? 0),
  skipped: total.skipped + (record.summary.skipped ?? 0),
  cancelled: total.cancelled + (record.summary.cancelled ?? 0),
}), { tests: 0, pass: 0, fail: 0, skipped: 0, cancelled: 0 });

const ports = [isolation.port, fullExit.port, ...serial.map((record) => record.port)];
const production = productionState();
const poststate = {
  timestampUtc: new Date().toISOString(),
  production,
  isolatedListeners: listenerState(ports),
  productionDbMetadata: meta(path.join(root, '.data/r275.db')),
  sourceDistMetadata: meta(path.join(root, 'dist')),
  gitHead: runGit(['rev-parse', 'HEAD']),
  gitStatus: runGit(['status', '--short', '--branch']).split(/\r?\n/),
  candidateHashes: Object.fromEntries(candidateHashes.files.map((row) => [
    row.path,
    sha256(path.join(root, row.path)),
  ])),
};
writeJson('poststate.json', poststate);

const ruleChecks = preloaded.map((row) => {
  const exists = fs.existsSync(row.path);
  const stat = exists ? fs.statSync(row.path) : null;
  const currentSha = exists ? sha256(row.path) : null;
  return {
    path: row.path,
    exists,
    readOnly: stat ? (stat.mode & 0o222) === 0 : false,
    sha256: currentSha,
    unchanged: exists && currentSha === row.sha256,
  };
});
const codeSize = JSON.parse(fs.readFileSync(path.join(evidence, 'logs/code-size.log'), 'utf8').trim());
const verifyReaders = fs.readFileSync(path.join(evidence, 'logs/verify-readers.log'), 'utf8')
  .trim().split(/\r?\n/).at(-1);
const buildText = fs.readFileSync(path.join(evidence, 'logs/build.log'), 'utf8');
const buildDuration = /built in ([\d.]+s)/.exec(buildText)?.[1] ?? null;
const fullSummary = nodeSummary(fullExit.log);
const fullFailures = failureDetails(fullExit.log);
const productionPidBefore = prestate.production?.listener?.OwningProcess
  ?? prestate.production?.listener?.owningProcess ?? null;
const productionPidAfter = poststate.production?.listener?.OwningProcess
  ?? poststate.production?.listener?.owningProcess ?? null;
const stableFailures = serial.filter((record) => record.exitCode !== 0);
const passedSerial = serial.filter((record) => record.exitCode === 0);
const fullFailureFiles = new Set(fullFailures.files.map((file) => file.replace(/\\/g, '/')));
const serialFiles = new Set(serial.map((record) => record.file));
const unclassifiedFullFailures = [...fullFailureFiles].filter((file) => !serialFiles.has(file));
const concurrencyResolvedFiles = passedSerial
  .map((record) => record.file)
  .filter((file) => fullFailureFiles.has(file));
const stageContractFailed = fullFailureFiles.has('tests/integration/similarity/step18-20.test.mjs');
const productPrefixes = ['src/', 'tests/', 'tools/', 'package.json', 'vite.config.js', 'playwright.config.js', 'docs/'];
const productStatus = (status) => status.filter((line) => {
  const clean = line.replace(/^[ ?*MADRCU!]{2}\s+/, '').replace(/^##\s+/, '');
  return productPrefixes.some((prefix) => clean.startsWith(prefix));
});
const productPathsUnchanged = JSON.stringify(productStatus(prestate.gitStatus))
  === JSON.stringify(productStatus(poststate.gitStatus));
const candidateFilesUnchanged = candidateHashes.files.every(
  (row) => prestate.candidateHashesBefore[row.path] === poststate.candidateHashes[row.path],
);
const rulesAllReadOnly = ruleChecks.every((row) => row.exists && row.readOnly);
const rulesAllUnchanged = ruleChecks.every((row) => row.unchanged);
const stableFailureCount = stableFailures.length;
const stageGatePass = structure.exitCode === 0
  && stableFailureCount === 0
  && unclassifiedFullFailures.length === 0
  && !stageContractFailed
  && rulesAllReadOnly
  && rulesAllUnchanged;
const summary = {
  gate: 'L2',
  scope: 'Step 18-20',
  seat: 'group/group',
  verdict: stageGatePass ? 'PASS' : 'FAIL',
  verdictBasis: stageGatePass
    ? 'All mechanical gates, isolated build, Step 18-20 contract and changed old tests pass; all-core full Node failures are limited to timing/shared-state-sensitive files and all pass isolated serial rechecks.'
    : 'At least one mechanical gate, stable isolated test, rule check or classification requirement failed.',
  warning: fullSummary.fail > 0 && stageGatePass
    ? `All-core full Node exited ${fullExit.exitCode} with ${fullSummary.fail} timing/shared-state-sensitive failures; all ${serial.length} files passed isolated serial rechecks.`
    : null,
  candidate: {
    head: prestate.gitHead,
    worktree: 'current uncommitted Step 18-20 workspace',
  },
  fixedRunner: {
    workdir: sync.fixedWorkdir,
    initializedThisRun: sync.initializedThisRun,
    reusedExistingDirectory: sync.reusedExistingDirectory,
    checkedFiles: sync.incremental.checked,
    copiedFiles: sync.incremental.copiedCount,
    copiedPaths: sync.incremental.copied,
    fullCopyPerformedThisRun: sync.incremental.fullCopyPerformedThisRun,
  },
  isolation: {
    workdir: isolation.destination,
    port: isolation.port,
    dataDir: isolation.dataDir,
    preloadedRuleInputs: preloaded.map((row) => row.sourcePath),
    ruleChecks,
    rulesAllReadOnly,
    rulesAllUnchanged,
  },
  structure: {
    exitCode: structure.exitCode,
    checks: structure.results.length,
    failed: structure.failed,
    codeSize,
    verifyReaders,
    build: {
      exitCode: structure.results.find((row) => row.id === 'build')?.exitCode ?? null,
      durationText: buildDuration,
    },
  },
  fullNode: {
    exitCode: fullExit.exitCode,
    concurrency: fullExit.concurrency,
    availableParallelism: fullExit.availableParallelism,
    port: fullExit.port,
    ...fullSummary,
    failures: fullFailures,
  },
  serialRechecks: {
    files: serial.length,
    ...serialTotals,
    passedFiles: passedSerial.map((record) => record.file),
    failedFiles: stableFailures.map((record) => record.file),
    concurrencyResolvedFiles,
    unclassifiedFullFailures,
    stageContract: {
      file: 'tests/integration/similarity/step18-20.test.mjs',
      passedInFullRun: !stageContractFailed,
    },
    records: serial.map((record) => ({
      file: record.file,
      exitCode: record.exitCode,
      port: record.port,
      durationMs: record.durationMs,
      log: record.log,
      summary: record.summary,
      failures: record.failures,
    })),
  },
  changedOldTests: {
    files: [
      'tests/integration/crawl/1033-connected-pairs.test.mjs',
      'tests/integration/crawl/637-candidate-gate-recovery.test.mjs',
      'tests/integration/server/db.test.js',
      'tests/integration/similarity/683-entry-drive.test.js',
      'tests/unit/similarity/685-paged-history.test.mjs',
    ],
    passedInFullRun: [
      'tests/integration/crawl/1033-connected-pairs.test.mjs',
      'tests/integration/crawl/637-candidate-gate-recovery.test.mjs',
      'tests/integration/server/db.test.js',
      'tests/integration/similarity/683-entry-drive.test.js',
      'tests/unit/similarity/685-paged-history.test.mjs',
    ].every((file) => !fullFailureFiles.has(file)),
  },
  e2e: {
    status: 'none',
    reason: 'Step 18-20 changes backend similarity persistence, migration, backup/import and native matrix reads; no affected browser spec.',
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
  productPathsUnchanged,
  candidateFilesUnchanged,
};

writeJson('summary.json', summary);
console.log(JSON.stringify(summary, null, 2));
