#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  L0_BUDGET_MS, L1_BUDGET_MS,
} from './lib/validation-plan.mjs';
import {
  ROOT, buildIsolatedEnv, cleanupIsolatedWorkspace, copyIsolatedRepo, findFreePort,
  fileRecord, makeRunDir, manualChecks, nodeSummary,
  rewriteE2EPort, runCommand, runNpmScript, runNodeTool, runPlaywright,
  scanCodeSizes, verifyOriginalRecord, writeEvidence,
} from './lib/validation-runner.mjs';
import {
  NODE_TEST_GLOBS, discoverE2ESpecFiles, discoverNodeTestFiles, mapL1Tests, normalizePaths,
  parseCli, planL0, planL2Structure, scopeSummary, testsRequireBuild, usage,
} from './lib/validation-plan.mjs';

const now = () => new Date().toISOString();
const ms = (value) => `${value} ms`;
const statusOk = (result) => result.status === 0;

function commandForCheck(check, cwd, env, logDir) {
  if (check.kind === 'git') {
    return runCommand({ id: check.id, command: 'git', args: check.args, cwd: ROOT, env, logDir });
  }
  if (check.kind === 'node') {
    return runNodeTool(cwd, check.args[0], check.args.slice(1), env, logDir, check.id);
  }
  if (check.kind === 'npm') {
    return runNpmScript(cwd, check.args[1], env, logDir, check.id);
  }
  if (check.kind === 'python') {
    return runCommand({ id: check.id, command: 'python', args: check.args, cwd, env, logDir });
  }
  throw new Error(`未知检查类型：${check.kind}`);
}

function commandSummary(result) {
  const summary = [];
  if (result.parsed) {
    const p = result.parsed;
    if (p.tests !== null) summary.push(`tests=${p.tests} pass=${p.pass ?? '?'} fail=${p.fail ?? '?'} skipped=${p.skipped ?? '?'}`);
  }
  if (result.stats) {
    summary.push(`expected=${result.stats.expected} unexpected=${result.stats.unexpected} skipped=${result.stats.skipped}`);
  }
  return summary.join('; ');
}

async function runL0(options, evidence) {
  const input = normalizePaths(options.paths);
  if (input.problems.length) throw new Error(input.problems.join('; '));
  const paths = input.paths;
  const commands = [];
  const checks = [];
  const logDir = path.join(evidence, 'logs');
  for (const check of planL0(paths)) {
    if (check.kind === 'size') {
      const size = scanCodeSizes(ROOT, paths);
      const ok = size.violations.length === 0;
      checks.push({ id: check.id, status: ok ? 0 : 1, checked: size.checked.length, violations: size.violations });
      console.log(`${ok ? 'PASS' : 'FAIL'} ${check.id} — checked=${size.checked.length} limit=${size.limit}`);
      if (!ok) {
        for (const v of size.violations) console.log(`  - ${v.path} ${v.bytes} B > ${v.limit} B`);
        return { status: 'fail', checks, commands };
      }
      continue;
    }
    const result = await commandForCheck(check, ROOT, {}, logDir);
    result.parsed = check.kind === 'node' ? nodeSummary(result.stdout) : null;
    result.summary = commandSummary(result);
    commands.push(result);
    console.log(`${statusOk(result) ? 'PASS' : 'FAIL'} ${check.id} (${ms(result.durationMs)})`);
    if (!statusOk(result)) return { status: 'fail', checks, commands };
  }
  const duration = commands.reduce((sum, x) => sum + x.durationMs, 0);
  if (duration > L0_BUDGET_MS) {
    console.log(`WARN L0 已选检查累计 ${ms(duration)} > ${ms(L0_BUDGET_MS)}；未自动删减，请缩小本轮 --path 范围。`);
  }
  return { status: 'pass', checks, commands };
}

