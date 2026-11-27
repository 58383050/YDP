# B04 M5 施工二审 r4（主控转写）

> 来源：二审会话只读输出 `D:/tmp/b04m5sr4.last`，8947 字符。审核方声明「只读审核，未修改仓库文件」，其自述的转写文件未落盘，由主控逐字转写归档，未改动正文内容。

---

# B04 M5 施工二审 r4

FINAL: FAIL/1

三条旧阻断全部真关闭；提示清除、三卡外框整改成立，未发现断言削弱。2052行逐行判**有条件可采信，条件已由本审补核满足**。当前剩一项第4条结构阻断：三个测试夹具模块导出没有外部消费者。它们是本轮补扫发现的既有遗漏，不是 r7b/r8 新引入。

只读审核，未修改任何仓库文件；本正文供主控转写至 `artifacts/B04/m5-second-review-r4.md`。

## 1．候选与 gate

按本轮 `D:/tmp/r8-hastree.cjs` 的排序、空格及末尾换行算法独立复算，开始与结束一致：

```text
FILES=351
TOTAL_BYTES=2537908
MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
```

与派单、一审 r9/r10/r11 一致。该算法与此前 `hashtree.cjs` 的序列化格式不同，不能直接跨算法比较清单哈希。

已打开主控 `evidence/m5-r8-gate-main.txt`：

| 核项 | 实际记录 |
|---|---|
| gate记录时间 | 2026-11-14 15:31:28 |
| gate文件修改时间 | 15:33:22.416 |
| 候选源码最新修改时间 | 15:20:48.328 |
| Node | 871 tests／870 pass／0 fail／1 skip，exit=0 |
| 四校验器 | 全部PASS，ZERO-READER keys=823 |
| 代码扩展名超20000 B | count=0 |
| build | built in15.53s，exit=0 |
| Playwright | 222 passed，exit=0 |

时间顺序与候选状态自洽，按本轮口径采信，来源为**主控真实环境实跑**。未因沙箱限制重复阻断。

本审另亲跑四校验器，均 exit=0；扫描334个代码文件，超限0，最大文件 `src/server/main.js` 19946 B。

本审针对性测试：

```text
node --test tests/integration/crawl/results-routes.test.js tests/integration/crawl/task-other-sources.test.js tests/unit/server/search-match.test.js tests/unit/web/results-format.test.js tests/unit/web/toast-timers.test.js tests/unit/web/other-sources-state.test.js tests/unit/web/task-state.test.js tests/unit/crawl/port-observer.test.js tests/unit/crawl/counters.test.js

tests 73
pass 73
fail 0
skipped 0
exit=0
```

## 2．三条旧阻断

### B01：低频当前标题滚动显隐——关闭

实际实现：

- `OtherSourcesGroup.vue:27` 绑定 `v-scroll-visibility="rowScrollGetter(item.key)"`。
- `:70–71` 只转调父传入的 `headScrollGetter`；未存第二份当前来源状态。
- `TaskSourceProgress.vue:46` 下发既有 getter，`:150–153` 按唯一 `expandedKey` 判断当前来源。
- 指令复用 `shell/scroll-visibility.js`；隐藏样式在 `OtherSourcesGroup.vue:119–121`。

本审编译实际Vue模板，调用实际指令和滚动事件回调：

```text
current=K，scrollTop=40：
K hidden=true
Q hidden=false
otherExpanded=["K"]

scrollTop=20：
K hidden=false
Q hidden=false
otherExpanded=["K"]

scrollTop=0：
K hidden=false
Q hidden=false
otherExpanded=["K"]
```

标题显隐没有清除详情。

`task-other-source-scroll.spec.js:22` 为行为断言：先验真实滚动范围大于40，再验K下滚获得 `sv-hidden`、Q不受影响、上滚及回顶恢复。没有条件逃逸或仅存在性断言。

### B02：加载空窗后的主来源继承——关闭

| 核项 | 实际证据 |
|---|---|
| 未绕过加载空窗 | `TasksPage.vue:136/:182/:200` 三处 `detail=null` 保留 |
| 唯一会话值 | `store.js:45` 的 `taskUi.mainSourceOpen`，`:219–220` 唯一写入口 |
| 单一 computed 名与可变轴 | `other-sources-state.js:48–61`，只有 `expandedKey`，参数仅 `surface` |
| 进度面重建 | `TaskSourceProgress.vue:127–130` 读取会话初值后调用原判定 |
| 最近一轮重建 | `TaskLastRound.vue:89–92` 调用原判定 |
| 判定权威 | `task-state.js:55–90`，异常优先、主来源继承及低频清空仍在原职责内 |

