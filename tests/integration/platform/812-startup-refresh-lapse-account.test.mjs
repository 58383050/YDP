// seq 812 / 90：启动查新观察到 requires_login 时，失效事实指向发出请求的授权账号（登录身份），
// 不是被核验的画师账号；另一账号重登不解除它。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import {
  createLapseOf, createLoginLapses, loginBoundFact, platformFactsFile,
} from '../../../src/server/wiring/login-facts.js';
import { loginAndWait, profileAllRequests, setup } from './_refresh-helpers.js';

const invalidations = (facts) => facts
  .map((fact) => fact.detail)
  .filter((detail) => detail.type === 'login_invalidated');

// 授权账号＝777（假登录落点）；画师账号 555/888 与之不同，两种 uid 混用即转红。
async function lapsedRound(t) {
  const env = await setup(t, { illustIds: [1], managedUids: ['555', '888'] });
  await loginAndWait(env.login);
  env.fakeP.state.mode = 'nologin';
  const summary = await env.refresh.startRound().done;
  return { ...env, summary };
}

test('812 startup refresh lapse names the authorization account, not the checked artist', async (t) => {
  const { facts } = await lapsedRound(t);
  assert.deepEqual(invalidations(facts), [
    { type: 'login_invalidated', platform: 'P', accountUid: '777' },
    { type: 'login_invalidated', platform: 'P', accountUid: '777' },
  ]);
});

test('90 requires_login checks each artist once in the round and leaves both pending', async (t) => {
  const { fakeP, summary, dir } = await lapsedRound(t);
  assert.deepEqual(profileAllRequests(fakeP).map((request) => request.path), [
    '/ajax/user/555/profile/all',
    '/ajax/user/888/profile/all',
  ]);
  assert.deepEqual(summary.completed, []);
  assert.deepEqual(summary.pending, [
    { accountUid: '555', reason: 'requires_login' },
    { accountUid: '888', reason: 'requires_login' },
  ]);
  const pending = fs.readFileSync(path.join(dir, 'platform-facts.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((fact) => fact.type === 'refresh_check_pending');
  assert.deepEqual(pending.map((fact) => fact.accountUid), ['555', '888']);
});

test('812 another account re-login keeps the startup refresh lapse and its notice', async (t) => {
  const { facts, repo, dir } = await lapsedRound(t);
  repo.upsertAccount({ platform: 'P', accountUid: 'p2', platformUsername: 'p2', now: Date.now() });
  const file = platformFactsFile(path.join(dir, 'lapse'));
  const journal = createFactJournal({ file });
  for (const detail of invalidations(facts)) journal.append(detail);
  journal.append(loginBoundFact('P', 'p2'));

  const lapseOf = createLapseOf(file);
  assert.equal(lapseOf('P', '777')?.accountUid, '777');
  assert.equal(lapseOf('P', 'p2'), null);
  const lapses = createLoginLapses({ file, activeAccounts: () => repo.listAccounts() })();
  assert.deepEqual(lapses.map((lapse) => lapse.platform), ['P']);
});
