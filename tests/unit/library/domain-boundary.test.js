// 静态结构断言：裁定三（library 域不得含任何网络逻辑）与 575(2)（不注册文件系统持续监听）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const LIBRARY_DIR = path.join(ROOT, 'src', 'server', 'library');

function librarySources() {
  return fs.readdirSync(LIBRARY_DIR).filter((f) => f.endsWith('.js'));
}

function readAll() {
  return librarySources().map((f) => ({ file: f, text: fs.readFileSync(path.join(LIBRARY_DIR, f), 'utf8') }));
}

test('裁定三 library 域无任何网络逻辑（静态 import / 调用扫描）', () => {
  const NET = /node:https?\b|\bnet\b|\bfetch\s*\(|http-get|\bXMLHttpRequest\b|\bWebSocket\b|https?:\/\//;
  for (const { file, text } of readAll()) {
    assert.equal(NET.test(text), false, `${file} 不得含网络逻辑`);
  }
  // 反向确认：扫描器确实覆盖到全部库域文件（防止空扫描空通过）。
  assert.ok(librarySources().length >= 9);
});

test('575 不注册文件系统持续监听（监听注册枚举为空）', () => {
  const WATCH = /\.watch\s*\(|watchFile\s*\(|fs\.watch|watcher/i;
  for (const { file, text } of readAll()) {
    assert.equal(WATCH.test(text), false, `${file} 不得注册文件监听`);
  }
});

test('585 浏览/渲染路径不发起存在性检查（调用链断言）', () => {
  // verifyPresence 的唯一调用方：组合根启动（main.js）与手动刷新端点（routes.js）。
  const main = fs.readFileSync(path.join(ROOT, 'src', 'server', 'main.js'), 'utf8');
  const routes = fs.readFileSync(path.join(ROOT, 'src', 'server', 'library', 'routes.js'), 'utf8');
  assert.match(main, /verifyPresence/);
  assert.match(routes, /verifyPresence/);
  // web 展示层不得引用存在性核查。
  const webDir = path.join(ROOT, 'src', 'web');
  const hits = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.vue$|\.js$/.test(e.name) && /verifyPresence|presence\.js/.test(fs.readFileSync(full, 'utf8'))) hits.push(full);
    }
  };
  walk(webDir);
  assert.deepEqual(hits, []);
});
