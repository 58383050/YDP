> 主控转写：施工二审 r3（codex ultra，只读沙箱）原文，因沙箱拒绝写盘由主控逐字节转写；正文未改写。源 `D:/tmp/b04m5sr3.last`，21378 B。

> 只读沙箱未写盘。以下为 `artifacts/B04/m5-second-review-r3.md` 正文，供主控逐字节转写。

# B04 M5 施工二审 r3

结论：**FAIL/3**。

r2 三条阻断均已关闭，r6 的 `sourceRank` 单点整改成立，主控 gate 证据可采信。全文复判另发现两项功能缺漏和一组无消费者模块导出，详见阻断清单。未发现本轮减少或弱化断言。

## 判据

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：同一事实不得在多处重复表示。

功能完整与第 2—5 项并列。审核 PASS 需五项同时成立。

## 候选核对

开始及结束均按 `D:/tmp/hashtree.cjs` 的算法只读复算；移除了脚本写清单的语句，未改动原脚本或候选。

```text
FILES=349
TOTAL_BYTES=2522218
MANIFEST_SHA256=1ae8b33e23d9fbcf30127159f49074a5c4918d9de568c2f17241ed6cf21ec5d0
```

与派单一致。未修改 `src/`、`tests/`、`fill.json`、`ledger/` 或报告文件。

对照表独立解析：

```text
rows=121
in=121
unique_seq=121
anchors=343
outOfRange=1
```

唯一越界为 seq 361 的 `src/server/search-match.js:90–93`，文件实际至 92 行，真实符号存在于 90—92 行。列为观察项，不计阻断。

## A．r2 三条关闭复核

### A1．R2-B01：进度面单开及低频 UID 字段

| 核项 | 独立核验 | 判定 |
|---|---|---|
| Y/P/D 与低频来源共同单开 | `TaskSourceProgress.vue:86` 只持有一个 `expandedKey`；`:114–116` 从该键派生低频展开数组；`:150–151` 调用实际 `toggleSource` | 已关闭 |
| 不是把展开数量写死为 1 | 实际调用组件，依次点 Y→K→Q→Q→Y，数量分别为 1→1→1→0→1 | 已关闭 |
| 低频 UID 字段 | `TaskSourceProgress.vue:103–109` 的 detail 键集包含 `uidStates`；`:158–160` 缺值显示“当前未知” | 已关闭 |
| 错误测试期望纠正 | `task-other-sources.spec.js:80` 验 K/Q/Y 互斥；原多开义务移到 `:118` 的最近一轮面，仍验 2→1→2 | 已关闭 |

组件实际输出：

```text
initial: key=null, expandedSourceCount=0
click Y: key=Y, otherExpanded=[], expandedSourceCount=1
click K: key=K, otherExpanded=["K"], expandedSourceCount=1
click Q: key=Q, otherExpanded=["Q"], expandedSourceCount=1
click Q: key=null, otherExpanded=[], expandedSourceCount=0
click Y: key=Y, otherExpanded=[], expandedSourceCount=1

K.uidStates="当前未知"
K.checked="当前未知"
Q.uidStates="当前未知"
Q.checked="0"
```

未知与可信零未混用。本条原阻断已关闭；另发现的滚动显隐缺漏单列 R3-B01，不混记为本条未改。

### A2．R2-B02：历史父组跨画师继承

| 核项 | 独立核验 | 判定 |
|---|---|---|
| 两画师共享同一旧轮次 | 真实 SQLite `:memory:`，A 的 K.checked=11，B=22；读取真实 `taskDetail().history` | 已关闭 |
| 父组跨对象保持 | `TaskHistory.vue:101–102` 读取 store 会话态；`:162–163` 为实际开合入口 | 已关闭 |
| 子详情清空、数据隔离 | `TaskHistory.vue:112–115` 清外层轮次和子详情；`:147–158` 从新画师快照生成条目 | 已关闭 |
| 无低频对象不渲染空组 | C 只有 Y，`items=0`；`OtherSourcesGroup.vue:9` 隐藏整组，同时保留父组设定 | 已关闭 |
| 父组不是永远 true | 手动关闭后重建 A，父组为 false | 已关闭 |