async function runL1(options, evidence) {
  const changed = normalizePaths(options.paths);
  if (changed.problems.length) throw new Error(changed.problems.join('; '));
  const mapped = mapL1Tests(ROOT, changed.paths, options.tests, options.negatives);
  if (mapped.problems.length) throw new Error(mapped.problems.join('; '));
  if (mapped.tests.length === 0) throw new Error('L1 没有选中任何测试文件');
  const commands = [];
  const checks = [];
  const logDir = path.join(evidence, 'logs');
  const diffChecks = planL0([]).filter((x) => x.kind === 'git');
  for (const check of diffChecks) {
    const result = await commandForCheck(check, ROOT, {}, logDir);
    commands.push(result);
    if (!statusOk(result)) return { status: 'fail', checks, commands, mapped };
  }
  const size = scanCodeSizes(ROOT, changed.paths);
  checks.push({ id: 'code-size', status: size.violations.length ? 1 : 0, checked: size.checked.length, violations: size.violations });
  if (size.violations.length) return { status: 'fail', checks, commands, mapped };
  const workdir = options.workdir
    ? path.resolve(ROOT, options.workdir)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'r275-l1-'));
  const isolated = copyIsolatedRepo(ROOT, workdir);
  const env = buildIsolatedEnv(workdir, evidence, { port: await findFreePort() });
  checks.push({
    id: 'l1-isolation',
    status: 0,
    detail: `隔离副本 ${workdir}；data=${env.R275_DATA_DIR}；port=${env.R275_PORT}；根 config.json 未复制`,
    nodeModules: isolated.nodeModules,
  });
  const buildNeed = testsRequireBuild(workdir, mapped.tests);
  checks.push({
    id: 'l1-build-scope',
    status: 0,
    detail: buildNeed.required ? `需要构建物：${buildNeed.hits.join(', ')}` : '所选测试不依赖 dist/web，不构建',
    files: buildNeed.hits,
  });
  if (buildNeed.required) {
    const build = await runNpmScript(workdir, 'build', env, logDir, 'build');
    commands.push(build);
    if (!statusOk(build)) return { status: 'fail', checks, commands, mapped, workdir, isolated };
  }
  const result = await runCommand({
    id: 'node-test-l1',
    command: process.execPath,
    args: ['--test', '--test-concurrency=1', ...mapped.tests],
    cwd: workdir,
    env,
    logDir,
  });
  result.parsed = nodeSummary(result.stdout);
  result.summary = commandSummary(result);
  commands.push(result);
  if (!statusOk(result) || result.parsed.fail !== 0 || result.parsed.tests === 0) {
    return { status: 'fail', checks, commands, mapped, workdir, isolated };
  }
  if (result.durationMs > L1_BUDGET_MS) {
    console.log(`WARN L1 实测 ${ms(result.durationMs)} > 目标 ${ms(L1_BUDGET_MS)}；长必要项已保留并记录，未以超时当通过。`);
  }
  return { status: 'pass', checks, commands, mapped, workdir, isolated };
}

async function rootMechanicalChecks(logDir) {
  const commands = [];
  const checks = [];
  for (const check of planL0([]).filter((x) => x.kind === 'git')) {
    const result = await commandForCheck(check, ROOT, {}, logDir);
    commands.push(result);
    if (!statusOk(result)) return { status: 'fail', commands, checks };
  }
  const size = scanCodeSizes(ROOT);
  const sizeOk = size.violations.length === 0;
  checks.push({ id: 'code-size', status: sizeOk ? 0 : 1, checked: size.checked.length, violations: size.violations });
  console.log(`${sizeOk ? 'PASS' : 'FAIL'} code-size — checked=${size.checked.length} limit=${size.limit}`);
  if (!sizeOk) return { status: 'fail', commands, checks };
  const original = verifyOriginalRecord(ROOT);
  checks.push(...original.checks);
  for (const check of original.checks) console.log(`${check.status === 0 ? 'PASS' : 'FAIL'} ${check.id}${check.rel ? ` — ${check.rel}` : ''}`);
  if (!original.ok) return { status: 'fail', commands, checks };
  return { status: 'pass', commands, checks };
}

function resolveSpecs(root, requested) {
  const all = discoverE2ESpecFiles(root);
  const specs = requested.length ? requested.map((x) => x.replace(/\\/g, '/')) : all;
  const missing = specs.filter((x) => !all.includes(x));
  return { specs, missing };
}

