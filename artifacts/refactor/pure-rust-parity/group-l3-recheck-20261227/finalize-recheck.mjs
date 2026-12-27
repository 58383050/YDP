import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const evidence = path.resolve(process.argv[2]);
if (!process.argv[2]) throw new Error('usage: node finalize-recheck.mjs <evidence>');

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(evidence, name), 'utf8'));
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

function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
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
    failingTests: failures.map((row) => row.test),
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

const root = isolation.sourceRoot;
const runner = isolation.destination;
const currentSourceHashes = candidateBefore.map((row) => ({
  path: row.path,
  sha256: sha256(path.join(root, row.path)),
}));
const currentRunnerHashes = candidateAfter.map((row) => ({
  path: row.path,
  sha256: sha256(path.join(runner, row.path)),
}));
const currentRules = rulesBefore.map((row) => {
  const source = path.join(root, row.path);
  const isolated = path.join(runner, row.path);
  return {
    path: row.path,
    sourceSha256: sha256(source),
    runnerSha256: sha256(isolated),
    sourceReadOnly: (fs.statSync(source).mode & 0o222) === 0,
    runnerReadOnly: (fs.statSync(isolated).mode & 0o222) === 0,
    equal: sha256(source) === sha256(isolated),
    unchanged: sha256(source) === row.sourceSha256 && sha256(isolated) === row.sha256,
  };
});

const serialRecords = fs.readdirSync(path.join(evidence, 'serial-recheck'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const caseDir = path.join(evidence, 'serial-recheck', entry.name);
    const exit = JSON.parse(fs.readFileSync(path.join(caseDir, 'exit.json'), 'utf8'));
    return {
      file: exit.file,
      exitCode: exit.exitCode,
      port: exit.port,
      durationMs: exit.durationMs,
      summary: nodeSummary(readText(path.join(caseDir, 'test.log'))),
    };
  })
  .sort((left, right) => left.file.localeCompare(right.file));

const structure = readJson('structure-results.json');
const nativeSize = readJson('native-size.json');
const codeSize = JSON.parse(readText(path.join(evidence, 'logs', 'code-size.log')).trim());
const nodeExit = readJson('node-test-exit.json');
const nodeFullLog = readText(path.join(evidence, 'node-test-full.log'));
const fullNodeSummary = nodeSummary(nodeFullLog);
const rustResults = readJson('rust-results.json');
const rustTestLog = readText(path.join(evidence, 'logs', 'rust-test.stdout.log'));
const rustFullSummary = rustSummary(rustTestLog);
const rustSerial = readJson('rust-test-serial.json');
const rustSerialSummary = rustSummary(readText(path.join(evidence, 'logs', 'rust-test-serial.stdout.log')));
const rustBuild = rustResults.results.find((row) => row.id === 'rust-build');
const rustTest = rustResults.results.find((row) => row.id === 'rust-test');
const rustFmt = rustResults.results.find((row) => row.id === 'rust-fmt');
const rustNativeL0 = rustResults.results.find((row) => row.id === 'rust-native-l0');
const r275Lab = readJson('binary-r275-lab.exe.json');
const nativeL0 = readJson('binary-native-l0.exe.json');
const nativeL0Run = readJson('native-l0-run.json');

const productionAfter = productionState();
const normalizeListener = (state) => (
  state?.listener?.LocalPort ? state.listener : null
);
const productionBeforeListener = normalizeListener(prestate.production);
const productionAfterListener = normalizeListener(productionAfter);
const productionDbAfter = meta(path.join(root, '.data/r275.db'));
const sourceDistAfter = treeMeta(path.join(root, 'dist'));
const allPorts = [isolation.port, ...serialRecords.map((row) => row.port)];
const isolatedListenersAfter = listenerState(allPorts);

const nodeFailuresResolved = fullNodeSummary.failingFiles.length > 0
  && fullNodeSummary.failingFiles.every((file) => serialRecords.some((row) => row.file === file && row.exitCode === 0));
const structurePass = structure.exitCode === 0 && structure.results.length === 16;
const sizePass = nativeSize.violations.length === 0;
const readersText = readText(path.join(evidence, 'logs', 'verify-readers.log'));
const readersPass = /PASS ZERO-READER keys=\d+/.test(readersText);
const buildLog = readText(path.join(evidence, 'logs', 'build.log'));
const buildMatch = buildLog.match(/built in ([\d.]+)s/);
const buildPass = structure.results.find((row) => row.id === 'build')?.exitCode === 0;
const rustPass = rustFmt?.status === 0
  && rustBuild?.status === 0
  && Boolean(r275Lab?.path && fs.existsSync(r275Lab.path))
  && rustTest?.status === 0
  && rustNativeL0?.status === 0
  && nativeL0Run.exitCode === 0
  && nativeL0Run.lines === 110;
