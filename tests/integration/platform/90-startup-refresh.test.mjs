// seq 90（G-CAND-96 / R09-FRESH-01）：启动先显示缓存，后台对本次启动管理的每个 Pixiv
// 画师账号各核验一次；旧 6 小时 TTL 不构成跳过理由；同一轮去重；F5/HTTP 不触发新轮。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loginAndWait, profileAllRequests, setup } from './_refresh-helpers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

test('90 缓存先行、逐管理账号核验、同轮去重；缓存仍在 TTL 内也照常核验', async (t) => {
  const { fakeP, login, facts, governor, refresh } = await setup(t, {
    illustIds: [1, 2],
    managedUids: ['777', '778'],
  });
  await loginAndWait(login);
  // 旧缓存仍在 6 小时 TTL 内：只用于快速展示，不得成为跳过在线核验的理由。
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-778', { illustIds: ['1', '2'] });

  const first = refresh.startRound();
  const second = refresh.startRound();
  assert.equal(first.deduped, false);
  assert.equal(second.deduped, true, '同一轮在途/已排队核验不重复齐射');
  const summary = await first.done;

  const refreshFacts = facts.map((fact) => fact.detail).filter((detail) => detail.type.startsWith('refresh_'));
  assert.equal(refreshFacts[0].type, 'refresh_cache_displayed', '缓存展示事实先于在线核验完成');
  assert.equal(refreshFacts[0].withCache, 2);
  assert.equal(refreshFacts.filter((detail) => detail.type === 'refresh_cache_displayed').length, 1);
  assert.deepEqual(summary.completed.map((row) => row.accountUid).sort(), ['777', '778']);
  assert.equal(summary.pending.length, 0);
  assert.deepEqual(profileAllRequests(fakeP).map((r) => r.path).sort(), [
    '/ajax/user/777/profile/all',
    '/ajax/user/778/profile/all',
  ]);
  assert.deepEqual(profileAllRequests(fakeP).map((r) => r.cookie), [
    'PHPSESSID=777_sid-ok-1',
    'PHPSESSID=777_sid-ok-1',
  ], '逐账号分别请求，不合并成一次跨账号请求');
});

test('90 启动查新只由启动编排触发：HTTP/页面刷新路径不触发新轮，且无手动查新路由', async (t) => {
  const { startServer } = await import('../../helpers/server-contract.mjs');
  const app = await startServer(t, { prefix: 'r275-90-no-manual-' });
  const factsFile = path.join(app.dataDir, 'platform-facts.jsonl');
  const roundsCount = () => (fs.existsSync(factsFile)
    ? fs.readFileSync(factsFile, 'utf8').split('\n').filter(Boolean)
      .map((line) => JSON.parse(line)).filter((e) => e.type === 'refresh_round_started').length
    : 0);
  const before = roundsCount();
  for (const endpoint of ['/api/artist-panel', '/api/waterfall', '/api/dashboard/ports', '/api/platform/accounts']) {
    assert.equal((await app.request('GET', endpoint)).status, 200, endpoint);
  }
  for (const manual of ['/api/platform/refresh', '/api/refresh', '/api/crawl/refresh']) {
    assert.equal((await app.request('POST', manual, {})).status, 404, manual);
  }
  assert.equal(roundsCount(), before, 'HTTP 刷新与探测不得触发新查新轮');
});
