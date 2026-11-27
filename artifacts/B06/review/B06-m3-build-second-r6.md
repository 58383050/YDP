SECOND_REVIEW_FULL: FAIL/2

# B06 M3 施工终审 r6

## 1. F01/F02 闭环复核
派单越界检查：无

按派单原样运行 `node D:/tmp/b06-m3/review-r5-probes.mjs <模式>`，七个模式均 exit 0。原探针的池包装仍记录 `promote`，两个池用例都有授予顺序 `[1,2]`，升降档调用记录均为空。另存独立探针 `D:/tmp/b06-m3/review-r6-probes.mjs`，池内运行真实 `setTier`，记录实参和返回值，分页夹具按页面装配注入实际 `viewEpoch`。两版采用实际页面方法、Vue watcher、分页/刷新通道与服务端 handler，夹具控制响应顺序。

| 原探针模式 | 独立实跑结果 |
|---|---|
| `page-race` | 新旧文档均 version 1，迟到分页后仍是新 viewId、`artists=[2] page=1 persisted=["1","880"]`。r6 生产配置复跑相同。 |
| `init-race` | 迟到 503 后保持 `scope=2 artists=[2] state="ready" error="" persisted=["22"]`。 |
| `artist-race` | 迟到画师 2 应答后 `scope=3 artists=[3] persisted=["33"]`。 |
| `refresh-race` | `refreshResult="superseded" final.artists=[2] persisted=["11","22"]`。 |
| `refresh-pending` | 新文档尚未提交时旧刷新 `superseded`，`persistedAfterOld=["11"]`，随后画师 2 和锚点 22 正常提交。 |
| `pool-promote` | r6 记录 1 的等待句柄 `preview → true`，满槽时 `accepted=[]`，释放后 `finalAccepted=[1,2] finalRetries=0`。 |
| `pool-rescroll` | r6 记录 2 `preview → true`、2 `background → true`、1 `preview → true`，满槽时 `accepted=[]`，释放后 `finalAccepted=[1,2] finalRetries=0`。 |

F01 的两条旧反例闭合。`src/web/waterfall/page-navigation.js:28–53` 在分页成功和失败时核对 viewId、version 及页面注入的代次（`WaterfallPage.vue:163–183`）。`WaterfallPage.vue:222–254` 的过期启动 503 被丢弃。F02 的静态满槽反例闭合，`src/server/cover/generator.js:202–210` 经 `src/server/cover/fetcher.js:30–47` 向 `src/server/platform/port-pool.js:252–258` 的候补句柄传递双向档位。两条同一调用链的联动阻断见 §2。

## 2. T5 联动、回归与模块化
从 `rows-b06-m3.csv` 的 `test` 列逐行取 `ev`，用 `node --test --test-reporter=tap <测试文件…>` 分 13 组运行，合计 **49 pass / 0 fail / 0 skip**，每组 exit 0。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 8 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 3 / 0 |
| 744 | 1 / 0 | | |

24 个直接消费及守卫文件另跑 **122 pass / 0 fail / 1 skip**，各组 exit 0。21 个 r5 回归入口原样运行得到 109 pass，`tests/unit/waterfall/layout-model.test.js` 得 3 pass，`tests/integration/platform/{refresh,refresh-verify}.test.js` 得 10 pass。跳过项为 `tests/unit/platform/port-qualification.test.js:208` 的监听失败场景，候选监听口均被外部占用时夹具无法构造。

### F01 · 过期首屏连带跳过实例的布局偏好 · FAIL

`REVIEW.md` §1.2、§1.5。`src/web/App.vue:17,24` 的瀑布流和画师侧栏分别接线。侧栏 `src/web/artist-panel/ArtistPanel.vue:359` 在首屏请求期间也能切换画师，触发 `src/web/waterfall/WaterfallPage.vue:153–157`。T5 把唯一一次启动列数读取放在 `WaterfallPage.vue:236–237` 的首屏请求代次下。切换画师成功后，旧首屏成功应答依 `:254` 被丢弃，`:237` 同时跳过列数 GET。`:207` 只有设置变更信号才会再次读取，画师切换成功路径仅提交画面。`WaterfallPage.vue:32,270–276` 将列数交 `WaterfallMasonry.vue:56` 选实际布局。该启动偏好属于仍存活的页面实例。

`node D:/tmp/b06-m3/review-r6-probes.mjs init-columns` 两次均得：启动 GET 在途时切画师 2，两条请求都成功，新画面 `state="ready" artists=[2]`，已保存 `12`，实际 `columnGets=0 columns=null layoutColumns=3`（1280 px）。再显式调用现有偏好读取，得到 `columnGets=1 columns=12 layoutColumns=12`。同一时序里视图归属检查正确丢弃了旧画面，却让实例的布局偏好也失去读取入口。此项由 T5 启动守卫直接引入，归入 F01。

分页归属的同一接口还有一处生产不可达的默认值。`src/web/waterfall/page-navigation.js:8` 的 `viewTokenOf = () => 0` 仅由 `tests/unit/waterfall/689-page-navigation.test.js:17–37` 的夹具省略参数时使用。`rg -n 'createPageNavigator' src tests` 显示唯一生产装配 `WaterfallPage.vue:163–183` 始终注入真实代次，直接消费它的集成测试也传入真实代次。按最高要求 4，归属契约的测试专用默认分支随 F01 归并。

### F02 · 视口档位更新到一半就触发授予 · FAIL

