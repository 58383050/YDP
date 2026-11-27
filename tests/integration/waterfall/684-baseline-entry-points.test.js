// B05 M5 r35（m5-plan:692 ①）：无游标时基线由唯一 flush 入口建立——mount／重连／选择变更
// 三个入口走同一条路，不是只有选择变更回调会写基线；实时事件携 roundId 时直接核对待办。
// D-01 补充（:692）：每个画师一条串行链，画师 2 的基线挂起不得拖住画师 1 的交付。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';

const row = (roundId, completedSeq) => ({
  roundId,
  completedSeq,
  status: 'completed',
  reordered: false,
});

function bench({ cursors = {}, selected = [1], rounds = new Map(), baselineSeq = () => 0 } = {}) {
  const store = new Map();
  for (const [artistId, value] of Object.entries(cursors)) {
    store.set(`similarity_cursor_${artistId}`, String(value));
  }
  const since = [];
  const roundCalls = [];
  const notices = [];
  const gates = new Map(); // artistId -> { promise, release }
  const selection = selected;
  let change = null;
  const session = createSimilaritySession({
    fetchSince: async (artistId, after, limit) => {
      since.push([artistId, after, limit]);
      const gate = gates.get(artistId);
      if (gate) await gate.promise;
      if (after == null) return { rounds: [], nextCompletedSeq: baselineSeq(artistId) };
      const rows = (rounds.get(artistId) ?? [])
        .filter((item) => item.completedSeq > after)
        .sort((left, right) => left.completedSeq - right.completedSeq)
        .slice(0, limit);
      return { rounds: rows, nextCompletedSeq: rows.length ? rows.at(-1).completedSeq : after };
    },
    fetchRound: async (artistId, roundId) => {
      roundCalls.push([artistId, roundId]);
      return (rounds.get(artistId) ?? []).find((item) => item.roundId === roundId) ?? null;
    },
    storage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value)),
    },
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      change = cb;
    },
    notify: (fact) => notices.push(fact),
  });
  session.subscribeApplied(() => true);
  session.start();
  return {
    session,
    since,
    roundCalls,
    notices,
    change: () => change(),
    cursor: (artistId) => store.get(`similarity_cursor_${artistId}`) ?? null,
    hold(artistId) {
      let release;
      const promise = new Promise((resolve) => {
        release = resolve;
      });
      gates.set(artistId, { promise, release });
      return release;
    },
  };
}

const handlersOf = (session) => createStreamHandlers({
  session,
  refresh: () => {},
  bumpReviewRevision: () => {},
  bumpCrawlRevision: () => {},
  bumpNotificationsRevision() {},
  onDownload: () => {},
});

const tick = () => new Promise((resolve) => setImmediate(resolve));
const ids = (facts) => facts.map((fact) => fact.roundId);

test('684 无游标挂载：mount flush 自建基线并按新游标交付断线期间的轮', async () => {
  const benchCase = bench({ rounds: new Map([[1, [row(11, 1)]]]) });
  await benchCase.session.flush();
  assert.deepEqual(benchCase.since, [[1, null, 1], [1, 0, 20]], '先取基线，再用基线游标补取');
  assert.deepEqual(ids(benchCase.notices), [11], '断线期间完成的轮交付一次');
  assert.equal(benchCase.cursor(1), '1');
});

test('684 无游标重连：open flush 走同一路径建基线', async () => {
  const benchCase = bench({ rounds: new Map([[1, [row(11, 1)]]]) });
  await handlersOf(benchCase.session).open();
  assert.deepEqual(benchCase.since, [[1, null, 1], [1, 0, 20]]);
  assert.deepEqual(ids(benchCase.notices), [11]);
  assert.equal(benchCase.cursor(1), '1');
});

test('684 无游标选择变更：只经同一 flush 建基线（不另起基线路径）', async () => {
  const benchCase = bench({ rounds: new Map([[1, [row(11, 1)]]]) });
  await benchCase.change();
  assert.deepEqual(benchCase.since, [[1, null, 1], [1, 0, 20]]);
  assert.deepEqual(ids(benchCase.notices), [11]);
  assert.equal(benchCase.cursor(1), '1');
});

test('684 无游标实时事件：携 roundId 直接核对待办，不被无游标短路', async () => {
  const benchCase = bench({ rounds: new Map([[1, [row(1, 1)]]]) });
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  assert.deepEqual(benchCase.since, [], '实时入口不另取基线');
  assert.deepEqual(benchCase.roundCalls, [[1, 1]], '按事件轮身份核证一次');
  assert.deepEqual(ids(benchCase.notices), [1]);
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  assert.equal(benchCase.notices.length, 1, '同一轮不重复交付');
});

test('684 无游标并发入口只建一次基线：挂载与重连不重复取水位', async () => {
  const benchCase = bench({ rounds: new Map([[1, [row(11, 1)]]]) });
  await Promise.all([benchCase.session.flush(), benchCase.session.flush(), handlersOf(benchCase.session).open()]);
  const baselines = benchCase.since.filter(([, after]) => after == null);
  assert.equal(baselines.length, 1, '同一画师同一时刻只有一次基线读取');
  assert.deepEqual(baselines, [[1, null, 1]]);
  assert.deepEqual(ids(benchCase.notices), [11], '补取仍只交付一次');
  assert.equal(benchCase.cursor(1), '1');
});

test('684 跨画师基线：画师 2 挂起时画师 1 独立交付，随后的画师 2 不丢', async () => {
  const rounds = new Map([[1, [row(11, 1)]], [2, [row(21, 1)]]]);
  const benchCase = bench({ selected: [1, 2], rounds });
  const releaseArtist2 = benchCase.hold(2);
  const pending = benchCase.change();
  await tick();
  await tick();
  assert.deepEqual(ids(benchCase.notices), [11], '画师 1 不等画师 2 的基线');
  assert.equal(benchCase.cursor(1), '1');
  assert.equal(benchCase.cursor(2), null, '画师 2 基线仍未回');

  releaseArtist2();
  await pending;
  assert.deepEqual(ids(benchCase.notices), [11, 21]);
  assert.equal(benchCase.cursor(2), '1');
});

test('684 跨画师基线：挂起的是链上第一个画师，后面的画师仍独立交付', async () => {
  const rounds = new Map([[1, [row(11, 1)]], [2, [row(21, 1)]]]);
  const benchCase = bench({ selected: [2, 1], rounds });
  const releaseArtist2 = benchCase.hold(2);
  const pending = benchCase.change();
  await tick();
  await tick();
  assert.deepEqual(ids(benchCase.notices), [11], '画师 2 排在前也拖不住画师 1');
  assert.equal(benchCase.cursor(1), '1');

  releaseArtist2();
  await pending;
  assert.deepEqual(ids(benchCase.notices), [11, 21]);
});