真实快照与实际组件方法、getter、watcher及销毁重建的输出：

```text
A opened:
parent=true, outer=[2], child=["K"], items=1, checked="11"

same component watcher to B:
parent=true, outer=[], child=[], items=1, checked="22"

B reopened / reconstructed:
parent=true, outer=[2], child=[], items=1, checked="22"

C no rare reconstructed:
parent=true, outer=[2], child=[], items=0

B after C reconstructed:
parent=true, outer=[2], child=[], items=1, checked="22"

A after user closed reconstructed:
parent=false, outer=[2], child=[], items=1, checked="11"
```

### A3．R2-B03：来源排序单一权威

| 核项 | 独立核验 | 判定 |
|---|---|---|
| 真库反例 `K1/K_1` | 正式登记 active 来源并写真实参与记录，经实际成果服务取数 | 已关闭 |
| 四面同序 | `orderSourceKeys`、`sourceOptions`、`sources`、`participated` 同为 `["K_1","K1"]` | 已关闭 |
| 无本地比较器 | `results.js:31/:51/:68` 全部调用 `orderSourceKeys`，无自写 `sort`／`localeCompare` | 已关闭 |
| 任务面同一权威 | `task-view.js:101/:196` 使用 `source-order.js` | 已关闭 |

实际输出：

```text
stored participation = ["K1","K_1"]
orderSourceKeys       = ["K_1","K1"]
sourceOptions(K*)     = ["K_1","K1"]
groups[0].sources     = ["K_1","K1"]
groups[0].participated= ["K_1","K1"]
```

完整比较唯一定义在 `src/server/crawl/source-order.js:22–25`。`task-state.js:8` 的 `SOURCE_PRIORITY` 是可信异常优先级，不是列表来源排序。

## B．r6 单点改动核验

`sourceRank` 当前为 `source-order.js:8` 的私有函数，只有同文件 `:24` 使用。全仓无外部 import。

在内存中仅向当前定义前补回七字节 `export `，其余文件保持当前字节，重新计算完整候选：

```text
FILES=349
TOTAL_BYTES=2522225
MANIFEST_SHA256=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10
```

精确匹配 r6 候选。因此：

```text
source-order.js: 1542 B → 1535 B
delta=-7 B
其他候选文件无夹带变化
```

**r6 单点整改成立。**

## C．全文复判

### C1．21 条抽验表

原文均按 `id` 回读 `G_CURRENT_EFFECTIVE_CLEAN.json`，摘录及施工对照表仅用于定位。下表同时核实现、具体断言及本审反例。

