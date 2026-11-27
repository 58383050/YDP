M3_PLAN_SECOND_REVIEW: FAIL/1

# B05 M3 施工方案 · 二审增量 r2（v10 → v25）

## §1 对象与 I1：改动完备性

基线为本会话 `artifacts/B05/m3-second-review-r1.md:1` 的 v10 **FAIL/5**，不是一审自报的修复状态。候选实读为 `artifacts/B05/m3-plan.md` v25，**440 行 / 68103 B / SHA256=`074A92207D6E25545F7AD865257556D4401C38B1AEF771A1586922AA738E1C92`**，与派单及一审 r25 的候选前缀相符。以下 P:L 指当前方案行号。用户新发布的模块化四子条适用于本轮；存量盘点/整改按两段制另案，本轮不启动存量全仓整改。

本轮为方案增量审核，不重判 41 条全量，也不把临时契约模型当成已经落地的产品代码。原件仍回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`；seq 115 的 122-b 按本次明确用户裁决豁免，不再以缺提示阻断。

我完整读取了当前正文，逐段对照本会话首轮对 v10 的全文读取及已落盘基线，再核一审各轮的实际覆盖范围。v10 方案没有可用的版本快照/已跟踪 Git 版本，不能虚报一条不存在的 v10→v25 字节 diff；I1 的结论是**内容与接口层的覆盖核对**，不是历史每一字节都可回算的声明。

| 实质变化 | v10 基线事实 | v25 实物落点与核对 |
|---|---|---|
| 修饰键事件链 | ArtistRow 不改，依赖 change 的 event 取修饰键 | P:L67/L137/L139、L305—319：产生点改 click，载荷显式带修饰键，PanelList 唯一分流；键盘 Space 仍一事件。 |
| 退出链与排空接口 | 先回成功，后清理；缺 SSE 收尾 | P:L64—65、L91—93、L106—118、L135—136、L255—289：客户端关流、服务端关流、inflight 排空、停监听、raw 回包、finish 退进程；失败不退出并重放订阅。 |
| 跳页意图隔离 | 只靠 version，成功无条件清最新意图；cancel 清意图 | P:L130/L133、L188—230：seq 绑定 commit/clearIntent，version 管视图换代，cancel 只丢草稿；准备态直接由 seekRequest 派生。 |
| 大页码 | MAX_DIGITS=7 后判非法 | P:L122、L190—207、L360/L363：有界转换、overflow 映射 MAX_SAFE_INTEGER 交服务端夹取。原超大合法页反例已消除，但字符读取上限产生本报告 §6 的新冲突。 |
| 全局主题 | 三处实际 cssVars 固定亮色，消费归属缺失 | P:L32/L63、L134/L138/L140—141、L239—250、L365：三处均按 Vuetify 模式取 token；SourceButtons 同源读模式、保留变量名且删除局部旧开关/死样式；删除 getTheme 旁读口。 |
| 精简公开面 | toggleId、getTheme 尚有声明 | P:L250/L303：明确不设；Ctrl 直接取 entry.selected 的反值。没有“删函数但保留调用”的声明残留。 |
| 全屏与准备态 | 原验法有可细化之处 | P:L82/L204—207/L353/L360：指定全屏事件/实际 fullscreenElement；明确准备文本及来源，无第二 pending 状态。 |
| 提示机制及其撤回 | v10 只有提示承诺 | P:L7 可追溯 v17—v23 的 total/count/订阅迭代；当前正文 P:L232/L361 依据用户裁决删除 122-b，§4.2 不再新增 snapshot/view/waterfall routes 三行。未遗留关开提示的旁路。 |
| 冻结范围与依赖 | v10 未细分即时态 | P:L233、L407—408：成员冻结与即时态分开，下载态/封面就绪归 @B06；P:L361 留冻结及刷新验法。 |
| AppBar 删除验法 | 全仓裸词 grep 不可达 | P:L147：改为 `git grep --untracked -n "shell/AppBar" -- src tests tools`，另验文件不存在；保留 VAppBar、既有注释/夹具、历史证据。 |

文件表独立计数为 **新建 15 / 增量 14 / §6 seq 41**。相对 v10：新建表只净增 `panel-stream.js` 一件；增量表净增 `src/server/http.js`、`src/web/main.js`、`ArtistRow.vue`、`SourceManagerModal.vue`、`LogsModal.vue` 五件。`http/routes.js`、`panel-selection.js`、`theme-state.js` 在 v10 已有，不能把它们误记为本次才新加。`scroll-visibility.js` 的复用增量仍在 §4.3，和基线相同。

未发现上述链以外、未被当前文件/接口表承接的新增产品功能。历史中曾拟新增的 count/total 三件已撤回；当前 15+14 表与接口变化一致。I1 **成立（内容层）**；历史无快照的限制列观察，不因无法回算旧版字节捏造“暗改”。

## §2 I2：原 FAIL/5 逐条红→绿复核

取证命令：`node D:/tmp/b05-m3-sr2-probe.cjs`。脚本开头明示 `MODEL_ONLY=plan-contract; NOT_PRODUCT_GATE`。它使用真实 Chrome 点击、当前服务端纯分页函数/HTTP handler/SSE 工厂，以及按方案逐句写出的最小契约模型；未创建或修改产品文件。退出模型以 `wouldExit` 记录 finish 后退进程动作，不在主审核进程执行 process.exit。以下证明的是修法可施工性；产品实现后的 e2e/gate 仍由施工出口验证。

| 基线阻断 | 当前修法及反证结果 | 本轮判定 |
|---|---|---|
| B-01（r1:L61）change 无修饰键 | P:L139/L305—319：只用 click 发 select；真实 Shift/Ctrl 点击都取得修饰键，Space 得无修饰键单项事件，三次操作各一事件 | **原问题闭合**；不靠合成 change 假绿。 |
| B-02（r1:L76）先报成功后清理/SSE 挂住 | P:L274—280：前端先退订，服务器复用既有 stream.close；counter 是当前 handler 的实例闭包，通过 getInflight 注入；只剩退出请求才停监听及回成功。模型常态成功；长请求过 3 s 则失败、监听保留、未退出 | **原问题闭合**；不是把 socket 数上限调大或另造进程表。 |
| B-03（r1:L92）旧意图清新意图、Esc 清已提交 | P:L218—230：旧 seq 的 commit/clear 都无权动当前槽；同视图 A→B，A 不提交不清 B；Esc 仅恢复新编辑草稿；B 最后一次提交 | **原问题闭合**；version 与 seq 各有真实职责。 |
| B-04（r1:L106）8 位安全大数非法 | P:L122/L191—202：10000000、MAX_SAFE_INTEGER 均有效；更大纯十进制数走 overflow，当前服务端夹取到真末页；长前导零的小值不被拒 | **原七位上限问题闭合**；新引入的非法后缀识别冲突单列 §6 M3S2-01，不在这里重复计阻断。 |
| B-05（r1:L119）三处恒亮且无接线 | P:L138/L140/L141、L245—249 指定三个实际消费者按 `$vuetify.theme.dark` 取 tokens；ArtistPanel 另切 rowState 暗色对；没有 DOM 后置覆写，SourceButtons 同读模式 | **原问题闭合**；真实 token 有明暗不同值，P:L365/L376 要求冷启动和运行时两种验法。 |

本轮关键原始输出：

```text
B01_CLICK [{"type":"click","shift":true,"ctrl":false,"selected":true,"trusted":true},{"type":"click","shift":false,"ctrl":true,"selected":false,"trusted":true},{"type":"click","shift":false,"ctrl":false,"selected":true,"trusted":true}]
B02_EXIT {"slow":false,"payload":{"ok":true},"elapsed":19,"serverListening":false,"wouldExit":true,"events":["frontend-sse-closed","sse-closed","drained","listener-stopped","response-ended","finish-would-exit"]}
B02_EXIT {"slow":true,"payload":{"ok":false,"error":"requests_not_drained","pending":2},"elapsed":3033,"serverListening":true,"wouldExit":false,"events":["slow-enter","frontend-sse-closed","sse-closed","timeout"]}
B03_SEQ {"afterOld":{"page":1,"intent":{"target":3,"seq":2,"version":1}},"afterEsc":{"page":1,"intent":{"target":3,"seq":2,"version":1}},"finalPage":3,"finalIntent":null,"commits":1}
B04_PARSE {"input":"10000000","parsed":{"kind":"valid","page":10000000},"server":{"page":3}}
B04_PARSE {"input":"9007199254740991","parsed":{"kind":"valid","page":9007199254740991},"server":{"page":3}}
B04_PARSE {"input":"9007199254740992","parsed":{"kind":"overflow"},"server":{"page":3}}
B04_PARSE {"input":"0000000000000000000000000000001","parsed":{"kind":"valid","page":1},"server":{"page":1}}
B05_PALETTE {"light":"#FFFFFF","dark":"#212121","exceptionLight":"#FCE8E6","exceptionDark":"#3A2320","identity":"#66509B","fault":"#A54438"}
```

主题输出是读取当前 token 验证取色接缝，未假称尚未施工的三个组件已经切色。当前原文件仍是首轮所见的固定亮色；本轮判的是 v25 已给出具体替换位置、唯一模式来源及可运行断言。

## §3 I3：接口消费端反证

| 改动接口 | 生产调用/消费闭环与独立反证 | 结论 |
|---|---|---|
| `panel-stream.stream(handlers?)` / `close()` | P:L38/L91/L136/L266—274：web/main 唯一登记三个事件名，不持 EventSource；exit-flow 仅关流/失败后重开，close 不清登记。模型重复 stream 不新建，失败重建重放三个监听；已有实例覆盖同名处理器时不双触发 | 具名调用方齐，不留“重连成功但监听仍挂旧实例”的缺口。 |
| `hooks.getInflight` | P:L106/L112—118/P:L135：先将当前内联 createHandler 绑定 handle，再延迟取 `handle.inflight()`；http/routes 原样透传给 lifecycle，P:L277 消费 | 不是无注入路径的 getter；只读数值，不读 http 模块闭包内部变量。 |
| `createRoutes(services, hooks)` | P:L99—118：18 个 service 与当前 main:279—320 对应；只新增两个惰性 hook，避免装配时读取尚未初始化的 server/handle；lifecycle 不反向 import main | 调用链完整，没有另造 getExecutors 或无调用方 stop 面。 |
| `page-input-model.parseDraft` | P:L191/L202：PageInput 的草稿/提交直接消费 empty/valid/overflow/invalid；overflow 不再拒绝，并且只请求一次，夹取仍在 `paging.resolveTargetPage` | 有消费者，但输入契约因读取上限不自洽，**M3S2-01**。 |
| `panel-selection` | P:L295—303/L314—319：selectableIds→Ctrl+A/范围，rangeIds→Shift；writeSelection→ArtistPanel 单项/批量转调；toggleId 已删除，Ctrl 从当前 entry 取反 | 无悬空函数；不新增批量端点或第二份勾选状态。 |
| 删除的 `GET /api/waterfall/count`、view.count、head 新增 total | 排除 P:L7 修订史，正文 `waterfall/count`、`count()`、`frozenTotal`、`updateHint`、`onCrawlChanged` 全为 0 活引用；§3 行5不再要求出料，§4.2不再列三文件增量。当前 src 瀑布流内也无这些提示调用/端点 | 删除闭合，不是留关闭开关。snapshot 原有内部 `total:sortedCards.length` 是 v10 已有事实，不误删为本轮新接口。 |
| `getTheme()` / `toggleId` | 正文命中仅“不设”的负向声明，均已退出签名；渲染读出唯一 Vuetify dark，Ctrl 只发单项 selected | 未把删除后的名字当活接口，也不要求为零消费者函数补消费者。 |

处理器登记模型反证原文：

```text
PANEL_STREAM {"sameBeforeClose":true,"firstClosed":true,"newAfterClose":true,"constructed":2,"calls":{"panel":11,"review":1,"crawl":1}}
```

其中 panel 的 11＝重建后原处理器一次（+1）＋覆盖登记后新处理器一次（+10），不是旧新两套处理器都运行。三个事件名只在 main 的登记处声明，模型/模块只重放表，不在 exit-flow 复制事件清单。

I3：接口调用关系有闭环；**parseDraft 的输入边界存在一条新冲突，故不能据“有调用方”直接判全部通过**。加载更多与新意图共用 seekTo 的迁移接缝列观察 O-02，不虚构已实现代码失败。

## §4 I4：增量资格

**成立，不转全量。** 基线为本角色 v10 的全量结论，候选内容确有新增文件、公开接口、结构与判据清单变化；但“有接口变化”不是自动丧失增量资格，关键是这些面是否已有一审覆盖。

| 一审实物 | 我核到的实际覆盖 | 与本轮新增面的关系 |
|---|---|---|
| r11—r15（v11—v15） | r11 发现常态退出不收敛及 toggleId 空面；r12 发现 inflight 无注入与变量改名丢引用；r13 发现 getInflight 表内缺项与重开漏监听；r14 发现按钮删除范围缺开标签；r15 PASS/1 | 这不是“一次自报全好”的链。当前 P:L91/L106/L134/L274—280 分别能回到这些实际缺陷的修法，且本轮独立查消费与模型。 |
| r16：FULL，v16，431 行/58633 B/`3d4e5e680a741481`，FAIL/2 | r16:L17—21 独立复核旧五项；L27—67 有完整 41 行；L73—84 核新15/增14、panel-stream/inflight 等接口。两阻断为准备态、提示机制 | 覆盖了 v10 后新建 SSE 持有者、退出接口与 seq/主题/事件链，虽其全量结论非 PASS，覆盖行为本身真实存在。 |
| r17—r20 | total 出料/探针文档副作用/清除点、冻结量误当实时量、基线竞态等逐轮被指出；r20 PASS/2 | 这些接口最后整体撤回；本轮不要求为豁免功能把它们再补回。 |
| r21：FULL，v21，442 行/67814 B/`68bcd3ef778dfc62`，FAIL/2 | r21:L17—57 再次完整核 41 行；L63 核当前代码与全部基数；新增两阻断为冻结范围/即时态归属及 AppBar 删除验法 | 既覆盖 v21 全体，又暴露后续 v22—v25 的对应修改面，不是只检查提示机制的窄审。 |
| r22/r23 | 分别核 AppBar 收尾作用域与 untracked 盲区；磁盘确有 r23 FAIL/1 报告，不能沿修订史“未产生基线”的说法把实物忽略 | v25 的 `--untracked -- src tests tools` 对应解决该实质缺口，本轮也亲跑查询验证。 |
| r24，v24，PASS/3 | §1.1 逐处检查删除；§1.2 核豁免三处；§1.4 核 122-a 六项；§1.5 覆盖 v23 的删除验法 | 判据变化、接口删除及即时态两条依赖已有增量审的实际承接。 |
| r25，v25，PASS/2，同本轮 SHA16 | §1.1—1.4 核三处折入、三个实际 M2 用例位置与删除面守恒；当前报告文字到 §1.4 结束，不虚称有后续未落盘章节 | 本轮内容层的最终三项变化已有实际评述；不以报告尾节形式或 PASS 后斜杠的观察计数替代其范围判定。 |

r16/r21 两次全量都不是全量 PASS；我只确认它们**确实覆盖了相应文件/接口与 41 条义务**，加上其后增量足以支持本轮按增量审，不据标题误称已终局收口。新发现 M3S2-01 说明既有审核未排除此冲突，但不表示这些接口“从未审过”，不因此重做 41 行表。

## §5 seq 115 豁免、结构四子条与体积

### 5.1 豁免三处及删除闭合

| 载体 | 实读结果 |
|---|---|
| `D:/tmp/b05-m3-obligations.md:77—78` | 77 行追加用户裁决：122-a 保留快照/不插入不重排/页码锚点/主动刷新原子/失败保旧/旧跳页失效/即时态范围；122-b 的更新提示与防假提示子句豁免，终局判不涉及；78 行仍保留原 rule。 |
| P:L231—233 | 冻结与刷新仍有效；122-b 豁免理由为低频、复杂度风险不成比例；明确不以轮询、SSE 或文案占位复活提示；即时态仍分配 @B06。 |
| P:L361（§6 行115） | 保留冻结后插入已发布记录、成员/页码/锚点不变的验法；用户豁免、理由及终局不涉及与义务表一致；刷新三段给 M2 用例承接指针。 |

**一致。** 义务表把原文保留与后发裁决分开，未篡改原 rule；本轮不写验收矩阵。“不涉及”是将来的该子句终态，不是现在把整行 G122 判不涉及。

防回潮仅针对该被豁免的内容更新提示，不能误读成删除应用既有的 panel/review/crawl SSE；P:L136 仍登记三个处理器，S04 原消费方保留。正文排除历史 L7 后的独立扫描：

```text
waterfall/count TOTAL_LINES=1 ACTIVE_LINES=0
count() TOTAL_LINES=1 ACTIVE_LINES=0
frozenTotal TOTAL_LINES=1 ACTIVE_LINES=0
updateHint TOTAL_LINES=1 ACTIVE_LINES=0
onCrawlChanged TOTAL_LINES=1 ACTIVE_LINES=0
```

M2 用例不是只核文件名：`routes.test.js:96—101` 断言 POST refresh 同 id、version+1；`view.test.js:153—179` 覆盖刷新替换、旧版本 seek stale_view、重建异常保旧；`waterfall.spec.js:287—309` 覆盖 refresh 500 后旧12卡可交互与提示、撤注入后恢复。本轮亲读断言内容，没有将这些旧用例冒称本轮亲跑的产品 gate，也不以其证明尚未施工的新 seq 接线。

### 5.2 四子条及其余结构判据

| 要求 | 本轮改动面的独立判定 |
|---|---|
| 依赖接口不依赖实现 | main→createRoutes→各导出路由工厂；lifecycle 仅经具名 hook 读 server/inflight，panel-stream 的消费方只调 stream/close、不读模块内部实例/登记表；主题读 Vuetify 的公开主题服务，选择逐条调用已有 HTTP 契约。未要求逆向 import main、访问私有计数或闭包。无需为此再造通用接口包装层。 |
| 单一职责 | panel-stream 负责“管理单条面板事件订阅的生命周期及监听登记”；http/routes 负责“装配 HTTP 路由”；lifecycle/routes 负责“完成本应用退出协议”；page-input-model 负责“解释页码草稿”；选择模块负责“将列表选择操作算出并提交”。纯算法与其调用 I/O 可区分测试，未新增跨域杂项；原文件职责表不因有纯函数和写面就自动等于两个业务职责。 |
| 组合优先 | 方案新面为函数、事件与组合根注入，正文无新增 extends 指令/继承层；hooks 的惰性闭包解时序，不靠继承覆写 HTTP handler。 |
| 状态纪律 | 语义登记表实际在 §2，不因任务通称“§3”而按章号判违规。store 仍持 shell/waterfallUi；theme-state 的模式、panel-stream 的实例/登记表已具名登记；生命周期防重入 exiting 由 P:L260/L275/L277 及退出协议行指向 lifecycle 持有。http 计数属于 createHandler 的实例闭包，不是未登记的模块全局。没有 count 基线/提示状态残留。施工不得在别处另加同名状态；存量四清单另按用户两段制处理，不在此触发全仓返工。 |
| 单一权威（要求3） | 夹取仍仅服务端 paging；选择计算/写回仅 panel-selection；退出只一条链；EventSource 只一个持有者，失败重放同一登记表；主题值与渲染来源分工清楚。没有关闭开关/旁路保留被豁免机制。 |
| 真实判定与公开面（要求4） | seq/version/空态各有真实可达输入，不添加 getExecutors、getTheme、toggleId、未知页数假分支。M3S2-01 是输入契约冲突，不能靠另一处兜底校验补丁绕过。 |
| 修改空间（要求5） | seq 约束局部清理、不让旧请求清新意图；主题消费者读一个模式；三个事件名只在登记处列一份。模块边界能保留；输入合法性应在唯一边界说清，不能下游再补第二规则。 |

以上不以“模型绿”替代接口/职责/状态判断；其中登记合读按已明确的持有者与读写行为判，不把章节号或历史报告文风当阻断。

### 5.3 20 KB

实测代码基数仍与 v10 相同：main **19923 B**、http **4153 B**、web/main **3519 B**、ArtistPanel **18700 B**、PanelList **7361 B**、ArtistRow **7302 B**、SourceManagerModal **11819 B**、LogsModal **6979 B**、WaterfallPage **14055 B**、SourceButtons **12431 B**。M3 的15个新文件目前均未创建，不能报告它们已有实现字节数；方案已按构件/模型/生命周期/装配拆分，无单件被规划超过20000 B。

ArtistPanel 的预算：选择转调 ≤400 B＋取色约150 B＝≤550 B，按≤650 B 留缓冲，**18700+650=19350 B**，还余650 B，算术成立。PanelList 7361+2600=9961 B；ArtistRow 约7420 B；http约4260 B；web/main约3560 B；两个弹窗约11940/7100 B；均低于上限。main 的 :279—320 实测仍2371 B，下沉后再加导入、18项装配参数与两 hook，方案“净减约1.7—1.8 KB”保留明显余量；不将旧400—550 B措辞与新估数间的差异当超限实证。

只读体积扫描输出：`ALL_COUNT=2 CODE_COUNT=0`。两件是 JSON 数据，不在代码后缀钩子内；钩子 LIMIT=20000 未动。未来施工实际文件仍须亲跑体积检查，不能以本轮预算估数代替；68103 B 的 Markdown 方案不属于代码后缀限制。

## §6 阻断（新增一条，不重复原五条）

### M3S2-01：最多读取17个字符的解析契约，无法同时拒绝第18位起出现的非法后缀

**方案位置**：P:L122 的“从首个非零位起最多取17个字符判定”；L192—195 的“最多读17个字符”“更多有效位→overflow”；L363 明确要求“解析不读第18个有效位”。同一契约 L193 又要求小数/指数/e/E/空格等输入 invalid。parseDraft 接收的是 `text`，没有一个已声明的“已对整串完成词法检查”前置契约。

**原件义务**：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:758`，G-CAND-124（seq117）：“字母、符号、空格、小数点、正负号、指数记法、Unicode数字混淆、不可解析的粘贴/拖放文本、浏览器自动填充等都不能借输入绕过校验”；“非法片段不进入有效页码草稿、不能发出服务端页码请求”；“对纯无效粘贴直接拒绝整段，不静默抽取其中数字变成其他意图”。冲突最高要求 **1**。

