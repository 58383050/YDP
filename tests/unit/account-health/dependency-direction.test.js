// 第 2/3/5 项结构性断言：依赖单向、职责分层、域可脱离 UI 测试。
// account-health 只允许依赖 db / platform 基础面与域内；不得反向依赖 library/artist-panel/identity 上层。
// artist-panel/stream.js 是 SSE 广播原语（无 import），由组合根 main.js 接线并把 publish 注入域内。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SERVER = path.join(ROOT, 'src', 'server');
const MIGRATIONS = path.join(SERVER, 'db', 'migrations');
const HEALTH = 'src/server/account-health/';
const STREAM = 'src/server/artist-panel/stream.js';
const MAIN = 'src/server/main.js';
// B05 M3：装配段下沉后的第二组合根（只接线，不承载域语义；与 main.js 同属装配点）。
const ROUTES = 'src/server/http/routes.js';
// CLOSING-32：main.js 按域拆出的装配层（只接线、不承载域语义；同属组合根，见 §3.1）。
const WIRING = 'src/server/wiring/';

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
  while ((m = re.exec(text)) !== null) {
    deps.push(rel(path.resolve(path.dirname(file), m[1])));
  }
  return deps;
}
function findCycle(graph) {
  const state = new Map();
  const stack = [];
  const visit = (node) => {
    state.set(node, 1);
    stack.push(node);
    for (const dep of graph.get(node) ?? []) {
      if (state.get(dep) === 1) return stack.slice(stack.indexOf(dep)).concat(dep);
      if (!state.get(dep)) {
        const c = visit(dep);
        if (c) return c;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  };
  for (const node of graph.keys()) if (!state.get(node)) { const c = visit(node); if (c) return c; }
  return null;
}

const graph = new Map(jsFiles(SERVER).map((f) => [rel(f), depsOf(f)]));
const healthFiles = [...graph.keys()].filter((f) => f.startsWith(HEALTH));

test('第 3 项 account-health 只依赖 db / platform / 域内，不反向依赖上层', () => {
  assert.ok(healthFiles.length >= 7, '域内文件已全部落盘');
  for (const f of healthFiles) {
    for (const dep of graph.get(f)) {
      const allowed =
        dep.startsWith(HEALTH) ||
        dep === 'src/server/db.js' ||
        dep === 'src/server/errors.js' ||
        dep.startsWith('src/server/platform/');
      assert.ok(allowed, `${f} 不得 import ${dep}`);
    }
  }
});

test('第 3 项 无反向依赖：library / artist-panel / identity / web 均不 import account-health', () => {
  for (const [f, deps] of graph) {
    // 组合根（main.js、http/routes.js、按域拆出的 wiring/*）是唯一允许接线各域的装配点（§3.1），
    // 不属于上层域的反向依赖。
    if (f.startsWith(HEALTH) || f === MAIN || f === ROUTES || f.startsWith(WIRING)) continue;
    for (const dep of deps) {
      assert.equal(dep.startsWith(HEALTH), false, `${f} 不得反向依赖 ${dep}`);
    }
  }
});

test('第 3 项 artist-panel/stream.js 是 SSE 广播原语，无任何 import', () => {
  assert.deepEqual(graph.get(STREAM), []);
  // 组合根接线：stream.js 只被 main.js 引用；域内不 import 它（publish 经注入传下）。
  const importers = [...graph.entries()].filter(([, deps]) => deps.includes(STREAM)).map(([f]) => f);
  assert.deepEqual(importers, [MAIN]);
});

test('第 3 项 platform 基础层不依赖上层域（B02：platform 内部可依赖 db.js 与域内文件；§1.2 纪律 1）', () => {
  // B03 时代 platform 仅两文件零 import；B02 起 platform 是完整域（accounts/works/adapters…），
  // 守卫语义收紧为「禁上层域」：platform 不得 import identity/account-health/attribution/
  // library/artist-panel；他域事实由组合根注入（方案卷一 §1.2）。
  const FORBIDDEN = [
    'src/server/identity/',
    'src/server/account-health/',
    'src/server/attribution/',
    'src/server/library/',
    'src/server/artist-panel/',
  ];
  for (const f of [...graph.keys()].filter((x) => x.startsWith('src/server/platform/'))) {
    for (const dep of graph.get(f)) {
      assert.equal(
        FORBIDDEN.some((p) => dep.startsWith(p)),
        false,
        `${f} 不得反向依赖上层域 ${dep}`,
      );
    }
  }
});

test('第 3 项 域内 db 写入口唯一：只有 repository.js 直接依赖 db.js', () => {
  const dbImporters = healthFiles.filter((f) => graph.get(f).includes('src/server/db.js'));
  assert.deepEqual(dbImporters, ['src/server/account-health/repository.js']);
});

test('第 2 项 全服务端 import 图无环', () => {
  assert.equal(findCycle(graph), null);
});

test('第 5 项 账号健康表结构只在 003/006 两处定义，无第二处重复表示', () => {
  const owners = [];
  for (const f of fs.readdirSync(MIGRATIONS)) {
    const text = fs.readFileSync(path.join(MIGRATIONS, f), 'utf8');
    if (/account_check|account_fault|fault_event|account_action/.test(text)) owners.push(f);
  }
  assert.deepEqual(owners.sort(), ['003_account_health.sql', '006_account_health_columns.sql']);
});

test('第 4 项 account-health 域不含第二套主待办/事件状态实现', () => {
  const dup = healthFiles.filter((f) => /faults\.js$/.test(f));
  assert.deepEqual(dup, ['src/server/account-health/faults.js']);
});
