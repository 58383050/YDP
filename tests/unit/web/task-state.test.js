// B04 M4 任务内页纯状态机单测（领域脱离 UI，node --test 直跑）。
// 用例名含 seq：覆盖 131/260/272/278—286/287—298/299—312/313—319/321—325/326—330/432。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAIN_GROUPS, SOURCE_PRIORITY, DEFAULT_SPLIT_RATIO, clampRatio, isNarrow, filterTasks,
  toggleMainGroup, mainGroupAfterTaskSwitch, firstAnomalySource, initialSourceOpen,
  toggleSource, sourceAfterTaskSwitch, progressSourceAfterTaskSwitch, sourceAfterNewAnomaly, orderTimeline, toggleEvent,
  eventAfterNewEvent, eventAfterTaskSwitch, toggleLastRoundSource, lastRoundSourceAfterTaskSwitch,
  toggleHistoryRound, historyAfterTaskSwitch, historyAfterPageChange, kpiDisplay,
  HISTORY_PAGE_SIZE, historyPageCount, historyPageRounds, historyPageAfterTaskSwitch,
} from '../../../src/web/dashboard/task-state.js';
// 307 整改：timelineKey 为本轮新增的单一权威展开键；以命名空间取用，让「改前」能独立判到该用例失败，
// 不牵连本文件其余既有断言（静态具名导入缺失会导致整文件链接失败）。
import * as taskState from '../../../src/web/dashboard/task-state.js';
import { KPI_LABELS } from '../../../src/web/dashboard/labels.js';

const T = (id, name, status, recentCompleted = false) => ({ id, artistName: name, status, recentCompleted });

test('131/260/272 默认清单与筛选/搜索：其余状态经 all 可查，不因默认筛选被删除', () => {
  const attention = [T(1, '甲', 'running'), T(2, '乙', 'queued')];
  const recent = T(3, '丙', 'done', true);
  const old = T(4, '丁', 'done', false);
  const terminal = T(5, '戊', 'failed_terminal');
  const defaultTasks = [...attention, recent];
  const allTasks = [...defaultTasks, old, terminal];
  assert.deepEqual(filterTasks({ defaultTasks, allTasks }).map((t) => t.id), [1, 2, 3]);
  assert.deepEqual(filterTasks({ defaultTasks, allTasks, statusFilter: 'all' }).map((t) => t.id), [1, 2, 3, 4, 5]);
  assert.deepEqual(filterTasks({ defaultTasks, allTasks, statusFilter: 'done' }).map((t) => t.id), [3, 4]);
  assert.deepEqual(filterTasks({ defaultTasks, allTasks, statusFilter: 'all', search: '丁' }).map((t) => t.id), [4]);
  assert.deepEqual(filterTasks({ defaultTasks, allTasks, search: '乙' }).map((t) => t.id), [2]);
  assert.deepEqual(filterTasks({ defaultTasks, allTasks, search: '  ' }).map((t) => t.id), [1, 2, 3]);
});

test('278/279/284 分栏比例：默认 35%，拖动按可读自适应上下界钳制，不写死像素', () => {
  assert.equal(DEFAULT_SPLIT_RATIO, 0.35);
  assert.equal(clampRatio(0.5), 0.5);
  assert.equal(clampRatio(0.01), 0.2);
  assert.equal(clampRatio(0.99), 0.8);
  assert.equal(clampRatio('bad'), 0.35);
  assert.equal(clampRatio(null), 0.35);
});

test('283/284 窄屏列表→详情二级视图：按两栏可读宽度自适应', () => {
  assert.equal(isNarrow(500), true);
  assert.equal(isNarrow(640), false);
  assert.equal(isNarrow(800), false);
  assert.equal(isNarrow(undefined), false);
});

test('287 主分组手风琴：单开、新开旧关、再点当前收起（允许全收起）', () => {
  assert.deepEqual(MAIN_GROUPS, ['progress', 'failure', 'lastRound', 'history']);
  assert.equal(toggleMainGroup(null, 'progress'), 'progress');
  assert.equal(toggleMainGroup('progress', 'failure'), 'failure');
  assert.equal(toggleMainGroup('failure', 'failure'), null);
  assert.equal(toggleMainGroup('progress', 'bogus'), 'progress', '未知分组不判定、不新增');
});

