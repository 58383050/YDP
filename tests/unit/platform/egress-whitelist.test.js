// §5.3 出网白名单守卫（工程守卫，只证模块依赖，不作裁定三的通过条件）。
// 服务端唯一出网点 platform/http-get.js 的调用方固定：本批只有 account-health/probe-runner.js；
// identity/identify.js 属 M5、尚未落盘；B06 下载器在 B06 加入此表。
// 非空扫描（防止「无文件时的空通过」），并顺带静态核验前端只允许同源 /api 相对请求（§5.3 档位表）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const WEB = path.join(ROOT, 'src', 'web');

const EGRESS_WHITELIST = new Set([
  'src/server/account-health/probe-runner.js',
  'src/server/identity/identify.js', // M5 首个消费者，尚未落盘
  // B02（方案卷一 §1.1 调用方列；随里程碑落盘逐批登记）：
  'src/server/platform/accounts/login.js', // 登录会话验证（§11 行 1—3）
  'src/server/platform/adapters/pixiv.js', // 取数面（§11 行 5/6/13）
  'src/server/platform/adapters/yandere.js', // Moebooru 家族唯一解析（§11 行 7/9；konachan 经此复用）
  'src/server/platform/adapters/danbooru.js', // 取数面（§11 行 8）
  'src/server/platform/adapters/registry.js', // 验收流水线（§11 行 12）
  'src/server/platform/network-health.js', // 线路验证（§11 行 11）
  // r5 B1：端口资格探测改经 login.verifySession（login.js 既有白名单）发起，组合根不再注入
  // http-get——main.js 移出白名单；出网调用方集合以扫描结果为准。
  // M4/M5：port-pool 消费方 refresh.js、works/backfill.js、works/metadata.js 经 refresh 接线后登记
  // B04（方案 §2.4/§3.3）：抓取引擎登记（M1）。crawl/port-observer.js 属 M3、随其里程碑登记。
  'src/server/crawl/engine.js',
]);

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

function importersOfHttpGet() {
  const re = /(?:from\s*['"]|import\s*['"])([^'"]*http-get\.js)['"]/;
  const hits = [];
  for (const f of walk(path.join(ROOT, 'src'), ['.js'])) {
    if (re.test(fs.readFileSync(f, 'utf8'))) hits.push(rel(f));
  }
  return hits;
}

test('§5.3 出网白名单：只有登记过的调用方 import platform/http-get.js', () => {
  const hits = importersOfHttpGet();
  assert.ok(hits.length > 0, '扫描非空，防止空通过');
  assert.ok(hits.includes('src/server/account-health/probe-runner.js'), '本批探活调用方已落盘');
  for (const h of hits) {
    assert.ok(EGRESS_WHITELIST.has(h), `${h} 不在出网白名单（§5.3）`);
  }
});

test('裁定三 前端展示层无绝对外部 URL 与其他网络 API；fetch/EventSource 只允许同源 /api 相对路径（静态扫描）', () => {
  // §5.3 档位表：自动行为只读本地 /api；来源主页外链是 <a href> 导航、不是抓取，URL 取自本地记录。
  // M3 前端首个消费者落地后，守卫从「无网络逻辑」收紧为「仅 fetch('/api/…') 相对路径字面量」：
  // 绝对 URL / XHR / WebSocket / http-get 一律禁止；fetch 首参必须是 '/api/' 开头的字符串字面量。
  // r5（SR-M3-B13）：新增既有 §5.2 SSE 消费（EventSource），同口径纳入守卫——首参必须是
  // '/api/' 开头的字符串字面量（同源相对路径，CSP connect-src 'self' 允许），不出现第二推送面。
  const files = walk(WEB, ['.js', '.vue']);
  assert.ok(files.length > 0, '扫描非空');
  const BANNED = /XMLHttpRequest|WebSocket|http-get|https?:\/\//;
  const FETCH_ALL = /\bfetch\s*\(/g;
  const FETCH_API_LITERAL = /\bfetch\s*\(\s*['"`]\/api\//g;
  const ES_ALL = /\bnew\s+EventSource\s*\(/g;
  const ES_API_LITERAL = /\bnew\s+EventSource\s*\(\s*['"`]\/api\//g;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    assert.equal(
      BANNED.test(text),
      false,
      `${rel(f)} 不得含绝对外部 URL 或其他网络 API（外链只能是 a[href] 导航）`,
    );
    assert.equal(
      (text.match(FETCH_ALL) ?? []).length,
      (text.match(FETCH_API_LITERAL) ?? []).length,
      `${rel(f)} 的 fetch 只允许以 '/api/…' 相对路径字面量发起（§5.3 只读本地 /api）`,
    );
    assert.equal(
      (text.match(ES_ALL) ?? []).length,
      (text.match(ES_API_LITERAL) ?? []).length,
      `${rel(f)} 的 EventSource 只允许订阅 '/api/…' 相对路径字面量（§5.2 单条 SSE 流）`,
    );
  }
});

test('§5.3 platform/http-get.js 自身不含任何产品判定（只做出网观测采集）', () => {
  const text = fs.readFileSync(path.join(ROOT, 'src', 'server', 'platform', 'http-get.js'), 'utf8');
  assert.doesNotMatch(text, /writeBinding|recordTrusted404|resolveIssue|classifyObservation|probe-plan/);
});
