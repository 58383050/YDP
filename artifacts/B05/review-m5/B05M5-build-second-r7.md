B05M5_BUILD_REVIEW_SECOND: FAIL 4

## §1 结论

FAIL 4，M5 本轮未收口。B04 有三处独立缺陷，分别是序列输入类型、分页比较范围和基线归属。B08 已拒绝 r6 的 stdout 伪汇总，仍会忽略 JSON 的运行级错误而退出 0。

候选 `src/`、`tests/` 共 572 文件，按路径排序的 `path<TAB>SHA-256<TAB>bytes<LF>` 清单 SHA-256 `c60ab4876fde53c9a75c5fed0f0c447a09e56fcf744c228d6a1b136c3c67a00b`。门禁脚本 SHA-256 `9ea0d302017d49997bef6af7a7f606599245c7eebbdef2b6269239791e73b1a9`。按钩子扩展名统计，`CODE_COUNT=0`。

r6 字节基线重新从已验指纹副本生成，571 文件，SHA-256 `30016aade3e5c2464b55ff62cdc2b7d05140c780ebad729f54cd06e91684b9c2`。相对该基线新增 2、修改 9、删除 1。门禁脚本另计。

## §2 两条阻断逐条

| r6 阻断 | 复核结论 | 当前代码与实跑 |
|---|---|---|
| B04 文档级重排 | 未闭合 | `snapshot.js:22–34,41–60` 已删服务端文档旗标，HTTP 路由精确键集实跑通过。`WaterfallPage.vue:169` 给 `similarity-session.js:161–163,223` 的却是 `items` 对象数组，`card-sequence.js:12–14` 期待键数组。真实相似轮、两个真 `viewId`、各自 store、实际页面 `mounted/applyView/refreshView` 复跑，严格文档换序得到一次 `true`，宽松文档 `[2,3,4]→[2,3,4]` 也收到 `true`。丢响应时第一回通知 0、重试和重放合计一次，抢先普通刷新时也仅一次，宽松对照在两条路径仍误报。完全没有收到 `similarity-started` 时实测为 `false`，且没有回退到轮级 `true`。详见 §5。 |
| B08 stdout 假绿 | r6 原反例已闭合 | `run-e2e-1068.ps1:76–87,149–164` 只以逐例 stdout 行安排释放端口，`:183–230` 以 JSON 判决。原脚本实跑 `runner exit 0 / expected=3 unexpected=0 skipped=0 flaky=0 / EXIT=0`。第三例打印伪汇总再失败，JSON `expected=2 unexpected=1`、`EXIT=1`，普通失败与跳过也被拒。门禁完整结论见 §3、§5 和 §6。 |

B04 实跑使用 `node --input-type=module -`。从与 r6 清单一致的副本取四卡播种和真实相似域的夹具定义，运行时从当前候选装入所有产品模块，在内存 SQLite 上跑。`refresh` 走真实路由，返回值走 JSON 序列化再解析以还原两次 HTTP 响应的对象身份。页面挂载与刷新取当前组件方法字节，通知用会话真实注入接口采集，通知展示仍归 @B08。对五个预期无重排的反例断言实跑退出 1。候选附带的 689 和精确路由键集聚焦文件合计 17/17，其会话单测直接给字符串键，跳过了当前页面接线。