| seq／原件 ID | 原文义务核项 | 实现证据 | 断言／实测及判断 |
|---|---|---|---|
| 331／G345 | 全 UI 来源可扩展；保留合法字段与功能、局部 Locked | `results.js:29–37`、`task-view.js:101–112`、`TaskSourceProgress.vue:42–48` | 真库 K/Q 可达；低频字段含 UID。但当前低频标题未接滚动显隐，见 R3-B01 |
| 332／G346 | 统一独立其他来源组，保持三主卡及原局部交互 | `ResultsArtistGroups.vue:46`、`TaskLastRound.vue:32`、`TaskHistory.vue:147` | `task-other-sources.spec.js:34` 验三面数量及 K/Q 身份；主来源跨任务继承仍缺失，见 R3-B02 |
| 333／G347 | 有真实低频时默认收起，保留局部例外 | `OtherSourcesGroup.vue:12–24`、父组状态模块 | `results-artist-groups.spec.js:89–91` 验 `data-open=0`、正文隐藏、数量1；任务三面也验默认收起 |
| 334／G348 | 无真实低频时不渲染空组 | `OtherSourcesGroup.vue:9` | `results-artist-groups.spec.js:78–85` 先展开画师并确认主来源存在，再验空组0；任务三面亦无空组 |
| 335／G349 | 每来源独立纵向一行 | `OtherSourcesGroup.vue:25–40/:85–88` | `results-artist-groups.spec.js:100–106` 验2行、K/S身份、同列及纵向位置 |
| 336／G350 | 无局部单开限制的低频详情可多开 | `other-sources-state.js:45–58`；进度面使用单键 | 成果页验2；最近一轮验2→1→2；进度面按 G306 验互斥，未混用通则 |
| 337／G351 | 再点只收自身；保留局部例外 | 状态模块`:54–58`、进度组件`:150–151` | 成果页2→1；最近一轮2→1→2；进度面再点当前可归零 |
| 338／G352 | 切对象清低频子详情，但保留主来源特殊继承 | `TaskHistory.vue:112–115`、进度组件`:129–131`、最近一轮`:120–126` | 低频清空通过；实际父组件加载空窗使主来源继承失效，见 R3-B02 |
| 339／G353 | 父组跨对象继承、子清空、无低频隐藏、原本关闭保持关闭 | store`:40/:43/:208/:213`、历史组件`:101/:162` | 本审同旧轮次 A→B→C→B→关闭→A 反例通过，数值11→22且子详情清空 |
| 340／G354 | 正式登记稳定来源序，摘要及明细一致 | `source-order.js:22`、`results.js:31/:51/:68` | 真库 K1/K_1 四面均 `["K_1","K1"]`；集成用例`:131`通过 |
| 350／G364 | 只检索实际合法显示名、账号、有效别名 | `results.js:16–23`、`results-routes.js:40–51` | 集成`:68–75` 分别验账号→[1]、别名→[2]、大小写→[1,2] |
| 351／G365 | 连续子串任意位置包含 | `search-match.js:75–85` | 单测`:25–28` 验 `ming123/123`、`小明/明`、不存在词 false；集成验中段 `123`→[2] |
| 354／G368 | 拼音只派生自真实中文显示名，两个页面授权边界不扩大 | `results.js:22`、`search-match.js:75–85`、`artist-panel/query.js:74–77` | 单测`:31–41` 明确否定别名和账号拼音派生，中文显示名全拼 true；针对性测试通过 |
| 355／G369 | 全拼及逐字首字母均支持，UID精确查询不混入 | `search-match.js:22–70`、两面分类字段传入 | 单测`:34–41/:50–59` 验 xm/xkm、反序 mx、异读集合及授权边界，通过 |
| 365／G379 | 来源内部 OR，来源与文本之间 AND | `results.js:94–101` | 集成`:119–125` 验 OR→[1,2,3]，加“星空”→[1,2]，仅D文本命中者被排除 |
| 417／G434 | 可视滑块常态5px、悬停8px | `NewArtistToasts.vue:230–242`、tokens | `results-toast-region.spec.js:52/:77` 实测5及8，未拿轨道宽代替 |
| 418／G435 | 滑块本体命中宽14px | 组件`:243–253` | 用例`:55` 精确验伪元素14px；`:67/:71` 验偏移−6.2可拖、−10不可拖，能区分原逃逸 |
| 419／G436 | 最短32px，轨道不足时约束于轨道，无溢出隐藏 | 组件`:148–164` | 既有用例验≥32；本审调用实际 `measure`：128/10000→32，20/10000→20，128/128→0且隐藏 |
| 436／G457 | 窄屏固定三行、零间隔、两横线，统计范围独立 | `BatchKpiCards.vue:121–138` | `results-kpi.spec.js:58–77` 验420宽时纵排、同列及整数完整显示；零间隔和横线有明确CSS落点，覆盖边界见观察项 |
| 438／G459 | 宽屏1:1:1、零间隔，按原序呈现 | 组件`:125–130` | 用例`:23–37` 验3卡固定顺序、宽差<1.5及两处相邻边界差<1.5 |
| 450／G471 | 同卡150ms窗口内更新值但不重启高亮 | 组件`:64–79` | 用例`:119–138` 80ms后二次赋值，验原窗口内、首闪至熄灭<200ms、最终12,347页，另一卡更新不牵连首卡 |

