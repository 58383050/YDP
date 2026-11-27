B05M5_BUILD_REVIEW_SECOND: FAIL 9

## §1 结论

### 候选与范围

本轮全量二审 **FAIL 9，M5 不收口**。`src/tests` 共 582 文件。按路径排序汇总 `path<TAB>sha256<TAB>bytes<LF>`，清单 SHA-256 `fd634664ae618a0efde4c6589fb0b717c58dbb35380573df5ff2b55d69a6b110`。会话 14,988 B，SHA-256 `dc7fc91e893a5dd591ef29ee55629f3a566b285f79cb443332271234a4f8b015`，与一审 r25 核对的会话字节一致。门禁脚本 SHA-256 `5144b89d76dc402440031983598a0296870a7a8caf3eefd1f605bb3231f21fb4`。§2.6 以 `artifacts/B05/m5-plan.md:683–692` 为依据。

### 30 个 seq

124、125 不涉及。其余 28 个各有独立命名用例及实跑计数。684-01 的逐组事件及 684／688／689／1041 的部分义务实测不成立。682、1068 等浏览器专属分支缺当前字节的独立端到端证据。逐项见 §4。

### r9 的七条阻断

F-01／02／03／04、S-01／02／03 原反例均闭合。F-04 验证到脚本判决段，实跑边界见 §6。

### r12 的四条阻断

S-02 已闭合。O-5 原对照仍有 2→3 次请求差额。D-01 原单画师夹具通过，存在跨画师基线挂起反例。S-03 自动重试已接通，首次延迟与无订阅者暂停两项不符。

### 五条最高要求

第 2 条通过，第 1、3、4、5 条不成立。阻断共九条，O-5、D-01、S-03、O-1、G-01 至 G-05。完整裁定与证据见 §2、§3、§5、§7。

### O-1 删除反证

按最高要求 4 计结构阻断。删除排序后 11 行探针逐行相同，99/99 通过。执行链的每画师重试槽最多一项。

### 全量运行证据与未取证项

Node 复跑 1,246/1,247、1 跳过、0 失败。体积及四校验器通过。浏览器无当前候选端到端运行结果。审核期间一次快照命令写入范围外的生成文件，详见 §8。


## §2 r12 阻断复判

### O-5 挂载前选择已就绪

**未闭合。** `node artifacts/B05/m5/build/probe-r28b-r11behavior.mjs`，`known-real` 对照从 `/review` 启动，挂载前选择已就绪。r18 挂载前 `since=[] round=[]`，当前 `since=[[1,0,20]] round=[1]`。挂载后 r18 合计 `since=[[1,0,20]] round=[1]`，当前 `since=[[1,0,20],[1,0,20]] round=[1]`。两者最终 `notices=[1] cursor=1`，当前总请求数由 2 增至 3，且在挂载前开始消费。r12 明确要求该对照组行为保持，当前反例仍可复现。

### D-01、S-02 与 S-03 原输入

`Get-Content -Raw -Encoding UTF8 artifacts/B05/m5/build/probe-r29-r12edges.mjs | node --input-type=module -`，退出 0。

- **D-01 两个原输入闭合。** 不再触发外部 flush 时，sample0 `got=[2,1] notices=[2,1] cursor="2" unread=[]`，sampleN `got=[1] notices=[1] cursor="1" unread=[]`。补调对照没有增加通知。
- **S-02 原空快照输入闭合。** 丢失 seq5 的事件、仅收到 seq6，输出 `reads=[[1,4,20],[1,4,20],[1,6,20]] got=[6,5] notices=[6,5] cursor="6" unread=[]`。待办先于普通批次核证，游标前进仍由未读批次证明。
- **S-03 原「完全没有定时器」已修，完整义务未闭。** 核证与视图两种首次失败均得 `timers=[10000] notices=[]`，触发计时器后各得 `notices=[1]`。权威 :689／:692 明定初次 `attempts=0`，应为 5000 ms。首次视图失败还延后了已核证轮通知，合并复现见 §5。

## §3 O-1 排序删除反证

**阻断 O-1，最高要求 4。** `node D:/tmp/b05m5-r25-slot-order.mjs` 使用真实 SQLite 完成读面，先送 R2，再送 R1，两次核证失败后恢复。通过 `node --import "data:text/javascript;base64,…"` 的 `node:module.registerHooks` 仅在内存中定位唯一字符串 `rows.sort((left, right) => left.roundId - right.roundId);`，在排序前记录 `rows.length`，再单独删除该行复跑。

