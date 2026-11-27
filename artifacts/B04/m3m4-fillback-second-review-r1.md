> 主控转写：二审（codex ultra，只读沙箱）原文，因沙箱拒绝写盘，由主控逐字节转写至本文件；正文未做任何改写。源文件 `D:/tmp/b04m3m4fbrev1s.last`，20078 B。

**二审结论：FAIL/2。** 指定报告写入被系统只读沙箱拒绝，未落盘；以下交付报告正文。账目、源码、测试及旧报告均未修改。

# B04 · M3+M4 记账二审 r1

## §0 判据与阻断口径

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

仅功能缺漏阻断。状态与实际代码、测试相反，虚报已实现、反向漏判、失实数字、不存在的证据锚点属于功能缺漏。报告措辞、散文归属、旧报告未勘误及描述矛盾均降观察项，不计阻断。

本单独立核账，不以一审或代码两审的 PASS 替代证据，不重审整个代码候选。使用 Stop That Shit 的只读审查方式。所有探针、快照在内存执行，没有写入探针文件。

## §1 候选核对

本次重新计算并在核查末尾复核，字节与哈希保持一致。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B04/m3m4-fillback.md` | 32148 | `89320b23853ee8ad7f28f95fe36f7d1cae62be8cc5157aaefe45391f960953c5` |
| `artifacts/B04/fill.json` | 316878 | `f5cae06fe1c89269d67313502eff7fbae314927484edde79fcc2601d91368e60` |
| `artifacts/B04/rule-table.md` | 868066 | `fbe3fb005b9fe640ea3da230674508e3f7826301c25c4b45896fad6416c5ec19` |

独立以 `m3-report.md:4`、`m4-report.md` §2 圈定范围：M3 56＋M4 86＝142；全表315，范围外173。

将142条 `ledger.record` 与 `02_` 原件对应 index 的 JSON 对象深比较：

```text
INDEPENDENT_SOURCE_RECORDS=142 MATCH=142 BAD=[]
```

代码身份与工作树实测：

```text
TOTAL_BYTES=645394 FILES=83 MISSING=0
GIT_STATUS_LINES=66
```

以下缩写：

- **G**：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`
- **UI**：同目录 `UI_CHOICES_EFFECTIVE.json`
- **web**：`src/web/dashboard/`
- **e2e**：`tests/e2e/dashboard/`

## §2 必判 1—7

### 1. 状态与证据

重新统计：

| 范围 | 已实现 | 待依赖 | 未实现 |
|---|---:|---:|---:|
| M3＋M4，142行 | 91 | 2 | 49 |
| B04，315行 | 98 | 3 | 214 |

报告的机械计数正确，**状态分类存在错误**。

重新索引全仓实际 `test/it` 声明，得到898个标题；91条已实现行都能关联真实标题。但标题存在不能证明覆盖整条义务，seq250就是反例。

**(a) 反向漏判**

抽查30个不同未实现 seq，覆盖全部六族：

`133,135,137,139,141,201,206,209,211,243,244,249,267,284,285,291,294,297,301,302,303,304,307,318,324,1015,1016,1017,1018,1108`。

| 抽查行 | 实际证据与判断 |
|---|---|
| 135/137/139/141 | `src/server/crawl/task-view.js:107` 起，游标、边界、候选、遍历状态、聚合证据及逐UID状态仍为空或未知。不能按展示半区抬为整行已实现。 |
| 201/206/209/211 | `TaskLastRound.vue:20` 起已有部分数字及七字段详情，尚不足以证全逐PID完整度、基本详情、总页数未知表达、突出合计等义务。 |
| 284/285 | `task-state.js:13`、`:25` 及对应单测证明占比钳制、窄屏判定，不能独立证全实际内容可读约束与可用高度适配。 |
| 291/294/297 | `TaskSourceProgress.vue:85` 起真实消费初始态、新异常及跨任务状态机，对应单测本次通过。“没有标题点名seq”不能证明未实现；但未仅凭状态机将复合义务整行抬高。 |
| 301/302/303 | 已有真实组件调用与通过测试，仍记未实现，构成反向漏判，见E02。 |
| 304 | 普通新增事件保留旧键已有生产 watcher 和通过单测；但 G:2256 还要求恢复更新时事件身份稳定，不能用恒返回旧键证明失败ID→恢复ID的展开承接。未抬高整行。 |
| 307 | `TaskFailureTimeline.vue:109` 只保留旧展开键；合并后顶层ID来自恢复事件，未见展开迁移。未实现有实际缺口。 |
| 318/324 | 已有对应交互、窄屏断言及通过记录，仍记未实现，见E02。 |
| 133/244/249 | 已有读模型、事件/历史组件及e2e消费，不能再称“只有服务端半区”；但完整保留期限、真实20轮页码跳转等未由所引投影例证全，未据部分证据抬整行。 |
| 243/267 | `DashboardPage.vue:19`—`:25` 没有成果页组件，跨任务成果汇总和独立成果页查阅尚缺。 |
| 1015/1016/1018 | 分别跟随已实现且有证据的131/132/134，仍记未实现，见E02。 |
| 1017 | 跟随133；133未证全，不能与另三条一起抬高。 |
| 1108 | 逐任务运行、排队、失败、重试、恢复状态及详情已进入仪表盘生产链，仍记未实现，见E02。 |

