// B05 M5 一审 r18 §D（§2.6 第 684 行「错过事件／跨断线补取」）：冷启动时 WaterfallPage 的挂载
// flush 与首连 open 都在画师选择为空（未知）时执行——两处零补取；首个面板基线到达只建基线、
// 不再触发补取，于是断线期间完成的轮要等下一次真实勾选变化才交付。
//
// 本文件用生产装配顺序驱动真实 similarity-session ＋ stream-wiring，输入固定为
// 「挂载时选择为空、随后基线到达」；首屏判定不另写一份，直接从 src/web/main.js 取出
// syncSelection 的那一条表达式求值（r18 §D 的缺陷正是 bench 与生产不同源）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';

const MAIN = new URL('../../../src/web/main.js', import.meta.url);
const source = fs.readFileSync(MAIN, 'utf8');
const block = source.slice(source.indexOf('function syncSelection'), source.indexOf('// R2-B06/N-04'));
const expression = /const changed\s*=\s*([\s\S]*?);\s*\n/.exec(block)?.[1];
assert.ok(expression, 'main.js 的 syncSelection 必须保留单条「是否变化」判定');
// 生产判定原文，不是它的副本：main.js 改了这里就跟着改。
const productionChanged = new Function('next', 'selection', `return (${expression});`);

// 装配顺序同 src/web/main.js：session.start() → $mount（WaterfallPage.mounted 的 flush）
// → 首连 open → 面板读取完成（refresh().then → syncSelection）→ 订阅口内的会话补取。
function bench({ cursor = '0' } = {}) {
  const store = new Map(cursor == null ? [] : [['similarity_cursor_1', cursor]]);
  const reads = [];
  const roundReads = [];
  const notified = [];
  let selection = [];
  let subscriber = null;
  const session = createSimilaritySession({
    // 断线期间完成的第 1 轮：completedSeq=1；服务端此后没有更新轮。
    fetchRound: async (artistId, roundId) => {
      roundReads.push([artistId, roundId]);
      return { artistId, roundId, status: 'completed', completedSeq: 1, reordered: false };
    },
    fetchSince: async (artistId, after) => {
      reads.push([artistId, after]);
      if (after == null) return { rounds: [], nextCompletedSeq: 1 }; // §684 ① 基线：rounds 恒空
      return after < 1
        ? { rounds: [{ roundId: 11, artistId, completedSeq: 1 }], nextCompletedSeq: 1 }
        : { rounds: [], nextCompletedSeq: 1 };
    },
    storage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      subscriber = cb;
    },
    notify: (fact) => notified.push(fact),
  });
  session.subscribeApplied(() => true);
  const handlers = createStreamHandlers({
    session,
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
  });
  // main.js refresh().then(panel => { this.panel = panel; syncSelection(panel) }) 的 syncSelection。
  // 返回值是订阅口里那条 flush 链（生产丢弃它；测试只等它跑完，不另加触发）。
  function syncSelection(panel) {
    const next = (panel?.artists ?? []).filter((row) => row.selected === true).map((row) => row.artistId).sort((a, b) => a - b);
    const changed = productionChanged(next, selection);
    selection = next;
    return changed ? subscriber?.() : undefined;
  }
  return {
    session,
    handlers,
    reads,
    roundReads,
    notified,
    syncSelection,
    cursor: () => store.get('similarity_cursor_1') ?? null,
  };
}

function panelOf(selectedIds) {
  return { artists: selectedIds.map((artistId) => ({ type: 'artist', artistId, selected: true })) };
}

test('684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮', async () => {
  const { session, handlers, reads, notified, syncSelection, cursor } = bench();
  session.start();
  await session.flush(); // WaterfallPage.mounted()，面板尚未读取
  await handlers.open(); // 首连 open（浏览器首连也派发 open）
  assert.deepEqual(reads, [], '选择未知时两个恢复入口都零补取');

  await syncSelection(panelOf([1])); // 首个面板基线：选择首次变为已知
  assert.deepEqual(reads, [[1, 0]], '基线到达后按持久游标 0 发起一次补取');
  assert.deepEqual(
    notified.map((fact) => fact.roundId),
    [11],
    '断线期间完成的那一轮交付，且只交付一次',
  );
  assert.equal(cursor(), '1', '游标推进到该轮 completedSeq');
});