async function runIsolated(options, layer, evidence) {
  const logDir = path.join(evidence, 'logs');
  let manualEvidence = null;
  if (options.manualEvidence) {
    manualEvidence = fileRecord(path.resolve(ROOT, options.manualEvidence));
    if (!manualEvidence.exists || !manualEvidence.isFile || !manualEvidence.bytes) {
      return {
        status: 'fail',
        commands: [],
        checks: [{ id: 'manual-evidence', status: 1, detail: '文件不存在、不是普通文件或为空' }],
        workdir: null,
        manualEvidence,
      };
    }
  }
  const rootChecks = await rootMechanicalChecks(logDir);
  if (rootChecks.status !== 'pass') return { ...rootChecks, workdir: null };
  const workdir = options.workdir
    ? path.resolve(ROOT, options.workdir)
    : fs.mkdtempSync(path.join(os.tmpdir(), `r275-${layer}-`));
  const isolated = copyIsolatedRepo(ROOT, workdir);
  const env = buildIsolatedEnv(workdir, evidence, { port: await findFreePort() });
  const commands = [...rootChecks.commands];
  const checks = [...rootChecks.checks];
  if (manualEvidence) {
    checks.push({
      id: 'manual-evidence-record',
      status: 0,
      detail: '仅登记人工提交文件的路径、大小与 SHA-256；不判断内容，不替代真实桌面实机或四项人工审查',
    });
  }
  let selectedSpecs = null;
  if (layer === 'l3' || options.e2e.length > 0) {
    selectedSpecs = resolveSpecs(workdir, options.e2e);
    if (selectedSpecs.missing.length || selectedSpecs.specs.length === 0) {
      const detail = selectedSpecs.missing.length
        ? `缺 spec：${selectedSpecs.missing.join(', ')}`
        : '未发现任何 E2E spec';
      checks.push({ id: 'e2e-scope', status: 1, detail });
      return { status: 'fail', commands, checks, workdir, isolated };
    }
    checks.push({ id: 'e2e-scope', status: 0, detail: `selected ${selectedSpecs.specs.length} specs`, files: selectedSpecs.specs });
  }
  const push = (result, { parsed = null, stats = null, summary = '' } = {}) => {
    result.parsed = parsed;
    result.stats = stats;
    result.summary = summary;
    commands.push(result);
    return statusOk(result);
  };
  for (const check of planL2Structure(options.batches)) {
    const result = await commandForCheck(check, workdir, env, logDir);
    const parsed = check.kind === 'node' ? nodeSummary(result.stdout) : null;
    if (!push(result, { parsed, summary: commandSummary(result) })) {
      return { status: 'fail', commands, checks, workdir, isolated };
    }
  }
  const snapshot = path.resolve(ROOT, options.snapshot);
  const contract = await runNodeTool(workdir, 'tools/export-contract.mjs', ['--out', snapshot], env, logDir, 'export-contract');
  if (!push(contract, { summary: contract.stdout.trim().split(/\r?\n/).pop() ?? '' })) {
    return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(workdir, 'package.json'), 'utf8'));
  const testScript = String(pkg.scripts?.test ?? '');
  const commandOk = NODE_TEST_GLOBS.every((glob) => testScript.includes(glob));
  checks.push({ id: 'node-test-command', status: commandOk ? 0 : 1, detail: testScript });
  if (!commandOk) return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  const nodeScope = discoverNodeTestFiles(workdir);
  checks.push({ id: 'node-test-scope', status: nodeScope.length ? 0 : 1, detail: `discovered ${nodeScope.length} files`, files: nodeScope });
  if (nodeScope.length === 0) return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  const build = await runNpmScript(workdir, 'build', env, logDir, 'build');
  if (!push(build, { summary: build.stdout.trim().split(/\r?\n/).pop() ?? '' })) {
    return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  }
  const full = await runNpmScript(workdir, 'test', env, logDir, 'node-test-full');
  const fullParsed = nodeSummary(full.stdout);
  if (!push(full, { parsed: fullParsed, summary: commandSummary({ ...full, parsed: fullParsed }) })) {
    return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  }
  if (fullParsed.tests === null || fullParsed.tests === 0 || fullParsed.fail !== 0) {
    checks.push({ id: 'node-full-summary', status: 1, detail: JSON.stringify(fullParsed) });
    return { status: 'fail', commands, checks, workdir, isolated, snapshot };
  }
  checks.push({ id: 'node-full-summary', status: 0, detail: `tests=${fullParsed.tests} pass=${fullParsed.pass} fail=${fullParsed.fail} skipped=${fullParsed.skipped}` });
  let e2eResult = null;
  if (options.e2eNone && layer === 'l2') {
    checks.push({ id: 'e2e-none', status: 0, detail: '显式 none；本轮无受影响浏览器规格' });
  } else {
    const port = await findFreePort();
    const rewritten = rewriteE2EPort(workdir, port);
    checks.push({ id: 'e2e-port', status: 0, detail: `空闲端口 ${port}；改写 ${rewritten.length} 个隔离副本文件`, files: rewritten });
    const e2eEnv = buildIsolatedEnv(workdir, evidence, { e2e: true, port });
    e2eResult = await runPlaywright(workdir, selectedSpecs.specs, e2eEnv, logDir, { id: 'playwright' });
    push(e2eResult, { stats: e2eResult.stats, summary: commandSummary(e2eResult) });
    if (!e2eResult.ok) return { status: 'fail', commands, checks, workdir, isolated, snapshot, e2eResult };
  }
  const manual = manualChecks(layer);
  const status = layer === 'l3' ? 'manual-required' : 'pass';
  return { status, commands, checks, workdir, isolated, snapshot, e2eResult, manual, manualEvidence };
}

