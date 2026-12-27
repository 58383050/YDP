// 日志域进程/HTTP 黑盒集成（seq 825/826/827/828/1104；真服务进程 + 真 HTTP + SQLite）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { createErrorReport } from '../../../src/web/shell/error-report.js';

const DAY = 24 * 60 * 60 * 1000;
const getServer = createSharedServer(before, after);

function clearLogs(srv) {
  const db = srv.openDb();
  db.exec('DELETE FROM log_entry');
  db.close();
}

function allLogRows(srv) {
  const db = srv.openDb({ readOnly: true });
  const rows = db.prepare('SELECT * FROM log_entry ORDER BY id').all();
  db.close();
  return rows;
}

test('1104 前端异常采集→传输→脱敏→持久化链：error-report 缓冲批量 POST /api/logs/ui 并落库脱敏', async () => {
  const srv = getServer();
  clearLogs(srv);
  const sent = [];
  const report = createErrorReport({
    send: (batch) => {
      sent.push(batch);
      return fetch(`${srv.baseUrl}/api/logs/ui`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entries: batch }),
      });
    },
    flushSize: 4,
  });

  report.capture('error', ' boom at token=abc123 ', { source: 'app.js', lineno: 12, colno: 3 });
  report.capture('unhandledrejection', 'promise rejected: password=letmein', null);
  report.capture('vue', 'render failed', { info: 'AppBar render' });
  assert.equal(sent.length, 0);
  assert.equal(report.pending(), 3);

  await report.capture('error', 'fourth buffered error', null);
  assert.equal(sent.length, 1, '满批一次性批量上报');
  assert.equal(sent[0].length, 4);
  assert.deepEqual(Object.keys(sent[0][0]).sort(), ['at', 'kind', 'location', 'message']);

  const stored = allLogRows(srv).filter((r) => r.category === 'ui');
  assert.equal(stored.length, 4);
  const readback = JSON.parse(stored[0].detail_json);
  assert.equal(readback.kind, 'error');
  assert.deepEqual(readback.location, { source: 'app.js', lineno: 12, colno: 3 });
  assert.equal(typeof readback.at, 'number');

  const whole = JSON.stringify(stored);
  assert.equal(whole.includes('abc123'), false, '脱敏在服务端完成');
  assert.equal(whole.includes('letmein'), false);
  assert.equal(whole.includes('render failed'), true);

  // 非法输入返回 400。
  assert.equal((await srv.request('POST', '/api/logs/ui', { entries: 'bad' })).status, 400);
  assert.equal((await srv.request('POST', '/api/logs/ui', { entries: [{ message: '' }] })).status, 400);
});

test('1104（E2）install→onerror→pagehide 强制 flush→POST /api/logs/ui→log_entry 落库', async () => {
  const srv = getServer();
  clearLogs(srv);
  const listeners = {};
  const target = {
    addEventListener: (type, fn) => {
      (listeners[type] ??= []).push(fn);
    },
  };
  const report = createErrorReport({
    send: (batch) =>
      fetch(`${srv.baseUrl}/api/logs/ui`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entries: batch }),
      }),
    flushSize: 5,
  });
  report.install(target);
  target.onerror('boom: token=abc123', 'app.js', 12, 3);
  assert.equal(report.pending(), 1);
  listeners.pagehide[0]();
  assert.equal(report.pending(), 0);

  let stored;
  for (let i = 0; i < 60 && !(stored = allLogRows(srv).find((r) => r.category === 'ui')); i += 1) {
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.ok(stored);
  const readback = JSON.parse(stored.detail_json);
  assert.equal(readback.kind, 'error');
  assert.deepEqual(readback.location, { source: 'app.js', lineno: 12, colno: 3 });
  assert.equal(typeof readback.at, 'number');
  assert.equal(stored.message.includes('abc123'), false);
});

