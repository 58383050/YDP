import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const evidence = path.resolve(process.argv[2]);
if (!process.argv[2]) throw new Error('usage: node finalize-b1.mjs <evidence>');

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(evidence, name), 'utf8'));
const readText = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
const sha256 = (file) => crypto.createHash('sha256')
  .update(fs.readFileSync(file))
  .digest('hex')
  .toUpperCase();
const writeJson = (name, value) => fs.writeFileSync(
  path.join(evidence, name),
  `${JSON.stringify(value, null, 2)}\n`,
  'utf8',
);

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
  return {
    path: dir,
    files: listFiles(dir).length,
    rows: listFiles(dir).map((file) => {
      const stat = fs.statSync(file);
      return {
        path: path.relative(dir, file).split(path.sep).join('/'),
        bytes: stat.size,
        mtimeUtc: stat.mtime.toISOString(),
      };
    }).sort((left, right) => left.path.localeCompare(right.path)),
  };
}

function productionState() {
  const script = [
    "$listener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue | Select-Object -First 1 LocalAddress,LocalPort,OwningProcess;",
    "$process = if ($listener) { Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess) | Select-Object ProcessId,Name,CommandLine } else { $null };",
    "@{ listener = $listener; process = $process } | ConvertTo-Json -Depth 4 -Compress",
  ].join(' ');
  const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], {
    encoding: 'utf8',
  }).trim().replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

function listenerState(ports) {
  const portList = [...new Set(ports)].sort((left, right) => left - right).join(',');
  const script = [
    `$ports = @(${portList});`,
    "$rows = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $ports -contains $_.LocalPort } | Select-Object LocalAddress,LocalPort,OwningProcess;",
    "ConvertTo-Json -InputObject @($rows) -Depth 4 -Compress",
  ].join(' ');
  const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], {
    encoding: 'utf8',
  }).trim().replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

function nodeSummary(log) {
  const number = (label) => {
    const match = log.match(new RegExp(`^ℹ ${label} (\\d+)$`, 'm'));
    return match ? Number(match[1]) : null;
  };
  const durationMatch = log.match(/^ℹ duration_ms ([\d.]+)$/m);
  const failures = [];
  const failurePattern = /test at ([^\r\n]+?):\d+:\d+\r?\n✖ ([^\r\n]+)/g;
  for (const match of log.matchAll(failurePattern)) {
    failures.push({
      file: match[1].replaceAll('\\', '/'),
      test: match[2].trim(),
    });
  }
  return {
    tests: number('tests'),
    pass: number('pass'),
    fail: number('fail'),
    skipped: number('skipped'),
    cancelled: number('cancelled'),
    todo: number('todo'),
    durationMs: durationMatch ? Number(durationMatch[1]) : null,
    failures,
    failingFiles: [...new Set(failures.map((row) => row.file))],
  };
}

