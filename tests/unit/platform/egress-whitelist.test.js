// §5.3 出网白名单守卫（工程守卫，只证模块依赖，不作裁定三的通过条件）。
// 服务端唯一出网点 platform/http-get.js 的调用方固定；identity 域的主页取页在
// identity/input-resolve.js（B12 M6 起；identify.js 只做端点解包与落库，不再直连）。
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
  // B12 M6（seq 835）：八种等价输入的主页分支取页（作品/编号类输入经适配器，不直连本通道）。
  'src/server/identity/input-resolve.js',
  // B02（方案卷一 §1.1 调用方列；随里程碑落盘逐批登记）：
  'src/server/platform/accounts/login.js', // 登录会话验证（§11 行 1—3）
  'src/server/platform/adapters/pixiv.js', // 取数面（§11 行 5/6/13）
  'src/server/platform/adapters/yandere.js', // Moebooru 家族唯一解析（§11 行 7/9）
  'src/server/platform/adapters/danbooru.js', // 取数面（§11 行 8）
  'src/server/platform/adapters/registry.js', // 验收流水线（§11 行 12）
  'src/server/platform/network-health.js', // 线路验证（§11 行 11）
  // r5 B1：端口资格探测改经 login.verifySession（login.js 既有白名单）发起，组合根不再注入
  // http-get——main.js 移出白名单；出网调用方集合以扫描结果为准。
  // M4/M5：port-pool 消费方 refresh.js、works/backfill.js、works/metadata.js 经 refresh 接线后登记
  // B04（方案 §2.4/§3.3）：抓取引擎登记（M1）。crawl/port-observer.js 属 M3、随其里程碑登记。
  'src/server/crawl/engine.js',
  // B04 M3（方案 §8.6/§11 P8）：端口出口观测（seq 239 登记链）——经既有 http-get 以
  // egress:{kind:'port'} 逐候选口做一次公网出口回显（echoUrl 组合根注入）；每批登记同法。
  'src/server/crawl/port-observer.js',
  'src/server/platform/site-node.js',
  'src/server/platform/site-ports.js',
  // B05 M4（方案 §5.2）：预览高清取图——候选 URL 只由适配器既有方法解析，字节只经本通道
  // 出网（binary 读法）；不写库、不写盘、不改正式选源。
  'src/server/preview/hd.js',
  // B06 M1：正式原图取件（seq 716 原始字节），经唯一出网点 binary 读法；不写库、不改格式。
  'src/server/download/transfer.js',
  // B06 M3：普通封面缺失时远端取图（seq 742/750），经唯一出网点 binary 读法。
  'src/server/cover/fetcher.js',
  'src/server/misc-search/iqdb.js', // 1098：IQDB 图片或 URL 查询经同一传输边界。
  'src/server/wiring/platform-clients.js',
  'src/server/wiring/startup-identity.js', // 1098：启动发现解短链与核验候选图，经唯一出网点。
  'src/server/wiring/startup-artist-rename.js', // B12 M3：组合根装配 R-07 探测入口（唯一出网点经本白名单登记）。
  'src/server/wiring/download-domain.js', // B12 M5：组合根装配 946 作品级存在性探测（唯一出网点经本白名单登记）。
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
  // 动态同源地址的唯一例外：预览取图的地址由 hdUrlOf 产出（'/api/preview/hd/…' 同源相对路径），
  // 静态扫描改为「该文件唯一一次 fetch 的实参必须是 hdUrlOf(card) 的结果」，不放开其他动态地址。
  const DYNAMIC_SAME_ORIGIN = new Map([
    ['src/web/waterfall/PreviewImage.vue', 'const target = hdUrlOf(card);'],
  ]);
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
    const fetchCount = (text.match(FETCH_ALL) ?? []).length;
    const dynamicMarker = DYNAMIC_SAME_ORIGIN.get(rel(f));
    if (dynamicMarker) {
      assert.equal(fetchCount, 1, `${rel(f)} 只允许一次预览取图 fetch`);
      assert.ok(
        text.includes(dynamicMarker),
        `${rel(f)} 唯一 fetch 的地址必须由 hdUrlOf 构造（同源 /api/preview/hd，§5.3）`,
      );
    } else {
      assert.equal(
        fetchCount,
        (text.match(FETCH_API_LITERAL) ?? []).length,
        `${rel(f)} 的 fetch 只允许以 '/api/…' 相对路径字面量发起（§5.3 只读本地 /api）`,
      );
    }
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
