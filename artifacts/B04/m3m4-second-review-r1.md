FINAL: FAIL/10

25 条原阻断：**17 条已关闭、7 条表面关闭、1 条未关闭**；另发现 **2 条新增阻断**。本轮只读，未修改候选。

**1. 候选复算与运行结果**

审核前后均与任务单一致，无差异项：

```text
BEFORE FILES=68 BYTES=527798 MISMATCH=0
AFTER  FILES=68 BYTES=527798 MISMATCH=0
SIZE_COUNT=0
```

| 检查 | 本轮实际结果 |
|---|---|
| 需求包完整性 | `PASS_PACKAGE_CHECKS_ONLY` |
| 批次计划 | `PASS V1–V7` |
| 排期 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B04 批次表 | `PASS BATCH-TABLE B04` |
| 零读者 | `PASS ZERO-READER keys=798` |
| 全量 `node --test` | `812 tests / 379 pass / 432 fail / 1 skipped`，退出 1；临时目录写入出现 `EPERM` |
| 四个指定 spec 的 Playwright | 实际尝试，退出 1，未进入浏览器用例 |

Playwright 改用 `D:/tmp` 隔离目录后仍输出：

```text
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr2-readonly-data'
Error: Process from config.webServer was not able to start. Exit code: 1
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr2-pw-results'
PLAYWRIGHT_EXIT=1
```

因此，本轮**不能确认 `142 passed`**。环境失败不计产品阻断，也未用既存记录替代本轮实跑。

**2. 25 条逐条复核**

M3 原报告 A／B／C／D 脚本均原样执行，退出 0。M4 原 R1 原样执行，退出 0；原 R2 因新组件方法依赖而在 `this.isDisabled` 处退出。随后仅补真实 methods／computed 绑定及新滚动转交接线，另行复跑；下表明确标为“适配”。

| 编号 | 旧反例 | 本轮实测输出 | 判定 |
|---|---|---|---|
| M3-SR-E01 | 7912 无事件也获得 7911 恢复史 | `7911.last429={at:100,recovered:true,switchResult:"none"}`；`7912.last429=null,events=0` | 已关闭 |
| M3-SR-E02 | pending 推出 reachable/error | `{"nodeState":"unknown","pixivState":"unknown","observedAt":900}` | 已关闭；时间问题归 E07 |
| M3-SR-E03 | 5001 条只统计 5000、详情 200 | `stored=5001,actualWindow=5001,runtime=5001,portRun=5001,portWindow=5001,detailEvents=5001` | 已关闭 |
| M3-SR-E04 | 恢复后再异常仍 cleared | `{"abnormal":true,"recovered":false,"cleared":false}` | 已关闭 |
| M3-SR-E05 | 未加载／失败／缺失均显示 0 | `R7-before cache:null,loaded:false`；失败后 `cache:null,loaded:true`；null 载荷仍 `cache:null` | 已关闭 |
| M3-SR-E06 | 主卡请求类型引用为 0 | `R9-mainReqKindTokens 1`；首层已有实际读取 | 已关闭 |
| M3-SR-E07 | 当前观测无可靠时间 | 更新时间条件已修；但 pending@900 被作为“最后可靠观测”时间 | 表面关闭 |
| M3-SR-E08 | 历史节点分支不可达 | `{"stale":true,"nodeRef":"safe-node-B","nodeStale":true}` | 已关闭 |
| M3-SR-E09 | 固定文案内联 | R8 仍为“未知（未核验）”，来源已改为 `labels.EXIT_UNKNOWN`；AppBar 同样引用词表 | 已关闭 |
| M3-SR-E10 | UI 指定断言缺失 | 新状态 spec 增加 8 例；倒序、长摘要截断、被动刷新等原缺段仍未补齐 | 表面关闭 |
| M3-SR-E11 | 非法／非公网地址登记成功 | 原非法、私网样本均拒绝；`198.51.100.1`、`203.0.113.1` 仍 `registered:true,isolation:"unique"` | 表面关闭 |
| M3-SR-E12 | 节点未知仍资格通过 | 两口均 `qualified:false,failedItems:["node_isolation"]` | 已关闭 |
| M3-SR-E13 | HTTP 503 被归 4xx | `{"kind":"request","outcome":"5xx","status":503}` | 已关闭 |
| M4-SR-E01 | 改选失败仍展示旧详情 | 适配：`renderedDetailId:null,unavailable:true`；但 `1→2→1` 后旧 1 的 503 仍清掉最新详情 | 表面关闭 |
| M4-SR-E02 | 单画师消费整轮 3 件统计 | 画师 1：`cardCount=1,Ychecked=1,lastRoundYchecked=1`；画师 2：均为 2；历史快照为 1 | 已关闭 |
| M4-SR-E03 | 第 1 轮历史出现第 2 轮 | `oldRoundId:1,newerRoundId:2,oldTaskHistoryIds:[]` | 已关闭 |
| M4-SR-E04 | 确证空历史标题仍能展开 | 适配：`SUP03 {"openGroup":null,"titleDisabled":true}` | 已关闭 |
| M4-SR-E05 | 横排导航＋共用正文 | 当前为逐组 `section`、标题紧接本组正文；`.td__group` 为 column | 已关闭 |
| M4-SR-E06 | 来源标题无显隐承载 | `SOURCE_SCROLL true true`；真实指令接线存在 | 已关闭 |
| M4-SR-E07 | 已恢复失败仍判当前异常 | `RECOVERED_ANOMALY [['Y',false],['P',false],['D',false]]` | 已关闭 |
| M4-SR-E08 | 完整详情只是三项摘要 | 当前六键；仍缺完整合法字段，且未知 P 来源完整／部分数输出 0 | 表面关闭 |
| M4-SR-E09 | 两栏滚动位置未保存 | 适配：`{"left":240,"right":460}`；无选中任务时恢复不结束，后续刷新将 500 拉回 240 | 表面关闭 |
| M4-SR-E10 | 内栏滚动不能驱动页签 | 接线已有；左栏 240 后右栏下滑至 100，`hidden:false`，方向判反 | 表面关闭 |
| M4-SR-E11 | 指定 UI 路径缺证据 | 新增滚动／布局断言；281 切页及关闭重开比例、282 程序重启路径仍缺 | 未关闭 |
| M4-SR-E12 | 无消费者标签、内部符号公开 | `EVENT_SOURCE_LABEL` 已删除；task-view 五个内部符号已取消 export | 已关闭 |

