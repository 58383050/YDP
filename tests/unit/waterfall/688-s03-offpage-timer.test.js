// B05 M5 整改 r36a（m5-plan:689／:692④，二审 r14 S-03）：离页（零订阅者）时核证失败不排定时器，
// 失败槽保留，回挂由 flush 重放；最后一位订阅者注销时清掉本会话全部重试定时器。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function timerProbe() {
  const timers = [];
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, ms) => {
    const timer = { fn, ms, active: true, unref() {} };
    timers.push(timer);
    return timer;
  };
  globalThis.clearTimeout = (timer) => {
    if (timer) timer.active = false;
  };
  return {
    timers,
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

function bench({ round = () => null } = {}) {
  const values = new Map([['similarity_cursor_1', '0']]);
  const notices = [];
  let current = round;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => current(artistId, roundId),
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (_artistId, after = null) => {
      const rows = after == null || Number(after) >= 1 ? [] : [{ roundId: 1, completedSeq: 1 }];
      return { rounds: rows, nextCompletedSeq: rows.length ? 1 : (after ?? 0) };
    },
    storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => notices.push(fact),
  });
  session.start();
  return {
    session,
    notices,
    values,
    recover: () => {
      current = (artistId, roundId) => ({ artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false });
    },
  };
}

test('S-03 离页：核证失败不排定时器、槽保留；回挂后由 flush 重放恰一次', async () => {
  const benchCase = bench();
  const probe = timerProbe();
  try {
    await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.deepEqual(probe.timers, [], '零订阅者核证失败不得排定时器');
    assert.deepEqual(benchCase.notices, [], '未证实完成不得通知');
    assert.equal(benchCase.values.get('similarity_cursor_1'), '0', '未交付不得推进游标');

    benchCase.recover();
    let applied = 0;
    benchCase.session.subscribeApplied(() => {
      applied += 1;
      return true;
    });
    await benchCase.session.flush();
    assert.equal(applied, 1, '回挂 flush 重放保留的槽恰一次');
    assert.deepEqual(benchCase.notices.map((fact) => fact.roundId), [1], '通知恰一次');
    assert.equal(benchCase.values.get('similarity_cursor_1'), '1', '交付后游标由同一批次走查推进');
    assert.deepEqual(probe.timers, [], '重放成功不排定时器');
  } finally {
    benchCase.session.stop();
    probe.restore();
  }
});

test('S-03 已挂载失败后注销最后一位订阅者：定时器被清，不再定时重取', async () => {
  const benchCase = bench();
  const probe = timerProbe();
  try {
    const off = benchCase.session.subscribeApplied(() => true);
    await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.equal(probe.timers.length, 1, '挂载时核证失败登记重试定时器');
    assert.equal(probe.timers[0].active, true);

    off();
    assert.equal(probe.timers[0].active, false, '最后一位订阅者注销即清定时器');
    assert.equal(probe.timers.length, 1, '注销后不再登记新的定时器');

    benchCase.recover();
    await benchCase.session.flush();
    assert.deepEqual(benchCase.notices.map((fact) => fact.roundId), [1], '回挂 flush 重放保留的槽');
  } finally {
    benchCase.session.stop();
    probe.restore();
  }
});

test('S-03 到期回调先出队再注销：离页后不得再发 GET', async () => {
  const probe = timerProbe();
  const gets = [];
  let begun;
  const started = new Promise((resolve) => { begun = resolve; });
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let calls = 0;
  const session = createSimilaritySession({
    fetchRound: async () => {
      gets.push(1);
      calls += 1;
      if (calls === 2) {
        begun();
        return gate;
      }
      return null;
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
  });
  try {
    const off = session.subscribeApplied(() => true);
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.equal(gets.length, 1, '首次核证失败只发一条 GET');
    assert.equal(probe.timers.length, 1, '失败登记一条重试定时器');

    const inFlight = session.flush();
    await started;
    assert.equal(gets.length, 2, '正常 open 发起第二次 GET 并在途');

    probe.timers[0].fn();
    off();
    release(null);
    await inFlight;
    await new Promise((resolve) => { setImmediate(resolve); });

    assert.equal(gets.length, 2, '已入链的唤醒在离页后不得再发 GET');
  } finally {
    session.stop();
    probe.restore();
  }
});