test('288/289 跨任务继承组别类型：有展开组则沿用，无展开组保持全收起', () => {
  assert.equal(mainGroupAfterTaskSwitch('history'), 'history', '288：切画师仍看「更早抓取历史」');
  assert.equal(mainGroupAfterTaskSwitch(null), null, '289：首次/全收起时不得自动开进度组');
  assert.equal(mainGroupAfterTaskSwitch('failure'), 'failure');
});

test('290/291/295 Y>P>D 异常优先：只认可信异常，无异常则次级全收起', () => {
  assert.deepEqual(SOURCE_PRIORITY, ['Y', 'P', 'D']);
  assert.equal(firstAnomalySource([{ key: 'P', hasAnomaly: true }, { key: 'Y', hasAnomaly: false }]), 'P');
  assert.equal(firstAnomalySource([
    { key: 'D', hasAnomaly: true }, { key: 'P', hasAnomaly: true }, { key: 'Y', hasAnomaly: true },
  ]), 'Y', '290：Y 优先');
  assert.equal(firstAnomalySource([{ key: 'P', hasAnomaly: false }]), null, '291：未知/空字段不冒充异常');
  assert.equal(initialSourceOpen([{ key: 'D', hasAnomaly: true }]), 'D');
  assert.equal(initialSourceOpen([{ key: 'Y', hasAnomaly: false }]), null, '305：无异常默认全收起');
});

test('292/293/306/307/308 来源次级单开：点新替换旧、再点当前收起到零', () => {
  assert.equal(toggleSource(null, 'Y'), 'Y');
  assert.equal(toggleSource('Y', 'P'), 'P', '292：P 展开、Y 自动收起');
  assert.equal(toggleSource('P', 'D'), 'D');
  assert.equal(toggleSource('D', 'D'), null, '293/307：再点当前收起，允许全部关闭');
});

test('294/295/308/309/310 运行中新可信异常：手动查看不抢占，全收起才按 Y>P>D 自动展开', () => {
  const sources = [{ key: 'P', hasAnomaly: true }];
  assert.equal(sourceAfterNewAnomaly('Y', true, sources), 'Y', '294/308：不抢占用户正在看的来源');
  assert.equal(sourceAfterNewAnomaly(null, false, sources), 'P', '295/309：全收起时自动展开异常来源');
  assert.equal(sourceAfterNewAnomaly(null, false, [{ key: 'Y', hasAnomaly: false }]), null, '未知不假造异常');
  assert.equal(sourceAfterNewAnomaly('D', false, sources), 'D', '已展开且非手动查看也不改写');
});

test('297/298/311/312 切画师：新任务可信异常优先，其次沿用已开来源，都不满足全收起', () => {
  const withAnomaly = [{ key: 'Y', hasAnomaly: false }, { key: 'P', hasAnomaly: true }, { key: 'D', hasAnomaly: false }];
  assert.equal(sourceAfterTaskSwitch('D', withAnomaly), 'P', '311 B 优先：新任务已有可信异常');
  assert.equal(sourceAfterTaskSwitch('P', [{ key: 'Y' }, { key: 'P' }, { key: 'D' }]), 'P', '311 A 次选：沿用已开来源');
  assert.equal(sourceAfterTaskSwitch('P', [{ key: 'Y' }, { key: 'D' }]), null, '312：原来源不存在→全收起');
  assert.equal(sourceAfterTaskSwitch(null, [{ key: 'Y' }, { key: 'D' }]), null, '此前全收起仍全收起');
});

test('306 来源进度面单开：Y/P/D 与低频来源共用同一展开键，跨任务不继承低频详情', () => {
  // 306（G306[1]）：同一时刻最多只展开一个次级来源，点新替换旧、再点当前收起。
  assert.equal(toggleSource('Y', 'K'), 'K', '点低频 K 收起主来源 Y');
  assert.equal(toggleSource('K', 'Q'), 'Q', '点 Q 收起 K');
  assert.equal(toggleSource('Q', 'Q'), null, '再点收起，允许全部关闭');
  const main = (key, hasAnomaly = false) => ({ key, main: true, hasAnomaly });
  const low = (key) => ({ key, main: false, hasAnomaly: false });
  assert.equal(
    progressSourceAfterTaskSwitch('K', [main('Y', true), low('K')]),
    'Y',
    '311 B：新任务可信异常优先',
  );
  assert.equal(
    progressSourceAfterTaskSwitch('K', [main('Y'), low('K')]),
    null,
    '352：低频来源子详情不继承',
  );
  assert.equal(progressSourceAfterTaskSwitch('Y', [main('Y')]), 'Y', '311 A：主来源同类继承');
  assert.equal(progressSourceAfterTaskSwitch('Y', [main('P')]), null, '312：原主来源不存在→全收起');
});