以上覆盖 331—340 全10条、搜索／筛选5条、提示区3条、436—455三卡族3条，共21条。表内功能缺漏已计入阻断，未因原表标 `in` 而放行。

### C2．空转断言及弱化扫描

独立解析测试 AST；180 个测试 JS 文件，解析错误0。通过整改操作原文在内存逆向恢复 r2，完整树精确匹配：

```text
349 / 2511654 /
ec1c0796fd7d27531bfd12bc4b7b197111cfb54d0424250351455692f7b36bcd
```

| 指标 | r2 | 当前 |
|---|---:|---:|
| 普通 `expect()` | 1354 | 1373 |
| `expect.poll()` | 19 | 19 |
| `assert`，含裸调用 | 3534 | 3544 |
| 条件 `expect` | 1 | 1 |
| 条件 `assert` | 10 | 10 |
| `.skip()` | 1 | 1 |
| `toBeTruthy()` | 1 | 1 |

逐处判读：

- 唯一条件 `expect` 为 `task-scroll.spec.js:236`：固定循环 `i=0..2`，`i>0` 两次检查相邻卡位置，能够执行。
- 10处条件 `assert` 分别属于历史夹具参数、固定轮次分支、循环耗尽、环境退化或明确的 `assert.fail`。与 r2 集合一致，未新增数据守卫逃逸。
- 唯一 `toBeTruthy` 在 `results-kpi.spec.js:129`，检查起闪事件存在；后续仍验具体时差及 `12,347 页`，未替代数字断言。
- 无 `test.skip`／`describe.skip`／`it.skip`／`todo`。唯一 `t.skip()` 在 `unit/platform/port-qualification.test.js:208`，为既有端口环境分支。
- 集成端口测试还存在既有环境提前返回／退化路径，不能声称这些链在所有环境中均执行；本轮未新增或扩大。
- 改动测试仅涉及进度单开、最近一轮多开、历史父组、UID字段和来源完整排序。未发现精确断言改 Truthy、范围放宽或断言减量。

原四处逃逸复核：

| 位置 | 当前情况 |
|---|---|
| 334 空组 | 先展开父组并确认正文、主来源在场，再断言空组0 |
| 418 12px／14px | 精确测滑块伪元素14px，另测内外命中行为 |
| `port-monitor.spec.js` 卡数 | 无条件断言卡数，不以“有卡才验”守卫 |
| `port-observer.test.js` 发布事件 | 至少2事件的断言无条件执行，针对性测试通过 |

### C3．未知不写零、公开面与唯一落点

`results.js:38–44/:54–56/:122–124` 缺失可信统计保留 null。进度组件缺值显示“当前未知”，可信0显示“0”；三卡格式单测亦区分未知和0。本审滑块无溢出的0是实际几何状态，不是统计缺值替代。

模块级 export 按解析后的模块路径检查 import、reexport及 namespace 消费，结果：

```text
src/tests scripts=331
parseErrors=0
namedExports=423
defaultExports=44
zeroExternalConsumerExports=5
```

五项详见 R3-B03。`verify-readers` 的返回键扫描不涵盖这类模块级无消费者导出，不能用其 PASS 替代本项复核。

| 规则／事实 | 权威落点及消费者 |
|---|---|
| 完整来源排序 | `source-order.js:22–25`；成果三面与任务投影调用 |
| 当前批次 KPI 顺序 | `results.js:121–124`；`ResultsPage.vue:18` 直传，`BatchKpiCards.vue:44` 原序 map；产品 `KPI_ORDER` 命中0 |
| 成果分页20条 | 产品唯一常量 `results.js:10`；`:104/:109`计算分页，UI无 `pageSize` 状态 |
| 进度来源单开 | `task-state.js:68–69` 与进度组件唯一单键消费 |
| 其他来源父组会话态 | `other-sources-state.js:22–41`；历史按轮次由 store`:43/:213–214` 持有 |

