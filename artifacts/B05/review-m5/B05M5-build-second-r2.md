## §1 结论

B05M5_BUILD_REVIEW_SECOND: FAIL 3

普通刷新在作品跨页时丢失当前浏览锚点。`reordered` 同时进入视图订阅回调和通知回调，现行页面仅依据完成刷新结果回顶。新增模块、用例及导出触发增量审核转全量条款。

## §2 增量四项

| 项 | 成立／不成立 | 依据 |
|---|---|---|
| I1 改动完备性 | 不成立 | N-01a 的事件分发、订阅、刷新和回顶已实测连通。N-01b 的三个证据指针均指向存在的文件，覆盖边界与代码一致（`tests/unit/web/1068-selection-wiring.test.js:3-5`）。N-02 的完成即回顶已落在 `WaterfallPage.vue:287-290`，普通刷新只通过了内容不变的基准，内容变动时观看锚点丢失（见 §3 第一项）。 |
| I2 红→绿复现 | 成立 | 指定脚本原样跑 `ok=2 not ok=0`。删除页面回顶，688 红在 `Expected: 0 / Received: 600`。将真实 `waterfall-changed` 处理器置空，1041 红在 `0 !== 1`，浏览器也收不到瀑布流刷新响应。命令与结果见 §4。 |
| I3 消费端反证 | 不成立 | 四键有真实消费者。`main.js:90-97` 将实例和回调注入，`panel-stream.js:12-17` 枚举并注册全部事件名，`1041-stream-wiring.test.js:28-52` 逐键验去向。真实 SSE 从浏览器端到端复跑通过。`reordered` 没有滚动分支，但同一含旗标的 `detail` 同时传给视图订阅和通知回调（见 §3 第二项）。 |
| I4 增量资格 | 不成立 | 实体已经改动。事件装配从组合根内联调用迁到 `createStreamHandlers`，完成回顶从 `reordered` 判定改为页面在刷新成功后执行。`ledger/README.md:130` 对新增文件或导出强制全量。本轮同时新增 `stream-wiring.js`、1041 单测和 688 浏览器用例，且移除了 `refreshPositionOf` 导出（`report-r7a.md:64-85`）。 |

**候选与差异依据**。当前 `src,tests` 共 562 个文件，相对路径排序后逐行拼 `路径<TAB>文件SHA-256<LF>`，清单 SHA-256 为 `6edd3b0f7da3b0de0fbe3b16ee67d4543e75715c9f604a8507d96fe2705920ee`。与未变异仓外副本逐文件比对，候选字节一致，副本另有一份审查夹具。与一审 r8 的仓外副本 `D:/tmp/r275-b05m5r8-981112931` 比对，扣除实验留下的三个 `.bak`，差异恰为 `panel-stream.js:2-3`、`similarity-session.js:5`、`1068-selection-wiring.test.js:3-5` 三处已申报注释。二审 r1 报告仅给出归属快照哈希（`:101`），未提供候选文件字节清单，无法据此签认从 r1 至本轮的 manifest 精确相等。

**四条原件核对**。原文位于 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。以下行号指仓内现行候选。

| 原件 | 原文 | 实现核对 |
|---|---|---|
| `DOMAIN_LOCKED.json:1` · RUN-02 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置；若确实重排与检索完成合并为一条通知，否则仅完成通知；普通非该事件后台更新仍保位；部分成功先发布不得宣称检索整轮完成。 | `similarity-session.js:111-120,147-158,169-176` 根据当前范围和服务端 `completed` 状态消费。完成刷新的两种 `reordered` 状态均实测回顶。普通非完成刷新在内容变动时失去作品锚点，见 §3 第一项。通知载荷和文案分工见 GM-320。 |
| `GM_F06.json:1` · GM-319 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片；整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点；确实重排才提示已重排，通知规则见GM-320。新作的入流只能按GM-324/325发布门槛执行。 | `src/server/waterfall/view.js:22-28` 只取最新完成轮的簇作为排序输入。`WaterfallPage.vue:169-171,287-290` 完成后刷新成功即回顶。688 e2e `:73-85` 覆盖两种状态，删回顶后红态可复现。GM-324/325 的门控不在本轮改动面。 |
| `GM_F06.json:1` · GM-320 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知；确实重排则提示检索完成且已重排，没有重排则只提示完成。不重复弹窗、不误报；部分成功先入流不代表整轮检索完成。 | `src/server/similarity/runner.js:70,136-140` 根据真实排序投影在完成迁移时发布一次。会话在视图确认应用后由 `similarity-session.js:97-103` 提交并提供通知载荷。`main.js:49-63` 尚未注入通知消费端，右栏文案沿用 `@B08`。本轮要求的载荷边界仍未成立，见 §3 第二项。 |
| `GM_F05.json:1` · GM-051 | 普通后台瀑布流更新以当前浏览作品为锚点，尽量保持位置；整轮相似度检索真正结束后的全流重排按GM-319例外执行。 | 服务端 `src/server/waterfall/routes.js:60-64` 接收锚点，`view.js:58-62` 按锚点选页。前端 `WaterfallPage.vue:299-303` 的普通刷新没有传当前作品，`:292-293` 关于浏览器和既有 651 路径会保位的注释与实测相反，见 §3 第一项。 |

