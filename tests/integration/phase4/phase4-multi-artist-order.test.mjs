// 第4阶段（用户 2026-12-19 裁决）：多画师同时勾选时的归属、主卡与排序。
// 规则原文：同一合作作品只按可信主作者出个人主卡；参与画师只保留关联入口；
// 同一作品在一次可见全序中只出现一次；一次排序求值只装载一份已发布作品集合。
// 真 SQLite + 真瀑布流域装配验证归属与排序，排序快照用真实注入面计数。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { applyOwnerDecision } from '../../../src/server/attribution/ownership.js';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';

function seedCoop(env, { uploader, pid, postedAt = 100 }) {
  const roundId = env.seed.round().id;
  const workId = env.seed.work({ source: 'Y', sourcePid: `Y-${pid}`, postedAt });
  env.db
    .prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', ?)",
    )
    .run(workId, String(pid), postedAt);
  env.seed.release({ roundId, artistId: uploader, source: 'Y', workId });
  return workId;
}

test('第4阶段 多画师：可信主作者改判后旧视图移出、新主作者视图进入，参与者只留关联卡', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const main = env.seed.artist();
  const workId = seedCoop(env, { uploader, pid: 4101 });

  applyOwnerDecision(env.attributionRepo, {
    pid: 4101,
    setMainArtist: uploader,
    addParticipants: [uploader, main],
  });
  assert.equal(env.repository.cardsOf(uploader).find((card) => card.workId === workId)?.association, false);
  assert.equal(env.repository.cardsOf(main, { association: true }).find((card) => card.workId === workId)?.association, true);

  applyOwnerDecision(env.attributionRepo, {
    pid: 4101,
    setMainArtist: main,
    addParticipants: [uploader, main],
  });
  assert.equal(env.repository.cardsOf(uploader).some((card) => card.workId === workId), false, '旧主作者视图必须移出');
  assert.equal(env.repository.cardsOf(main).find((card) => card.workId === workId)?.association, false, '新主作者出个人主卡');
  assert.equal(env.repository.cardsOf(uploader, { association: true }).find((card) => card.workId === workId)?.association, true);
});

test('第4阶段 多画师：同一作品全序只出一张主卡，且一次求值只装载一份发布集合', () => {
  const cardsByArtist = {
    11: [
      {
        workId: 501,
        artistId: 11,
        pageKey: null,
        association: false,
        sources: [{ source: 'Y', sourcePid: '501', status: 'available', postedAt: 100 }],
      },
    ],
    22: [
      {
        workId: 501,
        artistId: 22,
        pageKey: null,
        association: true,
        sources: [{ source: 'Y', sourcePid: '501', status: 'available', postedAt: 100 }],
      },
      {
        workId: 502,
        artistId: 22,
        pageKey: null,
        association: false,
        sources: [{ source: 'Y', sourcePid: '502', status: 'available', postedAt: 200 }],
      },
    ],
  };
  let inventoryLoads = 0;
  const repository = {
    cardsOf(artistId, { association = false, snapshot = (load) => load() } = {}) {
      const inventory = snapshot(() => {
        inventoryLoads += 1;
        return cardsByArtist;
      });
      return (inventory[artistId] ?? []).filter((card) => card.association === association);
    },
  };
  const order = createWaterfallOrder({
    repository,
    prefs: { get: () => null },
    priority: { orderFor: () => ['Y', 'D', 'P'] },
    markers: [],
    postedAtOfSource: () => null,
    recoveryOf: () => false,
  });

  const entries = order.orderKeys({ artistIds: [11, 22], clustersOf: () => [] });
  assert.deepEqual(entries.map((entry) => entry.card.workId), [501, 502], '主卡与另一作品按全局时间稳定出序');
  assert.equal(entries.filter((entry) => entry.card.workId === 501).length, 1, '同一作品身份只出一张');
  assert.equal(entries[0].card.association, false, '重复身份优先保留个人主卡');
  assert.equal(inventoryLoads, 1, '两个画师及关联视图共用同一次发布集合装载');
});