**反证与后果**：纯十进制合法大数 `1111111111111111111` 与指数形式 `11111111111111111e1` 的前17字符完全相同。若按方案只检查这17字符，两者均得 overflow，并都会发 MAX_SAFE_INTEGER 请求、落真末页；后者按原件却必须 invalid、零请求。这里使用明确被禁止的指数 e，**不是只争论未枚举的 abc 样例或漏写一个正则**。

本轮 `node D:/tmp/b05-m3-sr2-probe.cjs` 原始输出：

```text
B04_PARSE {"input":"1111111111111111111","parsed":{"kind":"overflow"},"server":{"page":3}}
B04_PARSE {"input":"11111111111111111e1","parsed":{"kind":"overflow"},"server":{"page":3}}
CHARACTER_BOUND {"valid":"1111111111111111111","invalid":"11111111111111111e1","same17Prefix":true,"validKind":"overflow","invalidKind":"overflow","requiredInvalidKind":"invalid"}
```

这是**方案读取上限的不可区分性反证**，不是声称仓库已有一个坏 parseDraft 实现。任何只见同一17字符前缀的判定都不能把这两个字符串分成不同类别；必须检查后缀，或明确且真实地由唯一输入边界先检查整串。若本意是“仅数值转换不超过17位、全串词法检查不受该限”，当前必须将这两个步骤区分，不能一边禁止额外读取、一边指望施工隐式补上。

