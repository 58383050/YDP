> 主控转写：施工二审 r2（codex ultra，只读沙箱）原文，因沙箱拒绝写盘由主控逐字节转写；正文未改写。源 `D:/tmp/b04m5sr2.last`，19170 B。

当前为只读沙箱，报告未落盘。以下为 `artifacts/B04/m5-second-review-r2.md` 正文，供主控转写。

---

**B04 M5 施工二审 r2**

结论：**FAIL/3**。

r1 的拼音越界、四处断言逃逸、客户端 KPI 重排、死字段及死回退均已修复；主控 gate 证据可采信，E06解除。本轮仍发现：任务进度接入未保留局部义务、历史面父组继承缺失、来源排序存在多个活实现。

**候选核对**

审核开始、结束独立复算一致：

```text
FILES=349
TOTAL_BYTES=2511654
MANIFEST_SHA256=ec1c0796fd7d27531bfd12bc4b7b197111cfb54d0424250351455692f7b36bcd
```

本轮只读，没有修改候选、账目或规则材料。

对照表独立统计：

```text
rows=121
in=121
unique_seq=121
anchors=325
outOfRange=[]
```

行号未越界不等于义务成立。下述反例使当前 `in=121` 不能维持。

**E06：主控 gate 证据核验**

已读取 `artifacts/B04/evidence/m5-gate-main.txt`，其 SHA-256：

```text
1c2f8e3158e6bad927aaf043b1a9d70ecc941593fe41d6b4e535dce90c2baecc
```

| 核验项 | 实际结果 |
|---|---|
| 文件内候选 | 与本轮349文件候选哈希一致 |
| 候选最后修改时间 | 北京时间2026-11-14 03:13:30 |
| gate记录时间 | 北京时间2026-11-14 03:37:25 |
| gate文件修改时间 | 北京时间2026-11-14 03:39:16 |
| Node数量 | 869＝868通过＋1跳过，失败0 |
| 代码扩展名体积 | count=0 |
| 四校验器 | 四项PASS，ZERO-READER keys=825 |
| build | built in 14.02s |
| Playwright | 214 passed |

时间顺序、候选及测试数量自洽。文件部分中文输出存在编码损坏；我另行运行四校验器，均exit=0，确认：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B04
PASS ZERO-READER keys=825
```

**E06已解除，证据来源为主控真实环境实跑。** 本轮不再因同一沙箱EPERM重复阻断，也不将这些全量结果写成本人实跑。

本人另行执行针对性测试：

```text
成果路由、任务其他来源、搜索、格式化、提示计时、其他来源状态：
tests 33 / pass 33 / fail 0 / skipped 0

端口观测单测：
tests 9 / pass 9 / fail 0 / skipped 0
```

**A—E01：任务三面接入**

| 核验项 | 独立结果 |
|---|---|
| 真库Y/K/Q参与及作品 | 当前进度、最近一轮均返回Y/P/D/K/Q，K/Q不再被吞 |
| 旧历史来源 | 返回带`main`标记的来源投影，低频真实字段保留 |
| 生产UI接线 | `TaskSourceProgress.vue:41–47`、`TaskLastRound.vue:32–38`、`TaskHistory.vue:47–53`均接入OSG |
| 分类权威 | 三面消费服务端`main`；`task-view.js`通过`source-order.js`判定 |
| 原吞源反例 | **关闭** |
| 完整接入结论 | 仍有局部规则及历史继承缺口，见R2-B01、R2-B02 |

自造真库逆序写入Q/K/Y，旧轮次设置不同来源的不同数值，实际输出：

```text
progress:
[["Y",true,1],["P",true,null],["D",true,null],
 ["K",false,1],["Q",false,1]]

lastRound:
[["Y",true,1],["P",true,null],["D",true,null],
 ["K",false,1],["Q",false,1]]

