// B05 M5 整改 r18-f02（一审 r15 F-02／二审 r9 F-02）：游标＝该画师已交付水位。
// completed_seq 由服务端全局分配（repository.completeRound：MAX+1，无画师条件），
// 一个画师只占其中一段稀疏子集；游标若要求整数连续，别的画师占用的号就成了永不补齐的空洞，
// 游标永久冻结、重载与每次新事件都重复应用已交付旧轮。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
import { migrate } from '../../../src/server/db.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../../integration/_listen.js';

function storageProbe(initial = {}) {
  const values = new Map(Object.entries(initial));
  const writes = [];
  return {
    writes,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value]);
      values.set(key, value);
    },
  };
}

// 假服务端：完成序全局分配（与 repository.completeRound 同规则：MAX+1，无画师条件）；
// 补取按画师、严格大于游标、升序（与 repository.listCompletedRoundsAfter 同契约）。
function fakeServer() {
  const rows = [];
  const failing = new Set();
  const fetched = []; // 每次 GET 核取的轮；「后轮不得越过未提交早轮」只能从这里看见
  let seq = 0;
  return {
    fetched,
    fail(roundId) {
      failing.add(roundId);
    },
    recover(roundId) {
      failing.delete(roundId);
    },
    complete(artistId, roundId) {
      seq += 1;
      rows.push({ artistId, roundId, status: 'completed', completedSeq: seq, reordered: false });
    },
    fetchRound: async (artistId, roundId) => {
      fetched.push(roundId);
      if (failing.has(roundId)) throw new Error('round_unavailable');
      return rows.find((row) => row.artistId === artistId && row.roundId === roundId);
    },
    fetchSince: async (artistId, afterCompletedSeq = null, limit = 20) => {
      if (afterCompletedSeq == null) return { rounds: [], nextCompletedSeq: null };
      const rounds = rows
        .filter((row) => row.artistId === artistId && row.completedSeq > afterCompletedSeq)
        .sort((left, right) => left.completedSeq - right.completedSeq)
        .slice(0, limit);
      return {
        rounds,
        nextCompletedSeq: rounds.length ? rounds[rounds.length - 1].completedSeq : afterCompletedSeq,
      };
    },
  };
}

function sessionOf({ server, storage, notified, apply, selected }) {
  let selectionChanged = null;
  const session = createSimilaritySession({
    fetchRound: server.fetchRound,
    fetchSince: server.fetchSince,
    storage,
    selectedArtists: () => selected,
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(apply);
  session.start();
  return { session, changed: () => selectionChanged() };
}

test('1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空', async () => {
  const server = fakeServer();
  const storage = storageProbe({ similarity_cursor_1: '0', similarity_cursor_2: '0' });
  const notified = [];
  const { session } = sessionOf({ server, storage, notified, apply: () => true, selected: [1, 2] });

  server.complete(1, 11); // 全局序 1
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 11 });
  server.complete(2, 21); // 全局序 2：别的画师占用，对画师 1 是空洞
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 21 });
  server.complete(1, 12); // 全局序 3
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 12 });

  assert.deepEqual(notified.map((detail) => [detail.artistId, detail.roundId]), [[1, 11], [2, 21], [1, 12]], '每轮各交付一次');
  assert.equal(storage.getItem('similarity_cursor_1'), '3', '画师 1 的游标＝已交付水位 3，不因缺全局序 2 冻结');
  assert.equal(storage.getItem('similarity_cursor_2'), '2', '画师 2 的游标只认自己的完成序');
  session.stop();

  const reloadNotified = [];
  const reload = sessionOf({ server, storage, notified: reloadNotified, apply: () => true, selected: [1, 2] });
  await reload.changed();
  assert.deepEqual(reloadNotified, [], '重载后补取为空：已交付轮不得重复通知');
  assert.equal(storage.getItem('similarity_cursor_1'), '3', '重载不得回退游标');
  reload.session.stop();
});

