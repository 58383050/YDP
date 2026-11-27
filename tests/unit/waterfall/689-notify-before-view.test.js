// B05 M5 r35t-b（m5-plan.md:689 / :692④）：核证通过且范围仍真 ⇒ 先 notify（离页也执行），
// 再向已挂载页发 applied；无挂载订阅者时定时器暂停、列表保留；视图真失败才登记重试。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function env({ rounds = new Map() } = {}) {
  const calls = [];
  const notices = [];
  const timers = [];
  const store = new Map([['similarity_cursor_1', '0']]);
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, ms) => {
    const timer = { fn, ms, unref() {} };
    timers.push(timer);
    return timer;
  };
  globalThis.clearTimeout = () => {};
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      calls.push(`GET:${roundId}`);
      return rounds.get(roundId) ?? { roundId, status: 'completed', completedSeq: roundId, reordered: false };
    },
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (_artistId, after = null) => {
      const rows = after == null ? [] : [...rounds.values()].filter((row) => row.completedSeq > after);
      return { rounds: rows, nextCompletedSeq: rows.length ? rows.at(-1).completedSeq : (after ?? 0) };
    },
    storage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => {
      calls.push(`notify:${detail.roundId}`);
      notices.push(detail.roundId);
    },
  });
  const attach = (fn) =>
    session.subscribeApplied(() => {
      calls.push('applied');
      return fn ? fn() : true;
    });
  return {
    session,
    calls,
    notices,
    timers,
    attach,
    cursor: () => store.get('similarity_cursor_1'),
    restore() {
      session.stop();
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

test('689 view-ok：notify 早于 applied', async () => {
  const e = env();
  e.attach();
  try {
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.deepEqual(e.calls, ['GET:1', 'notify:1', 'applied']);
    assert.deepEqual(e.notices, [1]);
  } finally {
    e.restore();
  }
});

test('689 无订阅者：notify 仍交付一次，且不启动任何定时器', async () => {
  const e = env();
  try {
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.deepEqual(e.notices, [1]);
    assert.deepEqual(e.calls, ['GET:1', 'notify:1']);
    assert.deepEqual(e.timers, []);
  } finally {
    e.restore();
  }
});

test('689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知', async () => {
  let ok = false;
  const e = env();
  e.attach(() => ok);
  try {
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.deepEqual(e.notices, [1], '视图失败前已完成通知');
    assert.deepEqual(e.calls, ['GET:1', 'notify:1', 'applied']);
    assert.deepEqual(e.timers.map((t) => t.ms), [5000]);

    ok = true;
    e.timers[0].fn();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(e.notices, [1], '重放成功不得发第二条通知');
    assert.deepEqual(e.calls, ['GET:1', 'notify:1', 'applied', 'applied'], '重放不再核证');
  } finally {
    e.restore();
  }
});

// 离页期间连续两轮完成：通知各一次（不重复），回挂后两次视图应用都发生，
// 游标最终推进到两轮的最大值。view 槽只差视图，drain 不得回到核证（那会被 consumedRounds
// 判 'skipped' 而让第二次视图应用永远为 0）；verify 槽也不得被 drain 反复核证。
test('689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大', async () => {
  const rounds = new Map([
    [4, { roundId: 4, status: 'completed', completedSeq: 9, reordered: false }],
    [5, { roundId: 5, status: 'completed', completedSeq: 10, reordered: true }],
  ]);
  const e = env({ rounds });
  let applied = 0;
  try {
    // 离页：无订阅者，两轮先后完成 ⇒ 各交付一次通知，视图留 view 槽
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 4 });
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 5 });
    assert.deepEqual(e.notices, [4, 5], '离页两轮各通知一次');
    assert.deepEqual(e.calls, ['GET:4', 'notify:4', 'GET:5', 'notify:5'], '离页不应用视图、不重复核证');
    assert.deepEqual(e.timers, [], '无订阅者不排定时器');
    assert.equal(e.cursor(), '10', '离页交付的轮照常推进游标（N-01），只留视图槽');

    // 回挂：一次 flush 把 view 槽推到空，两次视图应用都发生、通知不重复
    e.attach(() => {
      applied += 1;
      return true;
    });
    await e.session.flush({ artistId: 1 });
    assert.equal(applied, 2, '两次视图应用都发生');
    assert.deepEqual(e.notices, [4, 5], '回挂不重发通知');
    assert.deepEqual(
      e.calls,
      ['GET:4', 'notify:4', 'GET:5', 'notify:5', 'applied', 'applied'],
      '重放 view 槽不重跑核证 GET',
    );
    assert.equal(e.cursor(), '10', '游标推进到两轮的最大 completedSeq');
    assert.deepEqual(e.timers, [], '重放成功不排定时器');
  } finally {
    e.restore();
  }
});

// r35t-e：视图失败登记 view 槽后，同一次 flush 的游标批次仍会再次遇到同一轮。
// 判重命中只允许出 verify 槽；view 槽代表「事实已交付、视图未应用」，必须留给
// drainRefresh 重放，否则定时器唤醒时槽已空，该轮视图永不重放（实测 appliedCalls 停在 1）。
test('689 视图失败后同轮被游标再次遇到：view 槽保留，定时器唤醒后重放一次、通知仍一条', async () => {
  const rounds = new Map([[1, { roundId: 1, status: 'completed', completedSeq: 3, reordered: false }]]);
  let ok = false;
  let appliedCalls = 0;
  const e = env({ rounds });
  e.attach(() => {
    appliedCalls += 1;
    return ok;
  });
  try {
    await e.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.equal(appliedCalls, 1, '首次视图应用失败');
    assert.deepEqual(e.notices, [1], '通知仍只有一条');
    assert.deepEqual(e.timers.map((t) => t.ms), [5000], '视图失败登记 5000ms 重试');
    assert.equal(e.cursor(), '3', '同一轮已被游标批次走查越过（事实已交付）');

    ok = true;
    e.timers[0].fn();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(appliedCalls, 2, '定时器唤醒后视图重放一次');
    assert.deepEqual(e.notices, [1], '重放不得发第二条通知');
    assert.equal(e.cursor(), '3', '重放不重复推进游标');
  } finally {
    e.restore();
  }
});
