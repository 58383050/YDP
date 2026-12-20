import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAX_CODE_BYTES, E2E_PORT, isCodePath, parseNodeSummary,
} from './validation-plan.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const posix = (value) => String(value).split(path.sep).join('/');
const abs = (root, value) => path.resolve(root, value);
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
// 本机动态源端口段实测 1024–15000（netsh int ipv4 show dynamicport tcp）。listen(0) 选到
// 该段内的端口，关闭后可能被出网连接当作临时源端口抢占；旧配置固定 15199 正是为绕开它。
// 这里同样只在动态段之上探测，随机起点用于降低多个验证进程同时启动时的抢口概率。
const E2E_PORT_MIN = E2E_PORT;
const E2E_PORT_SPAN = 300;

function evidenceRoot(layer, requested) {
  const target = requested ? path.resolve(ROOT, requested) : path.join(os.tmpdir(), `r275-validation-${layer}-${stamp()}`);
  fs.mkdirSync(target, { recursive: true });
  return target;
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export function fileRecord(file) {
  if (!fs.existsSync(file)) return { path: posix(file), exists: false };
  const st = fs.statSync(file);
  if (!st.isFile()) return { path: posix(file), exists: true, isFile: false };
  return {
    path: posix(file),
    exists: true,
    isFile: true,
    bytes: st.size,
    sha256: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  };
}

function shellFor(command) {
  return process.platform === 'win32' && /\.(?:cmd|bat)$/i.test(command);
}

export async function runCommand({ id, command, args = [], cwd = ROOT, env = {}, logDir }) {
  fs.mkdirSync(logDir, { recursive: true });
  const started = Date.now();
  const childEnv = { ...process.env };
  for (const [key, value] of Object.entries(env)) {
    if (value === null || value === undefined) delete childEnv[key];
    else childEnv[key] = String(value);
  }
  // 父进程若本身由 node --test 启动，会带 NODE_TEST_CONTEXT；子 node --test 会改走 IPC
  // 子模式而不在 stdout 输出汇总，导致真实结果不可读。验证命令必须按独立进程执行。
  delete childEnv.NODE_TEST_CONTEXT;
  const child = spawn(command, args, {
    cwd,
    windowsHide: true,
    shell: shellFor(command),
    env: childEnv,
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const [code, signal] = await new Promise((resolve) => {
    child.once('close', (exitCode, exitSignal) => resolve([exitCode, exitSignal]));
    child.once('error', (error) => {
      stderr += `\nspawn error: ${error.message}\n`;
      resolve([1, null]);
    });
  });
  const durationMs = Date.now() - started;
  const status = code ?? 1;
  const log = path.join(logDir, `${id}.log`);
  fs.writeFileSync(log, [
    `$ ${command} ${args.join(' ')}`,
    `cwd=${cwd}`,
    `exit=${status}${signal ? ` signal=${signal}` : ''}`,
    '',
    '--- stdout ---',
    stdout,
    '--- stderr ---',
    stderr,
  ].join('\n'), 'utf8');
  if (status !== 0) {
    const tail = (stdout + stderr).split(/\r?\n/).filter(Boolean).slice(-40).join('\n');
    if (tail) console.error(`${id} failed (exit ${status}); tail:\n${tail}`);
  }
  return { id, command, args, cwd, status, signal, durationMs, log, stdout, stderr };
}

function commandResult(result, extra = {}) {
  const { stdout, stderr, ...rest } = result;
  return { ...rest, ...extra, stdoutBytes: Buffer.byteLength(stdout), stderrBytes: Buffer.byteLength(stderr) };
}

function npmCommand() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

export async function runNpmScript(cwd, script, env, logDir, id = `npm-${script}`) {
  const args = script === 'test' ? ['test'] : ['run', script];
  const cli = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
  if (fs.existsSync(cli)) {
    return runCommand({ id, command: process.execPath, args: [cli, ...args], cwd, env, logDir });
  }
  return runCommand({ id, command: npmCommand(), args, cwd, env, logDir });
}

export async function runNodeTool(cwd, tool, args, env, logDir, id = path.basename(tool, '.mjs')) {
  return runCommand({ id, command: process.execPath, args: [tool, ...args], cwd, env, logDir });
}

export function scanCodeSizes(root, paths = []) {
  const starts = paths.length ? paths : ['src', 'tests', 'tools', 'playwright.config.js', 'vite.config.js'];
  const files = new Set();
  for (const start of starts) {
    const absolute = abs(root, start);
    const st = fs.existsSync(absolute) ? fs.statSync(absolute) : null;
    if (!st) continue;
    if (st.isDirectory()) {
      for (const rel of walkCodeFiles(root, start)) files.add(rel);
    } else if (st.isFile() && isCodePath(start)) {
      files.add(posix(path.relative(root, absolute)));
    }
  }
  const violations = [];
  const checked = [];
  for (const rel of [...files].sort()) {
    const file = path.join(root, rel);
    try {
      const size = fs.statSync(file).size;
      checked.push({ path: rel, bytes: size });
      if (size > MAX_CODE_BYTES) violations.push({ path: rel, bytes: size, limit: MAX_CODE_BYTES });
    } catch {
      // A changed path may be deleted while another seat is working; size is only defined for existing files.
    }
  }
  return { checked, violations, limit: MAX_CODE_BYTES };
}

function walkCodeFiles(root, start) {
  const out = [];
  const visit = (file) => {
    let st;
    try {
      st = fs.statSync(file);
    } catch {
      return;
    }
    if (st.isDirectory()) {
      for (const name of fs.readdirSync(file).sort()) {
        if (name === 'node_modules' || name === 'dist' || name === '.git' || name === '.data' || name === 'artifacts') continue;
        visit(path.join(file, name));
      }
    } else if (isCodePath(file)) {
      out.push(path.relative(root, file).split(path.sep).join('/'));
    }
  };
  visit(abs(root, start));
  return out;
}

export function verifyOriginalRecord(root) {
  const recordPath = path.join(root, 'sources/SOURCE_RECORD.json');
  const checks = [];
  let record;
  try {
    record = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  } catch (error) {
    return { checks: [{ id: 'source-record', status: 1, detail: error.message }], ok: false };
  }
  const add = (id, rel, expectedBytes, expectedSha) => {
    const file = abs(root, rel);
    if (!fs.existsSync(file)) {
      checks.push({ id, rel, status: 1, detail: 'missing' });
      return;
    }
    const actualBytes = fs.statSync(file).size;
    const actualSha = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const ok = actualBytes === expectedBytes && actualSha === expectedSha;
    checks.push({ id, rel, status: ok ? 0 : 1, bytes: actualBytes, sha256: actualSha, expectedBytes, expectedSha });
  };
  const archive = record?.requirement_authority?.archive;
  if (archive) add('requirement-archive', archive.stored_as, archive.bytes, archive.sha256);
  else checks.push({ id: 'requirement-archive', status: 1, detail: 'record missing archive' });
  const code = record?.code_authority;
  const frozen = code?.locations?.frozen_copy;
  if (frozen) add('frozen-code', frozen, code.bytes, code.sha256);
  else checks.push({ id: 'frozen-code', status: 1, detail: 'record missing frozen_copy' });
  const current = record?.current_ui_userscript;
  if (current) add('current-ui-userscript', current.path, current.bytes, current.sha256);
  else checks.push({ id: 'current-ui-userscript', status: 1, detail: 'record missing current_ui_userscript' });
  return { checks, ok: checks.every((x) => x.status === 0), record: recordPath };
}

const ARTIFACT_COPIES = [
  'artifacts/acceptance',
  'artifacts/B01',
  'artifacts/B02/refresh-account-uid',
  'artifacts/B03/rule-table.md',
  'artifacts/B03/fill.json',
  'artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md',
  'artifacts/B03/circle-y123-20261218/dispatch-group-full-grill-acceptance-rebuild.md',
  'artifacts/B03/circle-y123-20261218/AGENTS-history-before-cleanup-20261219.md',
  'artifacts/B05/rule-table.md',
  'artifacts/B05/fill.json',
  'artifacts/B05/m2-report.md',
  'artifacts/B05/m5',
  'artifacts/B06/rule-table.md',
  'artifacts/B06/fill.json',
  'artifacts/B10/fill.json',
  'artifacts/B10/m3',
];

// config.json 可含 credentialKey，.env* 可能含账号凭据；隔离副本只通过显式环境变量和
// 自己创建的夹具取得配置，禁止把生产凭据带进临时工作区。
const EXCLUDED_TOP = new Set([
  '.git', 'node_modules', 'dist', '.data', 'artifacts', 'config.json',
  'tmp', 'test-results', '.qoder', '1', 'NUL', 'advance.js', 'page-restore.js',
]);
const isExcludedTop = (entry) => EXCLUDED_TOP.has(entry)
  || /^\.env(?:\.|$)/.test(entry) || /^\.tmp-/.test(entry) || /\.log$/i.test(entry);

export function copyIsolatedRepo(root, destination) {
  const source = path.resolve(root);
  const dest = path.resolve(destination);
  if (dest === source) throw new Error('隔离副本不能等于源仓库');
  const relative = path.relative(source, dest);
  const nestedTop = relative && !relative.startsWith('..') && !path.isAbsolute(relative)
    ? relative.split(path.sep)[0]
    : null;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(root)) {
    if (isExcludedTop(entry)) continue;
    if (nestedTop && entry === nestedTop) continue;
    fs.cpSync(path.join(root, entry), path.join(dest, entry), { recursive: true, force: true });
  }
  for (const rel of ARTIFACT_COPIES) {
    const from = path.join(root, rel);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(dest, rel), { recursive: true, force: true });
  }
  for (const rel of ['dist', 'artifacts/B03/screenshots', 'artifacts/B10/m1', 'artifacts/B10/m2', 'artifacts/B10/m3', 'artifacts/closing-final/astra-1345-ui']) {
    fs.mkdirSync(path.join(dest, rel), { recursive: true });
  }
  const modules = path.join(root, 'node_modules');
  if (!fs.existsSync(modules)) throw new Error(`隔离副本缺 node_modules：${modules}`);
  const linked = path.join(dest, 'node_modules');
  if (!fs.existsSync(linked)) {
    fs.symlinkSync(modules, linked, process.platform === 'win32' ? 'junction' : 'dir');
  }
  return { destination: dest, nodeModules: linked };
}

const INHERITED_CONFIG = /^R275_/;
const ALLOWED_INHERITED = new Set(['R275_JXL_DECODER', 'R275_PYTHON', 'R275_MIHOMO_BINARY']);
const PROXY_KEYS = ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'NODE_USE_ENV_PROXY',
  'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy'];