**确定反向漏判至少9行**：301、302、303、318、324、1015、1016、1018、1108。

**(b) 29行 e2e-only**

按“ev命中的具名标题全在e2e，无具名node标题”分类，确为29：27条仅有e2e路径，另313/321虽有integration文件锚点，却没有具名node标题。

实际打开的输出：

- A：`artifacts/B04/evidence/m3-e2e.txt:27`＝22 passed。
- B：`artifacts/B04/evidence/m4-e2e.txt:117`、`:131`＝39 passed。
- C：`artifacts/B04/evidence/m3m4-srfix-r11-e2e.txt:158`＝153 passed。

逐行核查如下，文件均位于上述 e2e 目录：

| seq | 真实声明与具体断言 | 判断 |
|---:|---|---|
| 214 | `port-monitor.spec.js:13` 八卡、顺序、宽屏两列/窄屏单列；`:44` 边框间距 | A/C，有据 |
| 216 | `port-monitor.spec.js:13`，`:21` 固定端口顺序，生产排序直出 | A/C，有据 |
| 217 | `port-monitor.spec.js:88`，原位展开、第三张收最早、再次收起 | A/C，有据 |
| 225 | `port-monitor.spec.js:123` 详情在原卡内部；`:88` 原位回归；组件无主动滚动或焦点操作 | A/C，测试覆盖较窄列观察 |
| 228 | `port-monitor.spec.js:57` 双状态；补 `port-card-states.spec.js:35` 未知及不冒用端口 | A/C，有据 |
| 235 | `port-monitor.spec.js:57` 当前节点未知；补 `port-card-states.spec.js:52` 历史节点和过期 | A/C，有据 |
| 240 | `port-monitor.spec.js:13` 八卡及两列四行/窄屏单列 | A/C，有据 |
| 241 | `port-monitor.spec.js:57` 三信息区；补 `port-card-states.spec.js:88` 主卡、累计和筛选一致 | A/C，有据 |
| 242 | `port-monitor.spec.js:156` 分组；组件真实other默认直出，无折叠开关 | A/C，空态测试较窄 |
| 245 | `port-monitor.spec.js:13`，`:35`起窄屏相邻卡同列 | A/C，有据 |
| 247 | `port-monitor.spec.js:156` 无数据紧凑空态；组件按真实other长度分支 | A/C，有据 |
| 250 | `dashboard-shell.spec.js:26` 仅测默认ports/runtime及重开，未测成果查阅 | **B/C不足，E01** |
| 251 | `dashboard-shell.spec.js:136` 明暗变量；`:168`起暗色及冻结主题取值比对 | A/C，有据 |
| 252 | `dashboard-shell.spec.js:111` 无h1和演示徽标；模板无标题说明区 | A/C，有据 |
| 254 | `dashboard-shell.spec.js:111` 顶栏入口保留，内页签位于内容区 | A/C，有据 |
| 255 | `port-monitor.spec.js:88` 无底部按钮、标题栏展开、最多两张 | A/C，有据 |
| 258 | `dashboard-shell.spec.js:111` 无重试/手动刷新控件 | A/C，有据 |
| 268 | `runtime-page.spec.js:34` 端口页无调度缓存，运行状态独立展示 | A/C，有据 |
| 269 | `dashboard-shell.spec.js:16` 四个正式名称；`labels.TABS`唯一映射 | A/C，有据，不重复计E01 |
| 270 | `dashboard-shell.spec.js:16` 固定顺序，组件按TABS直出 | A/C，有据 |
| 271 | `dashboard-shell.spec.js:16` 页签；父模板内容区顶部；顶栏负向 | A/C，有据 |
| 275 | `dashboard-shell.spec.js:86` 下滑隐藏/上滑重现；补 `task-scroll.spec.js:96` | A/C，有据 |
| 276 | `dashboard-shell.spec.js:26` 默认/重开ports；`:69` 同会话关闭再开 | A/C，有据 |
| 280 | 原 `task-page.spec.js:24` 主要测几何；补 `task-scroll.spec.js:73` 左右独立滚动数值断言 | B/C，有据 |
| 281 | `task-page.spec.js:24` 拖动、偏好写入、reload恢复比例 | B/C，有据 |
| 286 | `task-page.spec.js:77` 搜索筛选；补 `task-scroll.spec.js:59` 显隐和关键词保留 | B/C，有据 |
| 313 | `task-last-round.spec.js:17` 三来源卡；组件准确来源/ID标签、汇总在后 | B/C，有据 |
| 321 | `task-last-round.spec.js:17` 三KPI、五行完整明细、未知不填0 | B/C，有据 |
| 434 | `port-monitor.spec.js:44` 独立边框和非0间距；`:13`、`:88`布局及展开 | A/C，有据 |

