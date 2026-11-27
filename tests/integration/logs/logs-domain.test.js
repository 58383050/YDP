// 日志域集成（seq 827/828/1104/825-2；真库真 HTTP，非 mock）。
// 覆盖：1104 逐类持久化（唯一写者 journal 同表）＋前端异常采集→传输→脱敏→持久化链
// （error-report 真实逻辑经真实 /api/logs/ui）＋ 828 脱敏诊断包导出与审计留存 ＋
// 825-2 日志清理不影响长期管理记录（platform/fact-journal 保持独立，P3）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { createJournal } from '../../../src/server/logs/journal.js';
import { createLogQuery } from '../../../src/server/logs/query.js';
import { createDiagnostics } from '../../../src/server/logs/diagnostics.js';
import { createLogRoutes } from '../../../src/server/logs/routes.js';
import { createErrorReport } from '../../../src/web/shell/error-report.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { listenFree } from '../_listen.js';

let n = 1700000000000;
const clock = () => (n += 1);

async function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-m2-logs-'));
  const db = openDatabase(path.join(dir, 'logs.db'));
  migrate(db);
  const journal = createJournal({ db, clock });
  // 825/E3：查询同保留窗口径（时钟注入与生产组合根同源）。
  const query = createLogQuery({ db, clock });
  const diagnostics = createDiagnostics({ journal, query, clock, taskStatusOf: () => [] });
  const routes = createLogRoutes({ journal, query, diagnostics });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, journal, query, diagnostics, base: `http://127.0.0.1:${port}`, dir };
}

const rows = (db) => db.prepare('SELECT * FROM log_entry ORDER BY id').all();

test('1104 逐类持久化载体：crawl/task/port/platform/ui 各类经唯一写者 journal 同表落账（生产写者接线随各域批次，报告 §5 欠账登记）', async (t) => {
  const { db, journal } = await setup(t);
  for (const [category, message] of [
    ['crawl', '完整错误日志：轮次 1 启动登记'],
    ['task', '结构化抓取结果：任务 9 排除原因=未过门槛'],
    ['port', '请求诊断：端口 7913 出口观测完成'],
    ['platform', '登录事实：会话校验通过'],
    ['ui', '前端异常：TypeError at AppBar'],
  ]) {
    journal.append({ category, level: 'error', message, detail: { seq: 1104 } });
  }
  const stored = rows(db);
  assert.deepEqual(
    stored.map((r) => r.category),
    ['crawl', 'task', 'port', 'platform', 'ui'],
    '逐类持久化（同一 log_entry 存储，827/828/1104 同源）',
  );
  for (const row of stored) assert.match(row.message, /./);
});

test('1104 前端异常采集→传输→脱敏→持久化链：error-report 缓冲批量 POST /api/logs/ui，服务端唯一脱敏器后落库', async (t) => {
  const { db, base } = await setup(t);
  const sent = [];
  const report = createErrorReport({
    send: (batch) => {
      sent.push(batch);
      return fetch(`${base}/api/logs/ui`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entries: batch }),
      });
    },
    flushSize: 4,
  });
  // 三源统一入口：window.onerror 形态 / unhandledrejection 形态 / Vue errorHandler 形态。
  report.capture('error', ' boom at token=abc123 ', { source: 'app.js', lineno: 12, colno: 3 });
  report.capture('unhandledrejection', 'promise rejected: password=letmein', null);
  report.capture('vue', 'render failed', { info: 'AppBar render' });
  // 缓冲批量：不满批不直发。
  assert.equal(sent.length, 0);
  assert.equal(report.pending(), 3);
  // 满批触发批量上报（第 4 条到达即整批发出）。
  await report.capture('error', 'fourth buffered error', null);
  assert.equal(sent.length, 1, '满批一次性批量上报');
  assert.equal(sent[0].length, 4);
  // 载荷只含异常摘要与位置信息，不拼装原始对象。
  assert.deepEqual(
    Object.keys(sent[0][0]).sort(),
    ['at', 'kind', 'location', 'message'],
    '载荷字段仅摘要与位置',
  );
  const stored = rows(db).filter((r) => r.category === 'ui');
  assert.equal(stored.length, 4, '前端异常逐条持久化（同表同保留）');
  // E2 字段契约读回：发送/接收同一组字段（kind/message/location/at），kind/location/at 入 detail_json 可读回。
  const [first] = stored;
  const readback = JSON.parse(first.detail_json);
  assert.equal(readback.kind, 'error');
  assert.deepEqual(readback.location, { source: 'app.js', lineno: 12, colno: 3 });
  assert.equal(typeof readback.at, 'number', 'kind/location/at 同一契约可读回');
  const whole = JSON.stringify(stored);
  assert.equal(whole.includes('abc123'), false, '脱敏在服务端唯一实现内完成');
  assert.equal(whole.includes('letmein'), false);
  assert.equal(whole.includes('render failed'), true, '非敏感摘要完整保留');
});