export function buildIsolatedEnv(workdir, evidenceDir, { e2e = false, port = E2E_PORT } = {}) {
  const data = path.join(evidenceDir, e2e ? 'data' : 'node-data');
  const shots = path.join(evidenceDir, 'screenshots');
  fs.mkdirSync(data, { recursive: true });
  fs.mkdirSync(path.join(data, 'library'), { recursive: true });
  fs.mkdirSync(shots, { recursive: true });
  const env = {
    R275_VALIDATION_ROOT: workdir,
    R275_VALIDATION_EVIDENCE: evidenceDir,
    R275_DATA_DIR: data,
    R275_LIBRARY_ROOT: path.join(data, 'library'),
    R275_PORT: String(port),
    R275_E2E_WEB_ROOT: path.join(workdir, 'dist/web'),
    R275_E2E_RUN_ROOT: path.join(workdir, 'artifacts/e2e-run'),
    R275_E2E_SCREENSHOTS: shots,
    R275_CREDENTIAL_KEY: null,
    R275_GALLERY_CONFIG: null,
    R275_X_COOKIE_FILE: null,
    R275_CLASH_RUNTIME_FILE: null,
  };
  for (const key of Object.keys(process.env)) {
    if (INHERITED_CONFIG.test(key) && !ALLOWED_INHERITED.has(key) && !(key in env)) env[key] = null;
  }
  for (const key of PROXY_KEYS) env[key] = null;
  if (e2e) {
    env.R275_E2E_PORT = String(port);
  }
  return env;
}

