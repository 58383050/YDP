SECOND_REVIEW_FULL: FAIL/2

# B06 M3 施工终审 r7

## 1. F01/F02 闭环复核
派单越界检查：无

运行 `node D:/tmp/b06-m3/review-r6-probes.mjs <模式>`，六个指定模式均 exit 0。实跑结果如下。

| 模式 | 实际结果 |
|---|---|
| `init-columns` | 启动请求在途时切画师 2，旧响应返回后 `state="ready" columnGets=1 columns=12 layoutColumns=12`，数值在探针显式重读之前已生效。 |
| `page-race` | 同版本旧文档分页迟到，保持新 viewId、`artists=[2] page=1 persisted=["1","880"]`。 |
| `init-race` | 旧首屏 503 迟到，保持 `artists=[2] state="ready" error="" persisted=["22"]`。 |
| `pool-rescroll-cooldown` | `coolingOutcome="http_429"`，候补 2 升后降、1 升均 `changed=true`，冷却结束后 `finalAccepted=[1,2] finalRetries=0`。 |
| `pool-rescroll` | 满槽时 `accepted=[]`，释放后 `finalAccepted=[1,2] finalRetries=0`。 |
| `pool-promote` | 等待的 1 升档、释放前无授予、释放后 `finalAccepted=[1,2] finalRetries=0`。 |

F01 旧反例闭合。`src/web/waterfall/WaterfallPage.vue:222–244,271–279` 在 `init` 启动时读实例列数，等待响应后只对存活实例赋值。`src/web/waterfall/page-navigation.js:8,30–35` 直接消费必需的代次函数，唯一生产装配在 `WaterfallPage.vue:163–183`。`tests/unit/waterfall/689-page-navigation.test.js:33` 和 `tests/integration/cover/750-reopen-artist-recovery.test.js:339` 显式注入，测试专用默认分支已删除。

F02 旧反例闭合。`src/server/platform/port-pool.js:195–202,262–268` 先同步更新各候补档位，再合并一次微任务仲裁。旧探针中的同步遍历全部落定后再挑选候补，冷却到期时从原 `[2,1]` 修成 `[1,2]`。

## 2. T6 联动、回归与模块化
`node --test --test-reporter=tap <测试文件…>` 按 `rows-b06-m3.csv` 的 `test` 列分 13 组独立运行。每组 exit 0，合计 **50 pass / 0 fail / 0 skip**。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 9 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 3 / 0 |
| 744 | 1 / 0 | | |

按同一命令另跑 r6 的 24 个直接消费和守卫文件，exit 0，**122 pass / 0 fail / 1 skip**。包含 `tests/unit/waterfall/{689-page-navigation,paging,layout-model}.test.js`、`tests/integration/platform/{port-pool,port-qualification,refresh,refresh-verify}.test.js`、端口池的分配／槽位／资格／换口单元测试，以及页面刷新、画师入口和偏好重开用例。跳过项为 `tests/unit/platform/port-qualification.test.js:208` 的监听构造，夹具报告全部候选口被占用。

### F01 · 启动列数读取可覆盖刚保存的设置 · FAIL

`REVIEW.md` §1.2、§1.5。`src/web/App.vue:4,17` 的顶栏在瀑布流首屏加载期间可用，`src/web/shell/TopBar.vue:29,152` 可以打开设置。T6 在 `src/web/waterfall/WaterfallPage.vue:222–226` 把列数 GET 提前至启动入口。用户这时在 `src/web/shell/SettingsDialog.vue:170–182` 保存列数，成功后经 `src/web/shell/store.js:362–370` 通知 `WaterfallPage.vue:207` 发出新 GET。两个响应在 `WaterfallPage.vue:271–278` 均只按实例存活判定写入，旧响应能够覆盖已应用的新设置。`WaterfallPage.vue:32` 将该值交给 `WaterfallMasonry.vue:56` 决定布局。

`node D:/tmp/b06-m3/review-r7-probes.mjs init-columns-save` 两次得到 `saved=20 settingsMessage="列数已保存" columnGets=3 afterSave={state:"ready",columns:20,layoutColumns:20} final={state:"ready",columns:12,layoutColumns:12}`。探针执行真实的页面初始化、挂载订阅、设置读取和保存方法、偏好变更通知及布局计算。夹具只控制 HTTP 应答次序，首个读取在旧值仍为 12 时已取值，待 20 保存并渲染后才交回旧应答。重叠窗口来自 T6 新增的启动并行读取。这是 F01 同一列数链的回归，分页默认分支的清理仍成立。

### F02 · 新后台申请绕过已升档候补 · FAIL

