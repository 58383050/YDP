SECOND_REVIEW_FULL: FAIL/3

# B08 M3 施工全量二审 r2

## 候选与门禁

- 独立执行 `node D:/tmp/b05-fp.cjs`，得到 `FILE=1146 BYTES=81226 SHA=ccd7ac033bcd8e858b2abd36a3e762760bbb59330bcf2c470cb64fdf4dfb0bf4`，与派单一致。
- 复审范围为 r1 的 F01–F05 和整改的直接调用方。施工证据见 [整改报告](../m3/report-b08-m3-remediation-r1.md)。
- 独立执行 `node --test --test-concurrency=1 "tests/unit/web/*.test.js" "tests/unit/notifications/*.test.js" "tests/integration/notifications/*.test.js" "tests/unit/platform/m7-negatives.test.js"`，得到 `320 pass / 0 fail / 0 skip`。包括首次重连时 `runId` 与完成事件的两种顺序。
- 独立检查 `CODE_COUNT=0`，`src/server/main.js=19430 B`、`src/web/shell/store.js=17275 B`。四校验器均退出 0，得到 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`（24/24，20 已实现、4 待依赖）与 `PASS ZERO-READER keys=1733`。
- 729 模块构建及 Chrome 冒烟结果取自施工记录。本轮定向结果仅覆盖上述命令。最近可见的全仓串行证据为 r1 的 `2112 pass / 9 fail / 1 skip`，9 项与施工前对照一致，当前批次仍缺全仓零失败证据。见 [串行 TAP](../m3/full-serial.tap)、[基线对照](../m3/baseline-checks.tap)。

## F01–F05 复审

| 项 | seq | 判定 | 本轮证据 |
|---|---:|---|---|
| F01 | 105、1089 | PASS | `105-a01-reselection.test.js` 复跑通过。同一画师维持查看时再次勾选，立即撤下旧绿底，第二次 GET 得到运行轮后红底 1。选择变化按独立勾选集合判定，见 `src/web/shell/similarity-notifications.js:150–169`。 |
| F02 | 810、1043 | FAIL | 已有游标时的补取、启动历史抑制、原位合并和清理后去重通过。首次完成序读取失败后，下次重连会吞掉已知画师的新完成轮。 |
| F03 | 1043、1054 | FAIL | 单次重连的两种顺序通过，旧 GET 在收到 `open` 后失效。再次重连会丢弃上一连接已入队的新运行完成事件，握手共用请求也吞掉普通通知更新。 |
| F04 | 105、1089、1054 | FAIL | 首次重启重建会按已知活动轮号读，精确读取成功时红底 1。该请求短暂失败后轮号丢失，下一次重连出现假绿。 |
| F05 | 1043 | PASS | `1043-similarity-entry.test.js` 的 `FINAL_ACTIVE_COMPLETION` 通过。并行轮反序结束时，活动轮结束后按 `completedSeq` 选择完成事实和重排文案，见 `src/web/shell/similarity-notifications.js:34–45,58–65`。 |

### F02 · 首次完成序读取失败后，新完成轮被当成启动历史

已勾选的画师 8 在启动时成功通过单轮 GET 核实历史轮 1。仅首次 `/rounds` 读取失败，随后程序同一运行内轮 2 完成。恢复连接后两个 GET 均可成功，但 `src/web/shell/similarity-notifications.js:91–106,113–126` 仍以空游标读完成序。服务端 `src/server/similarity/round-store.js:125–140` 专门把空游标解释为只取当前水位，故轮 2 未出卡，下一次重连也不会再找它。该画师和历史轮均已核实，已有读面的失败恢复即可覆盖。

```text
F02_BASELINE_RETRY {"cursors":[null,null,2],"cards":[],"actual":"completed"}
```

### F03 · 代际核验期间再次重连会丢失已收到的事件

在第一次 `open` 后，真实侧栏将新运行 `A01:7` 的完成事件排入队列等待通知快照。快照仍未返回时连接重开，同一新运行的第二次 `open` 直接替换 `similarityConnection`，丢弃第一队列。旧快照被身份检查丢弃，第二次快照识别新 `runId` 时还会过滤 `reconnect`。最后从未核实已收到的轮号，已完成卡消失。让首个快照先失败再重连也得到同一结果。复现中的轮号已在浏览器收到。调用链为 `src/web/shell/stream-wiring.js:32–46` → `src/web/shell/NotificationSidebar.vue:168–176,187–213`。

```text
F03_DOUBLE_OPEN {"runId":"new","roundReads":[],"cards":[]}
```

同一握手路径也回归既有通知刷新。握手用较早的快照等待返回期间，`notifications-changed` 已递增 `ui.revision`。实际 Vue watcher 再调用 `load()`，但 189 行直接返回握手请求，握手完成后也无补读。探针令较新的快照已可读到 B04，当前模型仍为空。见 `src/web/shell/NotificationSidebar.vue:125–128,187–220`、`src/web/shell/stream-wiring.js:40`。

```text
F03_NOTIFICATION_REVISION {"revision":4,"snapshotReadsBefore":4,"snapshotReadsAfter":4,"cards":[]}
```

### F04 · 重启重建时一次轮号读取失败，恢复后仍显示假绿

画师 9 的早轮 3 已知且仍运行，晚轮 4 已完成。重启时 `refresh()` 把前一运行的活动轮号放入局部 `knownActive`，清空映射，只发一次轮号读取。轮号 GET 短暂返回 503，最新轮 GET 成功。重连时 `activeRounds()` 只能从新映射找轮次，找不到尚未重建的轮 3。下一轮核实只看已完成的轮 4，于是绿底 0。见 `src/web/shell/similarity-notifications.js:76–88,109–126,133–135,150–167`。轮 3 已知且精确接口在重连时可用。

```text
F04_REBUILD_RETRY {"reads":[3,null,3,null],"shown":["running"],"afterReset":{"count":0,"state":"red"},"afterReconnect":{"count":0,"state":"green"},"actual":"running"}
```

## 五项判据与收口状态

1. **功能完整**。F01、F05 通过。F02、F03、F04 各计一项阻断。1053 固定排序属于 r1 已通过的交付段。105、1089、1054 登记的范围级供方缺口及 1053、1054 的 A09 依赖仍有归属。
2. **模块化**。对整改和直接调用面的核对通过。轮次控制器的核实、断线补取和投影均服务 A01，移除 A01 后其回调及入口一起失去调用方。侧栏拥有 F13 会话及通知快照，重连接线由入口注入。调用走既有 HTTP 与事件契约，未见新增继承、跨模块持有者写入或未登记模块级可变状态。体积检查通过。
3. **禁止补丁套补丁**。复核通过。完成序和重排仍以现有轮次持久化读面为权威，快照仍是运行身份的来源。
4. **禁止给不存在的东西加判定、校验**。本轮接口核对通过。新增 `invalidateReads` 有重连及卸载调用，补取函数经侧栏实际注入。
5. **良好的修改空间**。本轮结构核对通过。三项功能缺陷集中在完成水位、运行握手和已知轮次重核，徽标算法、注册表排序及文案保有各自的单一入口。

末行数字按锁定问题池计数。全仓门禁单独核验。仅审核报告写入授权路径。

## 复跑探针

以下两段在仓库根目录执行。第一段用内存 SQLite 和生产轮次 GET 路由复跑 F02、F04。第二段用实际 Vue watcher、侧栏、SSE 分发及通知合并，延迟快照回执复跑 F03。设置 `$env:B08_M3_FIRST_SNAPSHOT_FAIL='1'` 后再运行第二段，可复跑首个快照先失败再重连。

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
const start = (artistId, relatedRoundId) => rounds.startRound({ artistId, relatedRoundId, cards: [] }).roundId;
const readRound = (artistId, roundId) => get('round', roundId == null ? { artistId } : { artistId, roundId });
const readCompleted = (artistId, after) => get('rounds', after == null ? { artistId } : { artistId, afterCompletedSeq: after });
const cards = [], cursors = [];
let first = true;
const a = createSimilarityNotifications({
  readRound, readCompleted: (id, after) => {
    cursors.push(after);
    if (first) {
      first = false;
      throw new Error('one request failed');
    }
    return readCompleted(id, after);
  },
  onBadge() {}, onCard: c => cards.push(c),
});
rounds.markCompleted({ roundId: start(8, 1) });
await a.refresh([8], null);
const completed = start(8, 2);
rounds.markCompleted({ roundId: completed, reordered: true });
await a.onEvent({ kind: 'reconnect' });
await a.onEvent({ kind: 'reconnect' });
console.log('F02_BASELINE_RETRY', JSON.stringify({
  cursors, cards: cards.map(c => c.key), actual: view.getRoundById({ artistId: 8, roundId: completed }).status,
}));

const active = start(9, 3), done = start(9, 4);
rounds.markCompleted({ roundId: done });
const reads = [], badges = [], shown = [];
let failPrecise = false;
const b = createSimilarityNotifications({
  readRound: (id, roundId) => {
    reads.push(roundId ?? null);
    if (failPrecise && roundId === active) throw Object.assign(new Error('one request failed'), { status: 503 });
    return readRound(id, roundId);
  },
  readCompleted, onBadge: badge => badges.push(badge), onCard: c => shown.push(c.state),
});
await b.onEvent({ kind: 'similarity-started', artistId: 9, roundId: active });
failPrecise = true;
await b.refresh([9], null, { reset: true });
const afterReset = badges.at(-1);
failPrecise = false;
await b.onEvent({ kind: 'reconnect' });
console.log('F04_REBUILD_RETRY', JSON.stringify({
  reads, shown, afterReset, afterReconnect: badges.at(-1),
  actual: view.getRoundById({ artistId: 9, roundId: active }).status,
}));
db.close();
'@ | node --input-type=module -
```