export function ensurePortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (error) => resolve({ ok: false, detail: error.message }));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve({ ok: true, port })));
  });
}

export function findFreePort() {
  const start = Math.floor(Math.random() * E2E_PORT_SPAN);
  return (async () => {
    for (let offset = 0; offset < E2E_PORT_SPAN; offset += 1) {
      const port = E2E_PORT_MIN + ((start + offset) % E2E_PORT_SPAN);
      const probe = await ensurePortFree(port);
      if (probe.ok) return port;
    }
    throw new Error(`${E2E_PORT_MIN}–${E2E_PORT_MIN + E2E_PORT_SPAN - 1} 内无空闲端口`);
  })();
}

export function rewriteE2EPort(workdir, port) {
  if (port === E2E_PORT) return [];
  const changed = [];
  const oldUrl = new RegExp(`127\\.0\\.0\\.1:${E2E_PORT}`, 'g');
  const oldPort = new RegExp(`\\b${E2E_PORT}\\b`, 'g');
  const visit = (file) => {
    const st = fs.statSync(file);
    if (st.isDirectory()) {
      for (const name of fs.readdirSync(file).sort()) visit(path.join(file, name));
      return;
    }
    if (!/\.(?:js|mjs|json)$/.test(file)) return;
    const before = fs.readFileSync(file, 'utf8');
    const after = before
      .replace(oldUrl, `127.0.0.1:${port}`)
      .replace(oldPort, String(port));
    if (after === before) return;
    fs.writeFileSync(file, after, 'utf8');
    changed.push(posix(path.relative(workdir, file)));
  };
  for (const rel of ['tests/e2e', 'playwright.config.js']) {
    const file = path.join(workdir, rel);
    if (fs.existsSync(file)) visit(file);
  }
  return changed;
}

function playwrightBin(workdir) {
  return path.join(workdir, 'node_modules', '@playwright', 'test', 'cli.js');
}

