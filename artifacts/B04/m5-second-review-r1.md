> 主控转写：施工二审 r1（codex ultra，只读沙箱）原文，因沙箱拒绝写盘由主控逐字节转写；正文未改写。源 `D:/tmp/b04m5sr1.last`，20006 B。

当前为只读沙箱，报告未落盘。以下为 `artifacts/B04/m5-second-review-r1.md` 正文，供主控转写。

---

**B04 M5「S04 抓取成果内页」施工二审 r1**

结论：**FAIL/6**。共五项功能、证据或结构阻断，另有一项正式 gate 因沙箱限制未通过。前两轮六条阻断均已关闭，但不足以支持当前候选 PASS。

**候选核对**

审核开始、结束均独立复算：

```text
FILES=344
TOTAL_BYTES=2481854
MANIFEST_SHA256=acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c
```

与给定候选及 `D:/tmp/b04-m5-candidate.txt` 一致。

`hashtree.cjs` 含写清单操作，本轮在内存中移除该写盘语句后执行其原有遍历、排序及哈希算法。没有修改候选。

对照表独立统计：

```text
rows=121
in=121
unique_seq=121
anchors=302
outOfRange=[]
```

这只证明索引完整、行号未越界；不证明每行义务及断言有效。以下抽验发现 `in=121` 不能维持。

**抽验表：21 条，四列**

依据原件 JSON 的对应 `id` 核对。表中浏览器断言均已读实现与测试；本轮 Playwright 未能启动执行，不能将其记为本轮通过。

