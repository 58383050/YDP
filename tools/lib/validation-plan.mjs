import fs from 'node:fs';
import path from 'node:path';

const LAYERS = ['l0', 'l1', 'l2', 'l3', 'e2e'];
const CODE_EXTENSIONS = ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.vue', '.css', '.scss', '.sass', '.less', '.html'];
export const MAX_CODE_BYTES = 20000;
export const NODE_TEST_GLOBS = ['tests/**/*.test.js', 'tests/**/*.test.mjs'];
const NODE_TEST_RE = /\.test\.(?:js|mjs)$/;
const E2E_SPEC_RE = /\.spec\.js$/;
export const E2E_PORT = 15199;
export const L0_BUDGET_MS = 5000;
export const L1_BUDGET_MS = 60000;

const CODE_EXT_RE = new RegExp(`(?:${CODE_EXTENSIONS.map((x) => x.replace('.', '\\.')).join('|')})$`, 'i');

export function usage() {
  return [
    'node tools/validate.mjs <l0|l1|l2|l3|e2e> [options]',
    '',
    'L0  node tools/validate.mjs l0 --path <changed-file> [--path <file>...] [--evidence <dir>]',
    'L1  node tools/validate.mjs l1 --path <changed-file> [--test <test-file>...] [--negative <test-file>...]',
    'L2  node tools/validate.mjs l2 --batch B03[,B05] --snapshot <new-contract.json> --e2e <spec>|--e2e none [--evidence <dir>]',
    'L3  node tools/validate.mjs l3 --batch B03[,B05] --snapshot <new-contract.json> [--manual-evidence <file>]',
    'E2E node tools/validate.mjs e2e [spec-file...] [-- <playwright-args...>]',
    '',
    `全量 Node  node --test --test-concurrency=1 ${NODE_TEST_GLOBS.map((g) => `"${g}"`).join(' ')}`,
    '',
    'L0 从当前 Git 工作树取变更；L1 在隔离副本运行，清除继承的 R275/代理配置并自动隔离数据、端口与配置。',
    'L2/L3 在系统临时目录复制隔离工作区，不写共享 dist、生产库或生产服务。',
    'L3 的真实桌面快捷方式、T+0/5/10/15 实机采样和五项人工审查不由本脚本代替。',
  ].join('\n');
}

function splitList(value) {
  return String(value ?? '').split(',').map((x) => x.trim()).filter(Boolean);
}

function takeValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) return { error: `${flag} 缺参数` };
  return { value };
}

export function parseCli(argv = process.argv.slice(2)) {
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) return { help: true };
  const layer = argv[0];
  if (!LAYERS.includes(layer)) return { error: `未知验证层「${layer}」` };
  const out = {
    layer,
    paths: [],
    tests: [],
    negatives: [],
    batches: [],
    e2e: [],
    passthrough: [],
    evidence: null,
    snapshot: null,
    workdir: null,
    keep: false,
    manualEvidence: null,
    e2eNone: false,
  };
  let passthrough = false;
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (passthrough) {
      out.passthrough.push(arg);
      continue;
    }
    if (arg === '--') {
      passthrough = true;
      continue;
    }
    if (arg === '--keep') {
      out.keep = true;
      continue;
    }
    if (['--path', '--test', '--negative', '--batch', '--e2e', '--evidence', '--snapshot', '--workdir', '--manual-evidence'].includes(arg)) {
      const got = takeValue(argv, i, arg);
      if (got.error) return { error: got.error };
      i += 1;
      if (arg === '--path') out.paths.push(...splitList(got.value));
      else if (arg === '--test') out.tests.push(...splitList(got.value));
      else if (arg === '--negative') out.negatives.push(...splitList(got.value));
      else if (arg === '--batch') out.batches.push(...splitList(got.value));
      else if (arg === '--e2e') {
        if (got.value === 'none') out.e2eNone = true;
        else out.e2e.push(...splitList(got.value));
      } else if (arg === '--evidence') out.evidence = got.value;
      else if (arg === '--snapshot') out.snapshot = got.value;
      else if (arg === '--workdir') out.workdir = got.value;
      else if (arg === '--manual-evidence') out.manualEvidence = got.value;
      continue;
    }
    if (layer === 'e2e' && !arg.startsWith('-')) {
      out.e2e.push(arg);
      continue;
    }
    if (layer === 'e2e' && arg.startsWith('-')) {
      out.passthrough.push(arg);
      continue;
    }
    return { error: `未知参数「${arg}」` };
  }
  const problem = validateOptions(out);
  return problem ? { error: problem } : out;
}