另用真 SQLite 夹具直接调用三个真实路由，GET 和 refresh 键集均为 `anchor,items,page,pageCount,pageCountConfirmed,pageCountKnown,pageSize,totalKnown,version,viewId`，seek 将 `anchor` 换为 `ok`。三者均无 `reordered`，断言退出 0。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F06.json:1` 中，GM-319 要求整轮完成后重排且回顶，GM-320 要求完成通知反映实际全流重排状态。

## §3 B01—B08 全量逐条

| 条目 | 结论 | 代码与本轮验证 |
|---|---|---|
| B01 | 闭合 | `WaterfallPage.vue:282,291–314,340` 保留完成和主动筛选无锚、普通刷新有锚。`688-refresh-body.test.js` 四例通过。仓外原门禁运行两条 688 与一条 1068，验证完成回第 1 页和普通后台刷新跨页保位。 |
| B02 | 闭合（核证与同轮去重） | `similarity-session.js:58–103,121–167` 的核证、视图重试、消费提交仍走同一链。`1041-verify-retry` 与 `1041-apply-result` 均绿。实际丢响应后首次不通知、重试及再次重放合计一次。该次通知旗标是否准确属 B04。 |
| B03 | 闭合 | `repository.js:36–37,151–152,219–250`，候选经抓取公开读面与唯一行投影，页身份逐页保留。`683-admitted-pages-identity` 五例及 `683-artist-of-crawl-work` 四例均绿，B01–B03 聚焦合跑 17/17。 |
| B04 | 未闭合 | 正常、丢响应、并发抢先三类均独立跑过完整页面消费链。字符串键测试通过，实际读面上的稳定序和两个独立边界仍失败，见 §5。 |
| B05 | 闭合 | `server/main.js:224,242,325,361` 仍只有一个相似域持有驱动。两条 `drive-single-holder` 通过，含真实进程启动、读视图、关轮和退出。 |
| B06 | 闭合 | `foundation.js` 已删除，`wiring/similarity.js:63–64` 的公开组装和返回只有一处。`683-runner-null` 2/2、`689-http-sse-contract` 2/2，覆盖未就绪与 HTTP/SSE 信号。 |
| B07 | 闭合 | `similarity/runner.js:86,155` 共用仓库范围，`web/main.js` 仍单勾选槽，`waterfall/view.js` 只消费排序提供的展示源，域组装无 view 的 `priority` 死参。`686-running-scope-single-source`、`668-display-source-authority`、`1068-selection-wiring` 通过，B05–B07 聚焦合跑 9/9。 |
| B08 | 未闭合 | 正常路径通过，伪汇总、用例失败、跳过和缺报告均判红。真实 JSON 含运行级错误时仍判绿，见 §5。 |

124／125 归不涉及。675–682 复用同画师、图片页、簇定位、比较器和默认展开的原有证据（`675-artist-scope`、`676-cluster-pages`、`677-cluster-time`、`680-cluster-placement`、`681-comparator-production`、`cluster.spec.js`）；683–687 由 `683-entry-drive`、`684-round-complete-once`、`685-pair-reuse`、`686-crawl-settle-drive` 和 `687-resume-drive` 覆盖。751–761 与 N-01／N-02 相邻的元数据、视图用例聚焦合跑 44/44；候选仍经 `tagsOf` 取数组，且三个无人使用的工厂覆写形参仍已删除。1041／1068 由 SSE、核证和独立浏览器保位取证。全量和额外浏览器结果见 §6。封面与逐账号供货依 @B06，通知展示依 @B08。
## §4 结构四条

逐模块以实际导出和调用方判断共同失效范围。测试文件均只向运行器注册用例。增量外四个点名文件也沿相关出料边复核。

| 文件 | 接口与单一职责 | 状态纪律 |
|---|---|---|
| `src/web/waterfall/card-sequence.js` | 移走文档序列身份和比较，三个导出共同失去用途。生产只调用 `orderChanged`，它与 `WaterfallPage` 的读面类型不一致。`cardKey/sequenceOf` 无真实产品读者，计入 R7-01。 | 纯函数，无状态。 |
| `src/web/waterfall/similarity-session.js` | 移走轮完成事实的消费，事件、核证、重试、页面订阅、游标和通知均失效。`main.js` 驱动生命周期，`stream-wiring` 转发事件，页面注册供应和应用。公开读面类型与基线归属问题见 R7-01、R7-03。 | 队列、游标、基线、供应槽均为会话实例持有。开始写基线、完成读删，挂卸载更新供应槽。无模块级新增状态。 |
| `src/server/waterfall/snapshot.js` | 生产消费方是 `view.js`。移走冻结文档，创建、寻页和按全序算锚页一并失效。回到既有分页载荷，撤销文档旗标及相似模块 imports。 | `documents`、`nextId` 随工厂实例。冻结更新，查询只读。 |
| `src/web/main.js` | 无导出的浏览器入口。移走根组件装配，面板同步、相似会话和事件连接共灭。本轮撤销 store 顺序字段的读取。 | 保留 `bootstrap` 私有勾选回调槽，未增加全局持有者。 |
| `src/web/shell/store.js` | 移走共享 UI 状态，路由、偏好、瀑布流视图的消费面一起失效。删除 `orderChanged` 字段和 setter，`rg -n 'setWaterfallOrderChanged|waterfallUi\.orderChanged' src tests` 无命中。 | 既有豁免，新增状态为 0。 |
| `src/web/waterfall/WaterfallPage.vue` | 移走瀑布流页面，筛选、分页、刷新、锚点及相似刷新消费都失去用途。新增供应输出实际为当前加载片段，分别触发 R7-01、R7-02。 | 组件实例持有 items、订阅和卸载路径，页码与版本经现有 store 提交。 |
| `tests/integration/waterfall/routes.test.js` | 移走瀑布流 HTTP 协议，建视图、刷新、寻页及定位端点的接口断言失效。本轮精确键集已恢复。 | 数据库、服务器随夹具持有。 |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 移走文档完成通知事实，无参刷新与旗标断言共同失效。 | 会话、事件和注入属于单例用例。 |
| `tests/unit/waterfall/similarity-session.test.js` | 移走相似会话消费，范围、应用、游标、通知断言共同失效。 | 仅用例状态。 |
| `tests/unit/web/689-card-sequence.test.js` | 移走文档顺序比较，身份、投影和比较断言共同失效。 | 固定输入。 |
| `tests/unit/web/689-document-reorder.test.js` | 移走文档完成判定，正常、丢响应、抢先与缺开始事件的断言共同失效。键夹具未把真实组件提供的对象输入纳入验证。 | 三组序列和会话由用例持有，常量输入只读。 |
| `tests/integration/waterfall/689-document-reorder.test.js` | 已删。原跨文档真库覆盖未在现有页面接线测试中补回，同一场景由本席探针重跑并发现 R7-01。 | 无存续状态。 |
| `src/server/waterfall/view.js` | 本轮字节与 r6 一致。移走冻结视图，建视图和翻页失效；存量文件定位独立、保持原位。消费 `snapshot` 公共工厂和返回签名。 | 无模式实例槽。 |
| `src/server/waterfall/repository.js` | 与 r6 一致，提供作品页投影给视图、排序、预览、DPY 和相似域，原画师归属转发职责保持。标签只经 `tagsOf`，N-01 三个覆写未回流。 | DB 依赖归实例，临时页集和去重归调用。 |
| `src/server/platform/works/metadata.js` | 与 r6 一致。移走作品元数据规则，标签更新和标签投影共同失效。唯一标签跨域读者消费解析数组。 | 数据库事务，未新增共享状态。 |
| `src/web/waterfall/view-anchor.js` | 与 r6 一致。移走视口锚点求值，唯一导出失效，页面只经该函数读 DOM。 | 无可变持有者。 |
| `artifacts/B05/m5/build/run-e2e-1068.ps1` | 移走浏览器门禁，构建、运行、收尾与判结果共灭。调度读 stdout，结论读 JSON，遗漏 JSON 全局错误见 R7-04。 | 进程句柄、日志路径和计数归当前调用。 |

对已验 r6 字节逐行比对，`MARKERS=[]`，增量无 `extends`、顶层可变绑定或新增 `@state-holder`。独立导出 `stateHolders=[]` 与源码相符。对象和集合的读写方见上表。新增基线的归属缺陷与模块级状态登记是两项判断。

## §5 是否引入新问题

### R7-01 · 页面供应卡片对象，会话用对象引用判定重排

- 缺陷。`WaterfallPage.vue:169,242` 读真实 `items`，每次响应解析生成新卡片对象。`similarity-session.js:161–163,223` 直接储存并比较，`card-sequence.js:12–14` 的 `!==` 对对象比较引用。`:3–8` 的 `cardKey/sequenceOf` 只有单测调用，没有生产转换点。
- 复现。以严格和宽松模式各开一个文档，用真实比较器完成仅 `1↔4` 匹配的一轮。按真实组件挂载代码注册读面，响应经 JSON 解析，比较正常、丢响应重试、普通刷新抢先提交三种结果。
- 期望 vs 实际。严格 `[1,2,3,4]→[2,3,1,4]` 应 `true`，三态均 `true`。宽松 `[2,3,4]→[2,3,4]` 应 `false`，三态均 `true`。实际断言对照退出 1。注册基线时间正确仍无法修正类型错位。
- 对应最高要求 1、2、4，以及 GM-320。生产接口的两端对序列元素类型理解不同，键转换公开面当前只有测试读者。

### R7-02 · 同一全序的回顶被当作重排

- 缺陷。`WaterfallPage.vue:235–242,291–314` 的 `items` 表示已载入页片，完成一律请求第 1 页；`similarity-session.js:161–163,223` 把该页片当作整份文档键序比较。翻页、加载更多和回顶可以改页片，无需改变全序。
- 复现。真 `GET /api/waterfall` 播种不变的 41 卡，真 `/page` 取第 2 页，以它开始相似轮，然后按完成入口无锚刷新到第 1 页。再以独立诊断注入真实 `sequenceOf(items)`，排除 R7-01 的对象引用影响。
- 期望 vs 实际。冻结全序始终 `1…41`，第 2 页 `[41]` 到第 1 页 `[1…40]` 只是回顶。轮级输入 `false`，期望文档 `false`。生产接线和已投影键的对照都通知 `[true]`，探针断言退出 1。
- 对应最高要求 1、5，以及 GM-319／GM-320。回顶位置和全流重排是不同事实。

### R7-03 · 基线按画师存放，缺少轮次和浏览文档归属

- 缺陷。`similarity-session.js:29,161–164,221–224` 忽略开始事件已有的 `roundId`，按 `artistId` 覆盖／删除基线。缺失读面时当作空序列。`WaterfallPage.vue:179` 与会话 `:274–275` 撤销读面后未结束旧文档基线。
- 复现。用会话真实事件入口，注入正确的字符串键，保持同一画师。轮 1 完成后故意延长其 GET 核证，先收到轮 2 开始。释放轮 1 核证，再完成轮 2。另测开始时无页面、以及文档 A 收到开始后销毁并换成文档 B 两个分支。
- 期望 vs 实际。两轮各自换序，期望 `[[1,true],[2,true]]`，实际 `[[1,false],[2,false]]`，前一个提交也删去了后一个的基线。开始时无页面或重开后未见该轮开始应报 `false`，实际分别为 `[[3,true]]`、`[[4,true]]`。组合断言实跑退出 1。归属错误在键已正确投影时仍可复现。
- 对应最高要求 1、5，以及 GM-320 的按轮准确通知与本轮约定的无基线语义。

### R7-04 · Playwright 的 JSON 全局错误未参与门禁判定

- 缺陷。`run-e2e-1068.ps1:177` 只打印 runner 退出码，`:183–230` 只读取 JSON 的用例统计和目标文件名。即便 JSON 明确记录运行级 `errors`，脚本也能退出 0。
- 复现。仅在仓外副本的 `playwright.config.js` 加一个 `globalTeardown`，在三条用例完成后抛 `Error('independent audit teardown failed after tests')`。三条 spec 用例保持原字节，门禁脚本哈希与候选一致。
- 期望 vs 实际。整轮 runner 因收尾错误失败，门禁应退出非 0。实得 `runner exit: 1`，JSON `expected=3 unexpected=0 skipped=0 flaky=0` 且 `errors` 含上述错误，两个目标 spec 均在，脚本仍 `EXIT=0`。错误来自真实 JSON reporter，stdout 未伪造。
- 对应最高要求 1 与项目门禁的实际全绿证据。r6 的 stdout 注入已被拒，这个反例验证 JSON 判定仍漏掉会使整轮失败的事实。
## §6 gate 全量实跑输出

| 检查 | 本席实际输出 |
|---|---|
| `node --test` | 仓外仓根口径，候选 572 路径与清单一致。`tests 1199 / pass 1198 / fail 0 / skipped 1 / cancelled 0`，退出 0。 |
| 体积 | 钩子扩展名 `>20000 B` 计数 `CODE_COUNT=0`，`WaterfallPage.vue=19693 B`、`similarity-session.js=13277 B`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1096`，退出 0。 |
| `node tools/export-contract.mjs --out <临时文件>` | `SNAPSHOT modules=229 seq=29/30 missing=2 state=0`，`missing seq: 124,125`，退出 0。 |
| 原样 `run-e2e-1068.ps1` | 仓外复制并核 SHA，`vite exit: 0`、`teardown: ... 3/3 result lines`、`runner exit: 0`、`expected=3 unexpected=0 skipped=0 flaky=0`，门禁退出 0。JSON 中两 spec 文件名均存在。 |
| 伪 stdout / 单例失败 | 同一脚本在两个独立变体均实报 `runner exit: 1 / expected=2 unexpected=1 skipped=0 / EXIT=1`。仿 r6 第三例先打印 `3 passed (1s)` 后真实断言失败，留存 stdout 有伪行及断言错误。 |
| `test.skip` / 缺 JSON | 跳过变体 `expected=2 unexpected=0 skipped=1 / EXIT=1`。只在临时副本的 Playwright CLI Node 启动时取消 `PLAYWRIGHT_JSON_OUTPUT_NAME`，真实用例 runner 退出 0、目标 JSON 不存在，原脚本 `JSON report missing/unparsable / EXIT=1`。 |
| 全局错误 | 原脚本对真实 JSON 的 `errors` 判定反例见 R7-04。`runner exit: 1`，门禁退出 0。 |
| 额外浏览器复核 | `admission`、`cluster`、`dpy`、`similarity-subscription` 四个 spec，各启动自己的真 HTTP 夹具，以副本配置省去额外全局 server，`4 passed (6.1s)`、退出 0。 |

真实构建及反例均在本席自己的仓外副本。除报告外，工作区产品及测试字节保持候选清单所列内容。
## §7 观察项

- **O-01** `WaterfallPage.vue` 距上限 307 B。`similarity-session.js` 实测比派单数字多 82 B，当前仍低于上限。
- **O-02** `card-sequence.js:11` 把无基线写作空数组，但会话对不存在的基线作 `false`，对已存空数组则照常比较。这处注释与实现的差异已在 R7-03 的缺读面反例中体现。已删 store 字段在代码与注释中均无残留。
- **O-03** 本席在仓外使用可写目录运行构建。CIM 查询实报 `0x80041003`，脚本降级继续，正常运行与各反例均取得输出。