seq250去书名号后匹配**成立**。真实标题包含嵌套「端口监控」；E01来自实际功能缺失，与标题匹配格式无关。

**(c) 两行待依赖**

| 行 | 三条件核查 |
|---|---|
| 277 | 端口展开/滚动会话态有生产消费者，`port-monitor.spec.js:109`、`dashboard-shell.spec.js:42`、`store.test.js:15`有证。原文仅要求同会话关闭重开，不能扩成跨退出持久化。成果页全量上下文仍未具备；`@M4`及“任务页未建”是旧依赖描述，不能用作当前缺口证据。部分运行交付成立，完整四页义务未全；依赖描述时点问题按O1处理。 |
| 1092 | 专属入口→路由→页面挂载链真实存在；任务页已交付，整体成果汇总仍依赖M5；`depends=["@M4","@M5"]`及依赖点有登记。待依赖可保留，旧“任务页未建”措辞归O1。 |

`@M4/@M5`是B04内部里程碑去向，未伪称为独立未建的`@Bxx`批次。

**(d) 45行未实现＋depends**

独立分布：

```text
["@M4"]                 28
["@B05/B06","@M4"]      16
["@M5"]                  1
无depends跟随行          4
合计                    49
```

45条status都是“未实现”，未冒充待依赖。按 `BATCH_PLAN.md:206/:219`，去向登记本身合规；**去向合法不能免除E02的状态错误。**

### 2. 改动边界

自建当前候选内存字节快照，重新读取仍相同；没有把当前快照冒充改前基线。

第一路，与 `D:/tmp/fb-fill-original.json`逐字段比较：

```text
rows: 315 → 315
changed_rows: 35
loc: 34
ev: 1（seq272）
status/depends/plan/id: 0
outside_changed: 0
```

改动全部位于142行范围内。173条范围外原始JSON行对象片段逐一比较，字节无变化；连接后的改前/当前SHA均为：

```text
00a5bd4715692d608518b7f791d49bc14e9f1e7cc8053c19927f5c9c46015c37
```

第二路，读取其他三份早期142行投影：

- `D:/tmp/fb-142.json`
- `D:/tmp/fb-authoritative.json`
- `D:/tmp/fb-report-data.json`

三份与改前快照均为 `OLD_MATCH_DIFF=0`；与当前均为35行，字段分布`{loc:34,ev:1}`，seq集合一致。

HEAD属于更早施工阶段，与当前有189行差异，不能冒充本次改前快照。本项边界通过，但不能证明未改动的状态正确。

### 3. 锚点真实性

实开确认：

| 文件 | 真实语句 |
|---|---|
| `src/web/dashboard/labels.js` | `SOURCE_LABELS:227`、`SOURCE_ID_LABEL:228`、`SOURCE_STATE_UNKNOWN:229` |
| 同上 | `EVENT_KIND_LABELS:233`、`KPI_LABELS:238`、`SUMMARY_ROW_LABELS:243` |
| 同上 | `CRAWL_DOWNLOAD_NOTE:269`、`crawlVsDownload:198` |
| 同上 | `TASK_TERMS:186`、`TASK_SHORT_NOTE:194`、`TECH_TERM_NOTE:201` |
| `tests/e2e/dashboard/task-page.spec.js:205` | 深链测试的`test(`声明 |
| 同文件`:257` | 任务不可访问测试的`test(`声明 |