function validateOptions(options) {
  if (options.layer === 'l2' || options.layer === 'l3') {
    if (options.batches.length === 0) return `${options.layer.toUpperCase()} 缺 --batch <Bxx>`;
    if (options.batches.some((b) => !/^B\d{2}$/.test(b))) return '--batch 只接受 B<NN>';
    if (!options.snapshot) return `${options.layer.toUpperCase()} 缺 --snapshot <本轮新路径.json>`;
    if (options.layer === 'l2' && options.e2e.length === 0 && !options.e2eNone) {
      return 'L2 缺 --e2e <受影响 spec> 或显式 --e2e none；不得默认不跑浏览器';
    }
    if (options.layer === 'l3' && (options.e2e.length > 0 || options.e2eNone)) {
      return 'L3 固定运行完整浏览器套件，不接受 --e2e 子集或 none';
    }
  }
  if (options.layer === 'l1' && options.paths.length === 0 && options.tests.length === 0 && options.negatives.length === 0) {
    return 'L1 至少需要 --path、--test 或 --negative';
  }
  if (options.layer === 'l0' && options.paths.length === 0) {
    return 'L0 至少需要一个 --path；如确需工作树全部变更，显式传 --path .';
  }
  if (options.layer !== 'l3' && options.manualEvidence) return '--manual-evidence 仅适用于 L3';
  if (options.layer === 'e2e' && options.e2eNone) return 'e2e 模式不接受 --e2e none';
  return null;
}

export function normalizeRepoPath(raw) {
  let value = String(raw ?? '').trim().replace(/\\/g, '/');
  while (value.startsWith('./')) value = value.slice(2);
  if (!value) return { error: '空路径' };
  if (/^[A-Za-z]:\//.test(value) || value.startsWith('/')) return { error: `仓库外路径：${raw}` };
  if (value.split('/').includes('..')) return { error: `路径含 ..：${raw}` };
  if (/[\u0000-\u001f]/.test(value)) return { error: `路径含控制字符：${raw}` };
  return { value: value.replace(/\/+$/, '') };
}

export function normalizePaths(values) {
  const out = [];
  const problems = [];
  for (const raw of values) {
    const r = normalizeRepoPath(raw);
    if (r.error) problems.push(r.error);
    else if (!out.includes(r.value)) out.push(r.value);
  }
  return { paths: out, problems };
}

export function isCodePath(value) {
  return CODE_EXT_RE.test(String(value ?? ''));
}

function isNodeTestPath(value) {
  return NODE_TEST_RE.test(String(value ?? ''));
}

export function batchesFromPaths(paths) {
  const found = new Set();
  for (const p of paths) {
    const m = /^artifacts\/(B\d{2})\//.exec(p);
    if (m) found.add(m[1]);
  }
  return [...found].sort();
}

const hasPrefix = (paths, ...prefixes) => paths.some((p) => prefixes.some((x) => p === x || p.startsWith(x)));

export function planL0(paths) {
  const checks = [
    { id: 'git-diff-check', kind: 'git', args: ['diff', '--check'], reason: '本轮工作树 diff 空白检查' },
    { id: 'git-diff-cached-check', kind: 'git', args: ['diff', '--cached', '--check'], reason: '暂存区 diff 空白检查' },
    { id: 'code-size', kind: 'size', paths, reason: '本轮变更代码文件 20 KB 上限' },
  ];
  const add = (id, kind, args, reason) => {
    if (!checks.some((x) => x.id === id)) checks.push({ id, kind, args, reason });
  };
  if (hasPrefix(paths, 'ledger/', 'artifacts/acceptance/')) {
    add('verify-batch-plan', 'node', ['tools/verify-batch-plan.mjs'], '分批计划结构');
    add('verify-schedule', 'node', ['tools/verify-schedule.mjs', '--effective', 'artifacts/acceptance/effective-acceptance.csv', '--coverage', 'artifacts/acceptance/source-coverage.csv'], '排期 + 有效矩阵合并结构');
  }
  for (const batch of batchesFromPaths(paths)) {
    add(`verify-batch-table-${batch}`, 'node', ['tools/verify-batch-table.mjs', batch], `${batch} 规则表结构`);
  }
  if (hasPrefix(paths, 'src/')) add('verify-readers', 'node', ['tools/verify-readers.mjs'], '源码导出/读者索引');
  if (hasPrefix(paths, 'src/server/platform/')) add('scan-no-detail-shell', 'node', ['tools/scan-no-detail-shell.mjs'], 'platform 禁止 detail 残留');
  if (hasPrefix(paths, 'src/server/image/', 'src/shared/')) add('preflight-jxl', 'npm', ['run', 'preflight:jxl'], '图像链路 JXL 准入');
  if (hasPrefix(paths, 'requirements-gallery.txt')) add('gallery-check', 'npm', ['run', 'gallery:check'], '素材抓取依赖版本');
  if (hasPrefix(paths, '_intake/')) add('package-check', 'python', ['-B', '_intake/extracted/R275_D018/核查R275.py', '--zip', '_intake/R275_D018_package.zip'], '需求包结构校验');
  return checks;
}

function walkFiles(root, start, predicate) {
  const out = [];
  const absolute = path.resolve(root, start);
  let stat;
  try {
    stat = fs.statSync(absolute);
  } catch {
    return out;
  }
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
    } else if (predicate(file)) {
      out.push(path.relative(root, file).split(path.sep).join('/'));
    }
  };
  visit(absolute);
  return out;
}