```text
retry-size=1
retry-size=1
after-two-queued {"got":[2,2],"applied":0,"notices":[],"cursor":"0"}
after-recovery {"got":[2,1],"applied":2,"notices":[2,1],"cursor":"2"}
OLD_LINES=11 NEW_LINES=11 DIFF=0
node --import <同一删除变体> --test "tests/unit/waterfall/*.test.js"
tests 99 / pass 99 / fail 0 / EXIT=0
```

同一画师的核证或视图失败立即停止当前串行处理。下一次先重放队首，失败只更新该项并退出，成功才可能处理下一轮。所有调用都沿这条串行链，归纳可知重试列表最多一项。第二个事件仍在到达待办，恢复时出现的 `[2,1]` 涉及重试项与到达待办两处。:689 的槽内升序在单元素列表上恒成立，当前输入证实排序对该义务没有贡献。该行属于可达的冗余操作，按结构性违规计一条。


## §4 30 个 seq 逐条取证

按 `Get-ChildItem tests -Recurse -File -Filter '<seq>-*.test.js'` 取该前缀实存文件，逐 seq 执行 `node --test <文件列表>`。数字为通过／总数，各组退出 0。列其中一个可运行用例名。标明「部分」或「不成立」的行不按整行完成计。

### 124／125 与 675—678

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 124 | 范围表「不涉及」，无执行义务 | 不涉及 |
| 125 | 范围表「不涉及」，无执行义务 | 不涉及 |
| 675 | `675-artist-scope: 跨画师配对事实不并簇，配对计划不产出跨画师页对`，2/2 | 有证据 |
| 676 | `676 页级簇身份：同 workId 不同页各自成簇而非按作品合并`，3/3 | 有证据 |
| 677 | `677 簇定位时间只看合格新图：更晚的旧图不把簇拖走`，1/1 | 有证据 |
| 678 | `678 合格新图无日期时簇不定位（旧图日期不顶替）`，1/1 | 有证据 |


### 679—683

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 679 | `679 簇块按定位时间插入所在位置，不固定回锚点原位`，1/1 | 有证据 |
| 680 | `680 同间隙同时间多簇按既定稳定顺位，跨 PID 簇整体优先于连页`，4/4 | 有证据 |
| 681 | `681 生产注入：组合根用 comparator.js 判定，不向封面提供方取比较函数`，5/5 | 有证据 |
| 682 | `682 簇投影不带组别标记字段`，1/1。浏览器用例 `677/682 簇默认展开：成员连续渲染，无折叠开关、无组别徽标` 无法取证，本轮不构建且无候选对应 dist 的证明 | 部分 |
| 683 | `683 进页驱动：真实路由请求即开轮并推进到完成`，21/21 | 本批接缝有证据，生产封面供给归 @B06 |


### 684—689

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 684 | `684 整批成功后继续下一批：游标 0、25 轮、仅尾轮事件 ⇒ 1—25 全交付、游标 25、无未读`，34/34 | 不成立，逐组事件、离页消费、无游标入口与重试反例见 §5 |
| 685 | `685 跨轮复用：已完成的页对进入 reused 且不再排入 pending`，2/2 | 有证据，真实封面供给归 @B06 |
| 686 | `686 关轮唯一入口触发结算驱动`，5/5 | 本批驱动有证据，实际封面链前台让位归 @B06 |
| 687 | `687 恢复驱动：未重开页面且不在当前勾选也续跑到完成`，2/2 | 本批恢复入口有证据，真实封面供给归 @B06 |
| 688 | `688 完成响应晚于保位刷新到达：重发无锚刷新并回第 1 页，回顶只一次`，20/20 | 排序、范围、刷新有证据，失败重试计时不成立，见 §5 |
| 689 | `689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）`，26/26 | 轮级重排事实有证据，完成事实与视图提交的分离不成立，A01 渲染归 @B08 |


### 751—756

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 751 | `751 边界锚点无早于锚点的页时不定位；同日按已看`，1/1 | 有证据 |
| 752 | `752 组合根未接账号提供方：mark 端点 503，且零落账`，2/2 | 本批无提供方行为有证据 |
| 753 | `753 两画师互不干扰：一画师失败不回滚另一画师，重试只补失败目标`，2/2 | 本批目标与重试有证据 |
| 754 | `754 确认门槛只在路由：未确认拒绝且零写`，4/4 | 有证据 |
| 755 | `755 重扫未定阻断相似完成：提交轮或执行轮命中即 true`，2/2 | 有证据 |
| 756 | `756 补回只依赖公开轮次投影：抽掉存储行读面不影响，抽掉公开面即失效`，3/3 | 有证据 |