history:
[["Y",true,2,1],["K",false,11,9],["Q",false,7,5]]
```

原三源白名单问题已修，未以此推定所有交互义务同时完成。

**A—E02：拼音授权边界**

| 表面 | 查询 | 期望 | 实际 |
|---|---|---|---|
| 成果页 | xiaoming | [2] | [2] |
| 成果页 | xm | [2] | [2] |
| 成果页 | xingkongmao | [] | [] |
| 成果页 | xkm | [] | [] |
| 画师列表 | xiaoming | [2] | [2] |
| 画师列表 | xm | [2] | [2] |
| 画师列表 | xingkongmao | [] | [] |
| 画师列表 | xkm | [] | [] |

沿用本人r1真库场景：画师1显示名Actual、别名小明、账号显示名星空猫；画师2显示名小明。

`results.js:16–24`保留`texts/pinyinNames`类别；`search-match.js:78–83`分别处理普通包含及拼音；`artist-panel/query.js:74–77`仅对`row.name`派生。**E02关闭。**

**A—E03：四处断言逃逸**

| 条目 | 当前代码与判别能力 | 结论 |
|---|---|---|
| 334空组 | `results-artist-groups.spec.js:78–85`先展开两画师，确认body可见、主来源非空，再验其他来源0个 | 删除空组隐藏条件会失败，关闭 |
| 418命中宽 | `results-toast-region.spec.js:55`精确验滑块`::before`宽14px；`:67、71`另验命中及越界拖动 | 可区分12px与14px，关闭 |
| 端口空态 | `port-monitor.spec.js:161–162`无条件验卡数0及空态文本 | 虚假卡不能再跳过检查，关闭 |
| 两事件倒序 | `port-observer.test.js:106–115`生成两条事件，精确验数量2后无条件比较时间 | 原空转关闭；该文件本人实跑9/9 |

未将新增的错误业务期望视为“断言逃逸”；进度面多开断言的问题另列R2-B01。

**A—E04：KPI顺序**

| 核验项 | 独立结果 |
|---|---|
| `KPI_ORDER`类客户端常量 | 已删除 |
| 客户端重排 | `BatchKpiCards.vue:43–49`直接映射收到的数组 |
| 反序输入 | 输入partialWorks／completeWorks／newPages，输出保持该顺序 |
| 未知及真实0 | 输入null／0／9，输出仍为null／0／9 |
| 权威落点 | 当前批次序列位于`results.js:122–126`；任务轮次是另一统计范围 |
| 判定 | **E04关闭** |

实际调用组件`cards()`：

```text
input:
[{"key":"partialWorks","value":null},
 {"key":"completeWorks","value":0},
 {"key":"newPages","value":9}]

rendered:
[{"key":"partialWorks","value":null},
 {"key":"completeWorks","value":0},
 {"key":"newPages","value":9}]
```

**A—E05：无读者字段及不可达回退**

| 核验项 | 当前落点 | 结论 |
|---|---|---|
| ResultsPage的`pageSize` | `src/web`已无该字段 | 关闭 |
| `artistFacts`回退 | `results.js:17`直接调用必传函数 | 关闭 |
| `sourceOptions`回退 | `results.js:67`直接调用必传函数 | 关闭 |
| 实际构造方 | `results-routes.js:61`持续传入两函数 | 有真实调用契约 |
| 判定 | 未新增缺参兜底或重复校验 | **E05关闭** |

服务端响应里的`pageSize`属于方案规定的分页载荷，不与已删除的前端无读者初始字段混同。

**B—1：seq339父组跨对象继承**

| 场景 | 独立核验 | 判断 |
|---|---|---|
| progress首次进入 | 会话初值false | 符合 |
| lastRound首次进入 | 独立会话初值false | 符合 |
| 已展开→无低频对象→有低频对象 | 会话父态保留，OSG按`items.length`隐藏空组 | 前两面符合 |
| 用户主动收起 | setter可写false，未退化为永远true | 符合 |
| 子详情切换清空 | 两面数组归零，历史映射归零 | 符合338 |
| 历史父态跨对象 | `TaskHistory.vue:95、109`在组件重建／任务切换时清空 | **不符合339，R2-B02** |

本人另造**两个画师共享同一真实旧轮次**的场景，排除了“新旧轮次键不同”的解释：

```text
A-open:
sameOldRound=1
parent=[1]
child={"1":["K"]}
K.checked=11

