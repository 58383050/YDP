// 第 2/3/4/5 项结构性断言（M4 域）：依赖单向、职责分层、单一表示、无第二实现。
// 跨域调用白名单＝§3.3 登记：review.js→identity/binding.js、ownership.js→library/naming.js；
// 修复清单生成（buildRepairPlan）经组合根注入，attribution 不 import library/repair.js。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SERVER = path.join(ROOT, 'src', 'server');
const ATTRIBUTION = 'src/server/attribution/';
const MAIN = 'src/server/main.js';
// B05 M3：装配段下沉后的第二组合根（只接线，不承载域语义）。
const ROUTES = 'src/server/http/routes.js';

const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

function jsFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...jsFiles(full));
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}
function depsOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  const deps = [];
  const re = /(?:from\s*['"]|import\s*['"])(\.[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(text)) !== null) deps.push(rel(path.resolve(path.dirname(file), m[1])));
  return deps;
}

const graph = new Map(jsFiles(SERVER).map((f) => [rel(f), depsOf(f)]));
const attrFiles = [...graph.keys()].filter((f) => f.startsWith(ATTRIBUTION));

test('第 3 项 attribution 只依赖 db / errors / 域内 / §3.3 登记的两条跨域边', () => {
  assert.ok(attrFiles.length >= 5, '域内文件已全部落盘');
  const ALLOWED_CROSS = new Set([
    'src/server/identity/binding.js', // §3.3：writeBinding/unbindAccount（绑定唯一写路径）
    'src/server/library/naming.js',   // §3.3：479 归档文件夹命名沿用既有约束
  ]);
  for (const f of attrFiles) {
    for (const dep of graph.get(f)) {
      const allowed =
        dep.startsWith(ATTRIBUTION) ||
        dep === 'src/server/db.js' ||
        dep === 'src/server/errors.js' ||
        ALLOWED_CROSS.has(dep);
      assert.ok(allowed, `${f} 不得 import ${dep}（§3.3 外无新跨域边）`);
    }
  }
});

test('第 3 项 无反向依赖：library / artist-panel / identity / account-health 均不 import attribution', () => {
  // 四个核心域不得反向依赖归属域（测试标题即边界）。
  const CORE = [
    'src/server/library/',
    'src/server/artist-panel/',
    'src/server/identity/',
    'src/server/account-health/',
  ];
  for (const [f, deps] of graph) {
    if (!CORE.some((prefix) => f.startsWith(prefix))) continue;
    for (const dep of deps) {
      assert.equal(dep.startsWith(ATTRIBUTION), false, `${f} 不得反向依赖 ${dep}`);
    }
  }
  // 473/479/486 登记：瀑布流与下载域只读消费归属域的**导出工厂**
  // `createAttributionFacts`（归属投影唯一实现），不消费归属域其它模块、不写归属；
  // 无环由下一条用例保证。除这条登记边外，其它非归属文件仍不得 import 归属域。
  const READ_ONLY_FACT_EDGE = new Map([
    ['src/server/waterfall/domain.js', 'src/server/attribution/ownership.js'],
    ['src/server/download/domain.js', 'src/server/attribution/ownership.js'],
  ]);
  for (const [f, deps] of graph) {
    if (f.startsWith(ATTRIBUTION) || f === MAIN || f === ROUTES) continue;
    for (const dep of deps) {
      if (!dep.startsWith(ATTRIBUTION)) continue;
      assert.equal(READ_ONLY_FACT_EDGE.get(f), dep, `${f} 不得 import ${dep}（只登记 473/479/486 只读投影边）`);
    }
  }
});

test('第 4 项 491(2) AI 建议写入路径 0 命中：ai-proposals.js 不触归属/绑定写面', () => {
  const text = fs.readFileSync(path.join(ROOT, 'src', 'server', 'attribution', 'ai-proposals.js'), 'utf8');
  assert.equal(/from\s+'\.\/ownership'/.test(text), false, 'ai-proposals 不得 import ownership');
  assert.equal(/writeBinding|applyOwnerDecision|upsertAttribution|restoreOwnershipSnapshot/.test(text), false);
});

test('第 3 项 review_item.kind 枚举唯一权威＝review.js：迁移不加 kind CHECK、无第二清单', () => {
  const m008 = fs.readFileSync(path.join(ROOT, 'src', 'server', 'db', 'migrations', '008_attribution_columns.sql'), 'utf8');
  assert.equal(/ADD COLUMN kind/.test(m008), false, '008 不得给既有 kind 列补 CHECK（后置修缮禁止）');
  const listFiles = attrFiles.filter((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes("'work_owner_pending'"));
  assert.deepEqual(listFiles, [`${ATTRIBUTION}review.js`], 'kind 清单只允许 review.js 一处表示');
});

test('第 3 项 identity/societies.js 不直写 SQL：表写只经 identity/repository.js', () => {
  const text = fs.readFileSync(path.join(ROOT, 'src', 'server', 'identity', 'societies.js'), 'utf8');
  assert.equal(/INSERT INTO|UPDATE\s+\w+\s+SET|DELETE FROM/.test(text), false);
});

test('第 5 项 全服务端 import 图无环（含 attribution / societies 新边）', () => {
  const state = new Map();
  const visit = (node, stack) => {
    state.set(node, 1);
    for (const dep of graph.get(node) ?? []) {
      if (state.get(dep) === 1) assert.fail(`环：${stack.concat(dep).join(' -> ')}`);
      if (!state.get(dep)) visit(dep, stack.concat(dep));
    }
    state.set(node, 2);
  };
  for (const node of graph.keys()) if (!state.get(node)) visit(node, []);
});