**本轮结构核对**。`stream-wiring.js:4-16` 只输出一张 SSE 事件与依赖回调的映射。去掉 SSE 事件分发，四个处理器和工厂的调用一同失效。唯一生产直接调用方是 `main.js:91`，测试调用方是 `1041-stream-wiring.test.js:9`。模块依赖注入的函数与会话公开方法，无内部路径依赖、无模块级可变状态。`panel-stream.js` 持有连接及重播登记表，属于已有豁免。`main.js` 仍为组合根，页面变动归各自页面入口。新增文件 `extends` 搜索零命中。

`rg -n "reordered" src/web` 共三行。

| 位置 | 每处用途 |
|---|---|
| `src/web/waterfall/similarity-session.js:5` | 会话注释说明完成刷新即回顶，旗标用于通知。回顶描述准确，字段仍随共享对象下发，见 §3 第二项。 |
| `src/web/waterfall/similarity-session.js:119` | 唯一读 `fact.reordered` 的前端代码，归一化为布尔后写入共享 `detail`。 |
| `src/web/waterfall/WaterfallPage.vue:285` | 页面注释明确旗标不参与滚动。`:171` 的回调不取参数，`:289` 只读取 `applied`。 |

## §3 阻断（若有）

1. **普通刷新保位丢失观看作品（N-02／R2-B06，seq 1068，最高要求 1）**。`src/web/waterfall/WaterfallPage.vue:299-303` 给普通刷新只传 `strict` 和 `viewId`，`:231-246` 随后整页替换；651 的锚点恢复只在 `:184-211` 的首屏读取时执行，写入候选则取新页页首（`:249-258`）。`1068-keep-position.spec.js:46-47,60-65` 特意让内容不变，只证明相同 DOM 内容下滚动像素没改。仓外浏览器探针先滚到 600 记录当前可见作品 8，再发布 40 个时间更早的同画师作品，经同一真实名单保存回执触发普通刷新。实际返回 `page=1 / anchor=null / responseContainsWork=false`，`scrollY=600`，作品 8 已不存在于页面。将同一刷新请求补 `anchorWorkId:8` 的对照立即返回 `page=2` 且含作品 8。整改需覆盖作品仍有效但跨页的普通刷新，并保证完成刷新继续走 688 所测回顶分支。
2. **`reordered` 同时进入视图回调载荷（I3）**。`src/web/waterfall/similarity-session.js:119-120` 构造含 `reordered` 的 `detail` 后交给 `applyToViewers`，`:39` 以 `cb(detail)` 下发，`:73` 的重试仍复用该对象，`:100` 则将其交给通知回调。唯一生产视图 `WaterfallPage.vue:171` 没有读取参数，因此不存在第二处滚动判定。`tests/unit/waterfall/689-reorder-fact.test.js:28,35` 甚至把视图收到旗标的两态固定为断言。本轮所要求的「只进通知 payload」尚未达到，须把重排字段限制在通知载荷，并保留实际换序及其两态的通知证据。
3. **候选触发全量审核（I4）**。`report-r7b.md` §1／§3 申报新增处理器装配文件、导出与用例，`report-r7a.md` §2.2／§3.1 申报移除位置决策导出并新增 688 用例。当前源文件与调用点均确认这些实体改动。依 `ledger/README.md:130`，增量资格失效，需要全量审核。此项判的是审核范围，实体代码与用例的进展见 I1、I2。

## §4 gate 实测

测试和构建在仓外副本 `D:/tmp/r275-b05m5-second-r2-1795216006453` 执行。取证前核对仓内 12 个相关文件与未变异副本 SHA-256 一致。红态分别使用独立副本。