B-reopen-same-old-round:
oldRound=1
parent=[]
child={}
K.checked=22
```

新画师数据正确，子详情也已清空；缺的是父组展开状态继承。

G340—G344允许外层历史轮次按规则收起，并未授权同时清除内层“其他来源”父组设定。用户重新展开对应旧轮后，当前实现仍需再点一次其他来源父标题。

**B—2：六行对照表及真实符号**

| seq | 已核真实落点及证据 | 判断 |
|---|---|---|
| 331 | `results.js:29–31`；`task-view.js:101–112`；TSP`:41–47`；成果及任务测试均存在 | 指针成立；局部字段完整性另见B01 |
| 332 | RAG`:46–52`；`task-view.js:134–144`；TLR`:32–38`；历史投影测试`:54` | 分组接线成立 |
| 338 | ResultsPage`:113`；TSP`:118`；共享状态`:44–46`；真正任务切换用例`:66` | 清子详情落点成立 |
| 339 | ResultsPage`:348–350`；共享状态`:23–32`；store`:40、205–207`；任务用例`:66、99` | 仅覆盖进度、最近一轮，不能证明历史面完成 |
| 354 | `fieldsOf`、`matchesTerm`、列表`row.name`及授权边界单测 | 两合法表面成立 |
| 355 | 拼音全拼／首字母实现及同一字段边界 | 两合法表面成立 |

354／355的第二表面依原文是**原画师列表**；本审未将拼音擅自扩展到独立规则的任务页搜索。

**C：与r1对比、断言及空转扫描**

从当前施工日志中的实际Read／Edit内容及保留文件，在内存恢复r1候选，独立复算精确匹配：

```text
R1_RECONSTRUCTED_IN_MEMORY
FILES=344
TOTAL_BYTES=2481854
MANIFEST_SHA256=acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c
```

使用同一AST算法：

| 项目 | r1 | 当前 |
|---|---:|---:|
| 测试文件 | 177 | 180 |
| 普通`expect()` | 1304 | 1354 |
| `expect.poll()` | 19 | 19 |
| `assert`调用，含裸调用 | 3497 | 3534 |
| `.skip()`调用 | 1 | 1 |

逐项比较断言：

- 334保留原0断言，新增展开前提。
- 418保留有效拖动检查，新增精确14px及外部不命中。
- 端口空态文本保留，新增卡数0并取消条件跳过。
- 端口倒序原比较保留，数量由≥1加强为精确2。
- 搜索旧关键词及真假期望保留，参数适配字段类别对象，并新增授权边界反例。
- 来源载荷精确键集因新增`main`同步更新，并新增`main===true`断言。

**未发现相对r1旧断言减少或放宽，未新增skip。** 但新增用例错误地要求progress面K/Q同时展开；数量增加不能证明该业务期望符合原文，见R2-B01。

全仓AST扫描：

```text
files=331
parseErrors=[]
conditional expect=1
conditional assert=10
toBeTruthy=1
t.skip=1
expect under ?: / && =0
```

唯一条件expect仍为`task-scroll.spec.js:236`的固定三次循环相邻位置比较，实际执行两次。十处条件assert仍为已有夹具分支、环境分支、错误失败断言及固定循环分支，未发现新增确定空转。唯一Truthy为KPI起闪事件存在检查，后续仍有具体时间和值断言。唯一skip仍在`port-qualification.test.js:208`。

**D：121行全文复判及21条抽验**

| seq | 原文义务项 | 代码／具体断言 | 独立判定 |
|---|---|---|---|
| 331 | 合法低频来源不能被三源白名单吞掉；原有信息保留 | `task-view.js:101–112`；真库测试`:35` | 吞源已修；进度UID字段仍遗漏，见B01 |
| 332 | 三主来源保持，低频进入统一父组 | 三任务组件OSG接线；集成测试`:45、54` | 分组实现成立，交互局部边界另见B01 |
| 333 | 初次默认收起 | store默认false；任务e2e`:42–44、55、63` | 成立，非永远true |
| 334 | 无低频整组隐藏 | OSG`:9`；成果测试`:78–85`；任务三面测试`:17–31` | 原遮蔽断言已修 |
| 335 | 一源一行纵排，身份独立 | OSG`:25–40、85–87`；成果测试`:100–106`坐标 | 通用组件符合 |
| 336 | 无更具体限制时允许低频多开；局部Locked优先 | 共享状态`:38–41`；任务测试`:74–76`要求progress两开 | **进度面错误扩大通用多开，B01** |
| 337 | 再点只收自身，保留其他合法展开 | 共享状态按key删除；测试2→1→2 | 通用面成立；progress应服从单开例外 |
| 338 | 切换对象子详情清空，不带旧数据 | 共享清空函数；三面watcher；真组件调用 | 子详情清空成立 |
| 339 | 父组跨对象继承，空对象隐藏但不抹设定 | store共享父态；历史`:95、109`仍清空 | 前两面成立，历史失败，B02 |
| 340 | 来源稳定排序、同一排序权威 | `source-order.js:19–22`与`results.js:32、51、69` | 真仓储反例出现两种展示序，B03 |
| 350 | 合法名称／账号／有效别名可搜，只限参与集合 | `results.js:16–24、83–102`；路由测试`:20、55` | 对应测试本人实跑通过 |
| 351 | 普通文本连续任意位置包含 | `search-match.js:78–80`；123／中文中段反例 | 实跑通过 |
| 354 | 拼音只从显示名派生 | 分类别输入及`row.name`；本人两面四查询 | 8例全部符合 |
| 355 | 全拼及逐字首字母，维持字段边界 | `pinyinMatches`及授权边界测试 | 实跑通过 |
| 365 | 来源OR与文本AND，多词内部AND | `results.js:95–102`；原文星空四画师例 | 路由集成实跑通过 |
| 417 | 滑块可视5px／悬停8px | NAT样式；测试精确宽度断言 | 断言保留；主控214例通过 |
| 418 | 滑块本体命中14px | 测试`:55`验伪元素14px，`:67、71`验内外拖动 | 原证据缺口关闭 |
| 419 | 比例、最短32px、短轨道限制、无溢出隐藏 | 实际调用NAT `measure()` | 63.015／32／20／隐藏四例符合 |
| 436 | 窄屏固定顺序三行、零间隔、横分隔 | BKC`:133–138`；KPI几何用例 | 源码及断言符合，顺序由服务端提供 |
| 438 | 宽屏1:1:1、零间隔 | BKC`:120–130`；三卡宽度／相邻位置断言 | 符合 |
| 450 | 150ms内立即换值、不重启高亮 | BKC`:65–79`；KPI实测窗口断言仍保留 | 旧问题关闭，无断言放宽 |

未知值检查实际输出：

```text
K.checked=null → 当前未知
Q.checked=0    → "0"