`REVIEW.md` §1.1，seq 746（GM-230 要求当前可见及即将可见组优先）。`src/server/cover/generator.js:202–210` 遍历在途项，`fetcher.js:46` 对每项调用池句柄。`src/server/platform/port-pool.js:252–257` 每项变更立即仲裁，`:195–217` 读取当时的队列档位并发放槽。可见组 1、离开缓冲组的旧项 2 尚未同时更新时，2 降档引起的第一次仲裁会让两件暂时都在背景档，旧项 2 先到先得。随后 1 的升档不能回收已经授出的槽。

`node D:/tmp/b06-m3/review-r6-probes.mjs pool-rescroll-cooldown` 两次均复现。合格口满槽且 2、1 已依序排队，第一次滚动升 2。实际 `pool.run` 收到 catalog 429 和 `Retry-After: 2`（`:331–336`，生产刷新消费者 `src/server/platform/refresh.js:67–74`），一槽在冷却时释放，未授予封面。隔离时钟推进到过期，再传当前可见 1、2 已离开缓冲组的第二次滚动。结果 `coolingOutcome="http_429"`、`promotions=[2:preview true, 2:background true, 1:preview true]`、`beforeRelease.accepted=[2,1] finalAccepted=[2,1] finalRetries=0`。两件一开始均在候补，新的可用槽在第一项改档时被旧项拿走。普通 `pool-rescroll` 的满槽对照仍是 `[1,2]`。

### T5 模块边界

| 改动面 | 生产消费者与共灭 |
|---|---|
| `WaterfallPage.vue`、`waterfall-page.css` | `App.vue:17` 挂载页面。移走页面编排，启动、提交及协调入口同失效。CSS 仅经 `WaterfallPage.vue:399` 的 scoped 样式引用，移走页壳后四类选择器一并失去消费方。布局偏好和视图代次使用不同的有效期，参见 F01。 |
| `page-navigation.js` | 页面装配 `loadMore`、`consumeSeek`、`clearIntent`，刷新通道经同一 `clearIntent` 收尾。移走分页，取页、跳页意图与在途槽一并失效。依赖页面注入的视图访问器，默认分支问题见 F01。 |
| `port-pool.js` | 组合根构造，端口资格、Pixiv 刷新/补录与封面取件调用分配接口。移走端口分配，资格、并发槽及仲裁一起失效。F02 位于句柄变更与视口调度的接口时序。 |
| `fetcher.js` | 生成器调用 `fetchCover`；移走封面取件，选源、池授权与图像字节转换一起失效。档位经公开句柄函数交回调，调用方未访问等待队列字段。 |
| `generator.js` | 封面装配创建，封面路由消费 `getCover`、`schedule`、`purgeArtist`；移走封面任务生命周期，任务共享、排程、重试、发布和失效均失效。 |

T5 新写入的是组件实例的视图代次与工厂内的候补档位。相对 M2 改动代码集合 `EXTENDS=[]`，六项 `@state-holder` 快照与 r5 一致。

## 3. 账目、候选、快照与门禁
- 以 `D:/tmp/b06-m3/baseline.json` 的 875 个路径和完整 SHA-256 比对 `src/**`、`tests/**` 及 `artifacts/B06/fill.json`，现 897 件，`added=22 modified=30 removed=0`。新增 8 源码/14 用例，修改 12 服务端/12 前端/5 用例/1 账目，逐路径与施工申报 §3 一致。
- 运行 `node D:/tmp/b05-fp.cjs`，实得 `FILE=896 BYTES=62903 SHA=896632baf3a946dc4199038008c3a41ef95dad474706654dbc28a8bafa709c3f`，与申报一致。该脚本只含 `src/**` 和 `tests/**`，`BYTES` 为指纹清单大小。
- 对比 `fill.json.rows` 与 `rows-b06-m3.csv` 的 seq、id、loc、test/ev、status、depends，实得 `ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=45`。逐一回读 45 个锚点所在函数及对应证据路径，特别核了 746 的调度与池分配入口、750 的初始化／切换、翻页、刷新和排程。行为终判见 §1–2。
- 按钩子后缀扫描 `src/` 和 `tests/`，`CODE_COUNT=0`。`WaterfallPage.vue=19849 B`，`waterfall-page.css=460 B`，`port-pool.js=17998 B`，`main.js=19950 B`，`page-navigation.js=3523 B`。
- 运行 `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r6-snapshot.json --seqs 69,79,740-750`，exit 0，实际 `modules=323 seq=96/13 missing=0 state=6`。与仓内快照 SHA-256 均为 `f360fb6e47e3c6983927918eb0cc8d63dfe6cf7328c3d6cd8c9b71470b8ca007`。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1390` |

## 4. 根因归并与结论
本轮 **2 个根因**，均在锁定问题池和 T5 的直接联动面内。结论计数按根因，账目门禁及旧探针通过单独留证。

| 根因 | 终审 | 实证 |
|---|---|---|
| F01 视图归属 | FAIL | 原 `page-race`、`init-race` 闭合。T5 视图代次把存活页面的列数偏好读取一并丢弃，`init-columns` 可复现。分页归属的测试专用默认值同归此项。 |
| F02 当前视口优先 | FAIL | 原静态满槽 `pool-rescroll` 闭合。最新视口尚未完整写入池等待者就触发仲裁，`pool-rescroll-cooldown` 复现 `[2,1]`。 |

两项持续根因适用 `REVIEW.md` §4.1 三轮熔断。派单四项人工核对无越界，`node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r6.md` 的五项原文、范围、方法词三项均 PASS。审核证据来自限定 Node 回归与独立隔离探针，浏览器、构建和全产品套件仍为本轮排除项。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R6: PASS 0 / FAIL 2