复跑：

```text
node artifacts/B04/evidence/m4-anchor-scan.cjs
scanned=69 anchors ... (159 symbols)
ANCHORS OK n=69
```

另复跑只读范围扫描：

```text
全315行：checked=588 over_eof=0 unresolved=0 skipped_non_src_ref=0
同算法限142行：checked=508 over_eof=0 unresolved=0 skipped_non_src_ref=0
```

### 4. 三本账

- `verify-batch-table.mjs B04`实跑T1—T7通过，统计98/214/3。
- 在内存执行仓库导出器，保留生成逻辑，仅拦截目录创建与写盘，捕获868066字节。与当前`rule-table.md`逐字节相同，SHA仍为`fbe3fb00…`。
- CSV实有555行。范围142行中的134个G-CAND全部命中，状态统一“未设计/未实现/未验收”，证据“未执行”。其余8行属于UI/S记录，不是漏掉8个G行。
- CSV终态延后符合最高要求第二段，当前不要求与里程碑fill直接同值。
- fill与导出表机械一致，但共同携带E01/E02错误；一致性不能替代账实正确性。

### 5. gate与不回归

| 项 | 本次实际结果 |
|---|---|
| `node --test` | exit1，`mkdtemp EPERM` |
| 设置`TEMP=D:/tmp TMP=D:/tmp`重试 | exit1，仍为`mkdtemp EPERM`；未能正常完成全量跑验 |
| 相关纯单测 | **40 tests / 40 pass / 0 fail / 0 skipped** |
| 体积机检 | `SIZE_COUNT=0` |
| `verify-batch-plan.mjs` | `PASS V1–V7` |
| `verify-schedule.mjs` | `PASS SCHEDULE（55项/1120条/后发19）` |
| `verify-batch-table.mjs B04` | `98/214/3`；`PASS BATCH-TABLE B04` |
| `verify-readers.mjs` | `PASS ZERO-READER keys=801` |
| `srfixhash3.cjs` | `645394/83/0` |
| `git status --short -- src tests` | 66行 |

本次通过的40例命令：

```text
node --test tests/unit/web/task-state.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/web/store.test.js tests/unit/web/scroll-visibility.test.js tests/unit/web/routes-m4.test.js
```

全量历史记录另列，**不冒充本次通过**：

`D:/tmp/fb-node-final2.txt`，92106字节，SHA：

```text
5b910ceedaaf588561cbc5c51f782a1907cc94e4361d013dd60af75b08e11437
```

其`:854/:856/:857/:859`分别记录836 tests、835 pass、0 fail、1 skipped。

本次还执行当前`TaskFailureTimeline.vue`真实script及其实际import模块，结果：

```text
ACTUAL_COMPONENT_CREATED_TOGGLE_EVENTS_TASKID: PASS
302 init=null
301 5->2
304 new-event stays2
303 task-switch=null/step=null
```

此结果只证明对应行为，未据此抬高304整行。

### 6. 五项逐条表态

| 项 | 结论及证据 |
|---|---|
| 1 功能完整 | **不成立**。E01正向虚报，E02反向漏判。 |
| 2 模块化 | 本单范围成立。未改产品结构，体积count0，领域相关40例可脱离UI运行；全量运行受限已说明。 |
| 3 禁止补丁套补丁 | 本单范围成立。35行只改loc/ev，确定性导出，没有新增产品旁路或覆写。 |
| 4 禁止不存在的判定 | 本单范围成立。未增加产品公开面或校验分支，零读者校验801通过。 |
| 5 修改空间 | 本单范围成立。指针变更集中，173范围外字节不变，导出仍以fill为单一来源。 |

### 7. 一审O1—O3

| 项 | 独立判定 |
|---|---|
| O1 | **描述层，不阻断。** 277/1092“任务页未建”过时。277仅要求同次会话关闭重开，不应扩成跨退出持久化。1108另有实际status错误，不能因措辞类似一并降观察。 |
| O2 | **扫描描述层，不阻断。** 同算法本次复现315行588、142行508；一审把261简单解释成范围差异，未能复现。261来自另一探针口径，不影响本次所查锚点存在和无越界的事实。 |
| O3 | **匹配描述层，不阻断。** 250嵌套书名号可归一命中。E01依据真实功能缺失，不依据标题格式。 |

## §3 新发现

### E01——阻断：seq250虚报已实现