test('1104（E2）装配后真实入口：install→onerror→pagehide 强制 flush→POST /api/logs/ui→log_entry 落库，kind/location/at 均可读回', async (t) => {
  const { db, base } = await setup(t);
  const listeners = {};
  const target = {
    addEventListener: (type, fn) => {
      (listeners[type] ??= []).push(fn);
    },
  };
  const report = createErrorReport({
    send: (batch) =>
      fetch(`${base}/api/logs/ui`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entries: batch }),
      }),
    flushSize: 5,
  });
  report.install(target);
  // 真实 onerror 回调形态触发；缓冲未满只入缓冲（无直发）。
  target.onerror('boom: token=abc123', 'app.js', 12, 3);
  assert.equal(report.pending(), 1, '缓冲未满不直发');
  // 生命周期强制 flush（pagehide）：少量异常也有发出路径（E2）。
  listeners.pagehide[0]();
  assert.equal(report.pending(), 0, 'pagehide 即整批发出');
  // 落库是异步 fetch，轮询至行出现。
  let stored;
  for (let i = 0; i < 50 && !(stored = rows(db).find((r) => r.category === 'ui')); i += 1) {
    await new Promise((r) => setTimeout(r, 10));
  }
  assert.ok(stored, '装配后真实入口走通到 log_entry 落库');
  const readback = JSON.parse(stored.detail_json);
  assert.equal(readback.kind, 'error');
  assert.deepEqual(readback.location, { source: 'app.js', lineno: 12, colno: 3 });
  assert.equal(typeof readback.at, 'number');
  assert.equal(stored.message.includes('abc123'), false, '脱敏在服务端唯一实现内完成');
});

test('826 反例（E1/R2-B1）：多 Cookie 项+Basic+Proxy-Authorization 经 append 落库与 exportPackage 导出两处 0 命中原始凭据', async (t) => {
  const { db, base, journal } = await setup(t);
  const sample =
    'Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO; theme=SYNTHETIC_THREE ' +
    'Authorization: Basic SYNTHETIC_BASE64 Proxy-Authorization: Basic SYNTHETIC_PROXY\n' +
    'Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"\n' +
    'Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D';
  // R2-B1（二审 r2）：既有 13 类形态之外，补两处真实泄漏样本——
  // ①结构化 detail 键 api_key 原样落库；②带空格引号密码后半段残留。
  journal.append({
    category: 'platform',
    level: 'error',
    message: `${sample}\ntask=42 password="P1 P2"`,
    detail: { note: sample, api_key: 'M2R2_STRUCT_APIKEY' },
  });
  const secrets = [
    'SYNTHETIC_ONE', 'SYNTHETIC_TWO', 'SYNTHETIC_THREE', 'SYNTHETIC_BASE64', 'SYNTHETIC_PROXY',
    'RESPVAL', 'NONCEVAL', 'SYNTH_A', 'SYNTH_B', 'SYNTH_C', 'SYNTH_D',
    'M2R2_STRUCT_APIKEY', 'P1', 'P2',
  ];
  // 真路径 1：append 落库后查库。
  const stored = rows(db).find((r) => r.category === 'platform');
  const dbWhole = JSON.stringify(stored);
  for (const secret of secrets) {
    assert.equal(dbWhole.includes(secret), false, `落库 0 命中原始凭据：${secret}`);
  }
  // 真路径 2：POST /api/logs/export 导出 JSON。
  const pkg = await (await fetch(`${base}/api/logs/export`, { method: 'POST' })).json();
  const exportWhole = JSON.stringify(pkg);
  for (const secret of secrets) {
    assert.equal(exportWhole.includes(secret), false, `导出 0 命中原始凭据：${secret}`);
  }
});