test('1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮', async () => {
  const server = fakeServer();
  const storage = storageProbe({ similarity_cursor_7: '0' });
  const notified = [];
  const state = { applies: 0 };
  const { session } = sessionOf({
    server,
    storage,
    notified,
    apply: () => {
      state.applies += 1;
      return false; // 轮 1 的核证已过、视图应用失败：通知照发，视图槽留待重放
    },
    selected: [7],
  });

  server.complete(7, 1);
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  assert.deepEqual(notified.map((detail) => detail.roundId), [1], '视图未应用仍交付完成通知恰一次（离页也执行）');
  assert.equal(storage.getItem('similarity_cursor_7'), '1', '游标只由批次走查推进（:692③），不因视图失败冻结');
  assert.equal(state.applies, 1, '视图应用失败一次，该轮留在待重放槽');

  server.complete(7, 2);
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
  assert.deepEqual(notified.map((detail) => detail.roundId), [1], '早轮视图槽未重放成功：后轮不得越过它交付');
  assert.equal(server.fetched.includes(2), false, '后轮事件先重放早轮槽，不取后轮');
  assert.equal(storage.getItem('similarity_cursor_7'), '1', '缺口未补：游标停在已交付的早轮');
  session.stop();

  const reloadNotified = [];
  const reload = sessionOf({ server, storage, notified: reloadNotified, apply: () => true, selected: [7] });
  await reload.changed();
  assert.deepEqual(reloadNotified.map((detail) => detail.roundId), [2], '重载从游标 1 补取：只补交未交付的后轮');
  assert.equal(storage.getItem('similarity_cursor_7'), '2', '后轮交付后游标追平');
  reload.session.stop();
});

test('1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮', async () => {
  const server = fakeServer();
  server.complete(7, 1);
  server.complete(7, 2);
  server.complete(7, 3);
  const storage = storageProbe({ similarity_cursor_7: '3' });
  const notified = [];
  let applies = 0;
  const { session } = sessionOf({
    server,
    storage,
    notified,
    apply: () => {
      applies += 1;
      return true;
    },
    selected: [7],
  });

  server.complete(7, 4);
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 4 });
  assert.equal(applies, 1, 'applyToViews 恰一次：seq3 不得被再应用一遍');
  assert.deepEqual(notified.map((detail) => detail.roundId), [4], '通知恰一条');
  assert.equal(storage.getItem('similarity_cursor_7'), '4');
  session.stop();
});

test('1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const otherId = env.seed.artist({ selected: false });
  const repository = createSimilarityStores(env.db, { clock: env.clock });
  const similarity = repository.ports.read;
  const waterfall = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: () => similarity,
    clock: env.clock,
  });
  const routes = createWaterfallRoutes({
    domain: waterfall,
    reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
  });
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  const origin = `http://127.0.0.1:${port}`;
  t.after(() => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  }));

  // 生产写面完成一轮：完成序由持久层全局分配（MAX+1，无画师条件）。
  const completeRound = (id) => {
    const started = repository.rounds.startRound({ artistId: id, cards: [], relatedRoundId: null });
    const done = repository.commit.completeRound({ roundId: started.roundId, build: () => [], decide: () => false });
    assert.deepEqual(done, { reordered: false });
    return started.roundId;
  };
  const firstRound = completeRound(artistId); // 全局序 1
  completeRound(otherId); // 全局序 2：别的画师占用，对本画师是空洞
  const lastRound = completeRound(artistId); // 全局序 3

  const cursorKey = `similarity_cursor_${artistId}`;
  const store = new Map([[cursorKey, '0']]);
  const notified = [];
  let selectionChanged = null;
  const startSession = () => {
    const session = createSimilaritySession({
      storage: {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value),
      },
      selectedArtists: () => [artistId],
      subscribeSelectionChanged: (cb) => {
        selectionChanged = cb;
        return () => {};
      },
      notify: (detail) => notified.push(detail),
      fetchRound: async (id, roundId) => {
        const res = await fetch(`${origin}/api/waterfall/similarity/round?artistId=${id}&roundId=${roundId}`);
        assert.equal(res.status, 200, '轮事实必须 200');
        return res.json();
      },
      fetchSince: async (id, after) => {
        const res = await fetch(`${origin}/api/waterfall/similarity/rounds?artistId=${id}&afterCompletedSeq=${after ?? 0}`);
        assert.equal(res.status, 200, '补取读面必须 200');
        return res.json();
      },
    });
    session.subscribeApplied(() => true);
    session.start();
    return session;
  };

  const session = startSession();
  await selectionChanged();
  assert.deepEqual(
    notified.map((detail) => detail.roundId),
    [firstRound, lastRound],
    '两轮按序各交付一次；别的画师占用的全局序不参与',
  );
  assert.equal(store.get(cursorKey), '3', '游标＝该画师已交付水位（全局序 3）');
  session.stop();

  const before = notified.length;
  const reloaded = startSession();
  await selectionChanged();
  assert.equal(notified.length, before, '新会话补取为空：已交付轮不再重复交付');
  assert.equal(store.get(cursorKey), '3', '补取为空时游标不动');
  reloaded.stop();
});

