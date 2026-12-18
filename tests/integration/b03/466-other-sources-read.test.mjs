// 486/487（B03 待依赖项，依赖 B02 seq 76 已闭合）：画师主行「其他来源」入口的数据入口＝
// 真实已验收来源（source_adapter.state='active'）经 priority.availableSources 注入，
// 一源一条分组、单源多账号归同一组；主来源（P/Y/D）不进其他来源浮层。
// 本用例只走生产读面 listArtistPanel + createPriorityResolver，不 mock 分组规则。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';

test('465/466 其他来源＝真实 active 非主来源；一源一条、单源多账号同组', (t) => {
  const env = createWaterfallEnv(t);
  // 真实来源启用：K 由 pending_verification 验收为 active（B02 seq 76 的新来源登记语义）。
  env.db.prepare("INSERT INTO source_adapter(source,state) VALUES ('K','active')").run();

  const artistId = env.seed.artist();
  env.identityRepo.addAccount({
    artistId, platform: 'P', accountUid: 'p-1', displayName: '画师P', evidence: [],
  });
  const k1 = env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-1', displayName: '画师K1', evidence: [],
  });
  const k2 = env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-2', displayName: '画师K2', evidence: [],
  });

  const panel = listArtistPanel(env.identityRepo, {
    otherSourceKeys: env.priority.availableSources,
  });
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.ok(row, '画师行必须存在');

  // 一源一条：只有 K 一个分组，主来源 P 不出现。
  assert.deepEqual(row.otherSources.map((group) => group.platform), ['K']);
  const group = row.otherSources[0];
  // 单源多独立账号按钮同组（浮层内自动换行由渲染层承担）。
  assert.deepEqual(group.accounts.map((account) => account.id).sort(), [k1, k2].sort());
  assert.equal(group.accounts.every((account) => account.platform === 'K'), true);
});

test('465/466 来源未验收为 active 时不出现其他来源分组（不虚构数据入口）', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-1', displayName: '画师K1', evidence: [],
  });

  const panel = listArtistPanel(env.identityRepo, {
    otherSourceKeys: env.priority.availableSources,
  });
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.deepEqual(row.otherSources, [], 'K 仍为 pending_verification，不得出现在其他来源');
});

test('466/F-11 其他来源分组的账号全部停用后不再出现在读面（入口与浮层不保留空壳）', (t) => {
  const env = createWaterfallEnv(t);
  env.db.prepare("INSERT INTO source_adapter(source,state) VALUES ('K','active')").run();
  const artistId = env.seed.artist();
  const k1 = env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-1', displayName: '画师K1', evidence: [],
  });
  const health = createAccountHealthRepository(env.db);
  health.putRecord({ accountId: k1, state: 'disabled', version: 1, plan: {} });

  const panel = listArtistPanel(env.identityRepo, {
    otherSourceKeys: env.priority.availableSources,
    health,
  });
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.deepEqual(row.otherSources, [], '唯一账号停用后该来源组不再产生入口');
  // 账号本身仍在读面（隐藏是显示规则，不删除记录）。
  assert.equal(row.accounts.length, 1);
});

test('466/F-11 同来源仍有可用账号时保留分组，停用账号由共享按钮组件隐藏', (t) => {
  const env = createWaterfallEnv(t);
  env.db.prepare("INSERT INTO source_adapter(source,state) VALUES ('K','active')").run();
  const artistId = env.seed.artist();
  const k1 = env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-1', displayName: '画师K1', evidence: [],
  });
  env.identityRepo.addAccount({
    artistId, platform: 'K', accountUid: 'k-2', displayName: '画师K2', evidence: [],
  });
  const health = createAccountHealthRepository(env.db);
  health.putRecord({ accountId: k1, state: 'disabled', version: 1, plan: {} });

  const panel = listArtistPanel(env.identityRepo, {
    otherSourceKeys: env.priority.availableSources,
    health,
  });
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.equal(row.otherSources.length, 1, '仍有可用账号 → 入口保留');
  assert.equal(row.otherSources[0].accounts.length, 2, '读面不删记录，隐藏由共享按钮组件执行');
});