test('684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过）', async () => {
  const { session, reads, roundReads, notified, syncSelection, cursor } = bench({ cursor: null });
  session.start();
  await session.flush();
  await syncSelection(panelOf([1]));
  assert.equal(reads[0][1], null, '无游标⇒先取基线（afterCompletedSeq 缺省）');
  assert.ok(
    reads.every(([, after]) => after == null || after >= 1),
    '基线写入后的补取只用新游标，从不回放 seq ≤ 基线的历史轮',
  );
  assert.deepEqual(notified, [], '基线不回放历史完成轮');
  assert.deepEqual(roundReads, [], '不按轮身份取任何历史完成轮');
  assert.equal(cursor(), '1', '基线游标＝服务端当前最大 completedSeq');
});

test('684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付）', async () => {
  const { session, reads, notified, syncSelection, cursor } = bench();
  session.start();
  await syncSelection(panelOf([1])); // 面板读取先于 $mount 完成
  await session.flush();
  await session.flush(); // 同一入口再触发一次
  assert.deepEqual(reads[0], [1, 0], '已就绪路径首次补取仍从持久游标 0 起');
  assert.ok(
    reads.every(([, after]) => after >= 0),
    '重连/回页只从游标往后取，不回放已交付轮',
  );
  assert.deepEqual(
    notified.map((fact) => fact.roundId),
    [11],
    '同一轮只交付一次',
  );
  assert.equal(cursor(), '1', '游标停在已交付轮');
});

test('684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知）', async () => {
  const { session, reads, notified, syncSelection } = bench();
  session.start();
  await syncSelection(panelOf([1]));
  const afterFirst = reads.length;
  await syncSelection(panelOf([1])); // 面板重取但勾选未变：不通知、不补取
  assert.equal(reads.length, afterFirst, '勾选未变时不再补取');
  assert.deepEqual(
    notified.map((fact) => fact.roundId),
    [11],
  );
});

// D-01（二审 r11）：无游标冷启动时基线取数先完成、响应后到。基线采样值 0 已在途，
// 第 1、2 轮相继完成，只送第 2 轮的完成事件。若此时按「无游标」再取一次水位并把游标
// 推到 2，第 1 轮被两次水位夹掉——永久漏交付。
// 输入从生产装配顺序起步：无持久游标 → session.start → 页面挂载 flush → 首连 open
// → 首个面板 syncSelection（基线请求发出、响应暂缓）→ 两轮完成 → 只送第 2 轮事件
// → 放行基线响应 → 下一个生产入口 flush。
function lateBaselineBench({ sampleAt = 'issue' } = {}) {
  const store = new Map(); // 无游标起
  const rounds = [];
  const reads = [];
  const notified = [];
  let appliedCalls = 0;
  let releaseBaseline = null;
  let baselineGate = null;
  let selection = [];
  let selectionKnown = false;
  let subscriber = null;
  const maxSeq = () => rounds.reduce((max, round) => Math.max(max, round.completedSeq), 0);

  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => rounds.find((round) => round.roundId === roundId) ?? null,
    // 与 repository.listCompletedRoundsAfter 同语义：无 after ⇒ 基线段（rounds=[]＋采样 max）。
    // 生产语义是「服务端处理时」取样（sampleAt='release'）；'issue' 保留基线发出时取样，
    // 供采样 0 交错用例使用。
    fetchSince: async (artistId, after, limit) => {
      reads.push([artistId, after, limit]);
      if (after == null) {
        if (baselineGate && limit === 1 && sampleAt === 'release') {
          return baselineGate.then(() => ({ rounds: [], nextCompletedSeq: maxSeq() }));
        }
        const sampled = { rounds: [], nextCompletedSeq: maxSeq() };
        return baselineGate && limit === 1 ? baselineGate.then(() => sampled) : sampled;
      }
      const rows = rounds
        .filter((round) => round.completedSeq > after)
        .sort((a, b) => a.completedSeq - b.completedSeq)
        .slice(0, limit);
      return { rounds: rows, nextCompletedSeq: rows.length ? rows.at(-1).completedSeq : after };
    },
    storage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      subscriber = cb;
    },
    notify: (fact) => notified.push(fact),
  });
  session.subscribeApplied(() => {
    appliedCalls += 1;
    return true;
  });
  const handlers = createStreamHandlers({
    session,
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
  });

  function syncSelection(panel) {
    const next = (panel?.artists ?? []).filter((row) => row.selected === true).map((row) => row.artistId).sort((a, b) => a - b);
    const changed = productionChanged(selectionKnown, next, selection);
    selection = next;
    selectionKnown = true;
    return changed ? subscriber?.() : undefined;
  }

  return {
    session,
    handlers,
    rounds,
    reads,
    notified,
    syncSelection,
    applied: () => appliedCalls,
    cursor: () => store.get('similarity_cursor_1') ?? null,
    holdBaseline() {
      baselineGate = new Promise((resolve) => {
        releaseBaseline = resolve;
      });
    },
    releaseBaseline: () => releaseBaseline?.(),
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));
const completedRound = (roundId) => ({ roundId, artistId: 1, status: 'completed', completedSeq: roundId, reordered: false });

