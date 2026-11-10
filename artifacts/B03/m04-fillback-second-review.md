<!-- 证据归档：本文件由主控从二审原始输出原样归档，正文未改一字。 -->

归档说明：本报告为 B03 M4 回填 28 行的第二次审核（二审）输出。
审核对象（报告 §0 所列四项哈希）：`artifacts/B03/fill.json` 5a80c6f1…a8abad / 验收矩阵 CSV c4f8c255…b3ad68 / `artifacts/B03/rule-table.md` 97e30f91…be9891f / `artifacts/B03/fillback-196-classification.csv` ae20c004…fc099aad。
原始落盘：`D:/tmp/b03sr9b-last.md`（18302 B）。

---

FAIL / 2 项阻断（B-1 涉及3条完成判定；B-2涉及共享文件及UI承载定位）

## §0 哈希、三元组与CSV勾数

四项均与送审值一致；审核结束时复算，候选字节未变。

| 文件 | 实算SHA256 | 字节 |
|---|---|---:|
| `artifacts/B03/fill.json` | `5a80c6f1fbdc9b5b6d04a87882920339a14b2e59b3dfc201be4703d255a8abad` | 284312 |
| 验收矩阵CSV | `c4f8c255eb8ee4af64b281916fa16563bb4ccac4e2283e3a3eae38eeacb3ad68` | 240976 |
| `artifacts/B03/rule-table.md` | `97e30f91fe0be58ec3f42bd9abe9e6dadc47f8bee1251d3e827a3d260be9891f` | 453911 |
| `artifacts/B03/fillback-196-classification.csv` | `ae20c004f208dad385cd89d725e87053cf916609538609f8eeabadd1fc099aad` | 95812 |

独立统计：

- fill：196行＝已实现64／待依赖24／未实现108。
- 本轮28行：已实现24（包含seq63维持）、待依赖3、未实现1。
- CSV：49行标为“已实现/已验收”＝47行G-CAND＋2行REQ-D019。
- 数量与候选自述一致，但其中3条“已实现”的全部义务证据不成立，见B-1。

## §1 23条新增已实现的核验

核验没有采用“M4代码两审PASS”作为完成证据。逐条打开loc涉及的源码，核对生产入口、领域调用和ev中的测试声明；另选12条回原件深核。

归类表本轮28行共提取到99个显式源码行引用，逐项检查文件、行范围和对应expect字面，缺失／越界／字面不符均为0。**这只能证明引用存在，不能证明整条规则完成。**

### 12条深核

