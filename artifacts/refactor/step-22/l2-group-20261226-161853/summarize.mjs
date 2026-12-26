import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8').replace(/^\uFEFF/, ''));
const readText = (name) => fs.readFileSync(path.join(dir, name), 'utf8');

const sync = readJson('sync.json');
const isolation = readJson('isolation.json');
const rules = readJson('preloaded-rules.json');
const structure = readJson('structure-results.json');
const full = readJson('node-test-exit-r3.json');
const serial = readJson('serial-recheck/summary.json');
const serial689 = readJson('serial-recheck-689-r2/summary.json');
const state = readJson('state-comparison.json');
const readersLog = readText('logs/verify-readers.log');
const sizeLog = readText('logs/code-size.log');
const readersMatch = /PASS ZERO-READER keys=(\d+)/.exec(readersLog);
const sizeMatch = /"checked":(\d+),"limit":(\d+),"violations":\[(.*?)\]/s.exec(sizeLog);
const buildRecord = structure.results.find((item) => item.id === 'build');

const uniqueFailures = [...new Set(full.failures.tests)];
const summary = {
  gate: 'L2',
  scope: 'Step 22',
  seat: 'group/group',
  verdict: 'FAIL',
  verdictBasis: 'All mechanical gates and isolated build pass; one stable serial failure remains in 689-local-cluster.',
  candidate: {
    head: state.head,
    worktree: 'current uncommitted Step 22 workspace',
  },
  fixedRunner: {
    workdir: sync.fixedWorkdir,
    initializedThisRun: sync.initializedThisRun,
    reusedExistingDirectory: sync.reusedExistingDirectory,
    checkedFiles: sync.incremental.checked,
    copiedFiles: sync.incremental.copiedCount,
    fullCopyPerformedThisRun: sync.incremental.fullCopyPerformedThisRun,
  },
  isolation: {
    port: isolation.port,
    dataDir: full.dataDir,
    buildOutput: isolation.buildOutput,
    rulesReadOnly: rules.every((item) => item.readOnly),
    rulesUnchanged: state.rulesUnchanged,
  },
  structure: {
    checks: structure.results.length,
    failed: structure.results.filter((item) => item.exitCode !== 0).map((item) => item.id),
    verifyReaders: readersMatch ? `PASS ZERO-READER keys=${readersMatch[1]}` : null,
    codeSize: sizeMatch ? {
      checked: Number(sizeMatch[1]),
      limit: Number(sizeMatch[2]),
      violations: Number(sizeMatch[3].trim() ? 1 : 0),
    } : null,
    build: buildRecord ? {
      exitCode: buildRecord.exitCode,
      durationMs: buildRecord.durationMs,
    } : null,
  },
  fullNode: {
    exitCode: full.exitCode,
    concurrency: full.concurrency,
    availableParallelism: full.availableParallelism,
    tests: full.summary.tests,
    pass: full.summary.pass,
    fail: full.summary.fail,
    skipped: full.summary.skipped,
    cancelled: full.summary.cancelled,
    durationMs: full.durationMs,
    failureFiles: full.failures.files,
    failureTests: uniqueFailures,
  },
  serialRechecks: {
    files: serial.files,
    totals: serial.totals,
    passedFiles: serial.passedFiles,
    failedFiles: serial.failedFiles,
    stableFailure: serial689.failedFiles[0],
    stableFailureRecheck: serial689.totals,
  },
  boundaries: {
    databaseUnchanged: state.databaseUnchanged,
    sourceDistEqual: state.sourceDistEqual,
    productionPortUnchanged: state.productionPortUnchanged,
    isolatedPortAfter: state.isolatedPortAfter,
    runnerProcessesAfter: state.runnerProcessesAfter,
    backendModule: state.backendModule,
  },
};
fs.writeFileSync(path.join(dir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(summary, null, 2));