| seq | 原文义务项 | 代码与具体断言 | 自造反例及判断 |
|---|---|---|---|
| 331 | G345：实际来源 UI 可扩展，合法低频来源不能被丢弃；不伪装未验收来源 | 成果页 `results.js:35` 合并真实来源，`ResultsArtistGroups.vue:113` 分出其他来源；测试 `results-artist-groups.spec.js:72` 使用低频数据 | 真内存库已有 Y/K/Q，任务投影仍只有 Y/P/D。**不成立，E01** |
| 332 | G346：统一、独立的其他来源总组，同时保留三主卡及各来源身份 | 成果页 `ResultsArtistGroups.vue:46` 使用 OSG；既有任务进度、最近一轮未接入；历史直接平铺 | 向任务进度组件输入 Y/K/Q，只输出 Y；最近一轮直接增加 K 又会变第四主卡。**不成立，E01** |
| 333 | 有真实低频时首次默认收起，能看标题、可靠数量并手动打开 | `OtherSourcesGroup.vue:9、12、22、24`；测试 `:80–84` 明确验 open=0、body hidden、数量1 | 初次默认展开会被现有断言捕获；成果页该项实现符合 |
| 334 | 无真实低频时整组隐藏，无空标题、占位 | OSG `:9` 实现正确；测试 `:77–78` 验 count=0 | 两个被检画师都未展开，父层 `ResultsArtistGroups.vue:28` 已移除整个 body；删除 OSG 空组条件仍会绿。**证据无效，E03** |
| 335 | 多低频来源纵向逐源一行，保持身份与数据独立 | OSG `:25–40、85–87`；测试 `:93–99` 验 K/S、x差<1、后一行位于前一行下方 | 改成两列会触发坐标断言；实现符合 |
| 336 | 多低频来源详情能同时展开，后开不关闭先开 | `ResultsPage.vue:353–358`；测试 `:108–110` 开两项后详情数为2 | 单开互斥实现会得到1而失败；成果页局部符合，任务面仍缺 E01 |
| 337 | 再点只收自身，其他保持，允许重新打开 | `ResultsPage.vue:354–358` 按当前 key 删除；测试 `:111–112` 验2降1 | 全部关闭会失败。测试未明确验留下的是哪一源及再次打开，代码按 key 操作正确 |
| 338 | G352：真正切换画师／任务后，新对象低频子详情全部重置 | 现有引用落在成果页 `ResultsPage.vue:114、353`；测试 `:113–116` 仅首次打开另一画师 | 真正任务面没有该组及子详情路径。**并入 E01**；不把成果列表多开冒充任务切换 |
| 339 | 父组开合跨画师继承，子详情仍按规则重置；无低频则隐藏 | `ResultsPage.vue:349` 单一 `ui.otherOpen`；测试 `:122–128` 验两组父级同步 | 成果页父级继承成立；原文任务面义务仍受 E01 影响 |
| 340 | 来源稳定排序，不随抓取时间、数量或状态换位 | `results.js:13–18、38、55、72`；集成测试 `results-routes.test.js:128` 精确验 Y/P/D | 数据库插入序 P/Y/D，实际返回 Y/P/D；排序来自服务端同一落点。旧 SQL 双实现已关闭 |
| 350 | 显示名、合法账号、有效别名可搜；只限真实参与画师，不缩批次总览 | `results.js:23–29、85–105、116`；集成测试 `:20、55` 验合法字段、参与集合、稳定序、真实统计 | 实跑对应测试通过；合法账号与别名普通文本可命中 |
| 351 | 普通文本连续任意位置包含，排除证伪别名，不扩大其他页面语义 | `search-match.js:72–79`，`results-routes.js:44–46` 排证伪名；测试 `:72–73` 与单测 `:21–25` 验123、中段中文、未命中 | 普通包含路径符合；拼音字段越界另见 E02 |
| 354 | 仅真实中文显示名称增加拼音派生，不把 UID 等其他字段引入拼音 | `matchesTerm` 在 `search-match.js:78` 对全部字段调用拼音；列表面 `query.js:75–76` 也包括平台名 | 显示名 Actual、别名小明或账号显示名星空猫，被 xiaoming/xingkongmao 命中。**不成立，E02** |
| 355 | 同时支持全拼及逐字首字母，保持各页面授权字段边界 | 单测 `search-match.test.js:28–43` 验全拼、缩写、多音字；具体调用仍对全部字段派生 | 同一负例也被 xm/xkm 命中。**不成立，E02** |
| 365 | 来源内部 OR，与文本 AND；文本内部多词 AND，批次总览不缩小 | `results.js:98–105、116`；集成测试 `:100–128` 验原文星空／星空猫／月亮／星空少女例 | 实跑返回 OR集合[1,2,3]，组合后[1,2]；仅D文本命中项被排除，对应测试通过 |
| 417 | 滑块常态5px、悬停8px，不挤正文 | NAT `:79–81、231–242`；测试 `results-toast-region.spec.js:52、66` 精确验5及8 | 改为8/12会被断言捕获；源码数值符合，浏览器本轮未跑通 |
| 418 | 滑块本体命中宽14px，拖动不触发画师定位 | NAT `:38、174–196、245–252`；测试 `:54–60` 从中线−6px拖动 | 当前 CSS 确为14px，但12px命中区也可能通过该拖动断言；轨道宽14不能替代滑块命中宽14。**具体值证据不足，并入 E03** |
| 419 | 按比例，最短32px，短轨道受限，无溢出隐藏 | NAT `:148–164`；原测试只验≥32 | 本轮调用实际 `measure()`：128/26000得32；20/100得20；128/128隐藏。补充运行证据成立 |
| 436 | 窄屏固定顺序纵排三行、零间隔、两条横线，三个未知卡位保留 | BKC `:29、43–50、134–139`；测试 `results-kpi.spec.js:40–59` 验纵向位置及长数值 | 横排会被坐标断言捕获；实现有两条横线及零gap。KPI顺序双权威另见 E04 |
| 438 | 宽屏1:1:1等宽，紧贴及两条竖线；不足时转纵排 | BKC `:121–139`；测试 `:20–37` 验三卡宽度及相邻位置 | 内容自适应不等宽会被宽度差断言捕获；当前实现符合，浏览器本轮未跑通 |
| 450 | 150ms窗口内立即换最新值，不重启高亮；结束后新变化可再触发 | BKC `:69–80`；测试 `:84–115` 在80ms再次赋值，并限制首闪至熄灭<200ms | 本轮真实 watcher 加可控时钟：80ms值已更新且仅一个计时器；149ms亮、150ms灭；160ms新变化再触发。旧缺陷已关闭 |

另实跑真正分页反例，调用真实内存库及成果路由：

```text
query={"q":"Artist47","page":"1"}
total=1 page=1 pageCount=1 ids=[47]

query={"sources":"D","page":"99"}
total=1 page=1 pageCount=1 ids=[47]

query={"page":"3"}
total=45 page=3 pageCount=3 ids=[43,44,45,46,47]
```

证明后页对象能先筛选再回第1页，筛后越界会钳制，末页按真实剩余数返回。

**空转扫描**

使用 `@babel/parser` 解析 `src/`、`tests/` 全部 JS／TS／Vue script：