test('684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付', async () => {
  const benchLate = lateBaselineBench();
  const { session, handlers, rounds, notified, syncSelection, cursor, applied, releaseBaseline } = benchLate;
  benchLate.holdBaseline();
  session.start();
  await session.flush(); // 页面挂载：选择为空，零补取
  await handlers.open(); // 首连：选择为空，零补取
  syncSelection(panelOf([1])); // 首个面板基线：无游标，基线请求已发出、响应暂缓
  await tick();
  assert.equal(cursor(), null, '基线未回：尚无水位');

  rounds.push(completedRound(1), completedRound(2)); // 基线采样之后才完成的两轮
  // 事件 flush 排在该画师基线 flush 之后：基线未回时它不得先消费，故这里先不 await。
  const event = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 2 });
  await tick();
  assert.deepEqual(notified.map((fact) => fact.roundId), [], '基线未回：不得按事件身份越过水位先消费第 2 轮');
  assert.equal(cursor(), null, '基线未回：不得把游标推到第 2 轮');

  releaseBaseline(); // 基线响应到达：采样值 0
  await tick();
  await event;
  await session.flush(); // 下一个生产入口（挂载／重连／事件都只调它）
  // m5-plan:692 ①：flush 先逐条核对待办——事件轮 2 先交付；待办清空后批次从游标 0 补交第 1 轮。
  assert.deepEqual(notified.map((fact) => fact.roundId), [2, 1], '第 2 轮（待办）先交付，第 1 轮由批次补交');
  assert.equal(cursor(), '2', '游标推进到已交付的最后一轮');
  assert.equal(applied(), 2, '两轮各应用一次视图');
});

// D-01（r12）：基线写入后不再有任何后续信号（无事件、无重新挂载、无勾选变化），
// 待办中的轮仍须交付——不得依赖调用方再补一次 flush。
test('684 D-01 基线写入后无后续信号：待办轮仍交付', async () => {
  const benchLate = lateBaselineBench();
  const { session, handlers, rounds, notified, syncSelection, cursor, applied, releaseBaseline } = benchLate;
  benchLate.holdBaseline();
  session.start();
  await session.flush();
  await handlers.open();
  syncSelection(panelOf([1]));
  await tick();

  rounds.push(completedRound(1), completedRound(2));
  const event = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 2 });
  await tick();
  assert.deepEqual(notified, [], '基线未回：待办保留、不提前消费');

  releaseBaseline(); // 基线写入后只等微任务，不再调用任何生产入口
  await tick();
  await event;
  assert.deepEqual(notified.map((fact) => fact.roundId), [2, 1], '待办 2 交付，批次补交第 1 轮');
  assert.equal(cursor(), '2', '游标经同一走查推进到 2');
  assert.equal(applied(), 2, '两轮各应用一次视图');
});