**3. 阻断项**

**M3-SR-E07-未关闭：请求开始时间冒充可靠观测时间。**

[port-observer-query.js:176](</D:/program files/tools/codeg-YDP/src/server/crawl/port-observer-query.js:176>) 对 pending 返回 `observedAt: latest.ts`；`PortCardStatus.vue:15` 将其标为“最后可靠观测”。

```text
输入：pending@900，先前 ok@200
states={"nodeState":"unknown","pixivState":"unknown","observedAt":900}
```

900 尚无请求结果，不能证明连接／访问状态在该时刻被可靠观测。seq227 的时间义务仍未关闭。

**M3-SR-E10-未关闭：新增用例未补齐原报告指定的 UI 证据。**

具体残留：

- `port-monitor.spec.js:134` 的倒序检查仍只断言两个时间字符串非空，没有比较先后。
- `port-monitor.spec.js:162` 与新增状态 spec `:84` 未输入长摘要，也未断言截断效果及展开完整记录。
- dashboard spec 中仍无 `crawl-changed`／`visibilitychange` 路径断言，未证明可见时更新、不可见时暂停及返回取最新。
- 暗色检查仍与当前 tokens 互证，没有完成原报告要求的冻结样式基线核对。

这些是原 E10 的缺段；新增 spec 和既存通过数不能替代。

**M3-SR-E11-未关闭：公网校验仍接受文档专用地址。**

[port-observer.js:27](</D:/program files/tools/codeg-YDP/src/server/crawl/port-observer.js:27>) 漏排两个文档网段。真实内存库、observer、repository、pool 实跑：

```text
198.51.100.1 → registered:true, isolation:"unique"
203.0.113.1  → registered:true, isolation:"unique"
```