export function discoverNodeTestFiles(root) {
  return walkFiles(root, 'tests', (file) => NODE_TEST_RE.test(file)).sort();
}

export function discoverE2ESpecFiles(root) {
  return walkFiles(root, 'tests/e2e', (file) => E2E_SPEC_RE.test(file)).sort();
}

function stripCodeExtension(value) {
  return value.replace(/\.(?:js|mjs|cjs|vue)$/i, '');
}

function resolveImport(root, testAbs, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(testAbs), spec);
  const candidates = [base, `${base}.js`, `${base}.mjs`, `${base}.vue`, path.join(base, 'index.js'), path.join(base, 'index.mjs')];
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return stripCodeExtension(path.relative(root, candidate).split(path.sep).join('/'));
    } catch {
      // Try the next extension.
    }
  }
  return stripCodeExtension(path.relative(root, base).split(path.sep).join('/'));
}

function importsOf(root, testRel) {
  const abs = path.join(root, testRel);
  let text;
  try {
    text = fs.readFileSync(abs, 'utf8');
  } catch {
    return new Set();
  }
  const out = new Set();
  const re = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;
  for (const m of text.matchAll(re)) {
    const target = resolveImport(root, abs, m[1]);
    if (target) out.add(target);
  }
  return out;
}

export function mapL1Tests(root, changed, explicit = [], negatives = []) {
  const allChanged = normalizePaths(changed);
  const allExplicit = normalizePaths(explicit);
  const allNegatives = normalizePaths(negatives);
  const problems = [...allChanged.problems, ...allExplicit.problems, ...allNegatives.problems];
  const tests = new Set();
  const negativeSet = new Set();
  const notes = [];
  for (const value of allExplicit.paths) {
    const abs = path.join(root, value);
    if (!fs.existsSync(abs)) problems.push(`测试文件不存在：${value}`);
    else if (!isNodeTestPath(value)) problems.push(`不是 Node 测试文件：${value}`);
    else tests.add(value);
  }
  for (const value of allNegatives.paths) {
    const abs = path.join(root, value);
    if (!fs.existsSync(abs)) problems.push(`负例文件不存在：${value}`);
    else if (!isNodeTestPath(value)) problems.push(`不是 Node 测试文件：${value}`);
    else {
      negativeSet.add(value);
      tests.add(value);
    }
  }

  const allTests = discoverNodeTestFiles(root);
  const changedSet = new Set(allChanged.paths);
  const sourceChanged = allChanged.paths.filter((p) => p.startsWith('src/'));
  const toolChanged = allChanged.paths.some((p) => p.startsWith('tools/'));
  if (toolChanged) {
    for (const rel of allTests.filter((p) => p.startsWith('tests/tools/'))) tests.add(rel);
  }
  for (const value of allChanged.paths) {
    if (isNodeTestPath(value) && value.startsWith('tests/')) {
      if (!fs.existsSync(path.join(root, value))) problems.push(`变更测试不存在：${value}`);
      else tests.add(value);
    }
  }
  if (sourceChanged.length > 0) {
    const want = new Set(sourceChanged.map(stripCodeExtension));
    for (const testRel of allTests) {
      const imports = importsOf(root, testRel);
      if ([...want].some((w) => imports.has(w))) tests.add(testRel);
    }
    for (const rel of sourceChanged) {
      const domain = /^src\/(?:server|web)\/([^/]+)\//.exec(rel)?.[1];
      if (!domain) continue;
      for (const dir of [`tests/unit/${domain}/`, `tests/integration/${domain}/`]) {
        for (const testRel of allTests.filter((p) => p.startsWith(dir))) tests.add(testRel);
      }
    }
  }
  if (allChanged.paths.some((p) => p.startsWith('tests/e2e/'))) {
    notes.push('变更涉及 E2E 夹具/规格：L1 只运行显式 Node 用例；受影响浏览器规格由 L2 的 --e2e 指定。');
  }
  if (sourceChanged.length > 0 && tests.size === 0) {
    problems.push(`源码变更没有映射到 Node 测试：${sourceChanged.join(', ')}；请用 --test 补直接消费方/负例`);
  }
  if (allChanged.paths.some((p) => p.startsWith('tools/')) && tests.size === 0) {
    problems.push('tools 变更没有映射到 tests/tools 用例');
  }
  return { changed: allChanged.paths, tests: [...tests].sort(), negatives: [...negativeSet].sort(), notes, problems };
}

