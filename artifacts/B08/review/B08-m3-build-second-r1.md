SECOND_REVIEW_FULL: FAIL/5

# B08 M3 施工全量二审 r1

## 候选与门禁

- 独立执行 `node D:/tmp/b05-fp.cjs`，得到 `FILE=1143 BYTES=81019 SHA=ac9f365ba5fca2c74f33231ccf37eb8256be1aef9745f28102ce28a171e79f14`，与派单一致。当前 HEAD 为 `d06f11cf983489a945fe0f816c513513b57c0e47`。
- 独立复跑需求包核查，得到 `PASS_PACKAGE_CHECKS_ONLY`。四支校验器分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1732`。B08 24 行为 20 已实现、4 待依赖。代码后缀体积扫描 `CODE_COUNT=0`，`src/server/main.js=19430 B`、`src/web/shell/store.js=17275 B`。
- 独立复跑前端定向用例 `38 pass / 0 fail`，另复跑通知供方、重启、排序及相似轮部分发布用例 `10 pass / 0 fail`。

  ```powershell
  $files=Get-ChildItem tests/unit/web -File | Where-Object { $_.Name -match '^(105|810|1043|1089|1053|1054|1041|1055|1056|1057|1058|1059)-' }
  node --test --test-reporter=tap $files.FullName
  node --test --test-reporter=tap tests/integration/notifications/1054-rebuild-after-restart.test.js tests/integration/notifications/1054-login-restart.test.js tests/integration/notifications/1053-dpy-and-candidate-providers.test.js tests/unit/notifications/1053-important-order.test.js tests/unit/similarity/1068-partial-not-complete.test.js
  ```

- 施工 TAP 的定向结果为 `313 pass / 0 fail`。施工报告记录 729 模块构建和 Chrome 冒烟通过。浏览器脚本使用 SQLite 轮次及实际 GET，用注入的 `MessageEvent` 触发前端监听，并拦截通知响应。它覆盖离开瀑布流后单次实时更新及清理。三张施工截图见 [运行](../m3/a01-running.png)、[离页完成](../m3/a01-completed-away.png)、[清理](../m3/a01-cleared.png)。本轮以这些施工证据和独立 Node 验证为据。
- 全仓门禁仍红。并行 TAP 为 `2110 pass / 11 fail / 1 skip`，串行 TAP 为 `2112 pass / 9 fail / 1 skip`。串行 9 个失败名与施工方 HEAD 对照完全一致，涉及 780、56、迁移表、两条 scope-gate、29、三条 720。721 和 798 在串行轮通过。全仓零失败是批次第一段收口的单独前提，这 9 项归于基线门禁。证据见 [施工报告](../m3/report-b08-m3-build.md)、[串行 TAP](../m3/full-serial.tap)、[HEAD 对照 TAP](../m3/baseline-checks.tap)。

## 六条义务与账目

逐字核对 `G_CURRENT_EFFECTIVE_CLEAN.json`、`DOMAIN_LOCKED.json`、`GM_F13.json`、`GENERAL_LOCKED.json` 的 `rule` 与 [义务摘录](../m3/obligations-m3.md)，六条均匹配。G-CAND-111 的重新核实口径取自 D018 `09_需求补全与用户裁决/README_按题追加裁决.md:113`，并与 `ledger/SCHEDULE.md:248–249` 的 SUP-01/02 对照。归属快照实读 `420 modules / 190 seqHave / 6 seqNeed / 16 stateHolders`，六条均有前缀用例。账目 `fill.json`、`rule-table.md` 与原文对齐经批次校验器确认；可执行行为另按下表核验。

| seq | 已核实的交付及依赖 | 验证证据 |
|---:|---|---|
| 105 / 1089 | 勾选取自面板数据，徽标共用一处计算。计算用例覆盖待做、运行、失败重试、部分发布、残留和无勾选空态。未开轮待办、全范围并行轮、残留的完整供方挂 `@B05`。重新勾选和已知活动轮重建见 F01/F04。 | `105-similarity-badge.test.js`、`1089-similarity-badge-scope.test.js`、`810-similarity-background.test.js` |
| 810 | 根实例消费 `waterfall-changed`，F13 在路由内容区之外，离页后收到本轮事件仍核对 GET。断线期间完成的轮漏报见 F02。 | `src/web/main.js:105`、`src/web/App.vue:36`、`810-similarity-background.test.js` |
| 1043 | 单轮开始、已发布分组和完成均使用 `A01:<artistId>` 更新，正常单轮完成按 GET 重排字段选文案。手动清理后重复完成事件不会重新出卡。离页补取、代际交接及并行完成见 F02/F03/F05。 | `src/web/shell/similarity-notifications.js:26`、`src/web/shell/notification-text.js:42`、`1043-similarity-entry.test.js` |
| 1053 | 本轮交付段通过。`A02 > A01 > A15 > A09` 固定顺序共用注册表。真实 A02/A15 与 A01 共用排序，无条目无占位。A09 排序用夹具验证，真实恢复模式供方挂 `@B07/@B12`。 | `src/server/notifications/zone-registry.js:16`、`src/server/notifications/cards.js:87`、`src/web/shell/notification-model.js:56`、`1053-similarity-important-order.test.js` |
| 1054 | 普通通知快照与 A01 增量分别更新各自拥有的卡。单画师单轮启动重建、完成历史抑制和重置后迟到响应失效有断言。未知范围外活动轮挂 `@B05`，A09 挂 `@B07/@B12`。代际识别顺序及已有轮次重建见 F03/F04。 | `src/web/shell/NotificationSidebar.vue:163`、`src/web/shell/similarity-notifications.js:42`、`1054-similarity-restart.test.js` |

## 跨层复核与阻断

### F01 · 上次完成状态跨勾选沿用（105、1089，SUP-02 关联）

类别为需求义务失真。画师单独查看与复选框独立，实际入口见 `src/web/artist-panel/ArtistPanel.vue:341,358`。侧栏对两者分别监听，`src/web/shell/similarity-notifications.js:79,100–111` 却把上次查看与勾选合成一组，将一直在查看的画师从重读集合过滤掉。第一次完成为绿，取消勾选后后台有一项新的活动轮，再勾选时会立即沿用旧绿底和 0。探针使用现有单画师 GET 和真实轮次存储，当前活动轮就是该端点的最新轮。

```text
RESELECT {"reads":[[7,null]],"badge":{"count":0,"state":"green"},"actual":"running"}
```

本轮需要让勾选变化触发已可读取范围的核实，并保证待核实的数据不会让旧轮完成直接成为本次绿底。A01 的新增链路只调用 GET，探针所需修正落在读取和投影，不需要从勾选触发计算或抓取。

### F02 · 同一运行内断线错过的新轮完成被当成历史（810、1043）

类别为需求义务失真。真实 SSE 广播 `src/server/artist-panel/stream.js:35–46` 只发给当时在线的连接。已勾选画师上一轮完成后离开瀑布流，SSE 断线期间一轮完整发生并结束，重连会通过 `src/web/shell/stream-wiring.js:42–46` 触发 GET。该 GET 已正确返回新轮 `completed`，但 `src/web/shell/similarity-notifications.js:26–31,65–76,84–91` 令无显式轮次参数且从未见过的完成轮 `observed=false`，直接吞掉完成卡。

```text
RECONNECT {"reads":[[8,null],[8,null]],"cards":[],"actual":"completed"}
```

即使本次运行已在断线前建立该画师的事实基线，重连也没有对比新完成序来区分启动历史和本次漏收事件。服务端已有按 `completedSeq` 补取的读面，见 `src/server/waterfall/routes.js:139–154`。需要在已知画师的正常重连路径验证补取、原位合并、手动清理后去重，并继续抑制启动前历史。

### F03 · A01 事件处理先于运行代际核实，导致新运行完成卡被清空（1043、1054）

类别为跨层契约断裂。重连后 `src/web/shell/stream-wiring.js:42–46` 一边触发异步通知重取，一边立即开始 A01 重取。独立 SSE 事件仍走 32–37 行，轮次 GET 回来即可更新。仅 `GET /api/notifications` 返回 `runId`，见 `src/server/notifications/routes.js:24,64`。代际检查在 `src/web/shell/NotificationSidebar.vue:175–190`。新运行的事件和轮次 GET 可以先返回，卡先被应用到旧模型。等 `runId` 变化被识别时模型被清空，再查已完成轮时又按历史抑制。请求本地的 `generation` 在此之后才递增，挡住的是随后返回的请求。

使用真实组件 `load()`、订阅分发和合并模型固定响应次序。先挂起旧轮的 GET，重连时挂起通知快照，先让新代际的完成轮 7/2 经事件和 GET 更新，再释放旧代际的轮 9/3，最后释放新 `runId`。实测如下。

```text
BEFORE_RUN_ID {"runId":"old","cards":[["A01:9","相似度检索完成，瀑布流顺序已重排"],["A01:7","相似度检索完成，瀑布流顺序已重排"]]}
AFTER_RUN_ID {"runId":"new","cards":[],"reads":[[7,null],[9,3],[7,null],[7,2],[7,null]]}
```

新运行的已完成卡应留到手动清理。需让 A01 回执受到同一运行身份约束，并验证运行身份与事件两种到达顺序。现有 `1054-similarity-restart.test.js` 只直接调用控制器重置后再释放旧回执，覆盖了较晚的一侧。

### F04 · 重建时丢失已有轮次身份，最新已完成轮覆盖已知活动轮（105、1089、1054）

类别为跨层事实投影错误。并行轮可由不同 `relatedRoundId` 建立，见 `src/server/similarity/round-store.js:69–78`。旧运行已从两个事件核实画师 9 的轮次 5、6，轮 6 先完成，轮 5 仍运行。重置把已知活动信息降为画师 ID 并清空全表，随后只按画师重读，见 `src/web/shell/similarity-notifications.js:99–111`。生产 GET 的无轮次形式按 ID 取最新一行，见 `src/server/waterfall/routes.js:129–136`、`src/server/similarity/round-store.js:114–117`。轮 5 的确切读取面可用，实际重建却不发起该读取。

```text
RESET_KNOWN_ACTIVE {"active":[5],"reads":[[9,5],[9,6],[9,6],[9,null]],"cardsAfterReset":[],"badge":{"count":0,"state":"green"}}
```

`1054` 账目登记的供方缺口是尚未发现的范围外轮。该反例在当前勾选范围内，并且旧运行已掌握轮次 ID。需按新运行重核已知活动轮身份，并测试较新的已完成轮与较早的仍在运行轮并存。活动列表的完整发现仍由已登记的范围级供方承接。

### F05 · 已核实的最后完成轮选错重排文案（1043）

类别为需求义务失真。两个并行轮均通过生产轮次读面核实。新建的轮先完成且没有重排，A01 此时继续显示仍在运行的较早轮。较早轮随后完成且确实重排，`src/web/shell/similarity-notifications.js:7–9,26–37` 却按最大 `roundId` 选择已完成轮，把先完成轮的 `reordered=false` 交给 `src/web/shell/notification-text.js:42–45`。真实轮结束后显示的是前一次完成的文案。

```text
FINAL_ACTIVE_COMPLETION {"verifiedReordered":true,"rendered":{"state":"completed","reordered":false,"text":"相似度检索完成"}}
```

需验证同画师多轮完成次序与开轮次序相反时，原位更新的完成告知仍绑定本次实际完成事实。两个轮均已知，该反例不依赖范围级枚举。

## 最高要求逐项结论

| 要求 | 结论 | 核对依据 |
|---|---|---|
| 1 功能完整 | FAIL | 六条都有可跑用例。F01–F05 复现本轮已交付路径的功能缺口，810、1043 的 `已实现` 证据尚不能支撑整行。1053 已交付段通过，A09 及完整任务发现按原归属记录。另有全仓门禁红灯。 |
| 2 模块化 | 通过 | 徽标导出只承载计数和颜色，移走勾选徽标后其产出一起失效。轮次控制器的两项入口与徽标、卡片回调同属 A01 轮次事实投影。订阅器的订阅和分发只承载全局相似事件。侧栏及模型的展示、合并、可见已读、清理均属 F13 会话，`NotificationSidebar.vue` 消费其导出。通知注册表的分区、标签和位次由服务端卡片与 A01 共同消费。前端从该纯注册表取得三个导出函数，未进入内部表或服务端运行状态。未见新增继承，控制器和订阅集合随实例创建，维持现有 `store.js`、`panel-stream.js` 持有面，体积扫描 0 超限。 |
| 3 禁止补丁套补丁 | 通过 | 现有 GET 保有轮次及重排事实的单一权威，SSE 只触发核实。105/1089 共用 `badgeState`，两类通知来源共用 `applyCards`。固定顺序只在 `IMPORTANT_ORDER` 定义，前端模型消费计算出的位次。 |
| 4 禁止为不存在的调用或状态设分支 | 通过 | 新增徽标、轮次控制器、事件通道和位次函数均有生产调用。两个局部来源确实分别消费 `applyCards` 的所有权参数。未新增 A09 生产夹具、恢复后备路由或仅供测试的公开方法。 |
| 5 保留良好的修改空间 | 通过 | 徽标算法、文案、顺序与会话模型的修改入口各自集中。F01–F05 落在读取触发、代际和已核实轮次投影，上游轮次终态与下游卡片模板可继续消费单一事实契约。 |

五项未同时满足。末行计入本轮已完成功能复核的 1053 交付段一项，以及 F01–F05 五项施工阻断。全仓串行 9 个已复现基线失败供批次门禁登记。

## 只读探针复跑

以下 PowerShell 片段使用内存 SQLite、生产轮次 GET 路由和前端控制器复跑 F01、F02、F04、F05。输出键及期望差异见对应条目。

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { createWaterfallRoutes } from './src/server/waterfall/routes.js';
import { createSimilarityNotifications } from './src/web/shell/similarity-notifications.js';
import { detailOf } from './src/web/shell/notification-text.js';

const db = new DatabaseSync(':memory:');
migrate(db);
const { rounds, view } = createSimilarityStores(db);
const read = createWaterfallRoutes({ domain: { similarity: view } })
  .find((route) => route.path === '/api/waterfall/similarity/round').handler;
const start = (artistId, relatedRoundId) => rounds.startRound({ artistId, relatedRoundId, cards: [] }).roundId;
function probe(artistId) {
  const reads = [], cards = [], badges = [];
  const controller = createSimilarityNotifications({
    readRound: (id, roundId) => {
      reads.push([id, roundId ?? null]);
      const query = new URLSearchParams(roundId == null ? { artistId: id } : { artistId: id, roundId });
      return read({ query });
    },
    onBadge: (badge) => badges.push(badge),
    onCard: (card) => cards.push(card),
  });
  const send = (kind, roundId) => controller.onEvent({ kind, artistId, roundId });
  return { controller, reads, cards, badges, send };
}

const a = probe(7);
rounds.markCompleted({ roundId: start(7, 1) });
await a.controller.refresh([7], 7);
await a.controller.refresh([], 7);
const activeA = start(7, 2);
await a.controller.refresh([7], 7);
console.log('RESELECT', JSON.stringify({
  reads: a.reads, badge: a.badges.at(-1), actual: view.getRoundById({ artistId: 7, roundId: activeA }).status,
}));

const b = probe(8);
rounds.markCompleted({ roundId: start(8, 3) });
await b.controller.refresh([8], null);
const doneB = start(8, 4);
rounds.markCompleted({ roundId: doneB, reordered: true });
await b.controller.onEvent({ kind: 'reconnect' });
console.log('RECONNECT', JSON.stringify({
  reads: b.reads, cards: b.cards, actual: view.getRoundById({ artistId: 8, roundId: doneB }).status,
}));

const c = probe(9);
const activeC = start(9, 5), doneC = start(9, 6);
await c.send('similarity-started', activeC);
await c.send('similarity-started', doneC);
rounds.markCompleted({ roundId: doneC });
await c.send('similarity-complete', doneC);
const before = c.cards.length;
await c.controller.refresh([9], null, { reset: true });
console.log('RESET_KNOWN_ACTIVE', JSON.stringify({
  active: rounds.listRunningRounds({ artistId: 9 }).map(({ id }) => id),
  reads: c.reads, cardsAfterReset: c.cards.slice(before), badge: c.badges.at(-1),
}));

const d = probe(10);
const older = start(10, 7), newer = start(10, 8);
await d.send('similarity-started', older);
await d.send('similarity-started', newer);
rounds.markCompleted({ roundId: newer, reordered: false });
await d.send('similarity-complete', newer);
rounds.markCompleted({ roundId: older, reordered: true });
await d.send('similarity-complete', older);
const last = d.cards.at(-1);
console.log('FINAL_ACTIVE_COMPLETION', JSON.stringify({
  verifiedReordered: view.getRoundById({ artistId: 10, roundId: older }).reordered,
  rendered: { state: last.state, reordered: last.reordered, text: detailOf(last) },
}));
db.close();
'@ | node --input-type=module -
```

B08_M3_BUILD_REVIEW_SECOND_R1: PASS 1 / FAIL 5
