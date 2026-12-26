import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const logDir = path.join(evidenceDir, 'logs');
const contractPath = path.join(evidenceDir, 'contract.json');
fs.mkdirSync(logDir, { recursive: true });

const runnerModules = (rel) => import(pathToFileURL(path.join(runnerRoot, rel)).href);
const {
  buildIsolatedEnv, findFreePort, runCommand, runNpmScript, runNodeTool,
} = await runnerModules('tools/lib/validation-runner.mjs');
const { planL2Structure } = await runnerModules('tools/lib/validation-plan.mjs');

const port = await findFreePort();
const isolatedEnv = buildIsolatedEnv(runnerRoot, evidenceDir, { port });
const toolchain = path.join(sourceRoot, 'tmp/step22-astra');
const buildEnv = {
  ...isolatedEnv,
  PATH: [
    path.join(toolchain, 'bin'),
    path.join(toolchain, 'lib/rustlib/x86_64-pc-windows-gnu/bin/self-contained'),
    process.env.PATH ?? '',
  ].join(';'),
  CARGO_HOME: path.join(toolchain, 'cache'),
  CARGO_TARGET_DIR: path.join(runnerRoot, 'tmp/step23-group-target'),
  CC: path.join(toolchain, 'zigcc.cmd'),
  AR: path.join(toolchain, 'zigar.cmd'),
  CARGO_ENCODED_RUSTFLAGS: `-Cdlltool=${path.join(toolchain, 'llvm-dlltool.cmd').replace(/\\/g, '/')}`,
  CARGO_BUILD_JOBS: '1',
  CARGO_PROFILE_RELEASE_LTO: 'off',
  CARGO_PROFILE_RELEASE_OPT_LEVEL: '1',
  CFLAGS: '-O1',
};

const results = [];
const run = async (record) => {
  results.push(record);
  console.log(`${record.exitCode === 0 ? 'PASS' : 'FAIL'} ${record.id} (${record.durationMs} ms)`);
  return record;
};

for (const check of [
  { id: 'git-diff-check', args: ['diff', '--check'] },
  { id: 'git-diff-cached-check', args: ['diff', '--cached', '--check'] },
]) {
  const result = await runCommand({
    id: check.id,
    command: 'git',
    args: check.args,
    cwd: sourceRoot,
    env: {},
    logDir,
  });
  await run({
    id: result.id,
    command: result.command,
    args: result.args,
    cwd: result.cwd,
    exitCode: result.status,
    signal: result.signal,
    durationMs: result.durationMs,
    log: result.log,
  });
}

for (const check of planL2Structure(['B02', 'B04', 'B07'])) {
  let result;
  if (check.kind === 'node') {
    result = await runNodeTool(runnerRoot, check.args[0], check.args.slice(1), isolatedEnv, logDir, check.id);
  } else if (check.kind === 'npm') {
    result = await runNpmScript(runnerRoot, check.args[1], isolatedEnv, logDir, check.id);
  } else if (check.kind === 'python') {
    result = await runCommand({
      id: check.id,
      command: 'python',
      args: check.args,
      cwd: runnerRoot,
      env: isolatedEnv,
      logDir,
    });
  } else {
    throw new Error(`unsupported check kind: ${check.kind}`);
  }
  const tail = `${result.stdout}\n${result.stderr}`.trim().split(/\r?\n/).filter(Boolean).slice(-8);
  await run({
    id: result.id,
    command: result.command,
    args: result.args,
    cwd: result.cwd,
    exitCode: result.status,
    signal: result.signal,
    durationMs: result.durationMs,
    log: result.log,
    tail,
  });
}

const sizeScript = [
  "import { scanCodeSizes } from './tools/lib/validation-runner.mjs';",
  "const s = scanCodeSizes(process.cwd());",
  "console.log(JSON.stringify({checked:s.checked.length,limit:s.limit,violations:s.violations}));",
  'process.exitCode = s.violations.length ? 1 : 0;',
].join(' ');
const sizeResult = await runCommand({
  id: 'code-size',
  command: process.execPath,
  args: ['--input-type=module', '-e', sizeScript],
  cwd: runnerRoot,
  env: isolatedEnv,
  logDir,
});
const sizeSummary = JSON.parse(sizeResult.stdout.trim().split(/\r?\n/).at(-1));
await run({
  id: sizeResult.id,
  command: sizeResult.command,
  args: sizeResult.args,
  cwd: sizeResult.cwd,
  exitCode: sizeResult.status,
  signal: sizeResult.signal,
  durationMs: sizeResult.durationMs,
  log: sizeResult.log,
  summary: sizeSummary,
});

const contractResult = await runNodeTool(
  runnerRoot,
  'tools/export-contract.mjs',
  ['--out', contractPath],
  isolatedEnv,
  logDir,
  'export-contract',
);
await run({
  id: contractResult.id,
  command: contractResult.command,
  args: contractResult.args,
  cwd: contractResult.cwd,
  exitCode: contractResult.status,
  signal: contractResult.signal,
  durationMs: contractResult.durationMs,
  log: contractResult.log,
  tail: `${contractResult.stdout}\n${contractResult.stderr}`.trim().split(/\r?\n/).filter(Boolean).slice(-8),
});

const buildResult = await runNpmScript(runnerRoot, 'build', buildEnv, logDir, 'build');
await run({
  id: buildResult.id,
  command: buildResult.command,
  args: buildResult.args,
  cwd: buildResult.cwd,
  exitCode: buildResult.status,
  signal: buildResult.signal,
  durationMs: buildResult.durationMs,
  log: buildResult.log,
  tail: `${buildResult.stdout}\n${buildResult.stderr}`.trim().split(/\r?\n/).filter(Boolean).slice(-12),
});

const exits = results.map((item) => `${item.id}\t${item.exitCode}`).join('\n');
fs.writeFileSync(path.join(evidenceDir, 'structure-exits.tsv'), `${exits}\n`, 'utf8');
fs.writeFileSync(path.join(evidenceDir, 'structure-results.json'), `${JSON.stringify({ results }, null, 2)}\n`, 'utf8');
fs.writeFileSync(path.join(evidenceDir, 'isolation.json'), `${JSON.stringify({
  workdir: runnerRoot,
  port,
  dataDir: isolatedEnv.R275_DATA_DIR,
  libraryRoot: isolatedEnv.R275_LIBRARY_ROOT,
  buildOutput: path.join(runnerRoot, 'dist/backend/r275_backend.node'),
  targetDir: buildEnv.CARGO_TARGET_DIR,
  toolchain,
  node: process.version,
  availableParallelism: (await import('node:os')).availableParallelism(),
}, null, 2)}\n`, 'utf8');

const failed = results.filter((item) => item.exitCode !== 0);
console.log(`STRUCTURE ${results.length - failed.length}/${results.length} exit 0`);
if (failed.length) process.exitCode = 1;