任务轮次 `task-view.js:148–151` 另有其统计对象的三项投影；原件 G457明确区分任务轮次和当前整批次范围，不能把两者数值或更新时机合并。此处不声称全仓只有一段三键数组。

`pinyin-table.json` 实测266981 B、21132键，值均为字符串。它是字音数据，由 `search-match.js:10` 消费，不属于 hook 明列的代码扩展名，未承载执行逻辑。改单字读音只改一处数据，**不构成20 KB绕过，也未发现因此伤害修改空间**。

## Gate 输出与来源

主控文件：`artifacts/B04/evidence/m5-gate-main.txt`。

```text
SHA256=a906d00e8429817e907c9df6c5c1af0a2242611852203dac264122809c408da2
记录时间：2026-11-14 05:18:07
文件修改时间：2026-11-14 05:19:40.543
候选最新源码修改时间：2026-11-14 05:01:14.245
```

文件内候选哈希与本审复算完全一致，时间顺序及计数自洽。

| Gate | 主控真实环境记录 |
|---|---|
| `node --test` | tests871 / pass870 / fail0 / skipped1 |
| 代码扩展名体积 | over20000=0 |
| 四校验器 | PASS V1–V7／PASS SCHEDULE／PASS BATCH-TABLE B04／PASS ZERO-READER keys=827 |
| `npm run build` | built in14.01s |
| `npx playwright test` | 217 passed |

本审另亲跑四个只读校验器，均 exit=0；体积扫描332个代码文件，超限0，最大为 `src/server/main.js` 19946 B。

本审亲跑：

```text
node --test tests/integration/crawl/results-routes.test.js tests/integration/crawl/task-other-sources.test.js tests/unit/server/search-match.test.js tests/unit/web/results-format.test.js tests/unit/web/toast-timers.test.js tests/unit/web/other-sources-state.test.js tests/unit/web/task-state.test.js tests/unit/crawl/port-observer.test.js

tests 58
pass 58
fail 0
skipped 0
exit=0
```

**E06维持解除。** 全量测试、build及Playwright的证据来源为主控实跑；没有将其写成本审实跑。沙箱限制不是以下产品阻断的原因。

## D．五项逐条表态

| 最高要求 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | 不成立 | R3-B01低频当前标题显隐遗漏；R3-B02主来源跨任务继承不可经实际生命周期生效 |
| 2 模块化 | 成立 | 领域可独立运行，针对性58测通过；332代码文件均≤20000 B；拼音表为数据 |
| 3 单一权威实现 | 成立 | 来源比较、当前批次KPI序、分页条数及单开判定已核唯一落点；r6无夹带 |
| 4 无不存在的公开面等 | 不成立 | 五项模块级导出没有外部消费者，见R3-B03 |
| 5 同一事实不重复表示 | 成立 | 重点三项事实由服务端／状态模块持有，UI消费；测试夹具独立期望不算产品双权威 |

## 阻断清单

### R3-B01：进度面低频来源当前标题未实现滚动显隐

**判据：第1项；seq331／332的局部规则保留，原件 G304[2]。**

G304要求当前来源标题随相应内容下滚隐藏、上滚立即重现，且与右侧主分组标题显隐相互独立。来源范围不限Y/P/D。

实现仅为主来源入口绑定 `scrollVisibility`：

- `TaskSourceProgress.vue:144–147` 提供当前来源滚动容器；
- 低频入口改由 `OtherSourcesGroup.vue:26–35` 渲染；
- 该入口没有指令或其他显隐路径，进度组件`:42–48`也未向其传入滚动容器。

本审使用实际Vue模板编译、VNode、实际指令及滚动回调，在内存事件容器上复现：