`REVIEW.md` §1.1，seq 746/750。重开瀑布流时，`src/server/cover/routes.js:55–70` 将未进入可见组的画师作品交给后台队列。`src/server/cover/generator.js:202–225` 升档已在等待的可见项，随后在同一次调用内通过 `:162–175` 启动新后台任务。当前 `src/server/platform/port-pool.js:195–202,262–268` 把候补仲裁推迟至微任务，新任务则经 `src/server/cover/fetcher.js:30–47` 立即执行 `port-pool.js:280–287` 的直接授予，抢先拿到冷却刚结束的空槽。

`node D:/tmp/b06-m3/review-r7-probes.mjs pool-new-rest` 两次得到 `coolingOutcome="http_429" duringCooldown=[] initial.scheduled=1 latest.scheduled=2 timers=0`。实际调度路由先让 1 以后台档候补，`pool.run` 收到 429，冷却期间释放一槽。冷却后首条新视口请求把 1 放在可见组，并从新视图展开后台 2。池记录依次是 `acquire(1,background) → setTier(1,preview,true) → acquire(2,background) → grant(2) → grant(1)`，最终 `accepted=[2,1]`。两件均从实际池获得授权，当前可见 1 在 2 申请之前已升档，故属同一优先规则失真。原先只有候补参与的 `pool-rescroll-cooldown` 仍实得 `[1,2]`。

### T6 模块边界

| 模块 | 消费方与共灭 |
|---|---|
| `WaterfallPage.vue` | `App.vue` 挂载，瀑布流布局、导航、刷新和设置通知经页面装配。移走瀑布流页面编排，启动、文档提交、分页及布局输入随之失效。页面通过 store 的订阅契约读偏好变化，当前实例的响应次序有 F01。 |
| `page-navigation.js` | 页面装配 `loadMore`、`consumeSeek`、`clearIntent`，刷新通道经页面注入同一清槽接口。移走分页，页请求、意图与在途槽同失效。必需 `viewTokenOf` 由生产及两处测试装配提供。 |
| `port-pool.js` | 组合根构造，端口资格、平台刷新／补录与封面取件调用公开接口。移走端口分配，资格、槽位与候补操作同失效。新增调度标志只在池实例内部读写，两条授予路径的联动见 F02。 |

相对基线改动代码 `EXTENDS=[]`。六项 `@state-holder` 和 r6 一致。T6 的新增可变标志只在 `createPortPool` 闭包中，由 `scheduleArbitrate` 和它安排的回调读写。页面只写实例布局状态。

## 3. 账目、候选、快照与门禁
- 基线 `D:/tmp/b06-m3/baseline.json` 有 875 条路径及完整 SHA-256。逐文件与当前 `src/**`、`tests/**`、`artifacts/B06/fill.json` 比较，当前 897 条，实际 `added=22 modified=31 removed=0`。新增 8 源码、14 测试，修改 12 服务端、12 前端、6 测试、1 账目，与 T6 申报 §3 逐路径一致。
- `node D:/tmp/b05-fp.cjs` 得 `FILE=896 BYTES=62903 SHA=00df4d885081aa4abcb0e58f1bee8b645f093f3321285e33e982e6f0c7b55956`，与申报一致。候选指纹脚本的范围为 `src/**` 和 `tests/**`，`BYTES` 为清单长度。
- 按派单顺序对账 seq、id、loc、test/ev、status、depends，`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=45`。45 个锚点逐行回读，含 `port-pool.js:245` 分配入口及 `WaterfallPage.vue:222,246,384` 的启动、视图获取与封面排程。锚点存在性与行为终判分别记录于本节和 §1–2。
- 依据钩子后缀实扫 `src/`、`tests/`，`CODE_COUNT=0`。`WaterfallPage.vue=19965 B`、`port-pool.js=18362 B`、`main.js=19950 B`、`page-navigation.js=3513 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r7-snapshot.json --seqs 69,79,740-750` exit 0，`modules=323 seq=96/13 missing=0 state=6`。产物与仓内快照字节一致，SHA-256 `74590d5e3415a472c093bb968a1b1c034019c8aa10b19ae336b758f0a48fda46`。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1390` |

## 4. 根因归并与结论
**2 个根因**。r6 指定反例及测试专用默认分支已闭合。T6 在同一列数读取链与同一端口优先权链留下可复现回归，计为 F01、F02。

| 根因 | 终审 | 锚点与复现模式 |
|---|---|---|
| F01 · 列数读取的响应归属 | FAIL | `WaterfallPage.vue:207,226,271–278`，`init-columns-save` 实测保存 20 后被迟到的旧值 12 覆盖。 |
| F02 · 端口池授权优先权 | FAIL | `port-pool.js:195–202,262–268,280–287`，`pool-new-rest` 实测已升档的可见 1 晚于新后台 2 获准。 |

两项同属 `REVIEW.md` §4.1 的持续根因。人工确认派单没有施工步骤、预判、越权引用或错误范围块。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r7.md` 对五项原文、范围及方法词均输出 PASS。复核证据来自指定 Node 用例、四条校验器与隔离时序探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R7: PASS 0 / FAIL 2
