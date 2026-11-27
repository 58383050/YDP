SECOND_REVIEW_FULL: FAIL/2

# B08 M3 施工全量二审 r3

## 候选与门禁

- 独立执行 `node D:/tmp/b05-fp.cjs`，得到 `FILE=1146 BYTES=81226 SHA=d54f0f0b99a0cb02edda1b14394907869a3f7d2a268285c3a419da84c62cc2bf`，与派单一致。
- 复审范围为 F02、F03、F04。上一轮反例探针均已复跑，输出与 [整改报告](../m3/report-b08-m3-remediation-r2.md) 的记录一致。
- 独立执行 `node --test --test-concurrency=1 "tests/unit/web/*.test.js" "tests/unit/notifications/*.test.js" "tests/integration/notifications/*.test.js" "tests/unit/platform/m7-negatives.test.js"`，得到 `325 pass / 0 fail / 0 skip`。三个问题池文件单独复跑 `11 pass / 0 fail`，含两个 `runId` 到达顺序、两条连续 `open` 路径和两次轮号 503。
- 独立检查 `CODE_COUNT=0`，`src/server/main.js=19430 B`，`src/web/shell/store.js=17275 B`。四校验器均退出 0，得到 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`（24/24，20 已实现、4 待依赖）、`PASS ZERO-READER keys=1733`。归属快照 420 模块，190 个有前缀 seq，本轮 6 个均命中，16 个状态持有者。构建 729 模块、退出 0 为整改报告所载。
- 复审使用定向单测与只读探针。最近可见的全仓串行 TAP 仍为 `2112 pass / 9 fail / 1 skip`，批次第一段的全仓零失败证据待补。见 [串行 TAP](../m3/full-serial.tap)。

## 锁定问题池复核

| 项 | seq | 判定 | 实测 |
|---|---:|---|---|
| F02 | 810、1043 | FAIL | 正例通过，从已核实完成序 1 补到新轮 2，单条出卡。相同兜底在启动前已有两个逆序完成轮时会补发历史完成卡。 |
| F03 | 1043、1054 | FAIL | 同一新运行的二次 `open` 在两种快照结果下均保留正确卡，修订触发补读。两次 `open` 跨入不同后端运行时，旧完成事件随队列进入新运行。 |
| F04 | 105、1089、1054 | PASS | 精确读取 503 后保持待核实轮号。连续两次失败仍发出第三次精确 GET，待核实期间红底 0，核实活动后红底 1。 |

### F02 · 单轮兜底水位低于启动时已存在的完成水位

启动时两轮都已完成。轮 2 后开先完成，完成序为 1。轮 1 先开后完成，完成序为 2。默认轮次 GET 按开轮 ID 取轮 2，见 `src/server/waterfall/routes.js:129–136` 和 `src/server/similarity/round-store.js:114–117`。首次 `/rounds` 返回 503 后，`src/web/shell/similarity-notifications.js:98–115` 以单轮返回的 1 暂定水位。重连按完成序大于 1 补取时拿到轮 1 并用 `announce=true` 出卡。两轮均在启动前结束，重连期间没有新完成事件。G30 要求重启不恢复已完成历史。

```text
F02_BASELINE_RETRY {"cursors":[null,1,2,2],"cards":["A01:8"],"actual":"completed"}
F02_BASELINE_RETRY_STARTUP_HISTORY {"latest":[2,1],"beforeStartup":[[2,1],[1,2]],"beforeReconnect":[],"cursors":[null,1,2],"cards":[["A01:8",true,true]]}
```

第一条是 r2 原始反例的整改正例。第二条从实际轮次 GET 与内存 SQLite 得出，`beforeStartup` 每项是轮号和完成序。两条需要同时成立，即保留同运行断线补取，同时抑制启动前事实。

### F03 · 保留排队事件时丢失原连接的运行身份

`src/web/shell/NotificationSidebar.vue:168–176` 会把前一连接排队的轮次事件原样交给下一连接。新快照确认运行身份变化后，215 行仅从回放中过滤 `reconnect`，随后的轮次读取会以实时事件解释旧队列。 `src/web/shell/similarity-notifications.js:156–162` 对显式事件使用 `announce=true`，生产轮次 GET 能正常读出重启前已持久化的完成轮。旧快照被丢弃的约束仍有效，但旧事件的轮次 GET 是在新运行发起的，因而可以把旧卡写入新模型。

复现顺序是旧运行已在页面确认，第一次 SSE 重连仍连旧运行并收到画师 7 的完成事件，快照未回时后端重启。第二次 SSE 连接收到画师 8 的新完成事件，新快照确认 `runId=new`。返回事实取自实际 SQLite 和轮次 GET。最终模型应仅有新运行 `A01:8`，实际重建了两张完成对象。

```text
F03_DOUBLE_OPEN {"runId":"new","roundReads":[[7,2]],"cards":["A01:7"]}
F03_NOTIFICATION_REVISION {"revision":4,"snapshotReadsBefore":4,"snapshotReadsAfter":5,"cards":["A01:7","B04:4"]}
F03_DOUBLE_OPEN_CHANGED_RUN {"runId":"new","reads":[["new",7,1],["new",8,2]],"cards":[["A01:8",true],["A01:7",true]]}
```

前两条复跑 r2 的同运行两种快照场景，首个快照失败时输出相同。第三条只把两次连接换成不同后端运行，证实复用队列必须保留运行身份。该问题发生在 F03 的直接整改路径，仍记原 F03。

### F04 · 已知活动轮读取失败后继续按精确轮号重核

`src/web/shell/similarity-notifications.js:121–139,147–149,165–183` 通过 `pendingRounds` 保留轮号，重置及重连均消费它。503 不移除该轮号，获得确切轮次事实后才移除。独立复跑 `1054-similarity-restart.test.js` 的 `F04_REBUILD_RETRY`（两次 503）及 r2 SQLite 反例（一次 503），均未出现假绿。

```text
F04_REBUILD_RETRY {"reads":[3,null,3,null,3],"shown":["running","running"],"afterReset":{"count":0,"state":"red"},"afterReconnect":{"count":1,"state":"red"},"actual":"running"}
```

## 五项判据与收口

1. 功能完整未通过。F04 关闭，F02 与 F03 各保留一项阻断，均为本轮改法与既有通知生命周期的直接联动。r2 已通过的 F01、F05 沿用原结论。
2. 模块化通过本轮直接改动核对。A01 投影的轮次与补取状态由控制器实例持有，侧栏连接状态仅供 F13 快照与事件处理消费，调用仍经现有 HTTP 和 SSE 契约。未新增继承或模块级可变状态，代码无超限文件。
3. 业务事实仍由现有轮次读面提供，运行身份仍由通知快照提供。F02、F03 是两种读面结果的生命周期判定错误，已计入功能阻断。
4. 待核轮号由重连和重置实际消费，快照修订追踪由真实 watcher 驱动。当前整改没有新增公开方法。
5. 计数、完成文案及排序继续由现有单一入口消费。待核轮号和快照补读的改动落在相应实例职责内。

末行按本轮问题池计数，只统计 F02、F03、F04。

## 联动反例复跑

在仓库根目录执行下列两段。第一段只注入首次分页的 503，轮次与分页事实调用实际路由。第二段在内存库保留重启前的数据，用实际侧栏、SSE 分发和轮次读面核验两次连接的事件。

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { createWaterfallRoutes } from './src/server/waterfall/routes.js';
import { createSimilarityNotifications } from './src/web/shell/similarity-notifications.js';

const db = new DatabaseSync(':memory:');
migrate(db);
const { rounds, view } = createSimilarityStores(db);
const routes = createWaterfallRoutes({ domain: { similarity: view } });
const get = (path, query) => routes.find(r => r.path === '/api/waterfall/similarity/' + path)
  .handler({ query: new URLSearchParams(query) });
const artistId = 8;
const old = rounds.startRound({ artistId, relatedRoundId: 1, cards: [] }).roundId;
const newer = rounds.startRound({ artistId, relatedRoundId: 2, cards: [] }).roundId;
rounds.markCompleted({ roundId: newer });
rounds.markCompleted({ roundId: old, reordered: true });
const latest = view.getLatestRound(artistId);
const beforeStartup = view.listCompletedRoundsAfter(artistId, { afterCompletedSeq: 0 }).rounds
  .map(({ roundId, completedSeq }) => [roundId, completedSeq]);
let failFirst = true;
const cursors = [], cards = [];
const notifications = createSimilarityNotifications({
  readRound: id => get('round', { artistId: id }),
  readCompleted: (id, after) => {
    cursors.push(after);
    if (failFirst) {
      failFirst = false;
      throw Object.assign(new Error('first page failed'), { status: 503 });
    }
    return get('rounds', after == null ? { artistId: id } : { artistId: id, afterCompletedSeq: after });
  },
  onBadge() {},
  onCard: c => cards.push([c.key, c.solved, c.reordered]),
});
await notifications.refresh([artistId], null);
const beforeReconnect = cards.slice();
await notifications.onEvent({ kind: 'reconnect' });
console.log('F02_BASELINE_RETRY_STARTUP_HISTORY', JSON.stringify({
  latest: [latest.roundId, latest.completedSeq], beforeStartup, beforeReconnect, cursors, cards,
}));
db.close();
'@ | node --input-type=module -
```