- **账目**：`fill.json:562`为已实现；`:559`把`DashboardPage.vue:25`称“四内页分页挂载”。
- **原件**：G:1598直接要求成果、批次可信汇总等在其他内部分页经切换查阅。
- **当前实现**：`DashboardPage.vue:19`—`:25`只有端口、运行状态和任务组件；成果页本体没有挂载。
- **测试不足**：`dashboard-shell.spec.js:26`标题存在，但断言只覆盖ports/runtime及重开，没有验证成果查阅。
- **本次反例**：纯内存编译当前真实Vue模板，使用同名无副作用子组件stub，令`tab='results'`，实际输出：

```json
{"tab":"results","bodyComponents":[{"name":"PortMonitorPage","show":false},{"name":"RuntimePage","show":false}],"visibleBodyComponents":0}
```

探针只证明父模板成果分支缺席，没有声称执行浏览器或真实后端。

依`BATCH_PLAN.md:216/:218/:247`，不能因默认端口页已实现而把整个复合义务判已实现。应按实际缺段重判并登记去向。

### E02——阻断：至少9行反向漏判

| seq／状态行 | 原件与当前可运行证据 |
|---|---|
| **301／fill:958** | G:2215要求单开、点新收旧。`TaskFailureTimeline.vue:34/:115`真实消费状态机；`task-page.spec.js:174`—`:176`断言旧详情消失、新详情可见；本次真实组件5→2及单测通过。 |
| **302／fill:968** | G:2228要求首次全收起。组件`:100`—`:103`真实created调用，状态机`:137`返回null；本次执行真实created及单测通过。 |
| **303／fill:978** | G:2241要求切任务保主组、事件全收起。`TaskDetail.vue:148`保主组；`TaskFailureTimeline.vue:105`重置事件/步骤；本次真实watcher及单测通过。 |
| **318／fill:1104** | G:2438要求再点来源收起、汇总紧跟。`TaskLastRound.vue:34/:43/:100`；`task-last-round.spec.js:35`—`:41`明确断言；C:102记录通过，本次状态机单测通过。 |
| **324／fill:1159** | G:2519要求窄屏三KPI纵排固定顺序。`TaskRoundSummary.vue:123`—`:129`；`task-scroll.spec.js:185`—`:194`逐卡y坐标断言；C:126通过，名称/顺序/单位单测本次通过。 |
| **1015／fill:2307** | UI:149跟随G138。131已有真实读模型、默认集合和24h测试；`task-routes.test.js:15`、`task-page.spec.js:77`及C:105提供证据。 |
| **1016／fill:2314** | UI:156跟随G139。132的画师、卡片数、未知页数、任务ID/轮次由真实GET与组件消费；对应integration/e2e已通过。 |
| **1018／fill:2328** | UI:170跟随G141。134由`RuntimePage.vue:110`消费；`runtime-page.spec.js:14/:27`及本次运行状态单测证明。 |
| **1108／fill:2405** | S14要求任务真实状态及详情并入仪表盘。当前`DashboardPage→TasksPage→TaskGroups/TaskDetail`生产链存在；真实GET状态集合、失败重试恢复链及`task-page.spec.js:149`—`:176`已有运行证据，负向独立队列入口也已排除。 |

这些行全部在本单范围内。用例标题没有单独点名seq，不等于不存在可运行证据；跟随行也不能在被引用规则有证据时继续按旧状态计数。

E02按同类记账错误合并一项，涉及9行。304及其他未证全行没有混入，也未发布修正后的最终状态分布。

## §4 未验证项／观察项

**未验证项**

- 全量`node --test`两次均受只读沙箱`mkdtemp EPERM`限制；未声称本次836/835通过。
- 未重新执行Playwright153例；已逐条核29行声明、断言及既有通过输出。
- 不重审整个代码候选，不执行G终态勾选，不把本次核账推为B04收口。
- 反向抽查中未证全的复合义务，没有仅凭部分实现抬高状态。

**观察项**

- O1—O3均不阻断、不计数、不要求重审。
- 部分原ev引用的测试覆盖偏窄；已明确区分源码、补充用例与原例断言范围。
- “0改判”是本次字段差异事实，不能据此证明原状态分类正确；未另按措辞重复计阻断。

## §5 结论

**不通过：2项阻断，涉及10行明确账实不符。**

- E01：seq250正向虚报。
- E02：9行反向漏判。

候选身份、改动边界、锚点、确定性导出、CSV延后时点及四校验器均已核实，不能抵消状态与实际功能证据相反的问题。

FINAL: FAIL/2