test('299/306—312 时间线：外层真实时间倒序；已恢复故障链合并为一条、内部步骤正序', () => {
  const events = [
    { id: 1, ts: 1000, kind: 'failure', chainId: 'c1', summary: '首次失败' },
    { id: 2, ts: 2000, kind: 'failure', chainId: 'c1', summary: '再次失败' },
    { id: 3, ts: 3000, kind: 'recovery', chainId: 'c1', summary: '确认恢复' },
    { id: 4, ts: 2500, kind: 'failure', chainId: null, summary: '未恢复失败' },
    { id: 5, ts: 4000, kind: 'failure', chainId: 'c2', summary: '另一未恢复失败' },
  ];
  const timeline = orderTimeline(events);
  assert.equal(timeline.length, 3, '306/320：已恢复故障链合并为一个顶层条目');
  assert.deepEqual(timeline.map((e) => e.id), [5, 3, 4], '311/325：外层按顶层真实时间倒序');
  const merged = timeline.find((e) => e.id === 3);
  assert.equal(merged.merged, true);
  assert.equal(merged.firstFailedAt, 1000, '312/326：摘要同时保留首次失败时间');
  assert.equal(merged.confirmedAt, 3000, '311/325：按恢复确认时间排序');
  assert.deepEqual(merged.steps.map((s) => s.id), [1, 2, 3], '308/322：内部步骤按真实时间正序，含最终确认恢复步');
  assert.deepEqual(merged.steps.map((s) => s.summary), ['首次失败', '再次失败', '确认恢复'], '不删原始失败/重试/恢复证据，恢复为内部最后一步');
  assert.equal(timeline.find((e) => e.id === 4).merged, undefined, '未恢复失败仍独立，不误标已恢复');
});

test('300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占', () => {
  assert.equal(toggleEvent(null, 1), 1);
  assert.equal(toggleEvent(1, 2), 2, '301/315：切换事件收起上一条');
  assert.equal(toggleEvent(2, 2), null, '300/314：再点同条收起');
  assert.equal(eventAfterNewEvent('event:2', [{ id: 2, ts: 1, kind: 'failure', chainId: null }]), 'event:2', '304/318：同任务新增事件保持原手动展开事件');
  assert.equal(eventAfterTaskSwitch(), null, '303/317：切任务全部事件详情收起');
});

test('313—319/331/332/333 最近一轮来源卡通栏详情：单开替换、再点收起、跨任务继承', () => {
  assert.equal(toggleLastRoundSource(null, 'PID'), 'PID');
  assert.equal(toggleLastRoundSource('PID', 'YID'), 'YID', '317/331：新来源替换旧来源');
  assert.equal(toggleLastRoundSource('YID', 'YID'), null, '318/332：再点同来源收起');
  assert.equal(lastRoundSourceAfterTaskSwitch('PID', ['YID', 'PID', 'DID']), 'PID', '319/333：新任务存在该来源则继承');
  assert.equal(lastRoundSourceAfterTaskSwitch('PID', ['YID', 'DID']), null, '319/333：不存在则全收起');
});

test('326—330/328/329/D006/D007 历史轮次多开：再点同轮只收本轮，切任务/切页全收起', () => {
  let open = toggleHistoryRound([], 5);
  assert.deepEqual(open, [5]);
  open = toggleHistoryRound(open, 4);
  assert.deepEqual(open, [5, 4], '328：允许多个旧轮次同时展开，新轮不自动收起旧轮');
  open = toggleHistoryRound(open, 5);
  assert.deepEqual(open, [4], '329：再点第5轮只收第5轮，第4轮保持展开');
  assert.deepEqual(historyAfterTaskSwitch(), [], 'D006：切画师/任务旧轮次全部收起');
  assert.deepEqual(historyAfterPageChange(), [], 'D007/SUP-08：切历史页码对应轮次全部收起');
});