// D-01（r28b）：无游标冷启动时基线在「该轮完成之后」才被服务端取样（采样 N）。事件先到、
// 基线后到；该轮 completedSeq 恰等于基线水位，若把基线水位当队列过滤器，该轮被永久排除。
test('684 D-01 无游标冷启动基线在轮完成后采样(采样N)：该轮不得被游标排除', async () => {
  const benchLate = lateBaselineBench({ sampleAt: 'release' });
  const { session, handlers, rounds, notified, syncSelection, cursor, applied, releaseBaseline } = benchLate;
  benchLate.holdBaseline();
  session.start();
  await session.flush(); // 页面挂载：选择为空，零补取
  await handlers.open(); // 首连：选择为空，零补取
  syncSelection(panelOf([1])); // 首个面板基线：无游标，基线请求已发出、响应暂缓
  await tick();
  assert.equal(cursor(), null, '基线未回：尚无水位');

  rounds.push(completedRound(1)); // 该轮在基线被服务端处理之前完成
  const event = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  await tick();
  assert.deepEqual(notified.map((fact) => fact.roundId), [], '基线未回：不得先消费该轮');
  assert.equal(cursor(), null, '基线未回：不得把游标推到该轮');

  releaseBaseline(); // 基线响应到达：服务端此刻取样 MAX = 1（该轮）
  await tick();
  await event;
  await session.flush(); // 下一个生产入口
  assert.deepEqual(notified.map((fact) => fact.roundId), [1], '该轮仍交付一次');
  assert.equal(cursor(), '1', '游标停在已交付轮');
  assert.equal(applied(), 1, '该轮应用一次视图');
  assert.deepEqual(
    rounds.filter((round) => round.completedSeq > Number(cursor())).map((round) => round.roundId),
    [],
    '游标之后不得再把该轮列为未交付',
  );
});

// r20 §2.4 的夹具改用生产语义（基线在服务端处理时取样，MAX＝2）：两轮都在基线被处理前完成，
// 事件只送第 2 轮。D-01 保护的是「首个实时完成」（第 2 轮）不被水位吞掉；第 1 轮早于基线水位，
// 属原文 ①「基线只登记历史高水位、不回放历史」的历史轮（与仓内「无游标时首个基线只写基线游标、
// 不回放历史」用例同一规则），故不交付。夹具原断言 [1,2] 是采样 0 交错的期望，不适用于采样 N。
test('684 D-01 r20 夹具(生产语义采样N=2)：事件轮 2 不被水位排除，早于水位的历史轮不回放', async () => {
  const benchLate = lateBaselineBench({ sampleAt: 'release' });
  const { session, handlers, rounds, notified, syncSelection, cursor, applied, releaseBaseline } = benchLate;
  benchLate.holdBaseline();
  session.start();
  await session.flush();
  await handlers.open();
  syncSelection(panelOf([1]));
  await tick();
  assert.equal(cursor(), null, '基线未回：尚无水位');

  rounds.push(completedRound(1), completedRound(2)); // 两轮都在基线被服务端处理前完成
  const event = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 2 });
  await tick();
  assert.deepEqual(notified.map((fact) => fact.roundId), [], '基线未回：不得先消费第 2 轮');
  assert.equal(cursor(), null, '基线未回：不得把游标推到第 2 轮');

  releaseBaseline(); // 服务端此刻取样 MAX = 2
  await tick();
  await event;
  await session.flush();
  assert.deepEqual(notified.map((fact) => fact.roundId), [2], '事件轮 2 交付；第 1 轮早于水位属历史不回放');
  assert.equal(cursor(), '2', '游标＝基线水位');
  assert.equal(applied(), 1, '仅事件轮应用一次视图');
});