### 757—761

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 757 | `757 DPY 成功后不触发瀑布流刷新：mark 期间不重建视图`，1/1 | 有证据 |
| 758 | `758 恢复：补齐未落账号结果后结算，已成功账号不重跑`，5/5 | 有证据 |
| 759 | `759 C1 失败→C2 新决定→重试 C1 不得覆盖 C2`，2/2 | 有证据 |
| 760 | `760 同画师同平台连续提交：第二个边界覆盖唯一标记`，真 SQLite 与 DPY 计算链探针 `PASS=1 EXIT=0`。前缀组另 1/1 | 有证据 |
| 761 | `761 账号全集缺一成功即不判平台完成`，1/1 | 有证据 |


### 1041／1068

| seq | 命名用例与本轮输出 | 判定 |
|---|---|---|
| 1041 | `1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上）`，22/22 | 共享 SSE 分发有证据，端到端消费重试不成立，见 §5，通知显示归 @B08 |
| 1068 | `1068 无关画师完成不消费（范围判据）`，3/3，另 688 刷新竞态组 6/6。浏览器用例 `1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红）` 无法取证，原因同 682 | 部分 |



## §5 当前候选的功能反例

### G-01 · running 簇已变化而无逐组事件

**阻断，最高要求 1，684-01，权威 :685。** 以 `node --input-type=module -` 的 `node:module.registerHooks` 载入 `tests/unit/similarity/684-live-cluster-projection.test.js`。只在内存将夹具的 `publish: () => {}` 换成收集事件，再在 `getLatestRound(7)` 后打印轮态、物化与读取的簇数。两张实际页经生产 executor 记为 match，抓取轮仍未结算。由零变一时应送一条 `similarity-group`，可由 B08 读取；实跑如下，原读面一致性断言仍 1/1。

```text
{"status":"running","storedClusters":1,"liveClusters":1,"events":[{"kind":"similarity-started","artistId":7,"roundId":1,"clusterCount":0}]}
```

### G-02 · 核证通过仍须等视图成功才通知

**阻断，最高要求 1，权威 :689。** 以 `node --input-type=module -` 导入真实 `createSimilaritySession`。范围 `[1]`、游标 0、事件 `(1,1)`、核证统一返回轮 1 completed。三次独立运行分别不订阅视图、订阅返回 true、订阅返回 false，记录 GET、applied、notify 的先后。在视图成功时应先通知再应用，离页或刷新失败时已核证的通知仍应交付一次。实得：

```text
no-view   {"calls":["GET:1"],"cursor":"0","notices":[],"timers":[10000]}
view-ok   {"calls":["GET:1","applied","notify:1"],"cursor":"1","notices":[1],"timers":[]}
view-fail {"calls":["GET:1","applied"],"cursor":"0","notices":[],"timers":[10000]}
```

`689 零订阅者不写游标、不提交完成事实` 及 `1041 视图应用返回 Promise<false>` 确实通过，但它们把权威 :689 要求的离页或失败后通知排除在断言之外，不能证明这项义务。

### G-03 · 无游标时挂载、重连和实时入口不能独立推进

**阻断，最高要求 1、3、5，权威 :688／:692。** 以 `node --input-type=module -` 构造生产 `createSimilaritySession`、`createStreamHandlers`，选择 `[1]` 已知，存储空。分别调用挂载使用的 `session.flush()`、真实 `open()` 处理器，及接收轮 1 的 `waterfall-changed`。读取夹具对合规请求返回基线水位 1 或轮 1 completed。首次基线 GET 失败再触发 `open()` 也是同一缺口。权威要求普通入口能取基线，实时入口能核证并交付队列成员。实跑：

```text
mount-open-with-no-cursor {"reads":[],"got":[],"notices":[],"cursors":[]}
event-without-baseline    {"reads":[],"got":[],"notices":[],"cursors":[]}
open-failed-baseline      {"reads":[[1,null,1]],"got":[],"notices":[],"writes":[]}
```

基线读取只从勾选回调发起，基线写入后再补一次批次扫描与正式 flush 的公共入口并存。持久存储仍只有一份，游标前缀推进仍在一个函数。

### D-01 补充 · 一个选中画师的基线拖住另一画师的待办

