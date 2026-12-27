// seq 1053/1054 (G29、G30/N04, 黑盒进程版): P/D 登录失效现状在重启后按事实日志与账号状态重建为 A02 重要卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { getNotifications } from './_blackbox.js';

const a02 = async (srv) => (await getNotifications(srv)).cards.filter((card) => card.code === 'A02');

function appendFact(dataDir, fact) {
  const file = path.join(dataDir, 'platform-facts.jsonl');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(fact)}\n`);
}

function seedPlatformAccount(db, platform, accountUid = 'u', username = 'n') {
  return Number(
    db.prepare(
      "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES (?, ?, ?, 'active', 1)",
    ).run(platform, accountUid, username).lastInsertRowid,
  );
}

test('B08-1054 N04_LOGIN_RESTART 失效后重开同库仍有 P、D 两张 A02 重要卡', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b08-login1-' });
  const db1 = srv.openDb();
  assert.deepEqual(await a02(srv), []);
  for (const platform of ['P', 'D']) {
    seedPlatformAccount(db1, platform);
    appendFact(srv.dataDir, { type: 'login_invalidated', platform, at: Date.now() });
  }
  db1.close();

  await srv.restart();
  const cards = await a02(srv);
  assert.deepEqual(cards.map((card) => [card.zone, card.key]).sort(), [['important', 'A02:D'], ['important', 'A02:P']]);
  for (const card of cards) assert.equal(card.target.kind, 'platform-login');
});

test('B08-1054 重启后重新登录成功或账号停用，A02 消失', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b08-login2-' });
  const db1 = srv.openDb();
  const ids = {};
  for (const platform of ['P', 'D']) {
    ids[platform] = seedPlatformAccount(db1, platform);
    appendFact(srv.dataDir, { type: 'login_invalidated', platform, at: Date.now() });
  }
  db1.close();

  await srv.restart();
  appendFact(srv.dataDir, { type: 'login_bound', platform: 'P' });
  assert.deepEqual((await a02(srv)).map((card) => card.key), ['A02:D']);
  const db2 = srv.openDb();
  db2.prepare("UPDATE platform_account SET status = 'disabled' WHERE id = ?").run(ids.D);
  db2.close();
  assert.deepEqual(await a02(srv), []);
});