使用真实SQLite、新画师真实P记录和实际Vue组件销毁重建：

```text
progress：
before=P
detail=null childCount=0
afterReconstruction=P
newP.main=true checked=1 hasAnomaly=false
再次点P → null

lastRound：
before=P
detail=null childCount=0
afterReconstruction=P
再次点P → null

低频K：
progress ["K"] → []
lastRound ["K"] → []
父组均保持true

可信异常：
[Y,P,D] → Y
[P,D] → P
[D] → D
```

`task-main-source-inherit.spec.js:36/:58` 分别验证两面实际任务切换、P详情继承、Y异常优先、无低频隐藏及低频子详情清空。不是把展开状态写死。

### B03：五个产品模块导出——关闭

| 符号 | 当前情况 |
|---|---|
| `DANBOORU_ORIGIN` | `danbooru.js:8` 私有，`:10` 默认参数真实使用 |
| `PIXIV_ORIGIN` | `pixiv.js:14` 私有，`:16` 默认参数真实使用 |
| `YANDE_ORIGIN` | 整行删除；原本同文件也没有消费者 |
| `identify` | `identify.js:47` 私有，`:119` 路由调用保留 |
| `listForPanel` | `societies.js:80` 私有，`:21` 服务调用保留 |

不能把 `YANDE_ORIGIN` 写成“仍被同文件调用”。Y来源功能仍由 `main.js:97/:101` 注入实际 `target_domain`，`yandere.js:12–65` 的作品、画师、标签读取保留，未删实现换静默。

当前 `src` 模块导出补扫：151个脚本，420个具名导出、44个默认导出，零外部消费者导出0。测试夹具另有三项，见第5节。

## 3．2052行逐行判的可信度

**结论：有条件可采信，作为完整覆盖索引使用；不能无条件采信“每行所列证据都精准支撑该句”。**

本审以 `fill.rows[seq].id` 回原件，按原标点重切，并逐记录比较原文、段号、句号、ID：

```text
原件重切=2052
JSON records=2052
seq=121
sourceMismatch=0
判定表=2052
唯一ID=2052
顺序错位=0
```

判定表文件本身仍为：

```text
in=1055
out=3
非义务=994
```

旧 `out` 为 `411-01`、`452-09`、`454-08`。须与 r9 §3.5 的当前重判合并读取，才能得到 `1058/0/994`；不能声称旧表文件已全 `in`。

### 3.1 抽查10行 `in`

| 行ID | 独立核验 |
|---|---|
| 331-03 | `results-routes.js:54–59` 确实限制active来源；表列UI用例不直接测未验收排除，正确断言在 `results-routes.test.js:126–128` |
| 333-14 | 所列OSG`:12/:24`只证明开合，不能证明来源独立及禁止盲加；实际OSG`:25/:34/:37–40`按key独立，`results.js:54–56`读取可信汇总，`counters.js:78–118`按作品身份与页集合归并 |
| 341-01 | `ResultsPage.vue:17–18/:47–56`支持总览在前；`results-artist-groups.spec.js:25–34`测位置及自然滚走，集成`:20–48`验真实2/2/0及来源明细 |
| 354-01 | `search-match.js:62–69`、单测`:31–47`及集成`:78–97`支持中文显示名全拼和授权边界 |
| 355-01 | `search-match.js:30–58/:68`及单测`:50–59`支持逐字首字母、全拼与异读集合 |
| 365-01 | `results.js:94–101`实现来源OR、文本AND；表列用例不直接测该组合，正确精确反例在集成`:100–128`，结果[1,2]并排除仅D文本命中者 |
| 416-26 | tokens`:67–71`及实际消费者完整；所列提示区用例`:52/:55/:74/:77`分别测5、14、≥32、8 |
| 419-09 | 句义为5/8/14，所列tokens`:71`却是最短32，错义；同列用例36内部`:52/:55/:77`实际覆盖5/14/8，产品证据仍可核 |
| 436-01 | 窄屏CSS成立；表列画师分组及来源筛选用例不测KPI窄屏，正确证据为 `results-kpi.spec.js:58–77` |
| 441-04 | tokens`:63`确为150；所列后台原位刷新用例不测高亮。实际 `BatchKpiCards.vue:68–79`立即更新值，正确窗口证据为 `results-kpi.spec.js:96–138` |

抽查显示存在同seq泛用证据复用，不能把“有证据字符串”当作逐句验证。上述错配已由本审回实际实现及正确用例核清，未据此发现新增产品缺漏。

