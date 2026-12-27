import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

// GM-301/320：完成是终态。生产组合根把每次页对落账回调接到 runPending，
// 而 runRound 内部又同步落账并发事件——同一轮会被并发重入，反复完成、completedSeq 递增、
// 重复发完成通知。这里用组合根真实装配（含生产监听）跑一轮，只允许一次完成。
async function cover(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 29 + i * 71) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}

async function settle() {
  // 落账回调触发的重入链在微任务里跑，等它们全部结算后再判终态。
  for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
}

// resume() 是启动补跑、不返回 promise；等它推进到终态（含真实解码与后续重入链）。
async function settleUntil(predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) {
      await settle();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  await settle();
}

async function runRoundWithCardCount(cardCount, { coversReady = () => true } = {}) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const bytes = await cover(5);
  const cards = Array.from({ length: cardCount }, (_, index) => ({
    workId: index + 1,
    pageKey: null,
    qualifiedNew: index === 0 ? 1 : 0,
  }));
  const events = [];
  // 观测面：组合根注入的 coverProvider 是该域唯一的事实入口。同一轮里每条执行链都会
  // 重新求值尚未落账的页对——并发重入即表现为同轮多条链同时在飞、同一页对被重复求值。
  const evaluations = [];
  let live = 0;
  let maxLive = 0;
  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      countUnsettledTasksForArtist: () => coversReady() ? 0 : 1,
      countPendingWorksForArtist: () => 0,
      hasUnsettledRescanForArtistRound: () => false,
      latestTaskRoundForArtist: () => 101,
      artistOfWork: () => 7,
    },
    waterfallFoundation: {
      repository: { cardsOf: () => cards, admittedPagesOf: () => [] },
      orderProjection: { orderKeys: ({ clustersOf }) => (clustersOf(7) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member }))) },
    },
    identityRepo: { listSelection: () => [7] },
    coverProvider: {
      factsOf: async (pair) => {
        evaluations.push(`${pair.workId}|${pair.pageKey ?? ''}|${pair.peerWorkId}|${pair.peerPageKey ?? ''}`);
        live += 1;
        maxLive = Math.max(maxLive, live);
        try {
          const state = coversReady() ? 'ready' : 'pending';
          return [
            { workId: pair.workId, pageKey: pair.pageKey, cover: bytes, coverState: state },
            { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: bytes, coverState: state },
          ];
        } finally {
          live -= 1;
        }
      },
      coverOf: () => bytes,
    },
    publish: (detail) => events.push(detail),
    clock: () => 1000,
  });

  // 进页驱动是生产入口：开轮并按本画师推进（不直接拿域内 runner）。
  domain.drive.onEntry();
  if (coversReady()) {
    await settleUntil(() => domain.read.getLatestRound(7)?.status === 'completed');
  } else {
    // 封面未就位：等每条执行链都因 cover_pending 退场、无在飞求值后再判轮态。
    await settleUntil(() => evaluations.length >= cardCount - 1 && live === 0);
    await settle();
  }
  return { domain, events, evaluations, maxLive };
}

const completesOf = (events) => events.filter((event) => event.kind === 'similarity-complete');

test('684/686 生产监听下 6 张卡只完成一次', async () => {
  const { domain, events, evaluations, maxLive } = await runRoundWithCardCount(6);
  const round = domain.read.getLatestRound(7);
  assert.equal(round.status, 'completed');
  assert.equal(round.completedSeq, 1, `completedSeq 应只推进一次，实得 ${round.completedSeq}`);
  assert.equal(completesOf(events).length, 1, `完成通知应只有 1 条，实得 ${completesOf(events).length}`);
  assert.equal(maxLive, 1, `同一轮同时只应有 1 条执行链，实测并发 ${maxLive}`);
  assert.equal(new Set(evaluations).size, evaluations.length, '同一轮同一页对不得被重复求值');
});

// 重入规模随卡数增长（4 卡 28 次、5 卡 219 次）：完成次数与卡数无关，恒为 1。
for (const cardCount of [4, 5]) {
  test(`684/686 生产监听下 ${cardCount} 张卡同样只完成一次`, async () => {
    const { domain, events } = await runRoundWithCardCount(cardCount);
    assert.equal(completesOf(events).length, 1, `完成通知应只有 1 条，实得 ${completesOf(events).length}`);
    assert.equal(domain.read.getLatestRound(7).completedSeq, 1);
  });
}

// GM-320：重启补跑只推进 running 轮。进程在抓取未结算时中断，轮留 running；
// 恢复后 resume() 补跑，落账同样会同步回调 runPending——重启路径不得二次完成。
test('686 重启路径：resume() 补跑同一轮只完成一次', async () => {
  let ready = false;
  const { domain, events, evaluations, maxLive } = await runRoundWithCardCount(6, { coversReady: () => ready });
  assert.equal(domain.read.getLatestRound(7).status, 'running');
  assert.equal(domain.read.getLatestRound(7).completedSeq, null);

  ready = true;
  evaluations.length = 0;
  domain.drive.resume();
  await settleUntil(() => domain.read.getLatestRound(7)?.status === 'completed');

  const round = domain.read.getLatestRound(7);
  assert.equal(round.status, 'completed');
  assert.equal(round.completedSeq, 1, `重启补跑应只完成一次，实得 ${round.completedSeq}`);
  assert.equal(completesOf(events).length, 1, `完成通知应只有 1 条，实得 ${completesOf(events).length}`);
  assert.equal(maxLive, 1, `重启补跑同时只应有 1 条执行链，实测并发 ${maxLive}`);
  assert.equal(new Set(evaluations).size, evaluations.length, '重启补跑同一页对不得被重复求值');
});

// GM-301/320：完成是持久层的终态迁移，不是「先查再写」。同一轮第二次完成必须 0 行受影响，
// completed_seq 不再推进——runner 的完成通知以此为准，不靠调用方自觉。
test('684 完成迁移幂等：第二次 completeRound 不推进 completed_seq', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const round = repository.rounds.startRound({ artistId: 7, cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }] });

  assert.deepEqual(repository.commit.completeRound({ roundId: round.roundId, build: () => [], decide: () => false }), { reordered: false });
  const first = repository.view.getLatestRound(7).completedSeq;
  assert.equal(first, 1);

  assert.equal(repository.commit.completeRound({ roundId: round.roundId, build: () => [], decide: () => true }), null);
  const second = repository.view.getLatestRound(7);
  assert.equal(second.completedSeq, first, `completedSeq 不得再推进，实得 ${second.completedSeq}`);
  assert.equal(second.reordered, false, '已完成轮不得被后到者覆写完成事实');
});
