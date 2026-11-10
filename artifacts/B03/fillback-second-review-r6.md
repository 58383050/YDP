FAIL / 1 阻断：**B9 的承载定位仍有2处语义错位**。37条缺少字面分支标记，裁定为**非阻断观察**。

本轮全程只读，未修改文件、安装依赖或运行 Playwright。结论限于本轮账目回填，不代表 B03 全批功能收口。

**1．r9四项阻断复核**

| r9阻断 | 独立复核结果 | 裁定 |
|---|---|---|
| B7：seq10 URL半边未交付 | 已改为`待依赖`，`depends=["B02"]`；URL缺口及最终证据所在批明确保留。G-CAND-14已撤勾，归类表、rule-table同步。候选确认入口的行号仍写错，计入下述B9。 | 状态整改闭合；定位未闭合 |
| seq169：零生产调用仍判已实现 | 已改为`未实现`，无`depends`；G-CAND-177已撤勾。`runProbe`仍无生产调用，`account-health/routes.js:23`未消费runner，未以单测替代生产承载。 | 闭合 |
| B9：carrier／loc及逐字引文 | 196条引文均能回查原件，196个`quote_sha256`匹配；537／556／577已改乙，146／147已删除注记豁免口径。但seq10、161仍存在错误承载定位。 | **未闭合** |
| O4：计数不可复算 | 独立重算21个关键词的命中数及seq集合，差异0；前9词并集129行；196条拼接摘要与扫描文件一致。 | 闭合 |

**唯一阻断：B9-r6-1——字面存在检查放过错误业务定位。**

| 账目位置 | 候选所称 | 源码实际内容 | 修正建议 |
|---|---|---|---|
| `fill.json` seq10 `loc`；归类表同seq `carrier` | `identity/routes.js:24`是候选确认入口，调用`confirmCandidate` | `:24`属于`/api/artists/:id/selection`路由；`:26`调用`setArtistSelection`。候选确认路径在`:30`，实际调用在`:31`。 | 将候选确认承载改为`identity/routes.js:31 → binding.js:169`，同步派生表；`carrier_expect`应核`confirmCandidate(`，不能只核通用的`method`。 |
| `fill.json:291`起的seq161；归类表同seq `carrier` | `human-actions.js:12`承载`already_disabled noop` | `:12`是新停用状态的`...record`展开；重复停用拦截实际在`:10`。重复停用时函数提前返回，根本不执行`:12`。 | 主定位改为`human-actions.js:10`，或以`:7 decideAction`为符号入口并明确`:10`为拦截分支；同步派生表。 |

seq161对应原件义务是“停用操作不得再次提交、不得重置……停用时刻和……探活计划”。现有代码确实有该保护；本阻断针对**账目把另一执行分支写成其承载点**，不要求改产品代码或降级状态。

不写文件的实际函数调用也得到：

```json
{"noop":"already_disabled"}
```

因此，归类表中`carrier_expect="record"`能匹配`:12`，并不能证明该行承载“重复停用拦截”。这正是B9要求核语义、不能只核字面存在的剩余问题。

**2．反证抽查：13条已实现**

甲、乙两支均覆盖；另核seq10的待依赖承载。

| seq | 分支 | 原位核对及ev所证内容 | 结果 |
|---:|---|---|---|
| 11 | 甲 | `001_identity.sql:2`为artist表；ev指向无独立备注字段、写入口及旁路的枚举测试 | 成立 |
| 12 | 甲 | `001_identity.sql:48`为`artist_selection`；ev同时列无分组、重点标记及保留能力测试 | 成立 |
| 45 | 甲 | 独立扫描根目录入口关键词为0命中；`library/routes.js:38`是路径切换；右键“详细记录”不是打开根目录 | 成立 |
| 146 | 乙 | `routes.js:39 → commitAction:39 → decideAction:7/:16 → initialPlan:35/:40 → stageIntervalMs:18`；ev已明确乙生产链 | 成立 |
| 147 | 乙 | 同一链实际计算固定30天单位；ev已明确生产链，不再用“不实施调度器”注记豁免 | 成立 |
| 154 | 乙 | `human-actions.js:16`传入确认时刻调用`initialPlan`；有人工操作路由调用 | 成立 |
| **161** | 甲 | ev的重复提交测试与实际`:10`拦截对应，但loc误指`:12`新状态展开行 | **定位不成立** |
| 162 | 乙 | `human-actions.js:39`为`commitAction`；`:43`保存成功后才返回applied，失败路径保留原状态 | 成立 |
| 174 | 乙 | `SourceButtons.vue:64–65`为状态色常量，实际组件由`App.vue:10`使用；ev为三态及停用隐藏测试 | 成立 |
| 537 | 乙 | `identity/routes.js:45 → binding.js:84 writeBinding`；人工覆盖及冲突分支在同一实现内，已脱离旧`:103`注释主定位 | 成立 |
| 538 | 甲 | `writeBinding`的auto命中人工绑定时跳过；ev明确证明自动不得改写人工绑定 | 成立 |
| 556 | 乙 | `routes.js:56 → applyAccountChange:271/:276 → names.js:42`；实际保留绑定、重算名称及旧名 | 成立 |
| 577 | 乙 | `library/routes.js:49 → scanner.js:66`；`:69–72`路径不可用即冻结返回，未触发删除 | 成立 |