### 3.2 抽查6行 `非义务`

| 行ID | 判断 |
|---|---|
| 331-01 | “不含约束”理由不准确，原句包含全UI范围；但范围已由331-02、332-04承担，没有独有义务被排除 |
| 331-08 | 重复各页Locked不被扩容推翻，可按具体承接行去重 |
| 332-19 | 重复下载分离、恢复、撤销及排除规则；可不重复建立独立义务，但不能解释成规则失效或免验 |
| 333-05 | 当时将空状态留待后题决定，后发334已明确隐藏，分类成立 |
| 430-21 | 重复411的最新清除范围；已由411整改与本审实测承担 |
| 441-14 | 过程标记加重复411澄清；未丢独有产品约束 |

因此，“非义务”应理解为“非独立新增义务”时才可采信，不能理解为原句没有任何约束。

### 3.3 对12处令牌错指针的判断

当前15个令牌指针的名称和值均能核到定义。此前12处同类错位，连同本审发现的句证复用，**不宜统称零星手误**：它暴露了索引维护和逐句证据匹配不足。

但原文覆盖没有失真，真实实现和正确运行断言仍存在，因此也不足以推翻整个2052句覆盖索引。

采信条件为：

1. 原件原文决定义务，不能以截断摘要替代。
2. 三行旧out由r9重判及当前实证覆盖。
3. 重复项有明确实际承接，不因“非义务”免验。
4. 句证错配以本审列出的正确实现、用例补核。

**本次抽查中上述条件已满足。**

## 4．一审宽严评价

### 4.1 指针失真是否应阻断

**不能把所有错指针一律判阻断。**

最高要求1允许 `文件:行`、用例名或命令实际输出等证据。若失真的是唯一证据，导致该义务没有可核的实际实现或运行证明，应阻断，理由是缺证，而非文字错误。

若同一义务已有可核的正确用例、实现及运行结果，只是某个辅助行号偏移，应按用户口径列观察项。最高要求1没有要求“任一辅助指针出错就等于全部证据失效”。

据此：

- r9的R9-E01：令牌真实、消费者真实、具体数值测试存在。一审也确认产品义务成立。把这组索引维护问题直接判阻断，**过严**。
- R9-E02：30处锚点大面积滞后需要纠正，但不能仅凭数量推导功能缺证。相关用例和实现仍能核到；在当时已完成实际核验的前提下，应列观察项。
- r10仅剩圆角相邻一行错位，而同列6px运行断言正确，继续判阻断同样过严。

这与“功能缺漏必阻断”不冲突：功能或唯一证据缺失仍阻断；已有实证的索引偏差不冒充功能缺陷。

### 4.2 r11是否只是记账改对

本审独立解析当前seq表：

```text
rows=121
unique_seq=121
in=121
代码锚点=188
全部代码及测试引用=354
文件缺失／行号越界=0
```

结合旧反例重跑、73条针对性测试和主控222条E2E，当前功能结论有实际支撑，**不是仅凭记账改对放行**。

但r11用“锚点成立＋gate”概括为“产品零缺陷”过宽。应表述为“本轮未发现已核范围内的产品功能缺陷”，不能把机械索引匹配等同完整功能证明。其产品导出核查还未覆盖下节的测试夹具冗余导出。

## 5．新问题与断言真实性

### 5.1 提示清除——成立

`ResultsPage.vue:270–273` 是唯一批量清除实现；`:156`、`:367` 两处共用。没有重复的 `timers.clear()`／清空数组实现。

实际组件方法配合实际计时器，在两条提示分别悬停且全区滚动、拖动暂停时自调：

```text
hidden：
toasts=0
timerEntries=0
pendingTimers=0
loadCalls=0
knownArtists=[301,302]

visible：
toasts=0
loadCalls=1

后续新事件303：
toasts=[303]
remaining=5000
pendingTimers=1
```

hidden清除不受暂停阻挡；visible只reload，没有恢复旧提示或旧暂停。

`results-toasts.spec.js:226–249` 有具体断言：2→hidden后0→visible后0→新事件1且名称正确，先真实hover，无条件断言、无Truthy替代。

### 5.2 外框及断言宿主——成立，未放宽

- 外框只在 `BatchKpiCards.vue:116–121` 的 `.bkc__cards`。
- 核实行`:18`为三卡容器的兄弟节点，在外框之外。
- 无负margin、绝对定位或阴影伪装。
- 零间距`:121`、等宽`:124`、内线`:128–137`、窄屏纵排`:132–137`、圆角`:118`均保留。