test('321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0', () => {
  const kpis = [
    { key: 'newPages', value: 42 },
    { key: 'completeWorks', value: 12 },
    { key: 'partialWorks', value: null },
  ];
  const cards = kpiDisplay(kpis, KPI_LABELS);
  assert.equal(cards.length, 3, '336：缺数不减少卡片数量');
  assert.deepEqual(cards.map((c) => c.key), ['newPages', 'completeWorks', 'partialWorks'], '337：固定顺序');
  assert.equal(cards[0].label, '新收录图片页');
  assert.equal(cards[0].unit, '页');
  assert.equal(cards[0].text, '42');
  assert.equal(cards[1].label, '完整收录作品');
  assert.equal(cards[1].unit, '个');
  assert.equal(cards[1].text, '12');
  assert.equal(cards[2].label, '部分收录作品');
  assert.equal(cards[2].unit, '个');
  assert.equal(cards[2].text, '未知/待核实', '336：不以 0 代未知');
  // 432：三卡业务含义各自独立、卡位固定；真实确认零值才显示 0。
  assert.equal(kpiDisplay([{ key: 'partialWorks', value: 0 }], KPI_LABELS)[0].text, '0');
});

// 307（M6F-B01）：展开中失败事件 → 同链可信恢复到达合并 → 展开态按「同一故障链身份」承接，
// 不随合并后恢复事件 id／列表行索引漂移。timelineKey 是唯一权威键（task-state.js），组件与单测共用。
test('307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开', () => {
  const timelineKey = taskState.timelineKey; // 改前该函数不存在（undefined）→ 本用例失败
  const failed = [
    { id: 3, ts: 1000, kind: 'failure', chainId: 'c9', summary: '超时' },
    { id: 2, ts: 1500, kind: 'failure', chainId: null, summary: '限流' },
  ];
  // 阶段一：链 c9 尚未恢复（无 recovery 事件），失败事件独立；用户展开该失败事件。
  const before = orderTimeline(failed);
  let open = toggleEvent(null, timelineKey(before.find((e) => e.id === 3)));
  // 阶段二：同链到达可信恢复记录 → 合并为一条「恢复」顶层条目（id＝真实恢复事件 id 6）。
  const after = orderTimeline([
    ...failed,
    { id: 6, ts: 2000, kind: 'recovery', chainId: 'c9', summary: '已恢复' },
  ]);
  const merged = after.find((e) => e.merged === true);
  assert.equal(merged.id, 6, '合并条目 id 保留真实恢复事件 id，不改写');
  assert.notEqual(merged.id, 3, '合并后 id 已变：按 e.id 作展开键会丢展开态（反例）');
  open = eventAfterNewEvent(open, after); // 307-02：原展开失败被并入合并条目 → 迁移为链身份
  assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');
});

// 307（M6 r2b / SR-B01）：键只在「已合并恢复条目」按链，未合并条目各自独立（307-09）；
// 承接改由 eventAfterNewEvent(current, ordered) 完成（307-02/07/08/10），组件不复制迁移判定。
test('307-09 同链两条未恢复失败各自独立键：点A只展开A、点B只展开B（同一时刻最多一条）', () => {
  const timelineKey = taskState.timelineKey;
  const events = [
    { id: 3, ts: 1000, kind: 'failure', chainId: 'c9', summary: '超时A' },
    { id: 4, ts: 2000, kind: 'failure', chainId: 'c9', summary: '超时B' },
  ];
  const ordered = orderTimeline(events);
  assert.equal(ordered.length, 2, '同链两条未恢复失败都独立在顶层，不合并');
  const keyA = timelineKey(ordered.find((e) => e.id === 3));
  const keyB = timelineKey(ordered.find((e) => e.id === 4));
  assert.equal(keyA, 'event:3', '未合并失败按独立事件键，不按链共用一键');
  assert.equal(keyB, 'event:4', '未合并失败按独立事件键，不按链共用一键');
  assert.notEqual(keyA, keyB, '307-09：改前两条均 chain:c9 → 点一条会同时展开两条');
  let open = toggleEvent(null, keyA);
  assert.equal(open, keyA, '点 A 展开 A');
  assert.equal(open === timelineKey(ordered.find((e) => e.id === 4)), false, '点 A 时 B 不得同时展开');
  open = toggleEvent(open, keyB);
  assert.equal(open, keyB, '点 B 新开旧关，只展开 B');
  assert.equal(open === timelineKey(ordered.find((e) => e.id === 3)), false, '点 B 时 A 不得同时展开');
});

