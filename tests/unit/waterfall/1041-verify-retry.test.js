// B05 M5 整改 r10-b02（二审全量 r3 阻断 1/2）：核证失败不得降级为可应用；
// 首次消费、补跑、重试三条路径共用 consumedRounds 唯一提交判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

function setup({ round, applied }) {
  // 684 ①：无游标 ⇒ 只建基线、不消费；本例证核证／重试槽，起点是已建立的水位 0。
  const map = new Map([['similarity_cursor_7', '0']]);
  const writes = [];
  const notified = [];
  const fetches = [];
  let appliedCalls = 0;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      fetches.push(roundId);
      return round();
    },
    // 与 repository.listCompletedRoundsAfter 同契约：无 after⇒基线段；有 after⇒升序未读行。
    // 游标只经批次走查推进（S-02），故夹具必须能在核证成功后返回该轮。
    fetchSince: async (artistId, after = null) => {
      if (after == null) return { rounds: [], nextCompletedSeq: 0 };
      try {
        const fact = round();
        const rows = fact.completedSeq > after ? [{ roundId: fact.roundId, completedSeq: fact.completedSeq }] : [];
        return { rounds: rows, nextCompletedSeq: rows.length ? fact.completedSeq : after };
      } catch {
        return { rounds: [], nextCompletedSeq: after };
      }
    },
    storage: {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => {
        writes.push([key, value]);
        map.set(key, value);
      },
    },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(async () => {
    appliedCalls += 1;
    return applied();
  });
  session.start();
  return { session, writes, notified, fetches, applied: () => appliedCalls };
}

test('1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始', async () => {
  let completed = false;
  const seen = setup({
    round: () => {
      if (!completed) throw new Error('round_unavailable');
      return { roundId: 1, status: 'completed', completedSeq: 3, reordered: false };
    },
    applied: () => true,
  });
  const event = { kind: 'similarity-complete', artistId: 7, roundId: 1 };
  await seen.session.handleWaterfallEvent(event);
  await seen.session.handleWaterfallEvent(event);
  await seen.session.handleWaterfallEvent(event);
  assert.equal(seen.applied(), 0, '未证实 completed 的轮不得应用视图');
  assert.deepEqual(seen.notified, []);
  assert.deepEqual(seen.writes, []);
  assert.equal(seen.fetches.length, 3, '每次重试都重新核证');

  completed = true;
  await seen.session.handleWaterfallEvent(event);
  assert.equal(seen.applied(), 1);
  assert.equal(seen.notified.length, 1);
  assert.equal(seen.writes.length, 1);
  seen.session.stop();
});

test('1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放', async () => {
  let allowApply = false;
  const seen = setup({
    round: () => ({ roundId: 2, status: 'completed', completedSeq: 3, reordered: true }),
    applied: () => allowApply,
  });
  const event = { kind: 'similarity-complete', artistId: 7, roundId: 2 };
  await seen.session.handleWaterfallEvent(event); // 核证通过即通知；视图失败 → 进补跑槽
  assert.equal(seen.applied(), 1);
  assert.deepEqual(seen.notified.map((detail) => detail.roundId), [2], '视图未应用仍交付完成通知恰一次（离页也执行）');
  assert.deepEqual(seen.writes, [['similarity_cursor_7', '3']], '游标由批次走查推进（:692③），与视图应用无关');

  allowApply = true;
  await seen.session.handleWaterfallEvent(event); // 补跑成功
  assert.equal(seen.applied(), 2, '视图失败的那一轮仍须被重放一次（:692④ view 槽）');
  assert.equal(seen.notified.length, 1);
  assert.equal(seen.writes.length, 1);
  assert.equal(seen.writes[0][1], '3');

  await seen.session.handleWaterfallEvent(event); // 同轮重放
  assert.equal(seen.applied(), 2, '已消费的轮不得再次应用（累计不变：补跑后的 2 次不回退）');
  assert.equal(seen.notified.length, 1, '已消费的轮不得再次通知');
  assert.equal(seen.writes.length, 1, '游标对同一轮只写一次');
  seen.session.stop();
});

// S-03（r12）：首个核证失败与首个视图失败都必须立即登记该画师唯一的重试定时器；
// 依赖恢复后由定时器自动交付，不依赖任何后续 SSE／重连／选择变更／重新挂载。
function timerProbe() {
  const timers = [];
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, ms) => {
    const timer = { fn, ms, unref() {} };
    timers.push(timer);
    return timer;
  };
  globalThis.clearTimeout = () => {};
  return {
    timers,
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

test('1041 S-03 首次核证失败即登记定时器，恢复后自动交付', async () => {
  const env = realEnv();
  let failVerify = true;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      if (failVerify) {
        failVerify = false;
        throw new Error('round_unavailable');
      }
      return env.repository.view.getRoundById({ artistId, roundId });
    },
    fetchSince: (artistId, after, limit) => env.repository.view.listCompletedRoundsAfter(artistId, { afterCompletedSeq: after, limit }),
    storage: env.storage,
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => env.notified.push(detail),
  });
  session.subscribeApplied(() => true);
  const probe = timerProbe();
  try {
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: env.roundId });
    assert.equal(probe.timers.length, 1, '首个核证失败立即登记重试定时器');
    assert.deepEqual(env.notified, [], '未证实完成不得通知');
    assert.equal(env.values.get('similarity_cursor_1'), '0', '未证实完成不得写游标');

    probe.timers[0].fn();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(env.notified.map((detail) => detail.roundId), [env.roundId], '恢复后由定时器自动交付');
    assert.equal(env.values.get('similarity_cursor_1'), String(env.roundId), '交付后由同一游标走查推进');
  } finally {
    session.stop();
    probe.restore();
    env.db.close();
  }
});

test('1041 S-03 首次视图失败即登记定时器，恢复后自动交付', async () => {
  let applyOk = false;
  const env = realEnv();
  let appliedCalls = 0;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => env.repository.view.getRoundById({ artistId, roundId }),
    fetchSince: (artistId, after, limit) => env.repository.view.listCompletedRoundsAfter(artistId, { afterCompletedSeq: after, limit }),
    storage: env.storage,
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => env.notified.push(detail),
  });
  session.subscribeApplied(() => {
    appliedCalls += 1;
    return applyOk;
  });
  const probe = timerProbe();
  try {
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: env.roundId });
    assert.equal(probe.timers.length, 1, '首个视图失败立即登记同一重试定时器');
    assert.deepEqual(env.notified.map((detail) => detail.roundId), [env.roundId], '视图未应用仍交付完成通知恰一次');

    applyOk = true;
    probe.timers[0].fn();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(env.notified.map((detail) => detail.roundId), [env.roundId], '恢复后由定时器自动交付');
    assert.equal(appliedCalls, 2, '视图重放一次后提交');
    assert.equal(env.values.get('similarity_cursor_1'), String(env.roundId), '交付后由同一游标走查推进');
  } finally {
    session.stop();
    probe.restore();
    env.db.close();
  }
});

// S-03 的真实输入：真 SQLite ＋ 017 迁移 ＋ 一条已完成轮，持久水位 0（与 r12 S03 探针同装配）。
function realEnv() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.exec('INSERT INTO artist(id) VALUES (1)');
  const repository = createSimilarityStores(db);
  const { roundId } = repository.rounds.startRound({ artistId: 1, cards: [] });
  repository.commit.completeRound({ roundId, build: () => [], decide: () => false });
  const values = new Map([['similarity_cursor_1', '0']]);
  return {
    db,
    repository,
    roundId,
    values,
    notified: [],
    storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
  };
}