**阻断，最高要求 1，权威 :692。** 同一生产会话选中 `[1,2]`，两基线 GET 均在途。等真实 SSE 分发轮 1、会话处理链返回后，兑现画师 1 的基线为 1。画师 2 在对照兑现为 0，在反例保持在途。两者等待两个事件循环回合，无后续 SSE。应独立交付已经可核证的画师 1。原单画师反例通过，跨画师反例仍漏交付。

```text
A-before-B-control {"reads":[[1,null,1],[2,null,1],[1,1,20],[2,0,20]],"got":[[1,1]],"notices":[[1,1,1]],"writes":["1","0"]}
B-stalls-after-A   {"reads":[[1,null,1],[2,null,1]],"got":[],"notices":[],"writes":["1"]}
```

### S-03 补充 · 重试计时与挂载条件不符

**阻断，最高要求 1，权威 :689／:692。** 在 G-02 的同一 Node 探针中仅替换全局定时器为记录型替身。初次核证失败、初次视图失败都应首次登记 5000 ms。取消唯一订阅后手动触发已登记回调，此时应暂停重放并保留队列。实跑核证失败、视图失败各首次登记 10000 ms，取消订阅后继续发第二次核证并登记 20000 ms。

```text
verify-fail {"calls":["GET:1"],"cursor":"0","notices":[],"timers":[10000]}
view-fail   {"calls":["GET:1","applied"],"cursor":"0","notices":[],"timers":[10000]}
unmount     {"calls":["GET:1","GET:1"],"cursor":"0","notices":[],"timers":[10000,20000]}
```



### G-04 · 核对返回另一轮，仍按事件轮交付

**阻断，最高要求 1，权威 :687／:692。** 用 `node --input-type=module -` 调真实 `createSimilaritySession` 和 `createStreamHandlers`。勾选画师 1，已存游标 0，真实 SSE 分发接收 `artistId=1, roundId=1`。让核对 GET 接缝返回 `{status:'completed',roundId:2,completedSeq:2}`，视图回调返回 true，补取为空。应当核对失败且无通知。实得把事件轮 1 与响应轮 2 的完成序拼在一个通知里：

```text
identity {"reads":[[1,0,20]],"got":[[1,1]],"notices":[[1,1,2]],"writes":[]}
```

### G-05 · 两个拼接查询的导出只有测试读者

**阻断，最高要求 4、5。** `rg -n '\bsimilarityRound[s]?Url\b|/api/waterfall/similarity/rounds?\?' src tests`：两个名字在 `src` 只命中各自定义，默认 API 另拼接相同两个路由。用 `node:module.registerHooks` 的内存变体删除从 `export function similarityRoundUrl(` 到 `export function similarityCursorKey(` 之前的两段定义。

```text
node --import <删除变体> --test tests/integration/similarity/689-http-sse-contract.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/unit/web/1068-selection-wiring.test.js
tests 12 / pass 12 / fail 0 / EXIT=0
node --import <删除变体> --test tests/unit/waterfall/similarity-model.test.js
does not provide an export named 'similarityRoundUrl'
tests 1 / pass 0 / fail 1 / EXIT=1
```

生产 HTTP、补取和选择接线照常工作。唯一变红的是直接 import 闲置导出的测试。

## §6 r9 七条阻断复判

### F-01—F-04

独立执行 `node --test tests/unit/web/688-completion-refresh-race.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/integration/similarity/689-reorder-scope.test.js tests/integration/waterfall/756-recovery-filter.test.js tests/integration/similarity/688-order-projection.test.js tests/integration/waterfall/683-artist-of-crawl-work.test.js`，28/28，退出 0。

| r9 项 | 当前判定与实跑 |
|---|---|
| F-01 | 闭合。竞态组 6/6。原方法在保位响应先提交后发第二次无锚请求，断言第 1 页且回顶一次。组件销毁、范围切换均不再提交。当前竞态用例在 HTTP 接缝控制响应，浏览器路径本轮未跑。 |
| F-02 | 闭合。游标组 8/8。「单画师缺口」与「场景 ①」覆盖前轮失败、后轮不得推动持久水位以及跨会话重载。r12 的 S-02 原空快照也通过，见 §2。 |
| F-03 | 闭合。独立 `689-reorder-scope` 3/3，真实 SQLite、轮执行器、可见序投影与会话补取。取消勾选时真实换序仍为 true，不换序对照为 false。 |
| F-04 | 原固定文件反例闭合。PowerShell 提取原脚本的 `$jsonPath` 赋值、`Get-SuiteFiles`、目标 spec 数组和 `$report = $null` 后完整判决段，在独立进程以虚拟文件输入执行。旧固定路径存在且本轮缺报告时 `OLD_EXISTS=True NEW_EQUALS_OLD=False NEW_EXISTS=False`，`JSON report missing/unparsable / EXIT=1`。本轮有效报告 `EXIT=0`，全局错误和跳过各 `EXIT=1`。本复判执行了实际判决段，未启动构建或 Playwright。 |


