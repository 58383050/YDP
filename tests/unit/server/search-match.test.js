// B04 M5 文本匹配黑盒契约测试（350/351/353/354/355/361；通过 GET /api/artist-panel?q= 验证）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, {
  prepare: async () => {},
});

let ids = {};

function seedArtist(db, { current, aliases = [], accounts = [] }) {
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(artistId, current);
  for (const alias of aliases) {
    db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'alias', 'manual')").run(artistId, alias);
  }
  for (const acc of accounts) {
    db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, status) VALUES (?, ?, ?, ?, 'active')")
      .run(artistId, acc.platform, acc.uid, acc.displayName ?? '');
  }
  return artistId;
}

let seeded = false;

function ensureSeeded() {
  if (seeded) return;
  const srv = getServer();
  const db = srv.openDb();
  ids = {
    ming: seedArtist(db, { current: 'Ming123', accounts: [{ platform: 'P', uid: 'u-ming', displayName: 'Ming123' }] }),
    xiaoming: seedArtist(db, { current: '小明', aliases: ['ming123'], accounts: [{ platform: 'P', uid: 'u-xm', displayName: 'ming123' }] }),
    xingkong: seedArtist(db, { current: '星空猫' }),
    actual: seedArtist(db, {
      current: 'Actual',
      aliases: ['小明'],
      accounts: [{ platform: 'P', uid: 'uid-1', displayName: '星空猫' }],
    }),
    zeng: seedArtist(db, { current: '曾' }),
    aya: seedArtist(db, { current: 'Aya' }),
  };
  db.close();
  seeded = true;
}

async function matchedIds(q) {
  ensureSeeded();
  const srv = getServer();
  const qs = q === undefined ? '' : `?q=${encodeURIComponent(q)}`;
  const res = await srv.request('GET', `/api/artist-panel${qs}`);
  assert.equal(res.status, 200);
  return new Set(res.body.artists.map((row) => row.artistId));
}

test('353 拉丁大小写折叠：字段与关键词同一折叠', async () => {
  assert.equal((await matchedIds('MING')).has(ids.ming), true);
  assert.equal((await matchedIds('Ming')).has(ids.ming), true);
  assert.equal((await matchedIds('ming1')).has(ids.ming), true);
});

test('350/351 连续子串任意位置包含：显示名、账号、别名任一命中', async () => {
  assert.equal((await matchedIds('123')).has(ids.ming), true, '351：中段包含');
  assert.equal((await matchedIds('明')).has(ids.xiaoming), true, '351：中文中段包含');
  assert.equal((await matchedIds('ming')).has(ids.xiaoming), true, '350：账号字段命中');
  assert.equal((await matchedIds('不存在的画师')).size, 0);
});

test('354/355 拼音派生只对真实中文显示名：别名与合法账号不派生', async () => {
  const byFull = await matchedIds('xiaoming');
  assert.equal(byFull.has(ids.xiaoming), true, '显示名 小明 全拼命中');
  assert.equal(byFull.has(ids.actual), false, '别名 小明 不得被拼音命中');

  const byInitial = await matchedIds('xm');
  assert.equal(byInitial.has(ids.xiaoming), true, '显示名 小明 首字母命中');
  assert.equal(byInitial.has(ids.actual), false, '别名不得被首字母命中');

  const byAccFull = await matchedIds('xingkongmao');
  assert.equal(byAccFull.has(ids.xingkong), true, '显示名 星空猫 全拼命中');
  assert.equal(byAccFull.has(ids.actual), false, '账号显示名 星空猫 不得被拼音命中');

  const byAccInitial = await matchedIds('xkm');
  assert.equal(byAccInitial.has(ids.xingkong), true, '显示名 星空猫 首字母命中');
  assert.equal(byAccInitial.has(ids.actual), false, '账号显示名不得被首字母命中');

  // 别名仍可被普通文本包含命中。
  assert.equal((await matchedIds('小明')).has(ids.actual), true);
});

test('354/355 完整拼音消费到字边界、首字母不乱序、多音字读音集合均命中', async () => {
  assert.equal((await matchedIds('xiaom')).has(ids.xiaoming), false, '拼音必须完整消费到字边界');
  assert.equal((await matchedIds('mx')).has(ids.xiaoming), false, '首字母不得乱序命中');
  assert.equal((await matchedIds('ceng')).has(ids.zeng), true, '多音字读音集合含 ceng');
  assert.equal((await matchedIds('zeng')).has(ids.zeng), true, '多音字读音集合含 zeng');
  assert.equal((await matchedIds('aya')).has(ids.aya), true, '无读音字符按字面匹配');
});

test('350/351/354 空查询不过滤，未命中查询返回空集且不泄露无关画师', async () => {
  assert.equal((await matchedIds('  ')).size, 6, '空查询不过滤');
  assert.equal((await matchedIds('')).size, 6, '空串返回全部画师');
  assert.equal((await matchedIds('小明 星空')).size, 0, '不匹配复合词返回空集');
  assert.equal((await matchedIds('ming123')).has(ids.ming), true);
  assert.equal((await matchedIds('ming123')).has(ids.xiaoming), true, '别名/账号名 ming123 亦被命中');
});
