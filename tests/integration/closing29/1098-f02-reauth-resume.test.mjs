// seq 90 / G-CAND-96（CLOSING-29 F-02）：启动核验失败写入的待办事实，在本进程重新获准
// （重登成功回调）后必须由恢复链实际消费并完成核验，不得留到下一次 startRound/重启。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loginAndWait, setup } from '../platform/_refresh-helpers.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

const until = async (predicate, timeoutMs = 2000) => {
  const started = Date.now();
  for (;;) {
    if (predicate()) return true;
    if (Date.now() - started > timeoutMs) return false;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

test('1098 重登成功回调消费待核验事实并完成恢复核验', async (t) => {
  const holder = {};
  const env = await setup(t, {
    illustIds: [1],
    // 组合根同型：重登成功（onBound）后触发恢复链，不另起显式 startRound。
    onBound: () => holder.env?.refresh.resumePending(),
  });
  holder.env = env;

  const first = await env.refresh.startRound().done;
  assert.deepEqual(first.pending.map((row) => row.reason), ['no_credential']);
  const pendingFacts = env.journal.read().filter((fact) => fact.type === 'refresh_check_pending');
  assert.equal(pendingFacts.length, 1);

  await loginAndWait(env.login);
  const recovered = await until(
    () => env.journal.read().some((fact) => fact.type === 'refresh_check_recovered'),
  );
  assert.equal(recovered, true, '重新获准后恢复链必须实际消费待办事实');

  const summaries = env.facts
    .filter((fact) => fact.detail.type === 'refresh_round_completed')
    .map((fact) => fact.detail);
  assert.equal(summaries.length, 2, '恢复核验在同一进程内另起一轮并完成');
  assert.equal(summaries[1].completed, 1);
  assert.equal(summaries[1].pending, 0);
});

test('1098 真实端口池：新凭据先完成资格登记，旧凭据在途失败后仍由恢复链消费', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-real-pool-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identity = createIdentityRepository(db);
  const artistId = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId, platform: 'P', accountUid: '777', displayName: '画师777' });

  // 真实端口池：7911 先以旧凭据合格，重登后以新凭据重新登记资格。
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: '777', cookies: 'PHPSESSID=777_sid-old' });
  let currentCookie = 'PHPSESSID=777_sid-old';
  let releaseOld;
  const oldGate = new Promise((resolve) => { releaseOld = resolve; });
  let upstreamCalls = 0;
  const clients = () => ({
    fetchProfileAll: async (_uid, { cookies }) => {
      upstreamCalls += 1;
      if (cookies === 'PHPSESSID=777_sid-old') {
        await oldGate;
        return { ok: false, outcome: 'requires_login', illustIds: [] };
      }
      return { ok: true, outcome: 'ok', illustIds: [1] };
    },
  });
  const facts = [];
  const journal = createFactJournal({ file: path.join(dir, 'platform-facts.jsonl') });
  const refresh = createStartupRefresh({
    db,
    login: {
      cookiesFor: () => currentCookie,
      markSessionInvalid: () => {},
    },
    authorization: () => ({ accountUid: '777', cookies: currentCookie }),
    clients,
    pool,
    governor: { readResponse: () => null, writeResponse: () => {} },
    backfill: { runBackfill: async () => ({ total: 0 }) },
    records: { fetchIllustRecords: async () => [] },
    publish: (detail) => facts.push(detail),
    journal,
  });

  const round = refresh.startRound();
  assert.equal(await until(() => upstreamCalls === 1), true, '旧凭据核验必须先在途');

  // 本进程重新获准：新凭据先完成端口资格登记，此时待办尚未写入。
  currentCookie = 'PHPSESSID=777_sid-new';
  pool.setQualification(7911, { ...FULL, cookieAccountUid: '777', cookies: currentCookie });
  assert.deepEqual(refresh.resumePending(), { resumed: 0, deferred: true }, '在途轮只记恢复请求');
  assert.equal(
    journal.read().filter((fact) => fact.type === 'refresh_check_pending').length,
    0,
    '恢复请求到达时待办尚未写入',
  );

  releaseOld();
  const first = await round.done;
  assert.deepEqual(first.pending.map((row) => row.reason), ['requires_login']);
  assert.equal(await until(() => journal.read().some((fact) => fact.type === 'refresh_check_recovered')), true);

  const summaries = facts.filter((fact) => fact.type === 'refresh_round_completed');
  assert.equal(summaries.length, 2, '恢复核验另起一轮并完成');
  assert.equal(summaries[1].completed, 1);
  assert.equal(summaries[1].pending, 0);
});

test('1098 核验在途时重新获准，待办落盘后仍由本进程恢复链消费', async (t) => {
  const holder = {};
  let portCookie = 'PHPSESSID=777_sid-old';
  const env = await setup(t, {
    illustIds: [1],
    poolCookie: () => portCookie,
    // 组合根同型：重登成功（onBound）后触发恢复链。
    onBound: () => holder.env?.refresh.resumePending(),
  });
  holder.env = env;

  env.fakeP.state.cookieValue = '777_sid-old';
  await env.login.importCookie('P', 'PHPSESSID=777_sid-old');
  // 站点改认新凭据；旧凭据的在途核验稍后才返回 requires_login。
  env.fakeP.state.cookieValue = '777_sid-new';
  env.fakeP.state.profileAllRequiresLoginTimes = 1;
  let release;
  env.fakeP.state.profileAllWait = new Promise((resolve) => { release = resolve; });

  const round = env.refresh.startRound();
  const entered = await until(() => env.fakeP.requests.some((req) => req.path.endsWith('/profile/all')));
  assert.equal(entered, true, '旧凭据核验必须先在途');

  // 本进程重新获准：此时在途核验尚未失败，待办事实还不存在。
  await env.login.importCookie('P', 'PHPSESSID=777_sid-new');
  portCookie = 'PHPSESSID=777_sid-new';
  assert.equal(
    env.journal.read().filter((fact) => fact.type === 'refresh_check_pending').length,
    0,
    '恢复请求到达时待办尚未写入',
  );

  release();
  const first = await round.done;
  assert.deepEqual(first.pending.map((row) => row.reason), ['requires_login']);

  const recovered = await until(
    () => env.journal.read().some((fact) => fact.type === 'refresh_check_recovered'),
  );
  assert.equal(recovered, true, '待办写入后恢复链必须在同一进程内消费并完成核验');

  const summaries = env.facts
    .filter((fact) => fact.detail.type === 'refresh_round_completed')
    .map((fact) => fact.detail);
  assert.equal(summaries.length, 2, '恢复核验另起一轮并完成');
  assert.equal(summaries[1].completed, 1);
  assert.equal(summaries[1].pending, 0);
});
