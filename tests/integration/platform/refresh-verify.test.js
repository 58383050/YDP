// D4/D5（二审 r4）启动核验目标与可读载体集成判定（自 refresh.test.js 按规则簇拆分，
// 用例文本与断言逐字保留）。判定面单元＝真实 DB + 真假站 socket；端口池以注入替身承载
// （替身与共用夹具见 _refresh-helpers.js）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { unbindAccount } from '../../../src/server/identity/binding.js';
import { loginAndWait, profileAllRequests, setup, stubPool } from './_refresh-helpers.js';

test('D4（二审 r4）启动核验枚举画师账号：两画师账号同一登录身份各核验一次；解绑后不再发起', async (t) => {
  const { fakeP, identity, login, refresh } = await setup(t, { illustIds: [1], managedUids: ['777'] });
  await loginAndWait(login); // 授权身份＝platform_account 777；画师账号 777 为 setup 种子
  // 再绑定第二个画师账号 888（同一登录身份授权；目标枚举自 account 表）
  const artist2 = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: artist2, platform: 'P', accountUid: '888', displayName: '画师888' });
  const before = profileAllRequests(fakeP).length;
  const summary = await refresh.startRound().done;
  assert.equal(summary.completed.length, 2);
  const targets = profileAllRequests(fakeP)
    .slice(before)
    .map((r) => /\/ajax\/user\/(\d+)\//.exec(r.path)?.[1])
    .sort();
  assert.deepEqual(targets, ['777', '888'], '两个画师账号各发起一次 profile/all');
  // 凭据＝授权身份（同一登录身份的 Cookie），两个目标请求同带该 Cookie
  for (const r of profileAllRequests(fakeP).slice(before)) {
    assert.equal(r.cookie, 'PHPSESSID=777_sid-ok-1');
  }
  // 解绑 777（真实解绑写事实：binding.js unbindAccount）→ 下一轮不再发起
  const acc777 = identity.listAccountsByPlatformUid('P', '777')[0];
  const unbound = unbindAccount(identity, acc777.id);
  assert.equal(unbound.removed, true);
  const before2 = profileAllRequests(fakeP).length;
  const summary2 = await refresh.startRound().done;
  assert.equal(summary2.completed.length, 1);
  const targets2 = profileAllRequests(fakeP)
    .slice(before2)
    .map((r) => /\/ajax\/user\/(\d+)\//.exec(r.path)?.[1]);
  assert.deepEqual(targets2, ['888'], '解绑后不再对该画师账号发起');
});

test('D5（二审 r4）无可用端口：未完成核验事实落可读载体 fact-journal，能被子系统读到', async (t) => {
  const { login, db, clients, governor, backfill, records, facts, authorization, dir } = await setup(t, { illustIds: [1] });
  await loginAndWait(login);
  const noPort = stubPool({ failMode: 'no_eligible_port' }); // pool.run 恒返回 no_eligible_port
  const refresh2 = createStartupRefresh({
    db,
    login,
    authorization,
    clients,
    pool: noPort,
    governor,
    backfill,
    records,
    publish: (detail) => facts.push({ at: Date.now(), detail }),
    journal: createFactJournal({ file: path.join(dir, 'platform-facts.jsonl') }),
  });
  const summary = await refresh2.startRound().done;
  assert.equal(summary.pending.length, 1); // 不虚报完成
  // 可读载体留存（不是只有一次函数调用）：JSONL 文件按行可读（r5 B2：消费读取面属 B06/B08，
  // 本批不设无生产读者的 read 公开面——测试直接读文件，不虚构交付）
  const stored = fs
    .readFileSync(path.join(dir, 'platform-facts.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((f) => f.type === 'refresh_check_pending');
  assert.equal(stored.length, 1);
  assert.equal(stored[0].platform, 'P');
  assert.equal(stored[0].accountUid, '777');
  assert.equal(stored[0].reason, 'no_eligible_port');
  assert.ok(stored[0].at > 0, '事实带时间戳，可被 B06 RUN-04 恢复消费');
});