KPI input/output:
partialWorks=null
completeWorks=0
newPages=9
```

未发现本轮新增“未知写0”。真实批次存在但统计不足时，服务端仍给三个null卡位；未将“根本没有批次”状态另造为功能缺陷。

新增公开面均有生产消费者：

| 公开面 | 真实消费者 |
|---|---|
| `MAIN_SOURCE_KEYS` | task-view |
| `isMainSource` | results、task-view |
| `sourceRank` | results及来源排序模块 |
| `orderSourceKeys` | task-view |
| `createOtherSourcesState` | TaskSourceProgress、TaskLastRound |
| `otherDetailsAfterSwitch` | 共享状态模块、TaskHistory |
| `setTaskOtherOpen` | 共享状态setter |

三项唯一落点判断：

| 事实 | 判断 |
|---|---|
| 来源分类 | `isMainSource`已唯一；完整排序尚未唯一，见B03 |
| 当前批次KPI顺序 | `results.js:122–126`唯一，客户端不重排 |
| 分页条数 | 生产仅`results.js:10 PAGE_SIZE=20`；测试夹具为独立预期 |

代码扩展名扫描：

```text
code_files=332
over20000=[]
max=src/server/main.js 19946 B
```

`pinyin-table.json`仍为266981 B静态数据表，不属于代码扩展名；未发现借其隐藏执行逻辑或引入第二份词典。

**E：五项逐条表态**

| 最高要求 | 判断 | 依据 |
|---|---|---|
| 1 功能完整 | **不成立** | 进度局部义务遗漏、历史父组继承失败；当前`in=121`不可成立 |
| 2 模块化 | **成立** | 代码体积0超限；领域及状态可脱离UI运行；新模块有实际职责及调用方 |
| 3 单一权威、禁止补丁链 | **不成立** | KPI已收敛；来源完整排序仍有多个活实现及实际分歧 |
| 4 不给不存在的东西加判定 | **本轮整改成立** | 旧死字段／回退删除，新增公开面有真实消费者，未新增skip或空转守卫 |
| 5 修改空间、同事实单一表示 | **不成立** | 完整来源比较规则同时存在于公共排序函数与成果页多个组合式中，且已有行为差异 |

**阻断清单**

**R2-B01：任务进度接入未保留该面的局部Locked。**

包含同一接入面的两项未保留义务：

1. **单开被通用多开覆盖。** 原件G306[1]明确，当前任务来源进度同一时刻最多展开一个次级来源，合法其他来源也服从此限制。G350[1／3]明确局部规则优先。

   [TaskSourceProgress.vue:67](<D:/program files/tools/codeg-YDP/src/web/dashboard/TaskSourceProgress.vue:67>)使用通用多开状态，`openSource`与`otherExpanded`彼此独立。调用实际组件及mixin方法：

   ```text
   点击Y，再点击K，再点击Q：
   otherOpen=true
   openSource="Y"
   otherExpanded=["K","Q"]
   expandedSourceCount=3
   ```

   主详情由模板`:28`控制，低频详情由`:41–46`独立控制，能够同时三开。

   `task-other-sources.spec.js:74–76`及`other-sources-state.test.js:60–62`反而要求progress面K/Q同时展开，属于新增错误业务期望。

2. **低频来源漏UID状态字段。** G304[1]要求每个来源保留其进度、候选／待处理、UID状态等信息，不限Y/P/D。

   主来源在TSP`:34–37`单独显示UID状态；低频`otherItems():91–103`仅映射`SOURCE_FIELDS`，没有该字段。调用实际computed：

   ```text
   lowfreqDetailKeys=
   ["checked","retained","cursor","boundary","candidates","processed",
    "done","aggregateState","reason","evidence","checkedAt"]

   hasUid=false
   mainUidEmptyDisplay="当前未知"
   ```

   低频区域连同等“未知”字段位置也未保留。

此项为功能未完整落地，不能按共用组件或测试全绿降为观察项。

**R2-B02：seq339历史面父组仍在任务切换时清空。**

[TaskHistory.vue:95](<D:/program files/tools/codeg-YDP/src/web/dashboard/TaskHistory.vue:95>)将父态仅存组件内；`:109`又在任务切换时主动置空。

两个画师共享同一真实旧轮次、各有真实K记录的反例已复现：

```text
甲：轮1父组打开，K详情打开，checked=11
切到乙并重新打开同一旧轮1：
父组重新收起，子详情为空，checked=22
```

子详情清空及数据隔离正确，父组继承仍失败。外层轮次收起不等于内层父态允许清除。当前测试只覆盖progress与lastRound，未覆盖该历史反例。

**R2-B03：来源完整排序仍非单一权威，并已出现真实展示分歧。**

`source-order.js:19–22`已有完整排序函数；成果页仍在[results.js:32](<D:/program files/tools/codeg-YDP/src/server/crawl/results.js:32>)、`:51、69`各自组合排序，其中`:51`缺少次级比较。

使用真实内存数据库、真实参与仓储SQL、已登记active来源及真实成果服务，实际输出：

```text
stored participation = ["K1","K_1"]
orderSourceKeys      = ["K_1","K1"]
sourceOptions        = ["Y","P","D","K_1","K1"]
groups[0].sources    = ["K_1","K1"]
groups[0].participated = ["K1","K_1"]
```

这不是向仓储伪造逆序输入：生产SQL的BINARY排序与JS `localeCompare`不同。当前注册／参与数据契约没有将来源键限定为单个大写字符。

`ResultsArtistGroups.vue:26`直接显示`participated.join()`，因此摘要与明细会呈现不同来源序。仅统一`sourceRank`不足以证明完整比较规则唯一；属于第3／5项结构违反。

**观察项**

1. 一审r5记录`assert=3538`；本轮同一AST口径、包含裸调用，实算3534。数量仍高于r1的3497，未发现断言弱化；计数差异不单独阻断。
2. `other-sources-state.js`注释称“三面共用”，实际历史仅复用子详情清空函数。注释本身不计阻断；历史父态的实际失败已列B02。
3. `task-state.js`的Y/P/D异常优先级属于更具体局部规则，不因数组相同就判为来源登记顺序的第二权威。

**结论**

候选一致；E06已按主控真实环境证据解除；r1多数实质问题已修；断言未减少、未新增跳过。

本轮仍有三个阻断项：任务进度局部义务未完整保留、历史父组继承失败、来源完整排序多处实现并产生分歧。五项最高要求尚未同时成立。

FINAL: FAIL/3