```text
files=326
parseErrors=[]
conditionExpect=2
conditionAssert=11
toBeTruthy=1
t.skip=1
expect under ?: or && =0
test.skip / describe.skip / it.skip =0
```

逐项判读：

| 命中 | 判定 |
|---|---|
| `results-artist-groups.spec.js:77–78` | 上层画师组未展开，使334检查无法触及空组条件；**E03** |
| `port-monitor.spec.js:160–161` | `cardCount===0` 才验空态；出现虚假卡时会跳过断言。属于真实反例逃逸，归入 E03 的全仓扫描命中 |
| `task-scroll.spec.js:236` | 固定循环i=0..2，条件比较实际执行两次；防止访问i−1越界，不属空转 |
| `results-kpi.spec.js:111` | Truthy仅检查起闪事件存在；后续无条件验具体毫秒及`12,347 页`，没有替代具体值 |
| `unit/crawl/port-observer.test.js:110–111` | 原夹具仅产生1事件，`>=2`分支不执行。实际输出`eventsLength=1, guardAt110=false`；不能作为倒序证据 |
| `integration/crawl/port-observer.test.js:196–197` | 同一倒序义务另有先验≥2、再无条件比较的有效覆盖；不重复计功能缺漏 |
| `unit/platform/port-qualification.test.js:208` | 环境无法获得可构造端口时`t.skip()`；如实保留为条件跳过，本轮全量输出skip=1 |
| `page-facts-pending.test.js:29`、`page-facts-recovery.test.js:79` | 夹具withHistory分支 |
| `integration/platform/port-pool.test.js:229`、`port-qualification.test.js:145` | 结果／环境分支；未认定确定不可达 |
| `refresh.test.js:96`、`dependency-direction.test.js:88` | 出错时执行`assert.fail` |
| `port-pool-switch.test.js:20、21、25、26` | 固定循环内互斥结果断言，具有实际执行路径 |

没有将语法上的所有条件断言一律判错；确定空转、反例逃逸及具体值证据不足已列 E03。

**前两轮六条关闭复核**

未以报告自称代替代码核对。

| 条目 | 独立复核结果 |
|---|---|
| E01 行号 | 七处已指向实际实现：334→OSG:9；371→RSF:78；375→RSF:66；405→NAT:255；415→NAT:207；419→NAT:161；427→NAT:271。关闭 |
| E02 450／423 | 450已比较原高亮窗口，非等待足够久后只看熄灭；423 `results-toasts.spec.js:196–224` 已先消耗生命期，再触发失败，并分别验原剩余期前／后。实现没有重置计时。关闭 |
| E03 八处死导出 | 五个废弃labels常量已删除；夹具NOW、OVERVIEW、buildPayload均私有且仍有内部消费者。关闭 |
| B01 死export | `createResultsRoutes` 已为文件私有，`results-routes.js:60` 实际调用；公开服务由 `dashboard-services.js` 消费。关闭 |
| B02 PAGE_SIZE死export | `results.js:9` 已私有，分页与载荷有真实内部读取。关闭 |
| B03 来源顺序双权威 | SQL已无`ORDER BY CASE`；`:38、55、72`统一使用`sourceRank`。实际数据库顺序P/Y/D不影响返回Y/P/D。关闭 |

关闭的是这六项原问题；本轮 E01—E06 是独立发现或验收受限事项。

**断言弱化对比**

从 `D:/tmp/b04m5rev2.out` 的实际 Read 输出恢复旧服务端文件，在内存中恢复旧测试断言及 CRLF。按项目相同 manifest 算法计算：

```text
R2_RECONSTRUCTED_IN_MEMORY
FILES=344
TOTAL_BYTES=2481740
MANIFEST_SHA256=33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466
MATCHES_ADVERTISED_R2=true
```

全仓177个测试文件 AST 计数：

| 项目 | r2 | 当前 |
|---|---:|---:|
| `expect()` | 1304 | 1304 |
| `expect.poll()` | 19 | 19 |
| `assert`调用 | 3497 | 3497 |

唯一变化的测试为 `tests/integration/crawl/results-routes.test.js`，9519 B→9489 B，包含换行变化、说明及以下断言加强：

```js
// r2
assert.deepEqual(or.sourceOptions.map((s) => s.key).sort(), ['D', 'P', 'Y']);

// 当前
assert.deepEqual(or.sourceOptions.map((s) => s.key), ['Y', 'P', 'D'], ...);
```