```powershell
@'
import Vue from 'vue';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { createWaterfallRoutes } from './src/server/waterfall/routes.js';
import { createSimilarityNotifications } from './src/web/shell/similarity-notifications.js';
import { createSimilarityEventChannel } from './src/web/waterfall/similarity-subscribe.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';
import { applyCards, unreadCardCount } from './src/web/shell/notification-model.js';
import { loadSfc, renderSfc } from './tests/unit/web/_notification-sfc.js';

const db = new DatabaseSync(':memory:');
migrate(db);
const { rounds, view } = createSimilarityStores(db);
const routes = createWaterfallRoutes({ domain: { similarity: view } });
const read = (path, query) => routes.find(r => r.path === '/api/waterfall/similarity/' + path)
  .handler({ query: new URLSearchParams(query) });
const ui = Vue.observable({ runId: 'old', model: { units: [] }, expanded: false, visibleKeys: [], revision: 0 });
globalThis.window = {};
let snapshot = Promise.resolve({ runId: 'old', cards: [] });
const channel = createSimilarityEventChannel();
const reads = [];
const options = loadSfc('shell/NotificationSidebar.vue', {
  tokens: { layout: {} }, getNotificationsUi: () => ui,
  setNotificationsUi: patch => Object.assign(ui, patch),
  fetchNotifications: () => snapshot,
  getPanelUi: () => ({ viewingArtistId: null }), selectedArtistIdsOf: () => [],
  createSimilarityNotifications, applyCards, unreadCardCount,
  fetchSimilarityRound: (artistId, roundId) => {
    reads.push([ui.runId, artistId, roundId]);
    return read('round', { artistId, roundId });
  },
  fetchCompletedRoundsSince: (artistId, after) => read('rounds',
    after == null ? { artistId } : { artistId, afterCompletedSeq: after }),
  createVisibilityTracker: () => ({ stop() {} }),
  NotificationUnit: {}, ArchivePendingDialog: {}, BindingCandidateDialog: {},
});
const { vm } = renderSfc(options, { panel: {}, subscribeSimilarity: channel.subscribe });
options.mounted.call(vm);
await vm.load();
const handlers = createStreamHandlers({
  session: { handleWaterfallEvent() {}, flush() {} },
  onSimilarityEvent: channel.publish, bumpNotificationsRevision() { ui.revision++; }, onDownload() {},
});
const start = artistId => rounds.startRound({ artistId, cards: [] }).roundId;
const complete = (artistId, roundId) => {
  rounds.markCompleted({ roundId, reordered: true });
  return handlers['waterfall-changed']({
    data: JSON.stringify({ kind: 'similarity-complete', artistId, roundId }),
  });
};
const first = Promise.withResolvers(), second = Promise.withResolvers();
snapshot = first.promise;
const oldOpen = handlers.open();
const oldEvent = complete(7, start(7));
snapshot = second.promise;
const newOpen = handlers.open();
const newEvent = complete(8, start(8));
first.resolve({ runId: 'old', cards: [] });
second.resolve({ runId: 'new', cards: [] });
await Promise.all([oldOpen, oldEvent, newOpen, newEvent]);
const cards = ui.model.units.flatMap(({ entries }) => entries.map(({ key, solved }) => [key, solved]));
console.log('F03_DOUBLE_OPEN_CHANGED_RUN', JSON.stringify({ runId: ui.runId, reads, cards }));
vm.$destroy();
db.close();
'@ | node --input-type=module -
```

B08_M3_BUILD_REVIEW_SECOND_R3: PASS 1 / FAIL 2