```powershell
@'
import Vue from 'vue';
import { createSimilarityNotifications } from './src/web/shell/similarity-notifications.js';
import { createSimilarityEventChannel } from './src/web/waterfall/similarity-subscribe.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';
import { applyCards, unreadCardCount } from './src/web/shell/notification-model.js';
import { loadSfc, renderSfc } from './tests/unit/web/_notification-sfc.js';

globalThis.window = {};
const channel = createSimilarityEventChannel();
const ui = Vue.observable({ runId: 'old', model: { units: [] }, expanded: false, visibleKeys: [], revision: 0 });
let snapshot = Promise.resolve({ runId: 'old', cards: [] });
let snapshotReads = 0;
const roundReads = [];
const options = loadSfc('shell/NotificationSidebar.vue', {
  tokens: { layout: {} },
  getNotificationsUi: () => ui,
  setNotificationsUi: patch => Object.assign(ui, patch),
  fetchNotifications: () => { snapshotReads++; return snapshot; },
  getPanelUi: () => ({ viewingArtistId: null }),
  selectedArtistIdsOf: () => [],
  createSimilarityNotifications,
  fetchSimilarityRound: async (artistId, roundId) => {
    roundReads.push([artistId, roundId]);
    return { artistId, roundId, status: 'completed', completedSeq: 2, reordered: true, clusters: [] };
  },
  fetchCompletedRoundsSince: async () => ({ rounds: [], nextCompletedSeq: 2 }),
  createVisibilityTracker: () => ({ stop() {} }),
  NotificationUnit: {}, ArchivePendingDialog: {}, BindingCandidateDialog: {},
  applyCards, unreadCardCount,
});
const { vm } = renderSfc(options, { panel: {}, subscribeSimilarity: channel.subscribe });
options.mounted.call(vm);
await vm.load();
const handlers = createStreamHandlers({
  session: { handleWaterfallEvent() {}, flush() {} },
  onSimilarityEvent: channel.publish,
  bumpNotificationsRevision() { ui.revision++; },
  onDownload() {},
});
const keys = () => ui.model.units.flatMap(({ entries }) => entries.map(({ key }) => key));
const first = Promise.withResolvers(), second = Promise.withResolvers();
snapshot = first.promise;
const open1 = handlers.open();
const event = handlers['waterfall-changed']({
  data: JSON.stringify({ kind: 'similarity-complete', artistId: 7, roundId: 2 }),
});
if (process.env.B08_M3_FIRST_SNAPSHOT_FAIL === '1') {
  first.reject(new Error('snapshot connection closed'));
  await Promise.all([open1, event]);
}
snapshot = second.promise;
const open2 = handlers.open();
first.resolve({ runId: 'new', cards: [] });
second.resolve({ runId: 'new', cards: [] });
await Promise.all([open1, event, open2]);
console.log('F03_DOUBLE_OPEN', JSON.stringify({ runId: ui.runId, roundReads, cards: keys() }));

const stale = Promise.withResolvers();
snapshot = stale.promise;
const open3 = handlers.open();
await Vue.nextTick();
const before = snapshotReads;
snapshot = Promise.resolve({
  runId: 'new',
  cards: [{ key: 'B04:4', code: 'B04', zone: 'normal', label: 'B04', state: 'failed_retryable' }],
});
handlers['notifications-changed']();
await Vue.nextTick();
stale.resolve({ runId: 'new', cards: [] });
await open3;
await Vue.nextTick();
console.log('F03_NOTIFICATION_REVISION', JSON.stringify({
  revision: ui.revision, snapshotReadsBefore: before, snapshotReadsAfter: snapshotReads, cards: keys(),
}));
vm.$destroy();
'@ | node --input-type=module -
```

B08_M3_BUILD_REVIEW_SECOND_R2: PASS 2 / FAIL 3