`results-kpi.spec.js:180` 更换宿主属于**等价纠错**：G473/G475要求验证三卡组合的那一圈外框，而非固定验证section。四边1px、圆角6px、单元无独立框、内线1px及颜色比较均保留。

新增`:216–239`又约束三卡外框1px、section无框、核实行在框下且无上边线，检查更强。

### 5.3 断言减弱及空转扫描

```text
测试JS=182
解析错误=0
普通expect：1373 → 1413
expect.poll：19 → 19
assert：3544 → 3544
条件expect：1 → 1
条件assert：10 → 10
t.skip：1 → 1
Truthy：1 → 1
```

新增40项对应主来源继承21、低频标题滚动10、hidden清除5、外框边界4。

在内存还原r8的两个追加用例及选择器调整后，与r7b后测试快照逐文件一致，无无法解释的测试变化。未发现断言削弱或新增空转。既有环境skip仍如实保留。

### 5.4 R4-B01：三个测试夹具模块导出没有外部消费者

**阻断，第4项；合并计一项。**

按模块路径解析333个 `src/tests` 脚本，解析错误0；结合实际import、reexport、namespace及动态引用检查，核得：

| 无消费者出口 | 当前真实使用 |
|---|---|
| `tests/e2e/fixtures/platform-env.js:18` 的 `export { call }` | 模块内仅import及reexport，无实际调用；两个消费者只导入 `startPlatformE2eEnv` |
| `tests/integration/identity/_fixture.js:9` 的 `export function tempDb` | 仅同文件`:21`调用；该模块所有消费者均未导入tempDb |
| `tests/unit/crawl/_crawl-fixture.js:13` 的 `export function crawlClock` | 仅同文件`:19`作默认参数；该模块所有消费者均未导入crawlClock |

没有把其他文件的同名 `tempDb` 或原出处的 `call` 消费误算到这些出口。

三文件与r7b后快照字节相同，本项不归因为r8引入，也不重复记作旧B03未关闭。上一轮模块导出检查只覆盖了 `src` 产出面，遗漏了这些测试出口。

被审候选包含 `tests`，最高要求4没有测试夹具豁免。这里失效的是实际模块公开面，不是注释或索引措辞。两函数的内部实现有真实用途，应保留；无调用方的是其对外导出。`call` 的原出处亦有真实消费者，冗余的是此处再导出。

## 6．五项逐项表态

| 最高要求 | 表态 | 依据 |
|---|---|---|
| 1．功能完整：本批负责的每条规则都落地，且落地有可运行证据，不丢seq覆盖 | 成立 | 121行覆盖可核；旧反例通过；2052索引按上述条件采信；未发现新的功能缺漏 |
| 2．模块化：依赖单向，职责分层，领域可脱离UI测试，代码文件≤20KB | 成立 | 领域测试独立运行；334个代码文件超限0；未新增反向依赖 |
| 3．禁止补丁套补丁：同一业务规则一个权威实现，无覆写、旁路、兼容层 | 成立 | 来源切换仍由task-state判定；会话值单一；清除与外框各一落点 |
| 4．禁止给不存在的东西加判定、校验：无无调用方公开面等 | **不成立** | R4-B01三处无消费者测试模块导出 |
| 5．良好修改空间：小改动不牵涉过多更改，同一事实不重复表示 | 成立 | 清除、外框、会话键各自集中；当前批次KPI按服务端原序，分页20条由 `results.js:10`持有，完整来源比较仍在source-order |

## 7．观察项

1. 逐行表仍有句证错配，尤其333-14、365-01、419-09、436-01、441-04；本报告已给正确证据。应维护索引，不能宣称所有证据列均精准。
2. r8判定表仍含三行旧out，应与r9重判合并阅读；不得把文件现状写成out0。
3. 331-01“无约束”的理由不准确，应按重复范围引用理解，不影响其承接义务。
4. 当前seq411摘要仍偏重切S04页，证据索引未列新增hidden用例；产品hidden实现及测试已由本审直接核到。
5. `pinyin-table.json`为字音数据，不属于所列代码扩展名；未见执行逻辑搬入数据文件绕过体积限制。

## 8．结论

旧B01/B02/B03全部真关闭；r8功能整改成立；逐行判有条件采信且补核条件满足；没有断言削弱。记账指针错不应在已有有效实证时机械计为功能阻断。

当前仅R4-B01违反第4项，五项尚未同时成立。

FINAL: FAIL/1
