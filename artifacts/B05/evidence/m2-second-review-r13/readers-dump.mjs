#!/usr/bin/env node
/**
 * tidy T5-1：返回值 / 导出面逐键读者检查。
 *
 * 产出面：src/**\/*.js 中每个 export 函数「返回值流」上的对象字面量键路径（含嵌套）。
 *   覆盖三类：直接 return {…}；赋给变量后再 return 的对象字面量；视图投影字面量
 *   （rows.map(r => ({…})) 等）。SpreadElement 不产出键。
 *   只走主体层 return 流与显式视图投影；fetch(url,{redirect}) / mkdir(...,{recursive}) /
 *   new Vuetify({theme}) 这类内部选项对象不算产出面（否则误报，违反「宁可漏不可吵」）。
 * 消费面：src/ 与 tests/ 的 .js 与 .vue（仅 <script> 块）分开计数，按属性名全局计数、不归因对象：
 *   MemberExpression.property（含 obj['key'] 字符串下标）、OptionalMemberExpression、
 *   ObjectPattern 解构键。动态下标取不到名字则不计（只造成漏报，不造成误报）。
 *   .vue 必须计入：S04 仪表盘等界面组件的真实读取点在组件脚本里，只看 .js 会把
 *   只在界面上被消费的视图字段误判成零读者（B04 M3 E06/E07 实测）。
 * 判定三档：
 *   src 读点 0 / tests 读点 0 → ZERO_READER，阻断；
 *   src 读点 0 / tests 读点 >0 → TEST_ONLY，不阻断，登记；
 *   其余 → 通过。
 * 不设白名单。找不到读者就不该产出（项目最高要求第 4 项）。
 * 末行固定 PASS ZERO-READER keys=<n> 或 FAIL ZERO-READER hits=<n>。
 */
import fs from 'node:fs';
import path from 'node:path';
import babelParser from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/@babel/parser/lib/index.js';

const { parse } = babelParser;
const ROOT = 'D:/program files/tools/codeg-YDP';
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(n)) walkFiles(p, exts, out); }
    else if (exts.some((e) => n.endsWith(e))) out.push(p);
  }
  return out;
}

function astOf(file) {
  return parse(sourceOf(file), { sourceType: 'module', plugins: [] });
}

// .vue 只取 <script> 块（模板与样式不是 JS）；.js 原样读。
function sourceOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  if (!file.endsWith('.vue')) return text;
  const m = text.match(/<script>([\s\S]*?)<\/script>/);
  return m ? m[1] : '';
}

const OMIT = new Set(['loc', 'start', 'end', 'extra', 'leadingComments', 'trailingComments',
  'innerComments', 'tokens', 'comments', 'errors']);
function visit(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const x of node) visit(x, fn); return; }
  if (typeof node.type === 'string') fn(node);
  for (const k of Object.keys(node)) {
    if (OMIT.has(k)) continue;
    const v = node[k];
    if (v && typeof v === 'object') visit(v, fn);
  }
}

function propName(key) {
  if (!key) return null;
  if (key.type === 'Identifier') return key.name;
  if (key.type === 'StringLiteral' || key.type === 'NumericLiteral') return String(key.value);
  return null;
}

function bump(map, name) { map.set(name, (map.get(name) ?? 0) + 1); }

// ---- 产出面 ----
function exportedBodies(ast) {
  const bodies = [];
  const decls = new Map();
  for (const stmt of ast.program.body) {
    // export function / export const 的声明包在 ExportNamedDeclaration.declaration 里
    const d = stmt.type === 'ExportNamedDeclaration' ? stmt.declaration : stmt;
    if (!d) continue;
    if (d.type === 'FunctionDeclaration' && d.id) decls.set(d.id.name, d);
    else if (d.type === 'VariableDeclaration') {
      for (const v of d.declarations) {
        if (v.id.type === 'Identifier' && v.init &&
            (v.init.type === 'FunctionExpression' || v.init.type === 'ArrowFunctionExpression')) decls.set(v.id.name, v.init);
      }
    }
  }
  const names = new Set();
  for (const stmt of ast.program.body) {
    if (stmt.type === 'ExportNamedDeclaration') {
      if (stmt.declaration) {
        if (stmt.declaration.type === 'FunctionDeclaration' && stmt.declaration.id) names.add(stmt.declaration.id.name);
        else if (stmt.declaration.type === 'VariableDeclaration') {
          for (const d of stmt.declaration.declarations) if (d.id.type === 'Identifier') names.add(d.id.name);
        }
      }
      for (const s of stmt.specifiers || []) {
        const local = s.local?.name ?? s.exported?.name;
        if (local) names.add(local);
      }
    } else if (stmt.type === 'ExportDefaultDeclaration') {
      const d = stmt.declaration;
      if (d.type === 'FunctionDeclaration' || d.type === 'FunctionExpression' || d.type === 'ArrowFunctionExpression') {
        if (d.body) bodies.push({ name: d.id?.name ?? 'default', body: d.body });
      } else if (d.type === 'Identifier') names.add(d.name);
    }
  }
  for (const n of names) {
    const f = decls.get(n);
    if (f && f.body) bodies.push({ name: n, body: f.body });
  }
  return bodies;
}