async function runStandaloneE2E(options, evidence) {
  const logDir = path.join(evidence, 'logs');
  const workdir = options.workdir
    ? path.resolve(ROOT, options.workdir)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'r275-e2e-'));
  const isolated = copyIsolatedRepo(ROOT, workdir);
  const port = await findFreePort();
  const rewritten = rewriteE2EPort(workdir, port);
  const env = buildIsolatedEnv(workdir, evidence, { e2e: true, port });
  const commands = [];
  const checks = [{ id: 'e2e-port', status: 0, detail: `空闲端口 ${port}；改写 ${rewritten.length} 个隔离副本文件`, files: rewritten }];
  const selected = resolveSpecs(workdir, options.e2e);
  if (selected.missing.length || selected.specs.length === 0) {
    const detail = selected.missing.length ? `缺 spec：${selected.missing.join(', ')}` : '未发现任何 E2E spec';
    checks.push({ id: 'e2e-scope', status: 1, detail });
    return { status: 'fail', commands, checks, workdir, isolated };
  }
  checks.push({ id: 'e2e-scope', status: 0, detail: `selected ${selected.specs.length} specs`, files: selected.specs });
  const build = await runNpmScript(workdir, 'build', env, logDir, 'build');
  commands.push(build);
  if (!statusOk(build)) return { status: 'fail', commands, checks, workdir, isolated };
  const result = await runPlaywright(workdir, selected.specs, env, logDir, { id: 'playwright', extraArgs: options.passthrough });
  commands.push(result);
  if (!result.ok) return { status: 'fail', commands, checks, workdir, isolated, e2eResult: result };
  return { status: 'pass', commands, checks, workdir, isolated, e2eResult: result };
}

function failureMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

async function main() {
  const options = parseCli();
  if (options.help) {
    console.log(usage());
    return 0;
  }
  if (options.error) {
    console.error(`FAIL ${options.error}\n\n${usage()}`);
    return 2;
  }
  const evidence = makeRunDir(options.layer, options.evidence);
  const startedAt = now();
  const started = Date.now();
  const result = {
    layer: options.layer,
    startedAt,
    endedAt: null,
    durationMs: null,
    status: 'pass',
    scope: scopeSummary(options),
    commands: [],
    checks: [],
    manual: [],
    manualEvidence: null,
    workdir: null,
    error: null,
  };
  try {
    let run;
    if (options.layer === 'l0') run = await runL0(options, evidence);
    else if (options.layer === 'l1') run = await runL1(options, evidence);
    else if (options.layer === 'l2' || options.layer === 'l3') run = await runIsolated(options, options.layer, evidence);
    else run = await runStandaloneE2E(options, evidence);
    Object.assign(result, run);
    result.status = run.status;
    result.workdir = run.workdir ?? null;
    if (run.mapped) result.scope = { ...result.scope, tests: run.mapped.tests, negatives: run.mapped.negatives, notes: run.mapped.notes };
  } catch (error) {
    result.status = 'fail';
    result.error = failureMessage(error);
    console.error(`FAIL ${options.layer.toUpperCase()} — ${result.error}`);
  } finally {
    result.endedAt = now();
    result.durationMs = Date.now() - started;
    result.manual = result.manual?.length ? result.manual : manualChecks(options.layer);
    const files = writeEvidence(evidence, result);
    if (result.workdir) cleanupIsolatedWorkspace(result.workdir, options.keep);
    console.log(`EVIDENCE ${path.relative(ROOT, files.json).split(path.sep).join('/')}`);
  }
  if (result.status === 'manual-required') {
    console.log('INCOMPLETE L3 — 自动检查已完成；--manual-evidence 只登记文件，真实桌面、四轮实机和五项人工证据未由本脚本冒充。');
    return 3;
  }
  if (result.status !== 'pass') {
    console.log(`FAIL ${options.layer.toUpperCase()}`);
    return 1;
  }
  const qualifier = options.layer === 'l2' ? '（机械门；五项人工审查仍需席位执行）' : '';
  console.log(`PASS ${options.layer.toUpperCase()}${qualifier}`);
  return 0;
}

main().then((code) => {
  process.exitCode = code;
});