export async function runPlaywright(workdir, specs, env, logDir, { id = 'playwright', extraArgs = [] } = {}) {
  const args = ['test', ...specs, '--reporter=json', ...extraArgs];
  const r = await runCommand({ id, command: process.execPath, args: [playwrightBin(workdir), ...args], cwd: workdir, env, logDir });
  let report = null;
  try {
    const text = r.stdout.trim();
    report = JSON.parse(text);
  } catch {
    // The JSON reporter can be preceded by a local Playwright notice; keep the raw log as authority.
    const start = r.stdout.indexOf('{');
    if (start >= 0) {
      try { report = JSON.parse(r.stdout.slice(start)); } catch { report = null; }
    }
  }
  const stats = report?.stats ?? null;
  const ok = r.status === 0 && Boolean(stats)
    && stats.expected > 0 && stats.unexpected === 0 && stats.flaky === 0;
  return { ...commandResult(r), ok, report, stats };
}

export function parsePlaywrightLog(file) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const body = text.split('--- stdout ---')[1]?.split('--- stderr ---')[0]?.trim();
    if (!body) return null;
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export function nodeSummary(output) {
  return parseNodeSummary(output);
}

export function manualChecks(layer) {
  const base = [
    '五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。',
    '阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。',
  ];
  if (layer === 'l3') {
    base.push(
      'AGENTS §7 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。',
      '真实生产只读取证：T+0/T+5/T+10/T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。',
      '本脚本不自动重启生产，不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。',
    );
  }
  return base;
}

function renderReport(data) {
  const lines = [
    `# ${data.layer.toUpperCase()} 验证证据`,
    '',
    `- 状态：${data.status}`,
    `- 开始：${data.startedAt}`,
    `- 结束：${data.endedAt}`,
    `- 耗时：${data.durationMs} ms`,
    `- 工作区：${data.workdir ?? '源工作树'}`,
  ];
  if (data.workdir) lines.push('- 工作区说明：隔离副本默认在运行后清理；`--keep` 可保留。');
  lines.push(
    '',
    '## 范围',
    '',
    `- 路径：${data.scope.paths?.join(', ') || '—'}`,
    `- 测试：${data.scope.tests?.join(', ') || '—'}`,
    `- 批次：${data.scope.batches?.join(', ') || '—'}`,
    `- 快照：${data.scope.snapshot ?? '—'}`,
    `- 浏览器：${data.scope.e2e?.join(', ') || (data.scope.e2eNone ? '显式 none' : '—')}`,
    '',
    '## 命令',
    '',
  );
  for (const command of data.commands) {
    lines.push(`- ${command.status === 0 ? 'PASS' : 'FAIL'} ${command.id} — \`${command.command} ${command.args.join(' ')}\` (${command.durationMs} ms, exit ${command.status})`);
    if (command.summary) lines.push(`  - ${command.summary}`);
  }
  if (data.checks?.length) {
    lines.push('', '## 独立检查', '');
    for (const check of data.checks) lines.push(`- ${check.status === 0 ? 'PASS' : 'FAIL'} ${check.id}${check.detail ? ` — ${check.detail}` : ''}`);
  }
  if (data.manual?.length) {
    lines.push('', '## 人工门', '');
    for (const item of data.manual) lines.push(`- ${item}`);
  }
  if (data.manualEvidence) {
    lines.push('', '## 人工提交文件登记（非实机结论）', '', `- 文件：${data.manualEvidence.path}`, `- 大小：${data.manualEvidence.bytes ?? 'unknown'}`, `- 机器只记录存在性与摘要，不判断其内容真实性，也不以该文件冒充真实桌面实机：${data.manualEvidence.sha256 ?? '—'}`);
  }
  if (data.error) lines.push('', '## 错误', '', data.error);
  lines.push('', '结构工具和脚本退出码不替代阶段/终局的业务语义审查。');
  return `${lines.join('\n')}\n`;
}

function summarizeCommand(command) {
  const tail = (text) => String(text ?? '').split(/\r?\n/).filter(Boolean).slice(-8).join('\n');
  const { stdout, stderr, report, ...rest } = command;
  return { ...rest, stdoutTail: tail(stdout), stderrTail: tail(stderr) };
}

export function writeEvidence(dir, data) {
  const json = path.join(dir, 'validation.json');
  const md = path.join(dir, 'report.md');
  const evidence = {
    ...data,
    commands: data.commands?.map(summarizeCommand) ?? [],
  };
  if (data.e2eResult) evidence.e2eResult = summarizeCommand(data.e2eResult);
  writeJson(json, evidence);
  fs.writeFileSync(md, renderReport(data), 'utf8');
  return { json, md };
}

export function cleanupIsolatedWorkspace(dir, keep) {
  if (keep) return;
  const resolved = path.resolve(dir);
  if (!resolved.startsWith(path.resolve(os.tmpdir()) + path.sep)) return;
  fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 3 });
}

export function makeRunDir(layer, requested) {
  const dir = evidenceRoot(layer, requested);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