抽核13条中，**12条未发现本轮新增问题，1条存在定位错位**；另在seq10确认同类错位1处。

**3．一审观察1：不阻断，不要求为此回r11逐行补标签**

独立扫描结果确为：41条已实现中，**37条ev没有**`(甲)/(乙)/缺席可证/生产链`这些字面标记。

裁定依据：

- §6.1要求ev“**能看出**走的是哪一支”，没有规定必须采用这些固定字符串。
- 例如seq11的测试名明确是“无……字段、无旁路写入与入口”，可辨认为甲；seq537的测试名明确是人工优先解析行为，可辨认为乙。关联`loc`给出承载，归类表按同一seq记录`obligation_type`。
- 分类是对原文义务和证据的派生解释。强制在37条ev再复制同一分类标签，会增加最高要求5所禁止的同步维护点；标签本身不能补足生产调用链或缺席证明。

本轮接受“**ev描述证据内容＋同seq的loc承载＋派生分类表**”的回查方式。观察项保留，但不以机械补标签作为通过条件。上述两处定位错误则是证据内容失真，不能由这项裁决豁免。

**4．派生一致性与关键词复算**

| 核对项 | 实算 |
|---|---:|
| fill行数 | 196 |
| 已实现／待依赖／未实现 | 41／21／134 |
| rule-table逐行id、loc、plan、ev、status与fill差异 | 0 |
| 归类表seq集合、id及状态差异 | 0 |
| 非待依赖行误带depends／待依赖缺depends／依赖自身B03 | 0／0／0 |
| 归类类型：甲／甲+乙／乙 | 12／6／178 |
| 已实现carrier：chain／absence／symbol | 35／5／1 |
| G行应勾／实勾／多勾／少勾 | 24／24／0／0 |
| 后发已勾 | REQ-D019-2、REQ-D019-3，共2 |
| 总勾选数 | 26 |
| 21词命中数及seq集合差异 | 0 |
| 前9词命中并集 | 129行 |

196条扫描文本独立回查原件无差异；UI引用行通过其同题G原文回查。拼接摘要复算为：

`fb25d7e3e7d68c8c6bca753bd823bc146bd4ce7383ec4350772e41c1d17f2559`

六份哈希均与r10报告表值一致：

| 文件 | 实算SHA256 |
|---|---|
| `fill.json` | `7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558` |
| `rule-table.md` | `9e36fc2915e8cf9a95da16a8db63d0fd435d8a8dc6ec33fe387373c03b5787c8` |
| `fillback-196-classification.csv` | `f0d43250712bf98770d54d1a03f37c15d494fb50f542a94ccfa0e1d160cc9c6f` |
| 验收矩阵CSV | `4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e` |
| `fillback-keyword-scan.txt` | `a490e9aa9ee4e9b51c4d69c8fd2883401e7996ef03f9a3cb0be5b473f8a76bf1` |
| `fillback-fix-report-r9.md` | `0f5d4f469185e18e4ecab95be57337cc53776eb416a5eace68e3e2fe946596a3` |

派生状态一致不等于承载语义正确；本轮2处错误已同步进入派生表。

**5．并发及环境噪声归因**

`verify-readers`的16个ZERO_READER全部属于 **B**：