function markObjects(node, seen) {
  if (node.type === 'ObjectExpression') seen.add(node);
  for (const k of Object.keys(node)) {
    if (OMIT.has(k)) continue;
    const v = node[k];
    if (v && typeof v === 'object') {
      if (Array.isArray(v)) for (const x of v) if (x && typeof x === 'object' && x.type) markObjects(x, seen);
      else if (v.type) markObjects(v, seen);
    }
  }
}

function collectKeys(obj, anchor, prefix, depth, file, out) {
  if (depth > 8) return;
  for (const p of obj.properties) {
    if (p.type === 'SpreadElement') continue;
    let name, value = null;
    if (p.type === 'ObjectProperty') { name = propName(p.key); value = p.value; }
    else if (p.type === 'ObjectMethod') name = propName(p.key);
    if (!name) continue;
    const full = prefix ? prefix + '.' + name : anchor + '.' + name;
    out.push({ path: full, prop: name, file, line: p.loc?.start?.line ?? 0 });
    if (value && value.type === 'ObjectExpression') collectKeys(value, anchor, full, depth + 1, file, out);
  }
}

// 导出函数主体层的 return 语句；不下钻嵌套函数体（ObjectMethod 内 return 不算主产出面）
function topLevelReturns(root, out) {
  const stack = [root];
  while (stack.length) {
    const n = stack.pop();
    if (!n || typeof n !== 'object') continue;
    if (Array.isArray(n)) { for (const x of n) stack.push(x); continue; }
    if (typeof n.type !== 'string') continue;
    if (n.type === 'ReturnStatement') { out.push(n); continue; }
    if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' ||
        n.type === 'ArrowFunctionExpression' || n.type === 'ObjectMethod' ||
        n.type === 'ClassMethod' || n.type === 'ClassDeclaration') continue;
    for (const k of Object.keys(n)) {
      if (OMIT.has(k)) continue;
      const v = n[k];
      if (v && typeof v === 'object') stack.push(v);
    }
  }
}

// 遍历但不下钻函数体（用于收集主体层的视图投影调用）
function visitNoFn(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const x of node) visitNoFn(x, fn); return; }
  if (typeof node.type === 'string') {
    fn(node);
    if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' ||
        node.type === 'ArrowFunctionExpression' || node.type === 'ObjectMethod' ||
        node.type === 'ClassMethod') return;
  }
  for (const k of Object.keys(node)) {
    if (OMIT.has(k)) continue;
    const v = node[k];
    if (v && typeof v === 'object') visitNoFn(v, fn);
  }
}

// 按变量名找初始化表达式（含赋值），用于「赋给变量后再 return」
function findVarInit(body, name) {
  let init = null;
  visit(body, (n) => {
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === name && n.init) init = n.init;
    else if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && n.left.name === name) init = n.right;
  });
  return init;
}

function emitObj(obj, ctx) {
  const { anchor, file, out, handled } = ctx;
  if (handled.has(obj)) return;
  handled.add(obj);
  markObjects(obj, handled); // 嵌套对象已由 collectKeys 递归产出，避免重复
  collectKeys(obj, anchor, '', 0, file, out);
}

const PROJECTION_CALLS = new Set(['map', 'flatMap']);

// 从返回值表达式递归收集对象字面量；普通调用参数（选项对象）不下钻
function collectFromExpr(expr, ctx) {
  if (!expr || ctx.depth > 10) return;
  const next = (e) => collectFromExpr(e, { ...ctx, depth: ctx.depth + 1 });
  switch (expr.type) {
    case 'ObjectExpression': emitObj(expr, ctx); break;
    case 'Identifier': {
      if (ctx.handled.has(expr)) break;
      const init = findVarInit(ctx.body, expr.name);
      if (init && init !== expr) { ctx.handled.add(expr); next(init); }
      break;
    }
    case 'AwaitExpression': next(expr.argument); break;
    case 'ConditionalExpression': next(expr.consequent); next(expr.alternate); break;
    case 'LogicalExpression': next(expr.left); next(expr.right); break;
    case 'SequenceExpression': expr.expressions.forEach(next); break;
    case 'ArrayExpression': expr.elements.forEach(next); break;
    case 'CallExpression':
      for (const arg of expr.arguments) {
        if (arg.type === 'ArrowFunctionExpression' || arg.type === 'FunctionExpression') next(arg.body);
      }
      break;
    case 'ArrowFunctionExpression':
    case 'FunctionExpression':
      if (expr.body.type === 'ObjectExpression') emitObj(expr.body, ctx);
      else if (expr.body.type === 'BlockStatement') {
        const rs = [];
        topLevelReturns(expr.body, rs);
        for (const r of rs) next(r.argument);
      }
      break;
    default: break;
  }
}