test('826 反例（E1/R2-B1）：多 Cookie + Basic + Proxy-Authorization + Digest + 引号密码与 api_key 落库及导出 0 命中', async () => {
  const srv = getServer();
  clearLogs(srv);
  const sample =
    'Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO; theme=SYNTHETIC_THREE ' +
    'Authorization: Basic SYNTHETIC_BASE64 Proxy-Authorization: Basic SYNTHETIC_PROXY\n' +
    'Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"\n' +
    'Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D';

  const postRes = await srv.request('POST', '/api/logs/ui', {
    entries: [{
      kind: 'error',
      message: `${sample}\ntask=42 password="P1 P2"`,
      location: { note: sample, api_key: 'M2R2_STRUCT_APIKEY' },
      at: Date.now(),
    }],
  });
  assert.equal(postRes.status, 200);

  const secrets = [
    'SYNTHETIC_ONE', 'SYNTHETIC_TWO', 'SYNTHETIC_THREE', 'SYNTHETIC_BASE64', 'SYNTHETIC_PROXY',
    'RESPVAL', 'NONCEVAL', 'SYNTH_A', 'SYNTH_B', 'SYNTH_C', 'SYNTH_D',
    'M2R2_STRUCT_APIKEY', 'P1', 'P2',
  ];

  const dbWhole = JSON.stringify(allLogRows(srv));
  for (const secret of secrets) {
    assert.equal(dbWhole.includes(secret), false, `落库 0 命中原始凭据：${secret}`);
  }

  const exported = await srv.request('POST', '/api/logs/export');
  assert.equal(exported.status, 200);
  const exportWhole = JSON.stringify(exported.body);
  for (const secret of secrets) {
    assert.equal(exportWhole.includes(secret), false, `导出 0 命中原始凭据：${secret}`);
  }
});

test('825/828（E3）与 825-2：30 天窗口过滤与清理，保留独立 platform-facts.jsonl，导出落审计记录', async () => {
  const srv = getServer();
  clearLogs(srv);
  const factsFile = path.join(srv.dataDir, 'platform-facts.jsonl');
  fs.appendFileSync(factsFile, `${JSON.stringify({ type: 'recovery_event', platform: 'P', accountUid: 'u1' })}\n`, 'utf8');

  const now = Date.now();
  const db = srv.openDb();
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now - 31 * DAY, 'crawl', 'info', '超窗旧行', null);
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now - 1000, 'crawl', 'info', '轮次事实 secret=do-not-leak', JSON.stringify({ inner: 'ok' }));
  db.close();

  const visible = (await srv.request('GET', '/api/logs')).body;
  assert.equal(visible.some((r) => r.message === '超窗旧行'), false, '查询只见保留窗内行');

  const exp = await srv.request('POST', '/api/logs/export');
  assert.equal(exp.status, 200);
  assert.equal(JSON.stringify(exp.body).includes('超窗旧行'), false, '首次导出即不含超 30 天旧行');
  assert.equal(JSON.stringify(exp.body).includes('do-not-leak'), false, '导出复核脱敏');
  assert.equal(exp.body.entries.some((r) => r.message.includes('轮次事实')), true);

  const afterRows = allLogRows(srv);
  assert.equal(afterRows.some((r) => r.message === '超窗旧行'), false, '导出后超窗旧行已清');
  const audit = afterRows.find((r) => r.message === '诊断包导出');
  assert.ok(audit, '导出动作落审计记录');
  assert.equal(audit.category, 'ui');
  assert.match(fs.readFileSync(factsFile, 'utf8'), /recovery_event/, 'platform-facts.jsonl 不受日志清理影响');
});

test('827 GET /api/logs 可搜索：q 对 message 与 detail 全文包含、category 精确过滤', async () => {
  const srv = getServer();
  clearLogs(srv);
  const now = Date.now();
  const db = srv.openDb();
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now, 'crawl', 'info', '轮次 12 完成', JSON.stringify({ roundId: 12 }));
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now, 'ui', 'error', '前端异常渲染失败', null);
  db.close();

  assert.equal((await srv.request('GET', '/api/logs')).body.length, 2);
  const hitMsg = (await srv.request('GET', '/api/logs?q=%E8%BD%AE%E6%AC%A1')).body;
  assert.equal(hitMsg.length, 1);
  assert.equal(hitMsg[0].message, '轮次 12 完成');
  const hitDetail = (await srv.request('GET', '/api/logs?q=roundId')).body;
  assert.equal(hitDetail.length, 1, 'detail_json 也参与搜索');
  const byCategory = (await srv.request('GET', '/api/logs?category=ui')).body;
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].category, 'ui');
});