| 定义路径 | 命中 |
|---|---|
| `src/server/platform/adapters/danbooru.js:24/:43` | `fetchPosts`、`fetchArtist` |
| `src/server/platform/adapters/pixiv.js:32/:39/:46/:61` | 4个fetch方法 |
| `src/server/platform/adapters/registry.js:141` | `getState/listStates/disable/enable/validateInstanceInput/runVerification/VERIFICATION_STAGES` |
| `src/server/platform/adapters/yandere.js:31/:54/:61` | `fetchPosts/fetchArtist/fetchTag` |

完整测试自跑时刻：**2026-11-09 10:20:37—10:20:40 +08:00**。

结果为 **432测试／144通过／288失败**。其中 **287个失败为EPERM创建临时目录受阻**，另1个为B02出网白名单断言。环境拒写不能冒记为A/B代码缺陷，也不能伪称测试通过。

下表逐路径列出失败文件；花括号内每项均为独立的`.test.js`文件，括号为失败数：

| 归属 | 测试路径 | 原因 |
|---|---|---|
| A | `tests/integration/attribution/{ai-gate(2),decisions(21),reception(5),records-io(6),repair-flow(7),routes(4),source-preference(3),sup-06-coop-review-unique(2)}.test.js` | EPERM |
| A | `tests/unit/attribution/{ai-proposals(4),ownership(7),review(8)}.test.js`；`tests/unit/identity/societies.test.js(6)` | EPERM |
| B | `tests/integration/platform/{accounts(5),sessions(7),works(6)}.test.js` | EPERM |
| B | `tests/unit/platform/{accounts-repository(4),config-boundary(1),priority(6),works-admission(7),works-availability(4),works-metadata(5),works-versions(2)}.test.js` | EPERM |
| B | `tests/unit/platform/egress-whitelist.test.js:43` | `src/server/platform/adapters/danbooru.js`不在出网白名单；独立复跑同样失败 |
| 既有测试，环境限制 | `tests/integration/account-health/{actions(13),runner-core(13),runner-evidence(7)}.test.js` | EPERM |
| 既有测试，环境限制 | `tests/integration/identity/{binding(13),conflicts(12),names(12),repository(15),routes(9),schema-negative(6),transaction(6)}.test.js` | EPERM |
| 既有测试，环境限制 | `tests/integration/library/{path-config(4),presence(3),removal(6),renamer-core(8),renamer-removal(2),renamer-rollback-terminal(4),renamer-rollback-undo(2),renamer-rollback-unique(5),renamer-subdir(6),routes(6),scanner(6)}.test.js` | EPERM |
| 既有测试，环境限制 | `tests/integration/server/{db(3),http(2)}.test.js`；`tests/unit/server/config.test.js(2)` | EPERM |

汇总：A路径75失败、B路径48失败、其余既有测试165失败；**账目文件引起的运行测试失败0**。本报告阻断来自账目自身两处错误定位。

**6．四支校验及测试末行**

```text
node tools/verify-batch-plan.mjs
PASS V1–V7                                      exit=0

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）       exit=0

node tools/verify-batch-table.mjs B03
统计：待依赖 21 / 已实现 41 / 未实现 134
PASS BATCH-TABLE B03                            exit=0

node tools/verify-readers.mjs
FAIL ZERO-READER hits=16                        exit=1，全部B路径
```

完整测试命令：

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 432
ℹ pass 144
ℹ fail 288
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3282.1869
exit=1
```

Node在统计后继续打印失败栈，原始输出最后非空行为`}`；以上为其原样统计尾段，不将其改写成PASS。

**7．五项表态**

1. **功能完整：本轮账目验收未通过。**B7及169状态已纠正，但2处承载定位仍不能如实回查。
2. **模块化：**账目修订未新增依赖倒置；抽核生产入口与领域承载分层成立。受环境限制，本轮未取得全套测试通过证据。
3. **禁止补丁套补丁：**未发现本轮新增业务覆写、旁路或修缮迁移。
4. **禁止给不存在的东西加判定：**169已按零生产调用改判未实现；B02零读者噪声不计账目阻断。B9的通用字面匹配仍不足以证明业务承载。
5. **修改空间：**接受不重复添加37条分支标签；应修正fill中的2处权威定位后重生成派生表，无须修改产品实现。

**结论：FAIL / 1阻断（B9-r6-1，涉及seq10、161的承载定位）。一审观察1不阻断。**