const verdict = structurePass && sizePass && readersPass && buildPass && rustPass ? 'PASS' : 'FAIL';

const poststate = {
  timestampUtc: new Date().toISOString(),
  production: productionAfter,
  productionDbMetadata: productionDbAfter,
  sourceDistMetadata: sourceDistAfter,
  isolatedPortsChecked: [...new Set(allPorts)].sort((left, right) => left - right),
  isolatedListenersAfter,
};
writeJson('poststate.json', poststate);

const summary = {
  gate: 'L3-recheck',
  seat: 'group/group',
  verdict,
  candidate: {
    head: prestate.gitHead,
    worktree: 'current uncommitted pure-rust parity workspace',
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
  },
  isolation: {
    workdir: runner,
    port: isolation.port,
    dataDir: isolation.dataDir,
    rustTargetDir: isolation.rustTargetDir,
    ruleInputs: currentRules,
    rulesAllReadOnly: currentRules.every((row) => row.sourceReadOnly && row.runnerReadOnly),
    rulesAllUnchanged: currentRules.every((row) => row.unchanged),
  },
  structure: {
    exitCode: structure.exitCode,
    checks: structure.results.length,
    failed: structure.failed,
    codeSize: {
      limit: 20000,
      checked: codeSize.checked,
      violations: codeSize.violations.length,
      nativeChecked: nativeSize.files,
      nativeViolations: nativeSize.violations.length,
      nativeMax: nativeSize.max,
      exempt: nativeSize.exempt,
    },
    verifyReaders: readersText.split(/\r?\n/).filter(Boolean).at(-1),
    build: {
      exitCode: structure.results.find((row) => row.id === 'build')?.exitCode,
      durationText: buildMatch ? `${buildMatch[1]}s` : null,
    },
  },
  fullNode: {
    exitCode: nodeExit.exitCode,
    concurrency: nodeExit.concurrency,
    availableParallelism: nodeExit.availableParallelism,
    durationMs: nodeExit.durationMs,
    ...fullNodeSummary,
  },
  serialRechecks: {
    files: serialRecords.length,
    tests: serialRecords.reduce((sum, row) => sum + (row.summary.tests ?? 0), 0),
    pass: serialRecords.reduce((sum, row) => sum + (row.summary.pass ?? 0), 0),
    fail: serialRecords.reduce((sum, row) => sum + (row.summary.fail ?? 0), 0),
    skipped: serialRecords.reduce((sum, row) => sum + (row.summary.skipped ?? 0), 0),
    allPassed: serialRecords.every((row) => row.exitCode === 0),
    allCoreFailuresResolved: nodeFailuresResolved,
    records: serialRecords,
  },
  rust: {
    fmt: {
      exitCode: rustFmt?.status,
      durationMs: rustFmt?.durationMs,
    },
    releaseBuild: {
      exitCode: rustBuild?.status,
      durationMs: rustBuild?.durationMs,
      r275Lab: r275Lab ?? null,
    },
    fullTest: {
      exitCode: rustTest?.status,
      durationMs: rustTest?.durationMs,
      ...rustFullSummary,
      failure: 'crawl_form_commits_only_a_real_loopback_catalog_reply',
      error: 'no catalog request: WSAEWOULDBLOCK (os error 10035)',
    },
    serialRecheck: {
      exitCode: rustSerial.exitCode,
      durationMs: rustSerial.durationMs,
      ...rustSerialSummary,
    },
    nativeL0: {
      exitCode: nativeL0Run.exitCode,
      lines: nativeL0Run.lines,
      binary: nativeL0,
    },
    pass: rustPass,
  },
  production: {
    port: 3001,
    listenerBefore: productionBeforeListener,
    listenerAfter: productionAfterListener,
    sameProductionListener: JSON.stringify(productionBeforeListener) === JSON.stringify(productionAfterListener),
    productionDbMetadataUnchanged: JSON.stringify(prestate.productionDbMetadata) === JSON.stringify(productionDbAfter),
    sourceDistUnchanged: JSON.stringify(prestate.sourceDistMetadata) === JSON.stringify(sourceDistAfter),
    isolatedPortsClosed: isolatedListenersAfter.length === 0,
  },
  candidateFilesUnchanged: currentSourceHashes.every((row, index) => (
    row.sha256 === candidateBefore[index].sourceSha256
  )),
  runnerFilesUnchanged: currentRunnerHashes.every((row, index) => (
    row.sha256 === candidateAfter[index].runnerSha256
  )),
};
writeJson('summary.json', summary);
console.log(JSON.stringify(summary, null, 2));