两网段均为非全球可达的文档地址，不能作为 seq239 要求的真实公网出口。[IANA 官方登记表](https://www.iana.org/assignments/iana-ipv4-special-registry/)

`port-observer.test.js:182` 还将 TEST-NET-3 注为“可验证公网”，`:198` 断言登记成功，测试锁定了错误语义。

**M4-SR-E01-未关闭：任务 ID 不能区分同任务的不同请求。**

[TasksPage.vue:173](</D:/program files/tools/codeg-YDP/src/web/dashboard/TasksPage.vue:173>) 将 `detailRequestId` 设为任务 ID。真实方法执行 `1→2→1`，最新 1 成功后，再返回最早 1 的失败：

```text
IDENTITY_ABA_LATEST
{"detail":{"task":{"id":1},"revision":3},"unavailable":false}

IDENTITY_ABA_OLD_503
{"detail":null,"unavailable":true,"requestId":1}
```

过期响应仍覆盖当前状态。新增身份测试只覆盖 `1→2`，未覆盖该路径。

**M4-SR-E08-未关闭：六个字段仍未形成完整合法详情，并存在未知冒充 0。**

[TaskLastRound.vue:36](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskLastRound.vue:36>) 现在展示六项，但去重、待确认图片页、基本详情／逐页完成情况等合法详情仍无对应承载。原件 `G-CAND-329` 明确要求完整合法指标，不能以增加字段数量代替。

真实内存库登记一个页全集不可核实的 P 作品并结算：

```text
UNVERIFIED_P_DETAIL
{"key":"P","newCount":1,"checked":1,"newPages":null,
 "completeWorks":0,"partialWorks":0,"unknownWorks":1}

UNVERIFIED_ROUND_COUNTS
{"completeWorks":null,"partialWorks":null}
```

同一未知集合，整轮为未知，来源详情却显示完整 0／部分 0。根因在 `counters.js:47` 初始化及 `:66` 未知分支。

**M4-SR-E09-未关闭：没有选中任务时，滚动恢复永久留在待恢复状态。**

[TasksPage.vue:216](</D:/program files/tools/codeg-YDP/src/web/dashboard/TasksPage.vue:216>) 必须同时存在详情和默认任务行才清除 `restorePending`。合法的“仅浏览左栏、未选任务”路径无法结束恢复：

```text
恢复后：
{"top":240,"pending":{"left":240,"right":0}}

用户滚到500，再执行刷新后的settleScroll：
{"top":240,"pending":{"left":240,"right":0}}
```

后续 `loadList` 会反复拉回旧位置。404 等无详情路径也受影响。

**M4-SR-E10-未关闭：跨栏比较绝对位置，滚动方向仍会判反。**

[DashboardPage.vue:92](</D:/program files/tools/codeg-YDP/src/web/dashboard/DashboardPage.vue:92>) 的 hub 读取最后滚动者的绝对位置；指令用单个 `lastTop` 比较不同容器。真实 hub 与真实指令输出：

```text
left  0→240   hidden=true
right 0→100   hidden=false   // 下滑却显示
right 100→120 hidden=true
left  240→200 hidden=true    // 上滑仍隐藏
```

新增 `task-scroll.spec.js:96` 先让左栏回到 0 再滚右栏，未触发该反例。

**M4-SR-E11-未关闭：281／282 指定路径仍缺验收断言。**

`task-page.spec.js:24` 的比例用例仍只执行 `page.reload()`。新壳用例验证关闭重开的端口页滚动位置，未验证拖动后的任务分栏比例。

尚缺：同次切页比例保持、关闭 S04 重开比例保持、真实程序重启后的 UI 恢复。不能用用例标题里的编号或数据库持久化测试替代这些 UI 路径。

**M3M4-SR2-E01：整改新增了 D013 明确禁止的未知页数作品汇总指标。**

`counters.js:66` 仅在 `!facts.totalKnown` 时增加 `unknownWorks`，其语义就是页总数不可核实作品数。[labels.js:306](</D:/program files/tools/codeg-YDP/src/web/dashboard/labels.js:306>) 将它命名为“待核实作品”，并由来源详情单独显示数量行。

原件 `G-CAND-217`／seq209 的 D013 覆盖明确禁止在 Pixiv 来源成果区增加此类统计卡、数量汇总行或专用总量指标。改名没有改变指标语义。

**M3M4-SR2-E02：新增夹具公开了无消费者导出。**

[ _port-payload.js:87](</D:/program files/tools/codeg-YDP/tests/e2e/dashboard/_port-payload.js:87>)：

```javascript
export const FIXTURE = { NOW };
```

全仓运行：

```powershell
rg -n '\bFIXTURE\b|_port-payload' src tests
```

只有定义及 `installPortRoutes` 的导入，没有该 `FIXTURE` 的导入或读取。属于本轮新增的无调用方公开面；当前零读者校验器未覆盖此类测试导出。

**4. 观察项**

| 编号 | 结论与证据 |
|---|---|
| M3M4-SR2-O01 | **P2：不能仅凭失败会话来源判半成品。** 两个 observer 文件可加载，记录、查询及原反例可运行，未见截断编辑或未定义符号；但可靠时间、公网判定仍有上述实质缺口。 |
| M3M4-SR2-O02 | **P3：属于真实消费补盲，不是人为白名单消红。** 同一当前源码树运行旧／新校验器：产出键均 798，src 读点 `4662→6475`，ZERO_READER `5→0`，TEST_ONLY `129→92`。五项消红均有真实 Vue 消费。拒绝集合实际缩小，不能称“变严”；`keys=798` 只是产出键路径数。 |
| M3M4-SR2-O03 | **P4：整轮默认范围保持。** 不传 artistId 时，真实两画师样本仍返回整轮 3，画师切片分别 1／2；`rounds.js:48` 仍消费整轮。新增来源字段的错误另见阻断。pool／qualification 的差异仅为节点互异注入、证据与资格门控，未见其他分配分支顺改。 |
| M3M4-SR2-O04 | **P5：新增测试不是搬标题凑数，但并非逐条旧红。** 旧／当前 task-page 均 12 例、port-monitor 均 9 例，无被搬走标题。用合法整改前组件做内存渲染：端口 8 例中，请求类型、可靠时间、5xx 能发现旧缺陷；其余 5 例旧组件已满足。它们直接注入最终投影，不能证明旧服务端推导会红。 |
| M3M4-SR2-O05 | **身份新增两例确有旧缺陷对应。** 旧组件输出 `lateResponseRendered:1,after503Rendered:1,unavailable:false`；当前为 `2,null,true`。这是组件方法实测，未冒称旧态浏览器验收。 |
| M3M4-SR2-O06 | **P6：未见压行。** repository：19946 B／405 行／最长131字符，余54 B；main：19856 B／362行／最长129字符，余144 B；task-page：19046 B／294行／最长137字符，余954 B。当前合规，不能断言下一次任何修改必超限；新增职责时需提前安排功能边界。 |
| M3M4-SR2-O07 | **P7：正常状态与跨口切换证据仍可达。** `ok→reachable/ok`、`429→reachable/limited`、`4xx/5xx→reachable/error`；他口同链 pending／ok／4xx 分别得到 pending／switched／failed，本口过滤未丢失跨口证据。 |
| M3M4-SR2-O08 | **P8：未发现三处重复持有同一持久事实。** store 保存离页快照，hub 保存当前 DOM 引用，指令保存方向采样，职责不同。实际缺陷是跨容器采样信息不足及恢复状态不能结束，见 E09／E10。 |
| M3M4-SR2-O09 | **P9：本轮浏览器结果未取得。** 四个指定 spec 已实际发起，服务及结果目录被只读沙箱拒绝创建；没有本轮截图，也未确认既存 142 条记录。 |

**5. 五项逐条表态**

1. **功能完整：不通过。** 原阻断仍有 8 条未实质关闭，另有新增指标违规；浏览器实跑也未取得本轮结果。
2. **模块化：当前体积合规，未发现独立结构阻断。** 领域可脱离 UI 复验，68 文件稳定，超限数为 0；三件邻限文件未见压行。
3. **禁止补丁套补丁：未发现独立阻断。** 本轮所查统计、资格、滚动显隐仍沿既有职责实现。
4. **禁止不存在的判定／无调用方公开面：不通过。** 新增禁止指标及无消费者夹具导出，见 M3M4-SR2-E01／E02。
5. **修改空间：单一事实检查基本成立，仍有行为缺陷。** 滚动三处职责没有重复持久事实；跨容器方向和恢复生命周期未正确完成，不能据此判整体 PASS。