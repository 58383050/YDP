// R13b / §9.2：身份域 import 图静态扫描——无环、names.js 不 import binding.js、
// binding → conflicts 单向。只读源码，不改动产品结构。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SERVER = path.join(ROOT, 'src', 'server');
const NAMES = 'src/server/identity/names.js';
const BINDING = 'src/server/identity/binding.js';
const CONFLICTS = 'src/server/identity/conflicts.js';

const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');

function jsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...jsFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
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
        const cycle = visit(dep);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  };
  for (const node of graph.keys()) {
    if (!state.get(node)) {
      const cycle = visit(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

function reachable(from, target, graph) {
  const seen = new Set();
  const queue = [from];
  while (queue.length) {
    const node = queue.shift();
    if (node === target) return true;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const dep of graph.get(node) ?? []) queue.push(dep);
  }
  return false;
}

const graph = new Map(jsFiles(SERVER).map((file) => [rel(file), depsOf(file)]));

test('R13b 身份域关键模块均已落盘', () => {
  for (const p of [NAMES, BINDING, CONFLICTS]) {
    assert.equal(graph.has(p), true, p);
  }
});

test('R13b 身份域 import 图无环', () => {
  assert.equal(findCycle(graph), null);
});

test('R13b names.js 不 import binding.js', () => {
  assert.equal((graph.get(NAMES) ?? []).includes(BINDING), false);
});

test('R13b binding → conflicts 单向（conflicts 不反向依赖 binding）', () => {
  assert.equal((graph.get(BINDING) ?? []).includes(CONFLICTS), true);
  assert.equal((graph.get(CONFLICTS) ?? []).includes(BINDING), false);
  assert.equal(reachable(CONFLICTS, BINDING, graph), false);
});
