// 日志域单测（seq 825/826；方案 §8.7）。真内存库；时钟注入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createJournal, redact } from '../../../src/server/logs/journal.js';

const DAY = 24 * 60 * 60 * 1000;

function setup(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  let n = 1700000000000;
  const journal = createJournal({ db, clock: () => (n += 1) });
  t.after(() => db.close());
  return { db, journal, clock: () => (n += 1) };
}

const rows = (db) => db.prepare('SELECT * FROM log_entry ORDER BY id').all();

test('825 后台日志仅保留最近 30 天：写入时惰性清理删 ts 超 30 天行', (t) => {
  const { db, journal } = setup(t);
  // 旧日志（31 天前写入）与新日志。
  const old = { category: 'crawl', level: 'info', message: '旧行', detail: null };
  const jOld = createJournal({ db, clock: () => 1700000000000 - 31 * DAY });
  jOld.append(old);
  assert.equal(rows(db).length, 1);
  // 新写入触发惰性清理：旧行被删、新行保留。
  const id = journal.append({ category: 'crawl', level: 'info', message: '新行', detail: null });
  const kept = rows(db);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].id, id);
  assert.equal(kept[0].message, '新行');
});

test('825 边界：恰好 30 天内的行不被清理（窗口＝now-30d 严格小于才删）', (t) => {
  const { db, journal } = setup(t);
  const j29 = createJournal({ db, clock: () => 1700000000000 - 29 * DAY });
  j29.append({ category: 'ui', level: 'error', message: '29 天前行', detail: null });
  journal.append({ category: 'ui', level: 'error', message: '现在行', detail: null });
  assert.equal(rows(db).length, 2, '30 天内的行保留');
});

test('825 purge 幂等：重复清理不报错、不多删', (t) => {
  const { db, journal } = setup(t);
  journal.append({ category: 'ui', level: 'info', message: 'a', detail: null });
  journal.purge({ now: 1700000000000 + 31 * DAY });
  journal.purge({ now: 1700000000000 + 31 * DAY });
  assert.equal(rows(db).length, 0);
});

test('826 密码/Cookie/令牌/代理认证等敏感凭据 0 出现（消息文本＋detail 键与值）', (t) => {
  const { db, journal } = setup(t);
  journal.append({
    category: 'platform',
    level: 'error',
    message: '登录失败 password=hunter2 Cookie: SESSID=abc123; token=eyJhbGci proxy_auth=user:pass@10.0.0.1 Authorization: Bearer sk-live-xyz',
    detail: {
      password: 'hunter2',
      sessionCookie: 'SESSID=abc123',
      accessToken: 'eyJhbGci',
      proxyAuthorization: 'Basic dXNlcjpwYXNz',
      nested: { apiToken: 'tok_123', note: 'Cookie: a=b; path=/' },
      plain: '正常任务信息保留',
    },
  });
  const [row] = rows(db);
  const whole = JSON.stringify(row);
  for (const secret of ['hunter2', 'SESSID=abc123', 'eyJhbGci', 'dXNlcjpwYXNz', 'sk-live-xyz', 'tok_123', 'user:pass']) {
    assert.equal(whole.includes(secret), false, `敏感凭据不得出现：${secret}`);
  }
  assert.equal(row.message.includes('登录失败'), true, '非敏感错误信息逐字保留（826-1 足够具体）');
  assert.equal(row.detail_json.includes('正常任务信息保留'), true, 'detail 非敏感部分保留');
});

test('826 日志含足够具体的错误与任务信息：message/detail_json 两列承载并完整持久化', (t) => {
  const { db, journal } = setup(t);
  journal.append({
    category: 'task',
    level: 'error',
    message: '画师 42 抓取任务失败：upstream 503',
    detail: { taskId: 9, artistId: 42, attempt: 2 },
  });
  const [row] = rows(db);
  assert.equal(row.category, 'task');
  assert.equal(row.level, 'error');
  assert.equal(row.message, '画师 42 抓取任务失败：upstream 503');
  assert.deepEqual(JSON.parse(row.detail_json), { taskId: 9, artistId: 42, attempt: 2 });
});

test('826 反例（E1）：多 Cookie 项、Basic、Proxy-Authorization 凭据全部遮蔽（不只第一项/不只 scheme）', () => {
  const sample =
    'Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO; theme=SYNTHETIC_THREE ' +
    'Authorization: Basic SYNTHETIC_BASE64 Proxy-Authorization: Basic SYNTHETIC_PROXY';
  const out = redact(sample);
  for (const secret of ['SYNTHETIC_ONE', 'SYNTHETIC_TWO', 'SYNTHETIC_THREE', 'SYNTHETIC_BASE64', 'SYNTHETIC_PROXY']) {
    assert.equal(out.includes(secret), false, `凭据不得残留：${secret}`);
  }
  assert.equal(out.includes('Cookie: [redacted]'), true, 'Cookie 值段整体遮蔽');
  assert.equal(out.includes('Authorization: [redacted]'), true, 'Basic scheme＋凭据一并遮蔽');
});

test('redact 是唯一脱敏实现：可独立调用、幂等（导出复用同一实现）', (t) => {
  const once = redact({ cookie: 'a=b', list: ['token=xyz', 'clean'] });
  assert.deepEqual(redact(once), once, '重复脱敏不再变化');
  assert.equal(redact('plain text'), 'plain text');
});