| 命令或检查 | 本席实际输出 |
|---|---|
| `node --test`（Node v24.21.0） | 退出 0，`ℹ tests 1169`、`ℹ pass 1168`、`ℹ fail 0`。末四行依次为 `ℹ cancelled 0`、`ℹ skipped 1`、`ℹ todo 0`、`ℹ duration_ms 29462.8283`。 |
| 扫描 `src,tests,tools` 中钩子所列代码后缀，阈值 `>20000 B` | `CODE_COUNT=0`。未限定后缀的 `src,tests` 扫描为 2，两份已有数据字典 `pinyin-table.json`（266981 B）、`tag-cn.json`（388749 B）。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1104`，退出 0。 |
| `node tools/export-contract.mjs --out <仓外路径>` | `SNAPSHOT modules=228 seq=28/30 missing=2 state=0 out=../contract-snapshot.json`，末行为 `missing seq: 124,125`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 nonG、`zip_compared=true`，退出 0。 |
| `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` | Vite 退出 0，产物 `index-BnQcFc53.js`。`688` 与 `1068` 各一条 `ok`，`=== summary: ok=2 not ok=0 ===`，脚本退出 0。 |
| 删 `WaterfallPage.vue:289` 的整行回顶后，原样运行同一 PowerShell 脚本 | Vite 退出 0，产物 `index-8v4L8igj.js`。`688` 出 `x 1`，`1068` 出 `ok 2`，脚本退出 1。`error-context.md` 在 688 的 `reordered=false` 段记录 `Expected: 0`、`Received: 600`。 |
| `node --test tests/unit/web/1041-stream-wiring.test.js`，先跑原样，再只将 `stream-wiring.js:14` 改成空处理器 | 绿态 3/3，退出 0。红态 `pass 2 / fail 1`，退出 1，`:31` 报 `handleWaterfallEvent 恰被调用一次`，`0 !== 1`。 |
| 仓外 `node review-probe.mjs sse`，跑原样产物与只置空处理器后重建的产物 | 绿态浏览器以单一 SSE 连接收到 `panel-changed`，`GET /api/artist-panel 200`，又收到 `waterfall-changed`，`POST /api/waterfall/refresh 200`，`scrollY 600 -> 0`，退出 0。红态产物 `index-DaGhaFHA.js` 中面板仍重取成功，等待瀑布流刷新响应超时 `5000ms`，退出 1。探针只在仓外夹具多暴露一个发布入口，页面加载实际候选 bundle。 |
| 仓外 `node review-probe.mjs anchor`，未变异候选 | `{"before":{"id":8,"top":256},"scrollYAfter":600,"sentAnchor":"omitted","page":1,"responseAnchor":null,"responseContainsWork":false,"sameCard":0,"controlSentAnchor":8,"controlPage":2,"controlContainsWork":true}`，锚点断言 `0 !== 1`，退出 1。 |

体积实测 `src/web/main.js` 6458 B、`src/web/shell/stream-wiring.js` 1246 B、`src/web/shell/panel-stream.js` 1381 B、`src/web/waterfall/WaterfallPage.vue` 19070 B、`tests/unit/web/1041-stream-wiring.test.js` 2305 B、`tests/e2e/waterfall/688-completion-rescroll.spec.js` 4719 B、`tests/e2e/waterfall/1068-keep-position.spec.js` 3947 B。`rg -n '\bextends\b'` 对本轮新增的装配文件、单测和两个浏览器 spec 取样，零命中，退出 1。

## §5 观察项

- 指定脚本识别 `ok N` 和 `not ok N`（`:63-64`），Playwright 的实际失败行是 `x N`。删回顶实验中，它打印 `ok=1 not ok=0`，脚本退出 1。红态有 `x 1`、失败上下文和具体断言三份证据。
- 现有 688 spec 从会话入口直调（`:61-67`），1041 单测从工厂起步。此次仓外浏览器探针单独跑通正式前端组合根、`EventSource`、会话和视图，亦复现处理器置空导致断线。仓内证据边界仍以各用例的实际入口为准。
- 上轮二审 R2-B01、B02、B04、B07、B08、B09、B10、B11 的整改关闭证据索引在一审 r4 §2。R2-B03、B05 的关闭证据索引在一审 r5 §2。上述十项本轮沿用既有审核记录，二审复判随全量执行。R2-B06 本轮复核了完成位置与普通刷新部分，阻断见 §3 第一项。