// 视图投影字面量：主体层 .map/.flatMap(...) 箭头返回的对象字面量（query.js 那类）
function collectProjections(body, ctx) {
  visitNoFn(body, (n) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression') return;
    if (!PROJECTION_CALLS.has(n.callee.property?.name)) return;
    for (const arg of n.arguments) {
      if (arg.type !== 'ArrowFunctionExpression' && arg.type !== 'FunctionExpression') continue;
      if (arg.body.type === 'ObjectExpression') emitObj(arg.body, ctx);
      else if (arg.body.type === 'BlockStatement') {
        const rs = [];
        topLevelReturns(arg.body, rs);
        for (const r of rs) if (r.argument?.type === 'ObjectExpression') emitObj(r.argument, ctx);
      }
    }
  });
}

const produced = [];
const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.js']);
for (const file of srcFiles) {
  let ast;
  try { ast = astOf(file); } catch (e) { console.log('  PARSE-SKIP ' + path.relative(ROOT, file) + ' : ' + e.message); continue; }
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  for (const { name, body } of exportedBodies(ast)) {
    const ctx = { anchor: name, file: rel, out: produced, handled: new Set(), body, depth: 0 };
    const returns = [];
    topLevelReturns(body, returns);
    for (const r of returns) collectFromExpr(r.argument, ctx);
    collectProjections(body, ctx);
  }
}

// ---- 消费面（src / tests 分开）----
function consumption(files) {
  const map = new Map();
  for (const file of files) {
    let ast;
    try { ast = astOf(file); } catch { continue; }
    visit(ast, (n) => {
      if (n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') {
        const p = n.property;
        let name = null;
        if (!n.computed && p.type === 'Identifier') name = p.name;
        else if (n.computed && p.type === 'StringLiteral') name = String(p.value);
        if (name) bump(map, name);
      } else if (n.type === 'ObjectPattern') {
        for (const p of n.properties) {
          if (p.type === 'RestElement') continue;
          if (p.type === 'ObjectProperty') { const name = propName(p.key); if (name) bump(map, name); }
        }
      }
    });
  }
  return map;
}
const srcCount = consumption(walkFiles(path.join(ROOT, 'src'), ['.js', '.vue']));
const testCount = consumption(walkFiles(path.join(ROOT, 'tests'), ['.js']));

// ---- 判定 ----
const zero = [], testOnly = [];
for (const k of produced) {
  const s = srcCount.get(k.prop) ?? 0;
  const t = testCount.get(k.prop) ?? 0;
  const row = { path: k.path, prop: k.prop, file: k.file, line: k.line, src: s, tests: t };
  if (s === 0 && t === 0) zero.push(row);
  else if (s === 0 && t > 0) testOnly.push(row);
}

const srcTotal = [...srcCount.values()].reduce((a, b) => a + b, 0);
const testTotal = [...testCount.values()].reduce((a, b) => a + b, 0);
console.log(`扫描产出面 src .js ${srcFiles.length} 文件 / 消费面 src .js+.vue ${walkFiles(path.join(ROOT, 'src'), ['.js', '.vue']).length} 文件 / tests .js ${walkFiles(path.join(ROOT, 'tests'), ['.js']).length} 文件`);
console.log(`产出键路径 ${produced.length} 条 / 唯一属性名 ${new Set(produced.map((k) => k.prop)).size} 个`);
console.log(`消费读点 src ${srcTotal} / tests ${testTotal}（按属性名全局计数，不归因对象）`);
console.log(`判定：ZERO_READER ${zero.length} / TEST_ONLY ${testOnly.length} / 通过 ${produced.length - zero.length - testOnly.length}`);
for (const r of zero) console.log(`  ZERO_READER ${r.path}  (${r.file}:${r.line})  src=${r.src} tests=${r.tests}`);
for (const r of testOnly) console.log(`  TEST_ONLY  ${r.path}  (${r.file}:${r.line})  src=${r.src} tests=${r.tests}`);
if (zero.length) {
  console.log(`FAIL ZERO-READER hits=${zero.length}`);
  process.exitCode = 1;
} else {
  console.log(`PASS ZERO-READER keys=${produced.length}`);
}

console.log('SR12_FACTORY_KEYS='+JSON.stringify(produced.filter(k=>['src/server/waterfall/snapshot.js','src/server/waterfall/view.js'].includes(k.file))));
console.log('SR12_DELETED_KEYS_PRESENT='+JSON.stringify(produced.filter(k=>['currentHead','currentSnapshot'].includes(k.prop))));