test('1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮', async () => {
  const server = fakeServer();
  server.complete(1, 11); // 全局序 1：轮 1 已完成，但其 SSE 事件丢失
  server.complete(1, 12); // 全局序 2：轮 2 的 SSE 事件到达
  const storage = storageProbe({ similarity_cursor_1: '0' });
  const notified = [];
  const { session } = sessionOf({ server, storage, notified, apply: () => true, selected: [1] });

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 12 });
  // m5-plan:692 ①：flush 先逐条核对待办（事件轮 12 先消费，游标不动），待办清空后批次从
  // 游标 0 取 [11,12] 补交早轮 11。通知顺序随待办先行变化，但两轮各恰一次、游标不越过早轮。
  assert.deepEqual(notified.map((detail) => detail.roundId), [12, 11], '待办先交付，批次补交早轮 11');
  assert.equal(storage.getItem('similarity_cursor_1'), '2', '游标推进到已连续处理完的最大 seq');
  session.stop();

  const reloadNotified = [];
  const reload = sessionOf({ server, storage, notified: reloadNotified, apply: () => true, selected: [1] });
  await reload.changed();
  assert.deepEqual(reloadNotified, [], '重载后补取为空：已交付轮不得重复交付');
  assert.equal(storage.getItem('similarity_cursor_1'), '2', '重载不得回退游标');
  reload.session.stop();
});

test('1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复', async () => {
  const server = fakeServer();
  for (let i = 1; i <= 4; i += 1) server.complete(9, 90 + i); // 全局序 1—4：别的画师占号
  server.complete(1, 11); // 全局序 5：早轮，核证失败
  server.complete(1, 12); // 全局序 6：后轮，已完成
  server.fail(11);
  const storage = storageProbe({ similarity_cursor_1: '0' });
  const notified = [];
  const { session } = sessionOf({ server, storage, notified, apply: () => true, selected: [1] });

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 12 });
  // m5-plan:692 ①：待办先于批次处理；事件轮 12 已核证完成即交付，批次到早轮 11 失败即停，
  // 游标仍停在缺口前。早轮不越过由游标与重试槽保证，不由「丢弃已到达的待办」保证。
  assert.deepEqual(notified.map((detail) => detail.roundId), [12], '待办轮交付；批次遇早轮失败即停');
  assert.equal(storage.getItem('similarity_cursor_1'), '0', 'seq5 失败、seq6 成功 ⇒ 游标仍 < 5');
  session.stop();

  const reloadNotified = [];
  const reload = sessionOf({ server, storage, notified: reloadNotified, apply: () => true, selected: [1] });
  await reload.changed();
  assert.deepEqual(reloadNotified, [], '早轮仍失败：重载不得越过它交付后轮');
  assert.equal(storage.getItem('similarity_cursor_1'), '0', '重载不得推进游标');
  reload.session.stop();

  server.recover(11);
  const recoveredNotified = [];
  const recovered = sessionOf({ server, storage, notified: recoveredNotified, apply: () => true, selected: [1] });
  await recovered.changed();
  assert.deepEqual(recoveredNotified.map((detail) => detail.roundId), [11, 12], '早轮恢复后两轮按序各交付一次');
  assert.equal(storage.getItem('similarity_cursor_1'), '6', '两轮连续交付后游标追到 seq6');
  recovered.session.stop();
});