### S-01—S-03

| r9 项 | 当前判定与实跑 |
|---|---|
| S-01 | 闭合。756 真实 HTTP 两例均过。删除抓取原始读面不破坏补回，删除公开轮次投影则失效。存储字段映射由抓取层负责。 |
| S-02 | 闭合。`rg -n siteOriginOf src/server/waterfall/order.js src/server/waterfall/domain.js src/server/waterfall/view.js` 只命中 domain 与 view 的有效注入及调用。排序投影组 2/2，抛错替身无读取。 |
| S-03 | 闭合。`683-artist-of-crawl-work.test.js` 7/7。真实准入从组合根取抓取的作品归属接口，抓取分别从作品归属仓库、轮次仓库组合公开面，两边移除实验各保留对方输出。 |



## §7 结构四条与五条最高要求

### 依赖接口与单一职责

依据实际 import、输出和生产读者。下表的「移走」回答该模块在 M5 接入的输出共同依赖什么。

| 模块 | 真实读者和共灭判定 |
|---|---|
| 相似 `pairing.js`／`comparator.js`／`executor.js` | runner 与 admission 调配对，repository 调键规范化。移走必要页对，配对计划、无序键及待做/复用划分失效。移走相似计算，比较器的常量、度量与结果一并失效。移走页对执行，executor 的执行与落账订阅一起失效。 |
| 相似 `cluster.js`／`repository.js`／`read.js` | 移走簇投影，页键、构簇、放置及完成换序判定失效，order、view、runner 都有实际调用。移走相似轮持久化，轮、页对、簇及完成水位查询一起失效。移走公开轮次读取，read 的最新、查 ID、补取及完成簇投影一起失效，HTTP 与 view 只取公开读面。 |
| 相似 `runner.js`／`drive.js`／`wiring/similarity.js` | 移走轮次推进，建轮、推进、恢复和订阅集成一并失效。drive 的进页、抓取结算与启动恢复均转到 runner。wiring 对 main 输出一次 `{read,drive}`；runner、封面、抓取和排序经注入组合。admission 由 wiring 调用并向抓取侧提供准入比较，移走候选页准入时，其必要对调度和结果失效。 |
| 抓取 `artist-of-work-repository.js`／`round-read-repository.js` | 作品登记归属的消费者是相似准入，抓取轮范围和补回的消费者是相似推进与瀑布流。两个问题分属两个模块，各模块内的登记输出与各自问题共灭，移除任一读面不影响另一面的证据见 §6 S-03。 |
| 瀑布流 `domain.js`／`repository.js`／`order.js`／`view.js`／`snapshot.js` | 移走域装配，main 的瀑布流组合输出整体失效。移走作品页出料，repository 的卡、候选页、预览资料和补回投影失效。移走可见全序或分页视图，order 给 runner 与 view 的顺序、view 给路由的分页和快照失效。snapshot 的创建、冻结、切页、定位依赖同一快照，只 import paging。view 真实使用 clusterKey 映射成员与卡片身份。routes 把这些输出映到浏览路由，移走浏览 HTTP 面，分页、刷新、相似读路由的适配随之失效。 |

| 模块 | 真实读者和共灭判定 |
|---|---|
| Web `similarity-session.js`／`similarity-api.js`／`similarity-model.js` | 移走完成事实消费，main、stream-wiring、页面的启动、事件与 flush、视图订阅均失效。移走相似读 HTTP，API 两个 GET 一起失效。model 活用范围、当前勾选和游标参与会话读写，两个 URL 导出仅有测试消费者，见 G-05。 |
| Web `WaterfallPage.vue`／`refresh-channel.js`／`completion-refresh.js` | App 的瀑布流页负责装配浏览动作。去掉瀑布流页，装配的卡片出料、浏览位置和路由视图都失效。refresh-channel 的职责是普通与完成请求的所有权，completion-refresh 的职责是完成回全流顶页的续跑。前者没有通知出口，后者没有普通刷新权威。 |
| Web `view-anchor.js`／`page-navigation.js`／`stream-wiring.js` | 移走视口定位，view-anchor 的唯一 DOM 输出失效。移走翻页意图，page-navigation 的页查询、载入、跳页提交失效。移走 SSE 分发，stream-wiring 给 main 的四类事件和 open 映射失效。各有真实生产调用。 |
| DPY `marker.js`／`computation.js`／`repository.js`／`routes.js`／`wiring/dpy.js` | 移走已看边界，marker 的目标身份、边界日期、已看判定、决定有效性和成功门槛均失效。移走标记计算、持久化或 HTTP 接入，各自模块的输出随其负责的问题失效。main 装配 repository 与 computation，HTTP 路由调用 computation，瀑布流只消费 marker 读面。 |
| 门禁 `run-e2e-1068.ps1` | 移走浏览器 gate，构建调度、目标用例运行、收尾和报告判定失效。判定只读本次 JSON。 |