**未发现 r2→当前断言减少或放宽。** 本轮发现的空转及覆盖不足在该对比中原已存在。

**五项表态**

| 最高要求 | 判断 | 规则→落点证据 |
|---|---|---|
| 1 功能完整 | **不成立** | 全UI其他来源义务在任务面缺失；拼音字段范围实测判错；部分验收断言不能辨别反例；正式gate未全绿 |
| 2 模块化 | 结构及代码体积部分成立 | 领域可脱离UI运行；本轮23条M5单元／集成测试通过。327个代码文件均≤20000 B |
| 3 禁止补丁套补丁／单一权威 | **不成立** | 来源顺序已收敛到`results.js:15 sourceRank`；但同一当前批次KPI顺序仍由`results.js:125–129`与BKC`:29、45`两处活实现决定，见E04 |
| 4 不为不存在的东西加判定 | **不成立** | `createResults`唯一生产装配始终传入来源及身份读取函数；仍保留无调用路径的缺参／空身份回退，以及无读者前端pageSize字段，见E05 |
| 5 修改空间／同一事实单一表示 | **不成立** | KPI顺序变化需同步两处；服务端序列会被客户端另一序列重排。分页计算本身只在服务端执行，但前端还重复存放未读取的20 |

**pinyin-table.json 明确结论**

`src/server/pinyin-table.json`：

```text
bytes=266981
keys=21132
allString=true
```

它是“汉字→读音字符串”的静态数据表，不是代码文件。20 KB钩子的代码扩展名未包含`.json`；生产通过 `search-match.js:10` 的 `JSON.parse` 加载，没有将逻辑藏入数据执行。

来源在 `sources/SOURCE_RECORD.json` 的 `pinyin_dictionary` 登记。单条读音修改不需要同步调用代码，没有第二份词典。**不违反20 KB代码限制，也未发现其本身伤害修改空间。** 全文件体积扫描会命中这一件数据文件，代码扩展名扫描超限数为0，两种口径应分开报告。

**Gate 实际输出**

| 命令 | 本轮实际结果 |
|---|---|
| 需求包核查命令 | `PASS_PACKAGE_CHECKS_ONLY`；102文件，G=536，zip_compared=true |
| `node tools/verify-batch-plan.mjs` | exit=0；`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit=0；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | exit=0；`PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | exit=0；`PASS ZERO-READER keys=816` |
| 代码扩展名体积检查 | 327文件；`code_over20000=[]`；最大`main.js=19946 B` |
| `node --test` | **exit=1；859 tests／425 pass／433 fail／1 skip** |
| `npm.cmd run build` | **exit=1；Vite临时配置文件写入EPERM** |
| `npx.cmd playwright test` | **exit=1；test-results目录操作及.last-run.json写入EPERM，未执行用例** |

全量 Node 测试433个失败所提取的错误码均为EPERM，典型输出：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
```

build：

```text
Error: EPERM: operation not permitted, open
'D:\program files\tools\codeg-YDP\vite.config.js.timestamp-....mjs'
```

Playwright：

```text
Error: EPERM: operation not permitted, rmdir
'D:\program files\tools\codeg-YDP\test-results'

Error: EPERM: operation not permitted, open
'D:\program files\tools\codeg-YDP\test-results\.last-run.json'
```

另行完成两项只读补充验证：

```text
node --test tests/integration/crawl/results-routes.test.js
  tests/unit/server/search-match.test.js
  tests/unit/web/results-format.test.js
  tests/unit/web/toast-timers.test.js