test('307-07 未展开(null)时同链恢复合并：不自动展开', () => {
  const failed = [{ id: 3, ts: 1000, kind: 'failure', chainId: 'c9', summary: '超时' }];
  assert.equal(taskState.timelineKey(orderTimeline(failed)[0]), 'event:3', '改前未合并失败为 chain:c9 → 本用例红');
  const after = orderTimeline([
    ...failed,
    { id: 6, ts: 2000, kind: 'recovery', chainId: 'c9', summary: '已恢复' },
  ]);
  const merged = after.find((e) => e.merged === true);
  assert.equal(taskState.timelineKey(merged), 'chain:c9', '合并恢复条目按链身份');
  assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');
});

test('307-08 展开链A的失败 → 无关链B恢复合并 → 链A仍展开', () => {
  const failedA = { id: 3, ts: 1000, kind: 'failure', chainId: 'a', summary: '链A失败' };
  const failedB = { id: 7, ts: 1500, kind: 'failure', chainId: 'b', summary: '链B失败' };
  const before = orderTimeline([failedA, failedB]);
  let open = toggleEvent(null, taskState.timelineKey(before.find((e) => e.id === 3)));
  assert.equal(open, 'event:3', '链 A 失败按独立事件键展开（改前为 chain:a → 本用例红）');
  const after = orderTimeline([
    failedA, failedB,
    { id: 8, ts: 2000, kind: 'recovery', chainId: 'b', summary: '链B已恢复' },
  ]);
  open = eventAfterNewEvent(open, after);
  assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');
  assert.equal(open === taskState.timelineKey(after.find((e) => !e.merged && e.id === 3)), true, '链 A 仍展开');
});

test('244/249 历史轮次分页：每页20轮、45轮→3页、第3页直达、切任务回第1页、页数1不渲染页码条', () => {
  const rounds = Array.from({ length: 45 }, (_, i) => ({ roundId: 45 - i }));
  assert.equal(HISTORY_PAGE_SIZE, 20, 'D005：每页 20 轮');
  assert.equal(historyPageCount(rounds), 3, '45 轮 → 3 页');
  assert.equal(historyPageRounds(rounds, 1).length, 20, '第 1 页 20 轮');
  assert.equal(historyPageRounds(rounds, 2).length, 20, '第 2 页 20 轮');
  assert.equal(historyPageRounds(rounds, 3).length, 5, '第 3 页＝真实剩余 5 轮');
  assert.equal(historyPageRounds(rounds, 3)[0].roundId, 5, '第 3 页直达一次到位（最新在前，不重复不跳页）');
  assert.equal(historyPageAfterTaskSwitch(), 1, 'D006/D007：切画师/任务回第 1 页');
  assert.deepEqual(historyAfterPageChange(), [], 'D007：切页后展开轮次全部收起');
  assert.equal(historyPageCount(rounds.slice(0, 1)), 1, '仅 1 轮 → 页数 1，组件不渲染页码条');
  assert.equal(historyPageCount([]), 0, '确证空历史 → 无页码条');
});

test('307-10 合并条目再点一次收起（迁移后的链键可再点收起到零）', () => {
  const failed = [{ id: 3, ts: 1000, kind: 'failure', chainId: 'c9', summary: '超时' }];
  const after = orderTimeline([
    ...failed,
    { id: 6, ts: 2000, kind: 'recovery', chainId: 'c9', summary: '已恢复' },
  ]);
  const merged = after.find((e) => e.merged === true);
  const key = taskState.timelineKey(merged);
  assert.equal(key, 'chain:c9', '合并条目键＝链身份');
  let open = toggleEvent(null, key);
  assert.equal(open, key, '点合并条目展开');
  open = toggleEvent(open, key);
  assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');
  assert.equal(eventAfterNewEvent(open, after), null, '收起后新增事件不自动展开');
});