原文取自 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`，索引为seq−1。

| seq | 原件义务与源码核验 | ev核验 | 裁定 |
|---:|---|---|---|
| 472 | 本条明确限定业务身份模型；`main.js`唯一装配→`attribution/routes.js:84`→`societies.js:27`建独立对象，证据门、未命名待确认及关系表存在 | `societies.test.js:14/:38/:54`、`reception.test.js:12`声明存在 | 已核建档链成立 |
| **473** | 原件要求归入主作者作品视图，并向其他参与者提供关联入口；实际链只到`review.js:185→ownership.js:11`落库。`listAttributionsByMainArtist`无生产消费者，未找到对应作品视图及参与关联入口链 | `decisions.test.js:18`实际只查数据库归属、参与行及仓储查询，没有验证作品视图入口 | **整条已实现不成立，B-1** |
| 475 | 受理`work_owner_pending`、GET集合查询及工作台查看链存在；可信社团作品边界由478的谓词处理 | `reception.test.js:25`、`routes.test.js:60`声明存在 | 已核入口链成立 |
| 476 | `routes.js:90→societies.js:55`；join/rejoin追加关系，leave置ended，未知时间保持NULL，不删除历史 | `societies.test.js:65/:89`、`reception.test.js:96`声明存在 | 成立 |
| 482 | `routes.js:43→review.js:232–242`，relink先解除旧链再建立新链；新旧PID均入快照，缺正确PID拒绝 | `decisions.test.js:50/:268`声明存在 | 成立 |
| **484** | 人工绑定生产链成立；但loc、ev用`ownership.js:72 effectiveOwnership`承载账号级继承。全src扫描该函数只有定义，无生产调用 | `ownership.test.js:128`是测试直接调用；不能证明继承判定在运行期被消费 | **局部绑定不能覆盖整条继承义务，B-1** |
| **486** | dispute/restore生产链确实写入`p_link_state`；但原件首段明确规定瀑布流前台不得将争议P关联展示为可信来源，纠正后恢复正常展示。未找到前台消费链 | `decisions.test.js:134`、`ownership.test.js:119`只断言状态值；测试注释明确“展示归B05” | **整条已实现不成立；ev歪曲原文，B-1** |
| 491 | #6提交建议不写归属；#7批准后经注入`applyDecision`执行，拒绝保留待核，记录proposal、decision及ai_gate证据 | `ai-gate.test.js:31`、`ai-proposals.test.js:43/:78`及E2E声明存在 | 已核人工闸门链成立 |
| 492 | 下拉`@change="apply"`→POST决策；撤销经`review.js:341`真实恢复before、追加undo，备注有独立PATCH入口 | `decisions.test.js:209/:243`等声明存在 | 行为链成立 |
| **493** | 工作台、卡片、证据组件确实存在，功能测试声明存在；但fill loc仅列三个UI文件，并把共享App.vue写成“内容槽切换”，没有唯一可grep的挂载字面 | E2E`:47/:87/:174/:320`声明存在 | **功能证据存在，定位未满足既定口径，B-2** |
| 495 | 冲突受理证据门、`assertNotGated→assertNotConflictPaused`、人工关闭及受影响新旧PID检查均在实际决策链中 | `decisions.test.js:303/:343/:418`声明存在 | 已核闸门链成立 |
| 497 | 受理生成清单→摘要绑定批准→执行只读批准记录→SHA256／目标保护／回滚→decisionId回执，链可追溯 | `repair-flow.test.js:88/:102/:132/:177/:212/:235`声明存在 | 已核批准执行链成立 |

### 其余11条

对其余行采用同一方法：读取路由及所指分支上下文，追到领域写入或状态转移，再打开ev锚定行确认测试声明，不以方法名出现次数代替调用关系。

| seq | 核验到的实际承载 | 测试声明 |
|---:|---|---|
| 477 | 两类关系枚举、清单外拒绝及关系历史状态 | `societies.test.js:102` |
| 481 | 同PID确认、已核实身份检查；全页门槛按487后发覆盖 | `decisions.test.js:35` |
| 483 | 正确关联与错误归属屏蔽两分支，屏蔽保持open | `decisions.test.js:76` |
| 485 | 有意义备注校验、保存、保持待核，不隐式批准或屏蔽 | `review.test.js:56`、`decisions.test.js:120` |
| 487 | 确认按同PID生效，原始page载荷进入审计 | `decisions.test.js:153` |
| 488 | unlink独立执行，不以找到正确PID为前提 | `decisions.test.js:171/:322` |
| 489 | 人工确认账号对象后经唯一`writeBinding`路径建立绑定 | `decisions.test.js:191` |
| 490 | other_note生产分支创建pending_ai任务，任务文本为备注 | `ai-gate.test.js:7`、`ai-proposals.test.js:17` |
| 494 | pause保留事项及未处理计数，不写归属或绑定 | `review.test.js:73`、`decisions.test.js:398` |
| 496 | societyId必填、人工指定唯一社团，解除对应open冲突 | `decisions.test.js:369` |
| 498 | 新记录独立open，历史导入仅为reference，不覆盖当前决定 | `review.test.js:108`、`records-io.test.js:25/:71/:119` |

上述测试文件及所列声明均存在。本轮没有重跑Playwright，也不把声明存在写成运行通过。

## §2 三条待依赖的三条件

| seq | 归属B03 | 本批已有运行期交付 | 他批依赖与原文义务 | depends | 判定 |
|---:|---|---|---|---|---|
| 474 | 是 | 唯一`createPanelRoutes(...)`装配→画师读取面→`query.js:77→societies.listForPanel()`，返回社团类型标识 | 原件要求同列表混排及持续可见类型标识；行内渲染尚待所登记B04交付 | `["B04"]` | 三条件成立；不计已实现 |
| 478 | 是 | #2受理→`review.js:96–97`可信社团边界；#1可查询待核集合 | 原件要求入口位于右侧重要区；该挂载区由B08提供，目标1052已登记 | `["B08"]` | 三条件成立 |
| 499 | 是 | hashchange→parseHash→工作台定位器；itemId／issue精确定位及未找到退路存在 | 原件要求点击右侧重要区真实提醒进入；提醒卡片入口本体待B08 | `["B08"]` | 三条件成立 |

三行loc均非空；depends与归类表一致，没有B03自身依赖。

## §3 seq479与seq63

### seq479

实跑：

```text
rg -n "resolveArchiveTarget|societyWorksForArtist" src/
```

命中仅在 `src/server/attribution/ownership.js`：

- `:112`：`resolveArchiveTarget`定义。
- `:124`：引用函数名的说明注释。
- `:128`：`societyWorksForArtist`定义。

**两处定义、一处注释、0生产调用方。** 不能将三个文本命中解释为三个调用。

`m04-plan-report-r5.md:39`确实写明：

> G-CAND-500 在 M4 收口不勾满

该段明确要求fill保持未实现，读面测试不得写作视图已验收。当前fill、归类表及CSV均遵守，裁定正确。

### seq63

`review.js:17`的KINDS冻结枚举为八类：

```text
work_owner_pending / work_coop / source_link / artist_label
account_ownership / source_conflict / society_tag_conflict / file_repair
```

没有跨来源风险提醒类。`reminder-type-negative.test.js:13/:20`确为枚举与全仓扫描负向测试声明。

M4新增受理面没有推翻原缺席结论，seq63维持已实现成立。

## §4 CSV勾选与结构完整性

采用引号感知、严格模式CSV解析，全表结果：

| 项目 | 实测 |
|---|---:|
| 逻辑行数，含表头 | **556** |
| 数据行 | 555＝536 G-CAND＋19后发 |
| 列数 | 556行全部10列 |
| 列数违例 | 0 |
| CRLF | 556 |
| 裸LF | 0 |
| 已勾 | 49＝47 G-CAND＋2 REQ-D019 |
| 已勾行实现位置／实际证据为空 | 0 |
| 已勾G行与fill状态不一致 | 0 |

送审要求写“557行”，实测不是557。由于 **536＋19＋1＝556**，且规则集合完整，本项属于送审说明计数错误，不建议为凑557增加空行或重复记录。

反向四行：

| seq | CSV行 | 当前状态 |
|---:|---:|---|
| 474 | 475 | 未设计/未实现/未验收 |
| 478 | 479 | 未设计/未实现/未验收 |
| 479 | 480 | 未设计/未实现/未验收 |
| 499 | 500 | 未设计/未实现/未验收 |

**机械勾选一致，不等于语义上应勾。** 本轮发现seq473、484、486完成判定证据不足，对应CSV第474、485、487行也不能继续作为整条已验收证据。

## §5 归类表、派生表与机检

### 归类表

本轮28行：

- seq、id、status_now与fill一致，差异0。
- 474／478／499的depends值完全一致，`depends=[...]`均单遍。
- 其他25行没有误带待依赖数组。
- carrier是对loc的规范化摘录，不要求逐字相同；99个显式引用及expect均可回查。
- seq473、484、486的carrier仍只证明局部交付，与fill同步并不能修复完成判定。

### 派生表

执行现有导出器代码，写入截获到内存，未覆盖磁盘：

```text
EXPORT_MEMORY_EQUAL true bytes 453911
```

与当前rule-table逐字节一致。

### 四支机检原始末行

四项均实跑，退出码均0：

```text
node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-readers.mjs
PASS ZERO-READER keys=531
```

`verify-readers`实测：ZERO_READER 0、TEST_ONLY 85、通过446。

### TEST_ONLY逐路径归属

同文件多属性合并计数，列出全部85项的定义路径：

| 归属 | 路径 | 项数 |
|---|---|---:|
| B03既有 | `src/server/account-health/human-actions.js` | 4 |
| B03既有 | `src/server/account-health/probe-plan.js` | 8 |
| B03既有 | `src/server/account-health/probe-runner.js` | 3 |
| B03既有 | `src/server/account-health/repository.js` | 2 |
| B03既有 | `src/server/account-health/routes.js` | 1 |
| B03既有 | `src/server/artist-panel/query.js` | 2 |
| B03既有 | `src/server/artist-panel/stream.js` | 1 |
| M4 | `src/server/attribution/ownership.js` | 11 |
| M4 | `src/server/attribution/repository.js` | 1 |
| B03既有 | `src/server/identity/binding.js` | 4 |
| B03既有 | `src/server/identity/repository.js` | 5 |
| M4 | `src/server/identity/societies.js` | 3 |
| B03既有 | `src/server/library/naming.js` | 2 |
| B03既有 | `src/server/library/removal.js` | 1 |
| B03既有 | `src/server/library/renamer.js` | 3 |
| B03既有 | `src/server/library/repair.js` | 1 |
| B03既有 | `src/server/library/repository.js` | 1 |
| B02 | `src/server/platform/accounts/login.js` | 1 |
| B02 | `src/server/platform/adapters/danbooru.js` | 1 |
| B02 | `src/server/platform/adapters/pixiv.js` | 1 |
| B02 | `src/server/platform/adapters/registry.js` | 6 |
| B02 | `src/server/platform/adapters/yandere.js` | 2 |
| B02 | `src/server/platform/network-health.js` | 3 |
| B02 | `src/server/platform/port-pool.js` | 4 |
| B02 | `src/server/platform/priority.js` | 4 |
| B02 | `src/server/platform/works/availability.js` | 6 |
| B02 | `src/server/platform/works/metadata.js` | 2 |
| B02 | `src/server/platform/works/versions.js` | 2 |
| **合计** | **B03既有38／M4 15／B02 32** | **85** |

TEST_ONLY是信息项，不冒记为工具失败。M4路径的部分结果确实没有生产消费者，已在相应账目判定中独立检查；没有用“并发噪声”笼统豁免。

## §6 与施工报告交叉一致性

已逐行比对 `m04-build-report.md` §2的28行表，实际源码优先。

| 差异 | 实际情况 | 裁定 |
|---|---|---|
| 63枚举旧`:7–16` | 当前KINDS在`:17`起 | 报告行号陈旧，账目较新 |
| 475 receiveItem旧`:63` | 当前`:73` | 报告陈旧 |
| 479两函数旧`:104/:118` | 当前`:112/:128` | 报告陈旧，当前账目正确 |
| 492 undo旧`:279` | 当前`:341` | 报告陈旧 |
| 498 importRecords旧`:390` | 当前`:483` | 报告陈旧 |
| §2称493 UI未做 | 当前三个审核UI组件已存在；报告后附§A、§B又记载UI补齐 | §2是未统一更新的历史阶段表，不能据其否定实际UI |
| §A／§F称review-workbench为7用例 | 文件实际17个`test(`声明 | 历史计数陈旧，非当前测试缺失 |
| 486注明“前台展示面归B05” | 当前测试注释同样注明展示归B05 | **不是陈旧行号问题：仍是实际交付边界；账目不能反称原文无此前台义务** |

17个声明不等于本轮运行17项通过。本轮未重跑E2E，不替历史“28 passed”重新背书。

## §7 阻断清单

### B-1：局部生产交付被写成整条已实现

| seq／账目位置 | 原件义务 | 实际缺口 | 必须整改 |
|---|---|---|---|
| **473**；`fill.json:609`起；CSV第474行；归类表第85行 | “归入此主要作者的作品视图”；其他参与者提供同一作品的“参与关联入口” | 确认写库链成立，但`listAttributionsByMainArtist`仅定义，作品视图及参与入口无生产消费链。测试只查仓储结果 | 保留局部落库证据，撤销整条已验收；按实际依赖归属判未实现或满足三条件后判待依赖，不能依赖自身B03 |
| **484**；本行loc／ev及对应CSV第485行 | 账号级关联可影响该账号其他作品，继承范围按后发489执行 | loc指定的继承实现`effectiveOwnership`在全src只有定义，生产调用0；人工绑定链不能代替该继承读面被实际消费 | 保留人工绑定证据；补真实继承消费链或改判未完成，并同步撤勾 |
| **486**；`fill.json:706`起；CSV第487行；归类表第98行 | 首段明确要求瀑布流前台不能将争议P链接、作者归属或图源标识展示为已确认来源；纠正后恢复展示 | 只有disputed／linked状态写入与读取规格；前台消费仍归B05。ev却写“原文未含前台展示义务”，直接与原件冲突 | 删除该错误裁量；已有状态写入链可保留，完整展示依赖应按三条件登记，不得继续整条勾满 |

可复跑：

```powershell
rg -n "listAttributionsByMainArtist|listParticipantWorks" src/
rg -n "effectiveOwnership" src/
rg -n "pLinkState|p_link_state" src/
rg -n "前台|展示归 B05|展示归B05" tests/integration/attribution/decisions.test.js tests/unit/attribution/ownership.test.js
```

本项没有要求为维持旧勾选而改产品结构；按实际交付诚实改判即可。不能通过重写plan、缩减原文义务或引用M4代码PASS来闭合。

### B-2：seq493的权威loc没有执行已定定位口径

位置：`fill.json:755`起的seq493 loc及其rule-table派生。

当前写法：

```text
src/web/review/ReviewWorkbench.vue＋ReviewItem.vue＋EvidencePanel.vue
src/web/App.vue 的内容槽切换
```

三个UI文件没有在fill loc给出承载行或符号；共享App.vue的“内容槽切换”也不是该文件内可唯一grep的字面。归类表另有具体行号，不能替代权威fill的定位要求。

实际挂载存在：

```html
<ReviewWorkbench v-if="route.page === 'review'" :route="route" />
```

必须将App挂载按“文件＋唯一字面”记录；本批自有UI文件给真实承载行或符号，随后重生成派生表。**本项不要求降低493状态或修改UI实现。**

可复跑：

```powershell
rg -n -F "内容槽切换" src/web/App.vue
rg -n "ReviewWorkbench v-if" src/web/App.vue
rg -n "UI 面建成|内容槽切换" artifacts/B03/fill.json artifacts/B03/rule-table.md
```

第一条当前0命中；实际挂载可在第二条回查。

## §8 观察项

1. **CSV行数说明错误。** 实测556行而非557；组成及集合完整，修正文案即可，不应添加空行凑数。
2. **施工报告计数及行号陈旧。** 7→17用例属于历史计数；源码锚点应使用当前账目及实际源码，不回改历史运行证据。
3. **本轮99个引用字面检查全过仍有语义漏判。** 归类表expect只能证明行存在，不能代替“每项义务都有承载”的审核。
4. **23条ev均有可回查测试声明，不等于全部运行期闭环。** 473、484、486是本轮明确反例；479的诚实未实现口径应一致适用。

## §9 结论边界

本轮全程只读，未修改文件、安装依赖、运行构建或Playwright。四支结构机检通过，不替代对原件全部义务及生产消费链的检查。

五项表态：

1. **功能完整：本轮未通过。** 三条已实现仅有局部交付，相关CSV勾选尚不能代表整条验收。
2. **模块化：未发现此次回填新增依赖倒置。** 应修正账目边界，不为证据锚点修改产品职责。
3. **禁止补丁套补丁：未发现本轮新增业务覆写或旁路。** 整改应落回现有权威记录及机械派生。
4. **禁止给不存在的东西加判定：未满足。** 无生产消费者的继承／视图规格不能登记为完整运行行为。
5. **修改空间：未满足定位要求。** 493应在fill记录准确承载，不能让归类表承担另一份更具体的权威定位。

49勾包含47个G-CAND和2个后发，并非49个G行；与536个G-CAND及19个后发的完整收口仍有距离。

**最终结论：FAIL / 2项阻断。M4代码两审PASS不等于本轮28行可以整批记已实现；B03未收口。**