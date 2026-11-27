// B05 M5 整改 r39（二审 r16 R16-02）：timer 回调入口不得重复判定「零订阅者」。
// 该不变量由两处保证：建 timer 只在有订阅者时发生，最后一位注销同步清掉全部活跃 timer；
// 回调里 Map.delete 与判定之间没有可调入用户代码的操作。故回调内的判定是冗余分支（最高要求 4）。
// 本条以「两条注销路径各停 2 次 GET」为唯一判据：删掉回调内判定后两路仍成立，且链上门槛仍在。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

const SOURCE = new URL('../../../src/web/waterfall/similarity-session.js', import.meta.url);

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

function bench() {
  const gets = [];
  let roundCalls = 0;
  const session = createSimilaritySession({
    fetchRound: async (_artistId, roundId) => {
      gets.push(roundId);
      roundCalls += 1;
      // 首次与重试都如实「未完成」：只数 GET 次数，不让任何一轮被消费掉。
      return roundCalls === 0 ? null : { artistId: 1, roundId, status: 'running' };
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
  });
  session.start();
  return { session, gets };
}

test('R16-02 到期前注销：定时器被清、回调即使被调用也不再发 GET（共 2 次）', async () => {
  const probe = timerProbe();
  const { session, gets } = bench();
  try {
    const off = session.subscribeApplied(() => true);
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.equal(gets.length, 1, '首次核证 1 次 GET');
    assert.equal(probe.timers.length, 1, '有订阅者才建 timer');

    off();
    assert.equal(probe.timers[0].active, false, '最后一位注销同步清掉活跃 timer');
    // 模拟已排入事件队列的过期回调：链上 requireViewer 门槛必须拦住，且回调本身不再判定。
    probe.timers[0].fn();
    await new Promise((resolve) => { setImmediate(resolve); });
    assert.equal(gets.length, 1, '离页后不得再发 GET');
  } finally {
    session.stop();
    probe.restore();
  }
});

test('R16-02 到期后注销：timer 到期先入链、链上判零订阅者，仍停在 2 次 GET', async () => {
  const probe = timerProbe();
  const { session, gets } = bench();
  try {
    const off = session.subscribeApplied(() => true);
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
    assert.equal(gets.length, 1);
    const pending = session.flush();
    await new Promise((resolve) => { setImmediate(resolve); });
    probe.timers[0].fn();
    off();
    await pending;
    await new Promise((resolve) => { setImmediate(resolve); });
    assert.equal(gets.length, 2, '到期后的唤醒由链上门槛拦截：总共 2 次 GET');
  } finally {
    session.stop();
    probe.restore();
  }
});

test('R16-02 回调入口已无零订阅判定：只剩建 timer 与链上两处', () => {
  const source = fs.readFileSync(SOURCE, 'utf8');
  const timerCallback = source.slice(source.indexOf('const timer = setTimeout('), source.indexOf('timer.unref?.()'));
  assert.doesNotMatch(timerCallback, /appliedSubscribers\.size === 0/, '回调内不得再判定零订阅者');
  assert.equal(
    (source.match(/appliedSubscribers\.size === 0/g) ?? []).length,
    3,
    '仅剩三处：无视图可应用、建 timer 前、链上 requireViewer',
  );
});