```text
active=Y, scrollTop=40:
listeners=1
Y title directives=["scroll-visibility"], hidden=true
K title directives=[], hidden=false

active=K, scrollTop=40:
listeners=0
K title directives=[], hidden=false
K detailCount=1
```

低频K详情已展开，当前标题下滚仍不隐藏。主分组标题的显隐不能替代来源次级标题义务。属于实际功能未接入，不是措辞问题。

### R3-B02：切任务的加载空窗销毁组件，主来源详情继承失效

**判据：第1项；seq338／339明确保留的局部规则，G311[2]、G333[1]、G352[4]。**

两面状态函数及 watcher 本身能够继承，但实际父组件路径绕过了它们：

1. `TasksPage.vue:134–140` 改选不同任务时先将 `detail=null`，再异步取新详情。
2. `TaskDetail.vue:17` 的条件块随之移除来源子组件。
3. 新详情到达后重建组件。进度面由 `:122–124` 按首次状态初始化；最近一轮由 `:83` 初始化 `openSource=null`。
4. 原组件的跨任务 watcher 无法把旧展开键交给新实例。

本审真实SQLite建两画师，均有真实Y/P账号和作品，新画师P为 `checked=1`、`hasAnomaly=false`。使用实际TaskDetail模板渲染路径和实际子组件构造：

```text
progress:
before="P"
newP.main=true
newP.checked=1
newP.hasAnomaly=false
childCountWhileDetailNull=0
afterReconstruction=null
expected="P"

lastRound:
before="P"
childCountWhileDetailNull=0
afterReconstruction=null
expected="P"
```

不是新任务缺少该来源，也不是异常优先导致替换。进度面和最近一轮面共用同一销毁重建根因，合并计一项。

现有状态函数单测通过不能证明该产品接线成立。历史父组已迁入会话态并通过A2，不受本项判定牵连。

### R3-B03：仍有五项无外部消费者的模块导出

**判据：第4项；本轮C明确要求全仓模块级export扫描。**

| 模块级公开符号 | 定义 | 实际消费者 |
|---|---|---|
| `DANBOORU_ORIGIN` | `adapters/danbooru.js:8` | 仅同文件默认参数 |
| `PIXIV_ORIGIN` | `adapters/pixiv.js:14` | 仅同文件默认参数 |
| `YANDE_ORIGIN` | `adapters/yandere.js:11` | 同文件亦无使用 |
| `identify` | `identity/identify.js:47` | 仅同文件`:119`调用 |
| `listForPanel` | `identity/societies.js:80` | 仅同文件`:21`调用 |

以上路径均在 `src/server/` 下。已逐模块核实际 import、reexport、namespace及动态import，没有这些模块级导出的外部消费者。

其他地方的同名变量、`societies.listForPanel()`返回对象属性，不构成对 `societies.js` 模块级 `listForPanel` 导出的消费。

这些公开面不是r6七字节整改引入；但被审对象包含完整 `src/tests`，且本轮明确要求模块级扫描，不能仅因历史归属而豁免。五项为同类结构问题，合并计一项。`sourceRank` 本身已正确关闭。

## 观察项

1. seq361索引范围应由 `search-match.js:90–93`收窄为90—92；真实符号存在，不计阻断。
2. seq430的滚动容器索引更准确位置为 `ResultsPage.vue:16`，现表17—18落在内部内容；实际布局及测试可核，不计阻断。
3. seq436现有E2E明确验证纵排、同列和数值适配，但没有独立断言窄屏零间距及两条横线；代码有明确实现。本项记录测试覆盖边界，不据此虚构产品错误。
4. 既有端口环境守卫及唯一跳过仍存在。全量记录已如实保留 skipped1，不能写成871条全执行通过。
5. 主控gate文件少量中文编码损坏，候选哈希、时间和数值可读；本审四校验器复跑结果一致，不影响采信。

## 结论

r2三条及r6单点均关闭，断言未弱化，gate可采信。当前候选仍有两项实测功能缺漏及一组无消费者公开面，五项最高要求未同时成立。

FINAL: FAIL/3