tests=23 pass=23 fail=0 skipped=0
```

通过 Vite API 加载同一配置，以 `configFile:false、write:false、emptyOutDir:false` 在内存编译：

```text
579 modules transformed
built in 14.00s
READ_ONLY_COMPILE_OK output_items=3
```

该内存编译不能替代正式 `npm.cmd run build`，23条测试也不能替代全量 gate。

**阻断清单**

**E01：331／332及相关任务切换义务未覆盖既有任务 UI。**

原件 G345／G346明确包含当前任务进度、最近一轮及旧历史。当前只有成果页接入统一其他来源组。

- [task-view.js:103](<D:/program files/tools/codeg-YDP/src/server/crawl/task-view.js:103>)、`:126`只映射固定Y/P/D。
- `TaskSourceProgress.vue:75–79`再次过滤为三源。
- `TaskLastRound.vue:6–29`没有其他来源分流路径。
- `TaskHistory.vue:31–45`直接平铺真实来源，没有统一父组。

真内存库反例，调用实际 `createTaskFixture`、`recordWork`、`taskDetail`：

```text
storedSources=["Y","K","Q"]
sourceProgress=["Y","P","D"]
lastRoundSources=["Y","P","D"]
```

这些是既有B04页面，不能以未来批次未施工解释。相关331／332／338不能据成果页局部实现判完整；同一根因计一项。

**E02：354／355拼音匹配越过授权字段边界。**

原件 G368／G369只授权从真实中文显示名称派生拼音。`results.js:23–29`将所有字段压成字符串数组，[search-match.js:78](<D:/program files/tools/codeg-YDP/src/server/search-match.js:78>)又对每个字段做拼音，失去字段类别边界。

真内存库、真实成果路由反例：

```text
画师1：显示名 Actual，合法别名 小明，账号显示名 星空猫
画师2：显示名 小明

q=xiaoming expected=[2] actual=[1,2]
q=xm       expected=[2] actual=[1,2]
q=xingkongmao expected=[] actual=[1]
q=xkm        expected=[] actual=[1]
```

普通文本“小明”命中两位是合法行为；错误在于对非显示名称字段派生拼音。

画师列表面也独立复现：

```text
surface=artist-panel displayName=Actual
q=xingkongmao expected=[] actual=[1]
q=xkm        expected=[] actual=[1]
```

同一授权边界问题计一项。

**E03：空转／反例逃逸及具体值验收缺口。**

本M5的334检查被父层折叠遮蔽；418测试未准确区分12px与14px滑块命中宽。全仓指定扫描另发现：

- `port-monitor.spec.js:160–161`遇虚假卡可直接跳过核心断言。
- `unit/crawl/port-observer.test.js:110–111`在现有夹具中确定不执行。

334的产品条件当前正确，不能写成产品已坏；阻断的是现有验收断言不能检验其声称义务。端口倒序另有有效覆盖，不再重复计功能缺漏。本组计一项。

**E04：当前批次KPI顺序仍有两个活权威。**

[results.js:125](<D:/program files/tools/codeg-YDP/src/server/crawl/results.js:125>)固定服务端序列；`BatchKpiCards.vue:29、45`另持同一固定顺序并重排。

调用实际组件 `cards()`：

```text
kpiInput=["partialWorks","completeWorks","newPages"]
rendered=["newPages","completeWorks","partialWorks"]
```

这证明客户端确实独立决定顺序。属于第3／5项结构违反，不是注释措辞问题。不同统计范围的任务最近一轮未被混算进本项。

**E05：M5保留无读者字段与无真实调用路径的回退。**

- `ResultsPage.vue:97 pageSize:20`在`src/web`只有定义，没有读取。
- `createResults`唯一生产构造点为`results-routes.js:61`，始终传`sourceOptions`函数；`results.js:70`仍保留缺函数时自行生成Y/P/D候选的回退。
- 同一构造点始终传`artistFacts`函数，该函数`:40–51`始终返回对象；`results.js:24`仍保留空结果回退。

没有当前调用方需要这些输入分支。属于第4项；不能用 `verify-readers` PASS代替对不可达分支的人工核查。同类问题合计一项。

**E06：必跑正式 gate 本轮未通过，无法签署全绿。**

全量Node、正式build及Playwright均已自行执行，受到只读沙箱EPERM限制。**不把433个环境失败宣称为433个产品缺陷**，也不借作者旧输出或补充测试签署本轮全绿。

需在允许测试临时目录、构建产物及测试报告写入的审核环境，对一致候选完成正式命令并取得结果。此为验收受限项，计一项。

**观察项**

1. 派单将331—340称为“分页族”，原件实际是其他来源族。本轮按指定数字全10条核验，并另验真实分页，不计阻断。
2. `m5-srfix-r2.md`将结果服务装配链写成`createTaskServices`；实际为`createResultsServices`。代码调用存在，此处属于报告表述问题，不计阻断。

**结论**

候选一致；前两轮六条问题已关闭；r2到当前没有断言减少或放宽；拼音数据表不违反代码体积限制。

当前仍存在两项功能错误、一项验收断言问题、两项结构违反；正式gate另受环境限制未通过。五项最高要求尚未同时成立。

FINAL: FAIL/6