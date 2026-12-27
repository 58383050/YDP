// seq 91/1082 R09-CACHE-01 单元判定：条目原子读写、三前置逐项回收、保护集负向、原子压缩。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';
import { openDatabase } from '../../../src/server/db.js';

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-gov-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  return dir;
}

function governor(t, { now } = {}) {
  const dir = tempDir(t);
  return { dir, gov: createCacheGovernor({ db: null, dataDir: dir, now: now ?? (() => 1_000) }) };
}

test('91 条目读写往返：kind/key/storedAt/value 一致；键写入无临时残留', (t) => {
  const { dir, gov } = governor(t);
  const storedAt = gov.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  assert.equal(storedAt, 1000);
  const r = gov.readResponse('pixiv-profile-all', 'pixiv-profile-all-777');
  assert.deepEqual(r.value, { illustIds: ['1', '2'] });
  assert.equal(r.storedAt, 1000);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'cache', 'responses')), ['pixiv-profile-all-777.json']);
  assert.equal(gov.readResponse('other-kind', 'pixiv-profile-all-777'), null); // kind 不符视同无缓存
});

test('91(2) 失效已证实：不可解析条目 readResponse 返回 null，sweep 在托管账号下回收', async (t) => {
  const { dir, gov } = governor(t);
  fs.mkdirSync(path.join(dir, 'cache', 'responses'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cache', 'responses', 'pixiv-profile-all-777.json'), '{broken', 'utf8');
  assert.equal(gov.readResponse('pixiv-profile-all', 'pixiv-profile-all-777'), null);
  const r = await gov.sweep({ managedUids: ['777'], inFlightKeys: () => [] });
  assert.deepEqual(r.removed, ['pixiv-profile-all-777']);
});

test('91(2) 前置 (b) 在途依赖：回收候选在在途集合中→保留', async (t) => {
  const { dir, gov } = governor(t);
  fs.mkdirSync(path.join(dir, 'cache', 'responses'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cache', 'responses', 'pixiv-profile-all-777.json'), '{broken', 'utf8');
  const r = await gov.sweep({ managedUids: ['777'], inFlightKeys: () => ['pixiv-profile-all-777'] });
  assert.deepEqual(r.removed, []);
});

test('91(2) 前置 (c) 可重建：未托管账号的条目不可可靠重建——一律保留', async (t) => {
  const { dir, gov } = governor(t);
  fs.mkdirSync(path.join(dir, 'cache', 'responses'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cache', 'responses', 'pixiv-profile-all-999.json'), '{broken', 'utf8');
  const r = await gov.sweep({ managedUids: ['777'], inFlightKeys: () => [] });
  assert.deepEqual(r.removed, []);
  assert.equal(fs.existsSync(path.join(dir, 'cache', 'responses', 'pixiv-profile-all-999.json')), true);
});

test('91(1) 保护集负向：有效条目无论多旧多大一律保留，无按「较旧/占空间」的整体删除路径', async (t) => {
  const { gov } = governor(t, { now: () => 1 });
  gov.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: Array.from({ length: 5000 }, (_, i) => String(i)) });
  const r = await gov.sweep({ managedUids: ['777'], inFlightKeys: () => [] });
  assert.deepEqual(r.removed, []);
  assert.equal(gov.readResponse('pixiv-profile-all', 'pixiv-profile-all-777').value.illustIds.length, 5000);
  // 调度面枚举：只有读写/回收/压缩四动作，无按龄/按量删除入口、无磁盘预警。
  // B04 M3 登记（seq 263/C07=B）：stats 为只读统计视图（条目/不可读计数，供 S04 运行状态页
  // 缓存健康摘要），不是动作面、无删除路径——枚举仍验证无按龄/按量删除入口。
  assert.deepEqual(Object.keys(gov).sort(), ['compress', 'readResponse', 'stats', 'sweep', 'writeResponse']);
});

test('91(3) 压缩原子执行：VACUUM 后数据库完整可用（账实相符）', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-gov-'));
  const db = openDatabase(path.join(dir, 't.db'));
  t.after(() => db.close());
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })); // 先关库再删目录
  db.exec('CREATE TABLE probe (id INTEGER PRIMARY KEY, v TEXT)');
  db.prepare('INSERT INTO probe (v) VALUES (?)').run('x');
  const gov = createCacheGovernor({ db, dataDir: dir, now: () => 1 });
  db.exec('CREATE TABLE waste AS SELECT zeroblob(5000000); DROP TABLE waste');
  assert.ok(db.prepare('PRAGMA freelist_count').get().freelist_count > 0);
  const job = gov.compress();
  assert.ok(job instanceof Promise);
  await job;
  assert.equal(db.prepare('PRAGMA freelist_count').get().freelist_count, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM probe').get().n, 1);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});
