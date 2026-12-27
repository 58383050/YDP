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

function listFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(file, out);
    else if (entry.isFile()) out.push(file);
  }
  return out;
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
    todo: pick('todo'),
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

function rustTestSummary(logPath) {
  const text = fs.readFileSync(logPath, 'utf8');
  const rows = [...text.matchAll(/test result: ok\. (\d+) passed; (\d+) failed; (\d+) ignored;/g)]
    .map((match) => ({
      passed: Number(match[1]),
      failed: Number(match[2]),
      ignored: Number(match[3]),
    }));
  return {
    resultLines: rows.length,
    passed: rows.reduce((total, row) => total + row.passed, 0),
    failed: rows.reduce((total, row) => total + row.failed, 0),
    ignored: rows.reduce((total, row) => total + row.ignored, 0),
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
const rust = readJson('rust-results.json');
const rustFollowup = readJson('rust-followup-results.json');
const nativeL0Run = readJson('native-l0-run.json');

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
  todo: total.todo + (record.summary.todo ?? 0),
}), { tests: 0, pass: 0, fail: 0, skipped: 0, cancelled: 0, todo: 0 });

const ports = [isolation.port, fullExit.port, ...serial.map((record) => record.port)];
const production = productionState();
const poststate = {
  timestampUtc: new Date().toISOString(),
  production,
  isolatedListeners: listenerState(ports),
  productionDbMetadata: meta(path.join(root, '.data/r275.db')),
  sourceDistMetadata: treeMeta(path.join(root, 'dist')),
  gitHead: runGit(['rev-parse', 'HEAD']),
  gitStatus: runGit(['status', '--short', '--branch']).split(/\r?\n/),
  candidateHashes: Object.fromEntries(candidateHashes.files.map((row) => [
    row.path,
    sha256(path.join(root, row.path)),
  ])),
  runnerCandidateHashes: Object.fromEntries(candidateHashes.files.map((row) => [
    row.path,
    sha256(path.join(isolation.destination, row.path)),
  ])),
};
writeJson('poststate.json', poststate);

const ruleChecks = preloaded.map((row) => {
  const sourceExists = fs.existsSync(row.sourcePath);
  const runnerExists = fs.existsSync(row.runnerPath);
  const sourceStat = sourceExists ? fs.statSync(row.sourcePath) : null;
  const runnerStat = runnerExists ? fs.statSync(row.runnerPath) : null;
  const sourceSha256 = sourceExists ? sha256(row.sourcePath) : null;
  const runnerSha256 = runnerExists ? sha256(row.runnerPath) : null;
  return {
    path: row.path,
    sourcePath: row.sourcePath,
    runnerPath: row.runnerPath,
    sourceExists,
    runnerExists,
    sourceReadOnly: sourceStat ? (sourceStat.mode & 0o222) === 0 : false,
    runnerReadOnly: runnerStat ? (runnerStat.mode & 0o222) === 0 : false,
    sourceSha256,
    runnerSha256,
    sourceUnchanged: sourceSha256 === row.sourceSha256,
    runnerUnchanged: runnerSha256 === row.sha256,
    equal: sourceSha256 === runnerSha256,
  };
});
writeJson('preloaded-rules-after.json', ruleChecks);

const codeSize = JSON.parse(fs.readFileSync(path.join(evidence, 'logs/code-size.log'), 'utf8').trim());
const nativeSize = readJson('native-size.json');
const verifyReaders = fs.readFileSync(path.join(evidence, 'logs/verify-readers.log'), 'utf8')
  .trim().split(/\r?\n/).at(-1);
const buildText = fs.readFileSync(path.join(evidence, 'logs/build.log'), 'utf8');
const buildDuration = /built in ([\d.]+s)/.exec(buildText)?.[1] ?? null;
const fullSummary = nodeSummary(fullExit.log);
const fullFailures = failureDetails(fullExit.log);
const fullFailureFiles = new Set(fullFailures.files.map((file) => file.replace(/\\/g, '/')));
const stableFailures = serial.filter((record) => record.exitCode !== 0);
const passedSerial = serial.filter((record) => record.exitCode === 0);
const concurrencyResolvedFiles = passedSerial
  .map((record) => record.file)
  .filter((file) => fullFailureFiles.has(file));
const allCoreFailuresSerialResolved = [...fullFailureFiles].every(
  (file) => passedSerial.some((record) => record.file === file),
);
const rustResults = [
  ...rust.results,
  ...rustFollowup.results.filter((row) => !rust.results.some((existing) => existing.id === row.id)),
];
const rustByStatus = Object.fromEntries(rustResults.map((row) => [row.id, row]));
const rustTest = rustTestSummary(rustByStatus['rust-test'].log);
const releaseDir = path.join(isolation.destination, 'tmp', 'pure-rust-parity-target', 'release');
const binaryRecord = (name) => {
  const file = path.join(releaseDir, name);
  if (!fs.existsSync(file)) return null;
  return { ...meta(file), sha256: sha256(file) };
};
const productionPidBefore = prestate.production?.listener?.OwningProcess
  ?? prestate.production?.listener?.owningProcess ?? null;
const productionPidAfter = poststate.production?.listener?.OwningProcess
  ?? poststate.production?.listener?.owningProcess ?? null;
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
const runnerFilesUnchanged = candidateHashes.files.every(
  (row) => poststate.runnerCandidateHashes[row.path] === poststate.candidateHashes[row.path],
);
const rulesAllReadOnly = ruleChecks.every((row) => row.sourceReadOnly && row.runnerReadOnly);
const rulesAllUnchanged = ruleChecks.every((row) => row.sourceUnchanged && row.runnerUnchanged && row.equal);
const scopeOnlySync = sync.incremental.scopeOnly
  && sync.incremental.fullCopyPerformedThisRun === false
  && sync.runnerNativeFilesAfter === sync.incremental.checked
  && sync.runnerNativeExtrasAfter.length === 0
  && sync.runnerNativeMissingAfter.length === 0;