test('1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮', async () => {
  const server = fakeServer();
  server.complete(1, 11); // 全局序 1：画师 1 的早轮，事件不投递
  server.complete(2, 21); // 全局序 2：画师 2 占号
  server.complete(1, 12); // 全局序 3：画师 1 的后轮，事件到达
  const storage = storageProbe({ similarity_cursor_1: '0', similarity_cursor_2: '0' });
  const notified = [];
  const { session } = sessionOf({ server, storage, notified, apply: () => true, selected: [1, 2] });

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 21 });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 12 });
  // m5-plan:692 ①：画师 1 的 flush 先消费待办 12，再由批次从游标 0 补交早轮 11。
  assert.deepEqual(notified.map((detail) => [detail.artistId, detail.roundId]), [[2, 21], [1, 12], [1, 11]], '各画师批次互不含对方轮次');
  assert.equal(storage.getItem('similarity_cursor_1'), '3', '画师 1 的游标＝本画师已交付水位 3');
  assert.equal(storage.getItem('similarity_cursor_2'), '2', '画师 2 的游标只认自己的完成序');
  session.stop();

  const reloadNotified = [];
  const reload = sessionOf({ server, storage, notified: reloadNotified, apply: () => true, selected: [1, 2] });
  await reload.changed();
  assert.deepEqual(reloadNotified, [], '重载补取为空：已交付轮不得重复交付');
  reload.session.stop();
});

// S-02（r12）：待办先交付时水位必须停在旧值；事件到达时正在途中的批次快照若早于该轮，
// 下一次取数必须从同一旧游标重取并交付更小序号的第 5 轮——不得把水位推过它。
test('1041 S-02 待办交付不推水位：在途空快照之后仍交付更小序号的轮', async () => {
  // 输入从生产数据层起步：真 SQLite ＋ 017 迁移 ＋ similarity 仓储（与 r12 S02 探针同一装配）。
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.exec('INSERT INTO artist(id) VALUES (1)');
  const repository = createSimilarityStores(db);
  const completeRow = () => {
    const { roundId } = repository.rounds.startRound({ artistId: 1, cards: [] });
    repository.commit.completeRound({ roundId, build: () => [], decide: () => false });
    return roundId;
  };
  for (let i = 0; i < 4; i += 1) completeRow(); // 全局序 1—4，持久水位已到 4
  const values = new Map([['similarity_cursor_1', '4']]);
  const notified = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let firstSnapshot = true;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => repository.view.getRoundById({ artistId, roundId }),
    // 第一次补取在批内第 5、6 轮完成之前取样（空快照），响应暂缓；与 r12 S02 探针同序。
    fetchSince: async (artistId, after, limit) => {
      const page = repository.view.listCompletedRoundsAfter(artistId, { afterCompletedSeq: after, limit });
      if (!firstSnapshot) return page;
      firstSnapshot = false;
      await gate;
      return page;
    },
    storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();

  const active = session.flush();
  await new Promise((resolve) => setImmediate(resolve));
  const fifth = completeRow(); // 全局序 5：事件丢失
  const sixth = completeRow(); // 全局序 6：SSE 事件到达，进入待办
  const event = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: sixth });
  release();
  await Promise.all([active, event]);

  assert.deepEqual(notified.map((detail) => detail.roundId), [sixth, fifth], '待办 6 先交付，批次补交 5');
  assert.equal(notified[0].completedSeq, 6, '待办交付时取的是本轮 completedSeq');
  assert.equal(values.get('similarity_cursor_1'), '6', '两轮消费完游标才追到 6');
  assert.deepEqual(
    repository.view.listCompletedRoundsAfter(1, { afterCompletedSeq: 6, limit: 50 }).rounds,
    [],
    '第 5、6 轮均已交付，水位之后无未读',
  );
  session.stop();
  db.close();
});