### 组合、状态与字节

- 在相似、DPY、瀑布流、Web 装配及 SSE 分发范围查 `extends`、`@state-holder`，均零命中。复用是工厂、函数注入、回调和组合根。
- 会话的到达队列、重试槽、判重表和定时器由 `createSimilaritySession` 实例内持有。通知一个出口，完成重排一份服务器事实。相似 runner 在途 Set 属 runner 实例，executor 的观察者属 executor 实例，浏览快照 Map 属快照实例。
- SSE `panel-stream.js` 的模块级登记及实例由 `stream/close` 读写。M5 页面经现有 store 函数读视图、写版本/模式、订阅列变更，导航仅消费现有跳页槽。两者为既有豁免。没有前端重排序列缓存，快照检索 `state=0` 与这些读写方的实查一致。
- `.git/hooks/pre-commit` `LIMIT=20000`。按钩子十一种扩展名以实际字节检查 `src/tests`，`CODE_COUNT=0`。最大 `waterfall.spec.js=19992` B，`WaterfallPage.vue=18698` B，会话 14988 B。



### 五条最高要求判定

| 要求 | 判定 |
|---|---|
| 1 功能完整 | **不成立。** 28 个涉及 seq 均找到并实跑命名用例。684-01 未发送逐组事实，离页通知、无游标入口、跨画师冷启动、轮身份核证及重试仍有反例。浏览器专属断言缺本轮运行证据。 |
| 2 模块化 | **四子条与体积机检通过。** 已核生产 import、实际读者与实例状态，领域可脱离 UI 实跑。闲置导出和冗余排序按第 4 条阻断。 |
| 3 禁止补丁套补丁 | **不成立。** :692 的基线与补取应共用 flush；当前仅勾选回调独立读写基线，再触发补取。其他入口无法用同一链恢复，实际反例见 G-03。 |
| 4 禁止给不存在的东西加判定、校验 | **不成立。** O-1 每画师排序槽最大长度为一，删除逐条输出仍相同。G-05 两个公开导出只有直接测试调用。 |
| 5 修改空间 | **不成立。** 基线路径与其他 flush 入口配置不对称，路由查询又在两个模块重复表示。G-03 与 G-05 分别有运行和源码反证。 |



## §8 Gate、限制与范围纪律

- `node --test` 首跑退出 1，`tests/integration/account-health/runner-evidence.test.js:150` 实值 0、期望 200。原样复跑 `tests 1247 / pass 1246 / fail 0 / skipped 1 / EXIT=0`。仅确认结果不可稳定复现，本轮没有证据把首跑失败归因于 M5。
- 四校验器独立实跑：`PASS V1–V7`，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`PASS BATCH-TABLE B05`，`PASS ZERO-READER keys=1097`，各退出 0。
- 体积计数 `CODE_COUNT=0`。快照检索 `modules=231 seq=29/30 missing=2 state=0`，缺项为 124、125。seq 覆盖以 §4 每组实跑为准。
- §6 F-04 实跑了浏览器门禁判决段。浏览器端到端无法取证，本轮明确不构建，仓内既有 `dist/web` 无对应当前候选字节的证明。
- 审核操作偏差：调用 `node tools/export-contract.mjs --help` 时，该 CLI 将参数忽略并重写了 `artifacts/B05/m5/build/contract-snapshot.json`。本席未留存覆盖前的字节，原始版本无法确认。现文件 SHA-256 `9306741f1161be8e9041ae2bbf0c6dd411f2d822e534f3ec2470c8f6e20e12b9`。这是报告以外的写入，单独披露，不计候选代码阻断。