**最小修法**：在 `page-input-model.parseDraft` 的同一输入边界明确两阶段：整串 ASCII 十进制合法性只检查一次；其后跳前导零并仅对有界有效位作数值转换/安全整数比较，overflow 仍交现有服务端夹取。把 L363 的读取断言限定到“数值转换/比较”而非整串合法性；不得把剩余字符串交给无界 BigInt/Number 转换，也不得在 PageInput 再造第二个同规则校验器。保留无 maxlength、合法大数不拒绝和长前导零语义。补第18位/更后位置的 `e`、`.`、空格、Unicode数字、字母等粘贴反例，断言 invalid/轻量反馈/零请求，同时原合法19位纯数仍落真末页。改法只触页码输入契约及其验法，无需改夹取规则或新建防护层。

一审 r21:93—97 将相邻的混合串风险列为观察。我不采信其非阻断结论：本次以明确指数尾缀证明严格读取上限与原件不能同时成立，而非以措辞未写“整串”本身计阻断。

## §7 观察（不计阻断）

| 编号 | 事实与边界 |
|---|---|
| O-01 | v10/v24 没有可回算的方案快照；r25 对+1001 B 的分项核算还自报2 B差额。候选身份可精确核，本轮内容及接口全读可核；不虚报历史逐字diff，也不据2 B文档差计功能阻断。建议后续候选留只读快照供增量对照。 |
| O-02 | 当前 WaterfallPage:174 的签名是 seekTo(page,{append})，:203 的 loadMore 仍传 number；v25 P:L214 写 seekTo(req)，P:L222 又明确 loadMore 不写 seekRequest。施工应明确两种真实调用的入口契约，seq guard 包住整次画面/锚点提交，不能只保护 store 页码或让 append 误走意图清槽。本轮方案已有“loadMore共用守卫/不写意图”的限制，未施工前不把省略的方法体当成已发生回归；保留原 append 用例作消费反证。 |
| O-03 | scrollResetSeq 在 v10 已列入 shell，v25 仍只列持有者而未细写写者/读者；r21:99—103 已留观察。它不属于本轮新增接口，故不藉此扩成新的增量阻断；后续完整方案收口核对中不能把“表里有键”当真实消费证明。 |
| O-04 | 磁盘实有一审 r23 FAIL/1，且 r25 报告只落到§1.4，与部分修订史/自述的“未形成基线”“见后文观察”等不完全吻合。r23的实质 untracked 问题已被v25修好，r25三项内容也有实际核对文本；因此仅记录证据边界，不以报告文风/尾节差异另增阻断。 |
| O-05 | `stream()` 返回 EventSource 引用不是现有生产消费的必要条件；main/exit-flow 依契约不持实例。可保持更窄的开关/登记接口，用构造计数而非外部直读实例证明唯一性；本轮不把已有具名生产调用的函数误判为零调用函数，也不允许消费者因此转去操作内部实例/登记表。 |