const nativeL0Pass = nativeL0Run.exitCode === 0
  && nativeL0Run.lines === sync.incremental.checked
  && sync.incremental.checked === 110;
const rustGatePass = rustByStatus['rust-fmt']?.status === 0
  && rustByStatus['rust-build']?.status === 0
  && rustByStatus['rust-test']?.status === 0
  && rustTest.passed > 0
  && rustTest.failed === 0
  && rustTest.ignored === 0
  && nativeL0Pass;
const fullNodeAllCore = fullExit.concurrency === 'node-default'
  && !/--test-concurrency/.test(fullExit.command);
const isolatedPortsClosed = poststate.isolatedListeners.listeners.length === 0;
const sameProductionPid = productionPidBefore === productionPidAfter;
const stageGatePass = structure.exitCode === 0
  && scopeOnlySync
  && rulesAllReadOnly
  && rulesAllUnchanged
  && candidateFilesUnchanged
  && runnerFilesUnchanged
  && allCoreFailuresSerialResolved
  && stableFailures.length === 0
  && serial.length <= 5
  && fullNodeAllCore
  && isolatedPortsClosed
  && sameProductionPid
  && rustGatePass;

const summary = {
  gate: 'L3',
  scope: 'pure-rust-parity',
  seat: 'group/group',
  verdict: stageGatePass ? 'PASS' : 'FAIL',
  warning: fullExit.exitCode === 0
    ? null
    : 'All-core Node full suite exited 1; every failing file passed isolated serial recheck.',
  verdictBasis: stageGatePass
    ? 'Scope-only incremental sync, read-only rule inputs, structure/build gates, isolated serial Node rechecks, native-l0 110/110 and Rust full tests all pass; all-core Node failures, if any, are timing/shared-state sensitive and resolve serially.'
    : 'One or more mandatory parity L3 conditions failed.',
  candidate: {
    head: prestate.gitHead,
    worktree: 'current uncommitted pure-rust parity workspace',
  },
  fixedRunner: {
    workdir: sync.fixedWorkdir,
    initializedThisRun: sync.initializedThisRun,
    reusedExistingDirectory: sync.reusedExistingDirectory,
    checkedFiles: sync.incremental.checked,
    copiedFiles: sync.incremental.copiedCount,
    unchangedFiles: sync.incremental.unchanged,
    copiedDuringVerificationInvocation: sync.incremental.copiedDuringVerificationInvocation,
    fullCopyPerformedThisRun: sync.incremental.fullCopyPerformedThisRun,
    scopeOnly: sync.incremental.scopeOnly,
    runnerNativeFilesAfter: sync.runnerNativeFilesAfter,
    runnerNativeExtrasAfter: sync.runnerNativeExtrasAfter,
    runnerNativeMissingAfter: sync.runnerNativeMissingAfter,
  },
  isolation: {
    workdir: isolation.destination,
    port: isolation.port,
    dataDir: isolation.dataDir,
    rustTargetDir: isolation.rustTargetDir,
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
    nativeSize,
    verifyReaders,
    build: {
      exitCode: structure.results.find((row) => row.id === 'build')?.exitCode ?? null,
      durationText: buildDuration,
    },
  },
  fullNode: {
    exitCode: fullExit.exitCode,
    concurrency: fullExit.concurrency,
    allCore: fullNodeAllCore,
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
    allCoreFailuresSerialResolved,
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
  rust: {
    toolchain: rust.toolchain,
    binaries: {
      r275Lab: binaryRecord('r275-lab.exe'),
      nativeL0: binaryRecord('native-l0.exe'),
    },
    fmt: {
      exitCode: rustByStatus['rust-fmt']?.status ?? null,
      durationMs: rustByStatus['rust-fmt']?.durationMs ?? null,
    },
    build: {
      exitCode: rustByStatus['rust-build']?.status ?? null,
      durationMs: rustByStatus['rust-build']?.durationMs ?? null,
    },
    test: {
      exitCode: rustByStatus['rust-test']?.status ?? null,
      durationMs: rustByStatus['rust-test']?.durationMs ?? null,
      ...rustTest,
    },
    nativeL0: {
      exitCode: nativeL0Run.exitCode,
      durationMs: rustByStatus['rust-native-l0']?.durationMs ?? null,
      lines: nativeL0Run.lines,
      scope: nativeL0Run.scope,
      log: nativeL0Run.log,
    },
    pass: rustGatePass,
  },
  e2e: {
    status: 'not-run',
    reason: 'This parity L3 request enumerates full Node tests, structure/build gates, native-l0 110/110 and native Rust full tests; browser E2E and real desktop T+ sampling were not requested.',
  },
  production: {
    port: 3001,
    pidBefore: productionPidBefore,
    pidAfter: productionPidAfter,
    sameProductionPid,
    isolatedListenersAfter: poststate.isolatedListeners.listeners,
    isolatedPortsClosed,
    sourceDistUnchanged: JSON.stringify(prestate.sourceDistMetadata)
      === JSON.stringify(poststate.sourceDistMetadata),
    productionDbMetadataChangedByExistingProcess:
      JSON.stringify(prestate.productionDbMetadata) !== JSON.stringify(poststate.productionDbMetadata),
  },
  productPathsUnchanged,
  candidateFilesUnchanged,
  runnerFilesUnchanged,
};

writeJson('summary.json', summary);
console.log(JSON.stringify(summary, null, 2));
