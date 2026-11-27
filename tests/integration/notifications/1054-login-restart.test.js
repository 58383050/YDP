// seq 1053/1054 (G29、G30/N04): P/D 登录失效现状在重启后按事实日志与账号状态重建为 A02 重要卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { activateSession } from '../../../src/server/platform/sessions.js';
import { platformFactsFile, loginBoundFact } from '../../../src/server/wiring/login-facts.js';
import { notificationEnv } from './_fixture.js';

const a02 = async (env) => (await env.get('/api/notifications')).cards.filter((card) => card.code === 'A02');

// 经生产失效入口 markSessionInvalid 落事实（与组合根 publish 同样只写事实日志）。
function invalidate(env, dir, platforms) {
  const journal = createFactJournal({ file: platformFactsFile(dir) });
  const login = createAccountLogin({ db: env.db, publish: (fact) => journal.append(fact) });
  const ids = {};
  for (const platform of platforms) {
    ids[platform] = env.platformRepo.upsertAccount({ platform, accountUid: 'u', platformUsername: 'n', now: 1 });
    activateSession({ platform, accountUid: 'u', username: 'n', cookies: 'c', activatedAt: 1 });
    login.markSessionInvalid(platform);
  }
  return { journal, ids };
}

test('B08-1054 N04_LOGIN_RESTART 失效后重开同库仍有 P、D 两张 A02 重要卡', async (t) => {
  const env = notificationEnv(t);
  const first = await env.boot();
  assert.deepEqual(await a02(first), []);
  invalidate(first, env.dir, ['P', 'D']);
  first.db.close();

  const second = await env.boot();
  const cards = await a02(second);
  assert.deepEqual(cards.map((card) => [card.zone, card.key]).sort(), [['important', 'A02:D'], ['important', 'A02:P']]);
  for (const card of cards) assert.equal(card.target.kind, 'platform-login');
});

test('B08-1054 重启后重新登录成功或账号停用，A02 消失', async (t) => {
  const env = notificationEnv(t);
  const first = await env.boot();
  const { journal, ids } = invalidate(first, env.dir, ['P', 'D']);
  first.db.close();

  const second = await env.boot();
  journal.append(loginBoundFact('P'));
  assert.deepEqual((await a02(second)).map((card) => card.key), ['A02:D']);
  second.platformRepo.disableAccount(ids.D, { now: 2 });
  assert.deepEqual(await a02(second), []);
});