## §8 五项、矩阵汇总与结论

| 项 | 本轮结论 |
|---|---|
| 功能完整 | **不成立**。五条原反例均有实质修订；但 M3S2-01 的非法输入与读取上限冲突会把非法粘贴转成跳页请求，不能交施工。122-b 豁免不算缺漏，122-a 与未交付依赖保留。 |
| 模块化 | 本轮所增接口方向/职责/组合方式及持有者可成立，体积预算未越限；没有以存量四清单未做为借口阻断本轮，也没有削弱20KB限制。 |
| 禁止补丁套补丁 | 本轮单一权威安排可成立，提示机制为删除而非旁路；M3S2-01 必须在唯一输入边界修，不能换成下游补校验。 |
| 禁止给不存在的东西加判定 | 新公开函数均有具名消费，删除面无活引用；真实输入词法检查并非已保证不变量的重复验证，不能为遵守此条而省掉它。 |
| 修改空间 | seq/模式/事件登记的单一事实设计可保留；输入合同须分清词法与有界数值处理，避免把一项规则拆到两个消费方修补。 |
| I1 | 内容/接口层改动核对成立；历史无字节快照的限制已披露。 |
| I2 | 原 FAIL/5 对应修法及原反例闭合；新增解析缺陷另计一条。 |
| I3 | 调用链齐；parseDraft 输入边界不成立，见唯一阻断。 |
| I4 | 增量资格成立，不转全量；有全量覆盖与后续增量覆盖的实物链。 |

**结论：M3_PLAN_SECOND_REVIEW: FAIL/1。** 仅 M3S2-01 计阻断，观察五条不计数。当前不能交施工；未改产品代码、测试、ledger、方案、义务表或旧报告，只写本报告及 D:/tmp 本轮探针。未提交、checkout、stash、修改钩子、执行会改工作树的产品 gate，未读旧工程或禁用 tag。

本轮不是41条全量的替代品；按最新协作规则，后续整改须一审增量→二审增量，二审增量PASS后仍须二审全量PASS才能终局收口。方案通过亦不等同 M3 施工完成或G行终态记账。存量登记审在M3方案二审PASS后另按用户规定启动，整改审在M3施工收口后另案两审。

收尾身份复核：**440 行 / 68103 B / SHA256=`074A92207D6E25545F7AD865257556D4401C38B1AEF771A1586922AA738E1C92`**，与开审一致。