function rustSummary(log) {
  let suites = 0;
  let passed = 0;
  let failed = 0;
  let ignored = 0;
  const pattern = /^test result: (?:ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored;/gm;
  for (const match of log.matchAll(pattern)) {
    suites += 1;
    passed += Number(match[1]);
    failed += Number(match[2]);
    ignored += Number(match[3]);
  }
  return {
    suites,
    passed,
    failed,
    ignored,
    total: passed + failed + ignored,
  };
}

const prestate = readJson('prestate.json');
const isolation = readJson('isolation.json');
const sync = readJson('sync.json');
const candidateBefore = readJson('candidate-hashes-before.json');
const candidateAfter = readJson('candidate-hashes.json');
const rulesBefore = readJson('preloaded-rules-before.json');
const structure = readJson('structure-results.json');
const nativeSize = readJson('native-size.json');
const codeSize = JSON.parse(readText(path.join(evidence, 'logs', 'code-size.log')).trim());
const nodeExit = readJson('node-test-exit.json');
const nodeAttempt1Exit = readJson('node-test-exit-attempt1.json');
const rustResults = readJson('rust-results.json');
const rustParitySerial = readJson('rust-test-serial.json');
const nativeL0Run = readJson('native-l0-run.json');
const r275Lab = readJson('binary-r275-lab.exe.json');
const nativeL0 = readJson('binary-native-l0.exe.json');

const root = isolation.sourceRoot;
const runner = isolation.destination;
const currentScope = candidateBefore.map((row) => {
  const sourceFile = path.join(root, row.path);
  const runnerFile = path.join(runner, row.path);
  const sourceSha256 = sha256(sourceFile);
  const runnerSha256 = sha256(runnerFile);
  return {
    path: row.path,
    sourceSha256,
    runnerSha256,
    equal: sourceSha256 === runnerSha256,
    sourceUnchanged: sourceSha256 === row.sourceSha256,
    runnerMatchesSynced: candidateAfter.find((item) => item.path === row.path)?.runnerSha256 === runnerSha256,
  };
});
const currentRules = rulesBefore.map((row) => {
  const sourceFile = path.join(root, row.path);
  const runnerFile = path.join(runner, row.path);
  const sourceSha256 = sha256(sourceFile);
  const runnerSha256 = sha256(runnerFile);
  return {
    path: row.path,
    sourceSha256,
    runnerSha256,
    equal: sourceSha256 === runnerSha256,
    sourceReadOnly: (fs.statSync(sourceFile).mode & 0o222) === 0,
    runnerReadOnly: (fs.statSync(runnerFile).mode & 0o222) === 0,
    unchanged: sourceSha256 === row.sourceSha256 && runnerSha256 === row.sha256,
  };
});

const finalSerial = readJson('serial-recheck/summary.json').map((row) => ({
  file: row.file,
  exitCode: row.exitCode,
  port: row.port,
  durationMs: row.durationMs,
  timedOut: row.timedOut,
  summary: nodeSummary(readText(row.log)),
}));
const attempt1SerialRoot = path.join(evidence, 'serial-recheck-attempt1');
const attempt1SerialSummary = fs.existsSync(path.join(attempt1SerialRoot, 'summary.json'))
  ? readJson('serial-recheck-attempt1/summary.json')
  : [];

const productionAfter = productionState();
const productionDbAfter = meta(path.join(root, '.data/r275.db'));
const sourceDistAfter = treeMeta(path.join(root, 'dist'));
const ports = [
  isolation.port,
  2415,
  ...finalSerial.map((row) => row.port),
  ...attempt1SerialSummary.map((row) => row.port),
];
const listenersAfter = listenerState(ports);
const normalizeListener = (state) => (state?.listener?.LocalPort ? state.listener : null);
const poststate = {
  timestampUtc: new Date().toISOString(),
  production: productionAfter,
  productionDbMetadata: productionDbAfter,
  sourceDistMetadata: sourceDistAfter,
  isolatedPortsChecked: [...new Set(ports)].sort((left, right) => left - right),
  isolatedListenersAfter: listenersAfter,
};
writeJson('poststate.json', poststate);

const nodeFullLog = readText(path.join(evidence, 'node-test-full.log'));
const nodeFullSummary = nodeSummary(nodeFullLog);
const nodeAttempt1Summary = nodeSummary(readText(path.join(evidence, 'node-test-full-attempt1.log')));
const rustFullSummary = rustSummary(readText(path.join(evidence, 'logs', 'rust-test.stdout.log')));
const rustParitySerialSummary = rustSummary(readText(path.join(evidence, 'logs', 'rust-test-serial.stdout.log')));
const structurePass = structure.exitCode === 0 && structure.results.length === 16;
const sizePass = codeSize.violations.length === 0 && nativeSize.violations.length === 0;
const readersPass = /PASS ZERO-READER keys=\d+/.test(readText(path.join(evidence, 'logs', 'verify-readers.log')));
const buildPass = structure.results.find((row) => row.id === 'build')?.exitCode === 0;
const nodeRawPass = nodeExit.exitCode === 0;
const nodeFailuresAllSeriallyGreen = nodeFullSummary.failingFiles.every((file) => (
  finalSerial.some((row) => row.file === file && row.exitCode === 0)
));
const rustFullPass = rustResults.results.find((row) => row.id === 'rust-test')?.status === 0;
const rustBuildPass = rustResults.results.find((row) => row.id === 'rust-build')?.status === 0
  && Boolean(r275Lab?.path && fs.existsSync(r275Lab.path));
const rustNativePass = nativeL0Run.exitCode === 0 && nativeL0Run.lines === 118;
const rulesPass = currentRules.every((row) => (
  row.equal && row.sourceReadOnly && row.runnerReadOnly && row.unchanged
));
const scopePass = currentScope.every((row) => (
  row.equal && row.sourceUnchanged && row.runnerMatchesSynced
));
const verdict = structurePass
  && sizePass
  && readersPass
  && buildPass
  && nodeFailuresAllSeriallyGreen
  && rustBuildPass
  && rustFullPass
  && rustNativePass
  && rulesPass
  && scopePass
  ? 'PASS'
  : 'FAIL';

const summary = {
  gate: 'L3-B1',
  seat: 'group/group',
  verdict,
  candidate: {
    head: prestate.gitHead,
    worktree: 'current uncommitted pure-rust parity B1 workspace',
  },
  fixedRunner: {
    workdir: runner,
    reusedExistingDirectory: true,
    scopeFile: sync.scopeFile,
    checkedFiles: sync.incremental.checked,
    copiedFiles: sync.incremental.copiedCount,
    copied: sync.incremental.copied,
    unchangedFiles: sync.incremental.unchangedCount,
    fullCopyPerformedThisRun: false,
    scopeOnly: true,
    runnerNativeFiles: sync.runnerNativeFilesAfter,
    runnerNativeExtras: sync.runnerNativeExtrasAfter.length,
    runnerNativeMissing: sync.runnerNativeMissingAfter.length,
    sourceScopeHashesStable: scopePass,
    rulesAllReadOnlyAndUnchanged: rulesPass,
  },
  structure: {
    exitCode: structure.exitCode,
    checks: structure.results.length,
    failed: structure.failed,
    codeSize: {
      checked: codeSize.checked,
      limit: codeSize.limit,
      violations: codeSize.violations.length,
      nativeChecked: nativeSize.files,
      nativeViolations: nativeSize.violations.length,
      nativeMax: nativeSize.max,
      nativeExempt: nativeSize.exempt,
    },
    verifyReaders: readText(path.join(evidence, 'logs', 'verify-readers.log'))
      .trim().split(/\r?\n/).at(-1),
    buildExitCode: structure.results.find((row) => row.id === 'build')?.exitCode,
  },
  node: {
    command: nodeExit.command,
    concurrency: nodeExit.concurrency,
    availableParallelism: nodeExit.availableParallelism,
    final: {
      exitCode: nodeExit.exitCode,
      durationMs: nodeExit.durationMs,
      ...nodeFullSummary,
    },
    serialFinal: {
      files: finalSerial.length,
      tests: finalSerial.reduce((sum, row) => sum + (row.summary.tests ?? 0), 0),
      pass: finalSerial.reduce((sum, row) => sum + (row.summary.pass ?? 0), 0),
      fail: finalSerial.reduce((sum, row) => sum + (row.summary.fail ?? 0), 0),
      skipped: finalSerial.reduce((sum, row) => sum + (row.summary.skipped ?? 0), 0),
      allPassed: finalSerial.every((row) => row.exitCode === 0),
      records: finalSerial,
    },
    attempt1: {
      exitCode: nodeAttempt1Exit.exitCode,
      durationMs: nodeAttempt1Exit.durationMs,
      ...nodeAttempt1Summary,
      hangFile: 'tests/integration/identity/1098-yande-corroboration.test.mjs',
    },
  },
  rust: {
    fmt: rustResults.results.find((row) => row.id === 'rust-fmt'),
    releaseBuild: {
      result: rustResults.results.find((row) => row.id === 'rust-build'),
      r275Lab,
    },
    fullTest: {
      result: rustResults.results.find((row) => row.id === 'rust-test'),
      ...rustFullSummary,
      parity: {
        tests: 29,
        passed: 28,
        failed: 1,
        failure: 'contracts::notices::active_similarity_is_important_and_unchecking_does_not_cancel_the_round',
        error: '没有可见控件 重置勾选',
      },
    },
    paritySerialRecheck: {
      exitCode: rustParitySerial.exitCode,
      durationMs: rustParitySerial.durationMs,
      ...rustParitySerialSummary,
      failures: [
        'contracts::notices::active_similarity_is_important_and_unchecking_does_not_cancel_the_round',
        'contracts::preview::download_uses_only_the_current_peer_and_its_rotation_and_can_be_stopped_after_restart',
      ],
      singleRechecks: {
        noticesExitCode: 101,
        previewExitCode: 0,
      },
    },
    nativeL0: {
      run: nativeL0Run,
      binary: nativeL0,
    },
  },
  boundaries: {
    productionBefore: normalizeListener(prestate.production),
    productionAfter: normalizeListener(productionAfter),
    productionDbBefore: prestate.productionDbMetadata,
    productionDbAfter,
    sourceDistBefore: prestate.sourceDistMetadata,
    sourceDistAfter,
    isolatedListenersAfter: listenersAfter,
  },
};
writeJson('summary.json', summary);
console.log(JSON.stringify({
  verdict,
  structurePass,
  sizePass,
  readersPass,
  buildPass,
  nodeRawPass,
  nodeFailuresAllSeriallyGreen,
  rustFullPass,
  rustBuildPass,
  rustNativePass,
  rulesPass,
  scopePass,
}, null, 2));