function localModulesOf(root, rel) {
  let text;
  try {
    text = fs.readFileSync(path.join(root, rel), 'utf8');
  } catch {
    return [];
  }
  const found = [];
  const re = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"](\.[^'"]+)['"]/g;
  for (const match of text.matchAll(re)) {
    const base = path.resolve(root, path.dirname(rel), match[1]);
    const candidates = [base, `${base}.js`, `${base}.mjs`, `${base}.cjs`, `${base}.vue`, `${base}.json`, path.join(base, 'index.js'), path.join(base, 'index.mjs')];
    for (const candidate of candidates) {
      try {
        if (fs.statSync(candidate).isFile()) {
          found.push(path.relative(root, candidate).split(path.sep).join('/'));
          break;
        }
      } catch {
        // Try the next extension.
      }
    }
  }
  return found;
}

export function testsRequireBuild(root, tests) {
  const seen = new Set();
  const hits = new Set();
  const queue = [...tests];
  while (queue.length) {
    const rel = queue.shift();
    if (seen.has(rel)) continue;
    seen.add(rel);
    let text;
    try {
      text = fs.readFileSync(path.join(root, rel), 'utf8');
    } catch {
      continue;
    }
    // 验证工具自身把 dist/web 当路径字符串处理，不消费共享构建物；工具测试不因此触发构建。
    const tooling = rel.startsWith('tools/') || rel.startsWith('tests/tools/');
    if (!tooling && /dist[\\/]web/.test(text)) hits.add(rel);
    for (const dep of localModulesOf(root, rel)) {
      if (!seen.has(dep)) queue.push(dep);
    }
  }
  return { required: hits.size > 0, hits: [...hits].sort(), scanned: [...seen].sort() };
}

export function planL2Structure(batches) {
  const checks = [
    { id: 'verify-batch-plan', kind: 'node', args: ['tools/verify-batch-plan.mjs'] },
    { id: 'verify-schedule', kind: 'node', args: ['tools/verify-schedule.mjs', '--effective', 'artifacts/acceptance/effective-acceptance.csv', '--coverage', 'artifacts/acceptance/source-coverage.csv'] },
    { id: 'verify-readers', kind: 'node', args: ['tools/verify-readers.mjs'] },
    { id: 'verify-decision-ledger', kind: 'node', args: ['tools/verify-decision-ledger.mjs'] },
    { id: 'scan-no-detail-shell', kind: 'node', args: ['tools/scan-no-detail-shell.mjs'] },
    { id: 'preflight-jxl', kind: 'npm', args: ['run', 'preflight:jxl'] },
    { id: 'gallery-check', kind: 'npm', args: ['run', 'gallery:check'] },
    { id: 'package-check', kind: 'python', args: ['-B', '_intake/extracted/R275_D018/核查R275.py', '--zip', '_intake/R275_D018_package.zip'] },
  ];
  for (const batch of batches) checks.push({ id: `verify-batch-table-${batch}`, kind: 'node', args: ['tools/verify-batch-table.mjs', batch] });
  return checks;
}

export function parseNodeSummary(output) {
  const result = { tests: null, pass: null, fail: null, skipped: null, todo: null, durationMs: null };
  for (const line of String(output ?? '').split(/\r?\n/)) {
    const m = /^(?:ℹ|#)\s*(tests|pass|fail|cancelled|skipped|todo|duration_ms)\s+(\d+(?:\.\d+)?)/.exec(line);
    if (!m) continue;
    const key = m[1] === 'cancelled' ? null : m[1] === 'duration_ms' ? 'durationMs' : m[1];
    if (key) result[key] = Number(m[2]);
  }
  return result;
}

export function scopeSummary(options) {
  return {
    layer: options.layer,
    paths: options.paths,
    tests: options.tests,
    negatives: options.negatives,
    batches: options.batches,
    e2e: options.e2e,
    e2eNone: options.e2eNone,
    snapshot: options.snapshot,
    workdir: options.workdir,
    manualEvidence: options.manualEvidence,
  };
}
