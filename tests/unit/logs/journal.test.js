// 日志保留窗口与敏感凭据脱敏黑盒契约测试（seq 825/826；通过 HTTP POST /api/logs/ui + GET /api/logs + POST /api/logs/export 验证）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const DAY = 24 * 60 * 60 * 1000;
const getServer = createSharedServer(before, after);

function resetLogs(srv) {
  const db = srv.openDb();
  db.exec('DELETE FROM log_entry');
  db.close();
}

function readRows(srv) {
  const db = srv.openDb({ readOnly: true });
  const rows = db.prepare('SELECT * FROM log_entry ORDER BY id').all();
  db.close();
  return rows;
}

test('825 后台日志保留最近 30 天：超 30 天旧行在写入时惰性清理，29 天内行保留，重复清理幂等', async () => {
  const srv = getServer();
  resetLogs(srv);
  const now = Date.now();
  const db = srv.openDb();
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now - 31 * DAY, 'crawl', 'info', '31天前旧行', null);
  db.prepare('INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)')
    .run(now - 29 * DAY, 'ui', 'error', '29天前行', null);
  db.close();

  // 新写入触发惰性清理：31 天前旧行被删，29 天前行与新行保留。
  const post = await srv.request('POST', '/api/logs/ui', {
    entries: [{ kind: 'error', message: '现在行', location: null, at: now }],
  });
  assert.equal(post.status, 200);
  const kept = readRows(srv);
  assert.equal(kept.some((r) => r.message === '31天前旧行'), false, '超 30 天旧行已清理');
  assert.equal(kept.some((r) => r.message === '29天前行'), true, '29 天前行保留');
  assert.equal(kept.some((r) => r.message === '现在行'), true, '新行保留');

  // 重复导出触发清理幂等，不多删 30 天内有效行。
  assert.equal((await srv.request('POST', '/api/logs/export')).status, 200);
  assert.equal((await srv.request('POST', '/api/logs/export')).status, 200);
  const afterPurge = readRows(srv);
  assert.equal(afterPurge.some((r) => r.message === '29天前行'), true);
  assert.equal(afterPurge.some((r) => r.message === '现在行'), true);
});

test('826 密码/Cookie/令牌/代理认证/Digest/引号密码/结构化 api_key 0 出现且非敏感信息保留', async () => {
  const srv = getServer();
  resetLogs(srv);

  const O1_DIGEST = 'Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"';
  const O1_COOKIE = 'Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D';
  const E1_SAMPLE =
    'Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO; theme=SYNTHETIC_THREE ' +
    'Authorization: Basic SYNTHETIC_BASE64 Proxy-Authorization: Basic SYNTHETIC_PROXY';

  const res = await srv.request('POST', '/api/logs/ui', {
    entries: [
      {
        kind: 'error',
        message: '登录失败 password=hunter2 Cookie: SESSID=abc123; token=eyJhbGci proxy_auth=user:pass@10.0.0.1 Authorization: Bearer sk-live-xyz',
        location: {
          password: 'hunter2',
          sessionCookie: 'SESSID=abc123',
          accessToken: 'eyJhbGci',
          proxyAuthorization: 'Basic dXNlcjpwYXNz',
          nested: { apiToken: 'tok_123', note: 'Cookie: a=b; path=/' },
          plain: '正常任务信息保留',
        },
        at: Date.now(),
      },
      {
        kind: 'error',
        message: `${E1_SAMPLE}\n${O1_DIGEST}\n${O1_COOKIE}\ntask=42 password="P1 P2"`,
        location: {
          api_key: 'M2R2_STRUCT_APIKEY',
          apiKey: 'M2R2_CAMEL_APIKEY',
          APIKEY: 'M2R2_UPPER_APIKEY',
          'api-key': 'M2R2_DASH_APIKEY',
          plain: 'R2B1保留信息',
        },
        at: Date.now(),
      },
    ],
  });
  assert.equal(res.status, 200);

  const stored = readRows(srv);
  const dbWhole = JSON.stringify(stored);
  const secrets = [
    'hunter2', 'SESSID=abc123', 'eyJhbGci', 'dXNlcjpwYXNz', 'sk-live-xyz', 'tok_123', 'user:pass',
    'SYNTHETIC_ONE', 'SYNTHETIC_TWO', 'SYNTHETIC_THREE', 'SYNTHETIC_BASE64', 'SYNTHETIC_PROXY',
    'RESPVAL', 'NONCEVAL', 'SYNTH_A', 'SYNTH_B', 'SYNTH_C', 'SYNTH_D',
    'M2R2_STRUCT_APIKEY', 'M2R2_CAMEL_APIKEY', 'M2R2_UPPER_APIKEY', 'M2R2_DASH_APIKEY', 'P1', 'P2',
  ];
  for (const secret of secrets) {
    assert.equal(dbWhole.includes(secret), false, `敏感凭据不得出现：${secret}`);
  }
  assert.equal(dbWhole.includes('登录失败'), true, '非敏感错误信息保留');
  assert.equal(dbWhole.includes('正常任务信息保留'), true, 'detail 非敏感部分保留');
  assert.equal(dbWhole.includes('task=42'), true, '非敏感任务号保留');
  assert.equal(dbWhole.includes('R2B1保留信息'), true, 'detail 保留字段完好');
  assert.equal(dbWhole.includes('Cookie: [redacted]'), true, 'Cookie 遮蔽标记保留');
  assert.equal(dbWhole.includes('Authorization: [redacted]'), true, 'Authorization 遮蔽标记保留');

  // 导出诊断包复核：同样 0 残留且脱敏幂等。
  const exp = await srv.request('POST', '/api/logs/export');
  assert.equal(exp.status, 200);
  const expWhole = JSON.stringify(exp.body);
  for (const secret of secrets) {
    assert.equal(expWhole.includes(secret), false, `导出 0 残留：${secret}`);
  }
});