// O1 整改（一审 r5 §5）：认证头到行尾整体遮蔽、Cookie 值段认引号串，关闭列举集外两形态泄漏。
const O1_DIGEST = 'Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"';
const O1_COOKIE = 'Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D';
const O1_SECRETS = ['RESPVAL', 'NONCEVAL', 'SYNTH_A', 'SYNTH_B', 'SYNTH_C', 'SYNTH_D'];

test('826 O1 反例：多参数 Digest 的 nonce/response 凭据不残留（认证头到行尾整体遮蔽）', () => {
  const out = redact(O1_DIGEST);
  assert.equal(out.includes('RESPVAL'), false, 'Digest response 凭据本体不得残留');
  assert.equal(out.includes('NONCEVAL'), false, 'Digest nonce 凭据材料不得残留');
  assert.equal(out.includes('Authorization: [redacted]'), true, '认证头整体遮蔽标记保留');
});

test('826 O1 反例：引号含空格与分号的 Cookie 值段整体遮蔽（四标记 0 残留）', () => {
  const out = redact(O1_COOKIE);
  for (const secret of ['SYNTH_A', 'SYNTH_B', 'SYNTH_C', 'SYNTH_D']) {
    assert.equal(out.includes(secret), false, `Cookie 值段标记不得残留：${secret}`);
  }
  assert.equal(out.includes('Cookie: [redacted]'), true, 'Cookie 值段整体遮蔽标记保留');
});

test('826 O1 幂等：两种 O1 形态连续脱敏两次结果不变', () => {
  for (const sample of [O1_DIGEST, O1_COOKIE]) {
    const once = redact(sample);
    assert.equal(redact(once), once, `重复脱敏不再变化：${sample}`);
  }
});

test('826 O1 回归：E1 列举形态与 O1 两形态合并多行样本仍 0 残留（既有 E1 断言不放宽）', () => {
  const combined = [
    'Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO; theme=SYNTHETIC_THREE Authorization: Basic SYNTHETIC_BASE64 Proxy-Authorization: Basic SYNTHETIC_PROXY',
    O1_DIGEST,
    O1_COOKIE,
  ].join('\n');
  const out = redact(combined);
  for (const secret of ['SYNTHETIC_ONE', 'SYNTHETIC_TWO', 'SYNTHETIC_THREE', 'SYNTHETIC_BASE64', 'SYNTHETIC_PROXY', ...O1_SECRETS]) {
    assert.equal(out.includes(secret), false, `E1＋O1 合并样本凭据不得残留：${secret}`);
  }
  assert.equal(out.includes('Cookie: [redacted]'), true, 'Cookie 值段整体遮蔽标记保留');
  assert.equal(out.includes('Authorization: [redacted]'), true, '认证头整体遮蔽标记保留');
});

// R2-B1 整改（二审 r2）：唯一脱敏实现补齐两处列举集外泄漏——
// ①结构化 detail 键 api_key/apiKey/APIKEY/api-key 原样落库；②带空格引号密码后半段残留。
test('826 R2-B1：结构化 api_key 键与带空格引号密码 0 残留（append 落库 + redact 纯函数两条路径）', (t) => {
  const { db, journal } = setup(t);
  journal.append({
    category: 'platform',
    level: 'error',
    message: 'task=42 password="P1 P2"',
    detail: {
      api_key: 'M2R2_STRUCT_APIKEY',
      apiKey: 'M2R2_CAMEL_APIKEY',
      APIKEY: 'M2R2_UPPER_APIKEY',
      'api-key': 'M2R2_DASH_APIKEY',
      plain: '正常任务信息保留',
    },
  });
  const [row] = rows(db);
  const whole = JSON.stringify(row);
  for (const secret of ['M2R2_STRUCT_APIKEY', 'M2R2_CAMEL_APIKEY', 'M2R2_UPPER_APIKEY', 'M2R2_DASH_APIKEY', 'P1', 'P2']) {
    assert.equal(whole.includes(secret), false, `826 R2-B1 凭据落库 0 残留：${secret}`);
  }
  assert.equal(row.message.includes('task=42'), true, '826-1 非敏感任务信息逐字保留');
  assert.equal(row.detail_json.includes('正常任务信息保留'), true, 'detail 非敏感部分保留');
  // 唯一实现出口 redact() 直接复核（与 append 同一实现，无第二套）。
  assert.deepEqual(
    redact({ api_key: 'M2R2_STRUCT_APIKEY', apiKey: 'M2R2_CAMEL_APIKEY' }),
    { api_key: '[redacted]', apiKey: '[redacted]' },
    '结构化 api 凭据键命中敏感名 → 值整体替换',
  );
  assert.equal(redact('password="P1 P2"').includes('P2'), false, '带空格引号密码后半段不残留');
  assert.equal(redact('password="P1 P2"').includes('P1'), false, '带空格引号密码前半段不残留');
  // 既有键值形态仍成立（值 token 改为引号串或非空白非分号逗号，不放宽短式）。
  assert.equal(redact('password=hunter2 token=eyJhbGci').includes('hunter2'), false, '普通 password= 短式仍遮蔽');
  assert.equal(redact('password=hunter2 token=eyJhbGci').includes('eyJhbGci'), false, '普通 token= 短式仍遮蔽');
});