test('825/828（E3）：查询与首次导出遵守同一 30 天窗口——31 天前行 GET 不含、首次导出不含、导出后行已删', async (t) => {
  const { db, base } = await setup(t);
  const DAY = 24 * 60 * 60 * 1000;
  // 31 天前写入 1 条日志（真实写入路径＝journal 唯一写者）。
  const oldJournal = createJournal({ db, clock: () => 1700000000000 - 31 * DAY });
  oldJournal.append({ category: 'crawl', level: 'info', message: '超窗旧行', detail: null });
  assert.equal(rows(db).length, 1);
  // GET /api/logs（查询同窗）：不含超窗行。
  const visible = await (await fetch(`${base}/api/logs`)).json();
  assert.equal(visible.some((r) => r.message === '超窗旧行'), false, '查询只见保留窗内行（E3）');
  // POST /api/logs/export 首次导出：先按窗口清理（复用 journal.purge）再读——不含超窗行。
  const pkg = await (await fetch(`${base}/api/logs/export`, { method: 'POST' })).json();
  assert.equal(JSON.stringify(pkg).includes('超窗旧行'), false, '首次导出即不含超 30 天旧行（E3）');
  assert.equal(rows(db).some((r) => r.message === '超窗旧行'), false, '导出后库内该行已删（先清后读）');
});

test('828 手动导出脱敏诊断包：30 天窗全量、脱敏复核、导出动作落审计记录', async (t) => {
  const { db, base, journal } = await setup(t);
  journal.append({ category: 'crawl', level: 'info', message: '轮次事实 secret=do-not-leak', detail: { inner: 'ok' } });
  const res = await fetch(`${base}/api/logs/export`, { method: 'POST' });
  assert.equal(res.status, 200);
  const pkg = await res.json();
  assert.equal(pkg.entries.length, 1);
  assert.equal(JSON.stringify(pkg.entries).includes('do-not-leak'), false, '导出经唯一脱敏实现复核');
  assert.equal(pkg.entries[0].message.includes('轮次事实'), true, '真实后台日志保留（828-1）');
  const audit = rows(db).find((r) => r.message === '诊断包导出');
  assert.ok(audit, '导出动作本身落审计记录（必要审核证据）');
  assert.equal(audit.category, 'ui');
});

test('827 GET /api/logs 可搜索：q 对 message 与 detail 全文包含、category 精确过滤', async (t) => {
  const { base, journal } = await setup(t);
  journal.append({ category: 'crawl', level: 'info', message: '轮次 12 完成', detail: { roundId: 12 } });
  journal.append({ category: 'ui', level: 'error', message: '前端异常渲染失败', detail: null });
  const all = await (await fetch(`${base}/api/logs`)).json();
  assert.equal(all.length, 2);
  const hitMsg = await (await fetch(`${base}/api/logs?q=%E8%BD%AE%E6%AC%A1`)).json(); // “轮次”
  assert.equal(hitMsg.length, 1);
  assert.equal(hitMsg[0].message, '轮次 12 完成');
  const hitDetail = await (await fetch(`${base}/api/logs?q=roundId`)).json();
  assert.equal(hitDetail.length, 1, 'detail_json 也参与搜索');
  const byCategory = await (await fetch(`${base}/api/logs?category=ui`)).json();
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].category, 'ui');
});

test('825-2 日志清理不影响长期管理记录：30 天清理只及 log_entry，platform 事实日志独立不受损', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-m2-facts-'));
  const factsFile = path.join(dir, 'platform-facts.jsonl');
  const factJournal = createFactJournal({ file: factsFile });
  factJournal.append({ type: 'recovery_event', platform: 'P', accountUid: 'u1' });
  const db = openDatabase(path.join(dir, 'logs.db'));
  migrate(db);
  // 旧日志 + 远期时钟清理。
  const oldJournal = createJournal({ db, clock: () => 1700000000000 - 40 * 24 * 60 * 60 * 1000 });
  oldJournal.append({ category: 'crawl', level: 'info', message: '旧行', detail: null });
  const future = createJournal({ db, clock: () => 1700000000000 + 40 * 24 * 60 * 60 * 1000 });
  future.append({ category: 'crawl', level: 'info', message: '新行', detail: null });
  future.purge({ now: 1700000000000 + 40 * 24 * 60 * 60 * 1000 });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM log_entry').get().n, 1, '30 天清理只及日志表');
  const facts = fs.readFileSync(factsFile, 'utf8');
  assert.match(facts, /recovery_event/, '长期管理记录（platform 事实日志）完好无损');
  db.close();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});
