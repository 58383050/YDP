M3_PLAN_SECOND_REVIEW: PASS/0

# B05 M3 施工方案二审增量 r6（v29 → v30）

## §1 资格、候选与实际差异（I1／I4）

本轮基线为 `artifacts/B05/m3-plan-second-review-r5.md` 的增量 `FAIL/1`，唯一阻断 M3S5-01；范围只判启动初始化整改、直接消费端及是否牵改基线，不重做41条全量审核。`P:Lx` 均指当前 `artifacts/B05/m3-plan.md:x`。一审 r30 同候选已增量通过（报告首行 `PASS/8`，§2无阻断、8条观察），不以它的结论替代下列核验。

| 身份 | 本轮独立核到的值 |
| --- | --- |
| v29 基线 | 464行、75557 B；SHA256 `4AB597FFE89BD64402B3EA886AB9D19740C7DE0E2D845FDEA75C6CA0000DBF59` |
| v30 开审候选 | 466个 LF（`wc -l`口径）、77083 B；SHA256 `DCF63D4EB5CD047D6D77BCBD3AEF6E480ABDF4D018FBF5BF6BA8EA9693A8FC81` |
| 对象一致性 | 候选字节数、SHA与派单及一审 r30 相同 |

### 1.1 I1：成立，无未申报实质改动

在 `D:/tmp/` 逆向撤销 v30 的申报改动，旧行取自本会话 r5 留存的实际差异文件；重建得到的 **v29完整SHA256与r5登记相等**，再做 `git diff --no-index --unified=1`。因此不是用相近行数、方案自洽或一审自报代替真实字节差异。脚本与差异均为本轮仓外取证，不是新增散文校验器。

```text
命令：node D:/tmp/b05-m3-sr6-diff.cjs
BASELINE_BYTES=75557
BASELINE_SHA256=4AB597FFE89BD64402B3EA886AB9D19740C7DE0E2D845FDEA75C6CA0000DBF59
BASELINE_IDENTITY=EXACT_SHA256_MATCH
CANDIDATE_BYTES=77083
CANDIDATE_LF_COUNT=466
CANDIDATE_NONEMPTY_LINES=390
CANDIDATE_SHA256=DCF63D4EB5CD047D6D77BCBD3AEF6E480ABDF4D018FBF5BF6BA8EA9693A8FC81
DIFF_HUNKS=6
DIFF_LINES=+8/-6
SEQ_115_IDENTICAL=true
SEQ_117_IDENTICAL=true
PARSER_NOTE_IDENTICAL=true
PARSER_CONTRACT_IDENTICAL=true
FREEZE_WAIVER_IDENTICAL=true
FILE_TABLE_4.1_COUNT=15 SAME_PATHS=true
FILE_TABLE_4.2_COUNT=14 SAME_PATHS=true
READONLY_PLAN_DIFF=PASS
```

总增1526 B、净增2行，实际6个差异区块全部逐项读完：

| 当前位置 | 实际变化 | 与申报关系 |
| --- | --- | --- |
| P:L1 | v29→v30 | 候选版本同步 |
| P:L7 | 追加 v30 修订史 | M3S5-01整改记录 |
| P:L137（§4.2增量表） | main 从 fire-and-forget 改为 await 初始化完成后才创建可交互根实例 | 申报1 |
| P:L342—344 | current块由1行初始化说明改为3行，明确完成次序及禁止旧时序 | 申报2，净增2行所在 |
| P:L363 | 生效合同先等待再建根，新增断言④ | 申报2 |
| P:L377 | §6行85同步启动完成次序及竞态验法 | 申报3 |

没有新文件归属、没有另加接口／队列／状态字段，也没有将页码或提示机制混入整改。完整差异：`D:/tmp/b05-m3-sr6-v29-v30.diff`。

### 1.2 I4：增量资格成立

适用 `ledger/README.md:131` 的**非代码对象适配**：本轮未新增判据、未改规则条目结构或状态取值；第④条断言检验的是原有 G91“自定义真实生效”，不是增加业务要求。§4.1／§4.2仍为15／14个文件，同一路径集合；load／save／resolve的签名、Promise结果与current结构未改。

await明确了既有加载调用的完成次序，没有新增公开入口、作用域或返回数据。即使将它称为“启动契约细化”，也不构成适配规则中的新增判据或改条目结构。因此无需把本轮作废转全量；终局仍按§6的链型另补全量二审。

## §2 M3S5-01红→绿复现（I2）

### 2.1 原件及整改落点

回读 `D:/tmp/b05-m3-obligations.md:7` 的seq85，再独立读 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:555/:558`（G-CAND-91）：

> 允许用户自定义已有操作的应用内快捷键

> 并允许冲突校验后的自定义

r5反例是：首次GET已读取旧A但未送达；根已可交互，用户保存B成功；旧GET回执再把current改回A。最高要求第1项不能以“有一次保存成功”替代消费端实际使用所保存配置。

本轮 P:L137、L342—344、L363、L377 都明确**首次初始化落定后再创建可交互根实例**；失败保持默认后也要继续创建。P:L39仍登记唯一current，L348—360保留同一load／save发布点及两个resolve消费方。修法落实在main启动接线与hotkeys加载职责，不靠在save函数里加“尚未初始化”的重复守卫。

### 2.2 亲跑方式与证据范围

命令：`node D:/tmp/b05-m3-sr6-probe.cjs`（exit=0）。这是**方案契约模型探针，不是尚未施工的hotkeys／组件产品测试**。真实服务端使用当前仓内 `createTaskRoutes`、`createUiPrefs`、`createHandler`，本机临时HTTP端口及内存SQLite，原处理器负责读取、校验、落库及回执；未伪造成功JSON、未替换全局fetch、未改仓内业务函数。

前端模型只有一个current闭包及一个整体替换点，与r5反例模型一致；v29/v30只比较启动是否等待加载再建根。测试中的根实例对象代表“设置生产调用方已建立”，其不存在时没有设置消费端发起保存。观察用的rootCreated／请求计数等仅属探针，不是给方案增加模块状态。**没有**给产品saveBindings另加初始化判定来把反例挡在另一处。

每次先用真实PUT保存A，首次GET由真实处理器读出A后扣住其响应；分别释放为成功、HTTP503或销毁连接造成网络失败。只有GET落定、加载Promise完成后，v30才创建根并由其设置入口保存B。B将list的Ctrl+A改为Ctrl+L、pageInput的ArrowUp改为PageUp。持久值再经原GET读取，两作用域同一事件对象直接验证新旧键处理结果。

```text
EVIDENCE_SCOPE=PLAN_CONTRACT_MODEL_REAL_HTTP_SQLITE_NOT_PRODUCT_COMPONENTS
V29-FIRE-AND-FORGET_SUCCESS_HELD={"rootCreated":true,"bootSettled":true,"loadFinished":false,"putDelta":0,"firstGetPending":1}
V29_SAVE_BEFORE_GET={"status":200,"newKeys":{"list":true,"pageInput":true}}
V29_RED={"currentIsA":true,"persistedIsB":true,"newKeys":{"list":false,"pageInput":false},"bootGateFails":true}
V30-AWAIT_SUCCESS_HELD={"rootCreated":false,"bootSettled":false,"loadFinished":false,"putDelta":0,"firstGetPending":1}
V30_SUCCESS_GREEN={"load":{"ok":true,"source":"stored"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
V30_SUCCESS_SAVE_REGRESSION={"conflictRejected":true,"conflictPutDelta":0,"httpFailure":503,"currentUnchanged":true}
V30_SUCCESS_RESTART={"source":"stored","currentIsB":true,"newKeys":{"list":true,"pageInput":true}}
V30-AWAIT_HTTP-503_HELD={"rootCreated":false,"bootSettled":false,"loadFinished":false,"putDelta":0,"firstGetPending":1}
V30_HTTP-503_GREEN={"load":{"ok":false,"source":"default"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
V30_HTTP-503_SAVE_REGRESSION={"conflictRejected":true,"conflictPutDelta":0,"httpFailure":503,"currentUnchanged":true}
V30_HTTP-503_RESTART={"source":"stored","currentIsB":true,"newKeys":{"list":true,"pageInput":true}}
V30-AWAIT_NETWORK-ABORT_HELD={"rootCreated":false,"bootSettled":false,"loadFinished":false,"putDelta":0,"firstGetPending":1}
V30_NETWORK-ABORT_GREEN={"load":{"ok":false,"source":"default"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
V30_NETWORK-ABORT_SAVE_REGRESSION={"conflictRejected":true,"conflictPutDelta":0,"httpFailure":503,"currentUnchanged":true}
V30_NETWORK-ABORT_RESTART={"source":"stored","currentIsB":true,"newKeys":{"list":true,"pageInput":true}}
DEFAULT_BINDINGS_MUTATED=false
BOOT_VARIANTS=4 BASELINE_RED=1 CANDIDATE_GREEN=3 ASSERTIONS=PASS
```

基线红是有意复现的错误终态，不计候选失败。候选三条启动路径均证明：扣住首次GET期间根不存在、启动未完成、PUT增量0；首次加载落定后建根，保存B得到200，current与持久值均为B，新键true、旧键false。冲突没有发PUT，保存503不改current，重新启动仍读回B。

### 2.3 结论

**M3S5-01已闭合，I2通过。** 当前生产消费合同具有严格顺序：`首次加载完成/失败落定 → 创建根 → 设置发起保存 → 成功发布B`。原反例要求的“保存B早于首次加载落定”已失去产生它的消费方；不是旧请求到达后再用序号／回退覆盖一次。

在测试中越过根直接调用未暴露给用户的保存函数，不能作为仍可达的生产反例，否则是在上层已经保证的先后关系之后再要求重复校验。断言④可通过“GET未决时根0／PUT0；GET落定后根1，保存时首次GET在途0”验出；把await改回fire-and-forget，这个根未创建断言立即变红，前面的v29对照已亲跑证实。

## §3 改动面消费端及下游引用（I3）

**I3通过。** 依 `ledger/README.md:131` 的非代码适配，逐核改动段的下游状态表、文件表、调用合同及断言。以下是具名的生产调用合同，不以“模型测试能调用”冒充生产消费者已经存在。

| 面 | 当前合同与引用 | 消费端反证／核验 |
| --- | --- | --- |
| web/main启动 | P:L137调用一次 `await initBindings()`，完成后才建根；P:L342—344／L363／L377均同步 | 成功／HTTP失败／网络失败未决时根均0；落定后根1。没有将await改放到设置第一次保存时，也没有新增后台加载入口。 |
| hotkeys加载 | P:L348保留 `loadBindings() -> Promise<{ok,source}>`，L342仍注明init=load；唯一current登记在L39／L89／L341 | 成功装入真实A，失败保留默认；load的Promise落定才允许main继续，避免只等待响应头而不等读取／发布完成。 |
| 保存发布点 | P:L350—352保留验证→PUT→成功同一写点发布，调用方SettingsDialog在L39／L89／L96 | 三条启动路径后保存B均200；冲突PUT增量0，保存503后current不变。没把修法变成第二写点或第二缓存。 |
| PanelList | P:L138及L353—357：根keydown只经 `resolveKey('list',event)` 消费current | 保存B后同一Ctrl+L事件true，旧Ctrl+A false；未让组件保存独立绑定表。鼠标Shift/Ctrl与锚点分流保持r5合同。 |
| PageInput | P:L85及L353—357：输入框经 `resolveKey('pageInput',event)` 消费current | 保存B后同一PageUp事件true，旧ArrowUp false。没有为初始化另加输入校验或页码默认值。 |
| §6行85 | P:L377的启动前提与P:L137／L363一致，①—③仍保留，新增④ | 根未创建是可观察的产生端反证；两个scope、重启恢复、冲突／失败分支均有本轮亲跑，不只断言Promise存在。 |
| 既有持久读写面 | `prefs.js:12/:14—21/:59—74`，`crawl/task-routes.js:46—64`，`crawl/ui-prefs.js:6—15` | 本轮亲自读取这些支撑并经原HTTP处理器运行；偏好键仍为waterfall_hotkeys，没新增端点或存储写者。 |

接口并未要求消费方读写hotkeys内部字段；探针的 `inspectForProbe` 是仓外观察手段，不是方案导出。正式可运行断言可用两个resolveKey的响应和真实GET持久值观测，不需要给产品加一个零消费者getter。`firstGetPending` 等计数同样只在测试夹具中观察实际在途，不登记为新产品状态。

## §4 沿用清单与观察（不阻断）

### 4.1 差异以外沿用r5结论

| 沿用项 | 本轮核对与承接 |
| --- | --- |
| M3S4-01的持有／发布／读取归属 | P:L39／L89／L131及load／save／resolve主体逐字未改；唯一残留的启动问题本轮已闭合。DEFAULT_BINDINGS与current仍分别承担默认事实／有效事实。 |
| M3S4-02删scrollResetSeq | P:L33和L131未变；完整差异未增加该字段、序号、写点或第二重置监听。原enter／reveal＋shouldResetScroll路径沿用。 |
| 页码v26—v28成果 | P:L123、L191—210、§6行117（现L389）逐字节相同；empty产生规则、整串ASCII白名单、阶段二有界转换、合法大数交服务端夹取未改。 |
| seq115裁决与防回潮 | P:L241—243及§6行115（现L387）逐字节相同，义务表裁决注记仍在；122-a保留、122-b豁免／终局不涉及，未复活count端点或提示比对。 |
| 其他seq85段与既有断言 | Shift/Ctrl真实click、Space、锚点、范围、逐条写入及瀑布流不多选均未改；新增内容只在同一行的启动生效段。 |
| 退出、主题、七项表及文件归属 | 不在本轮实际6个差异区块内；文件路径集合、既有scope及状态结构不变，沿用基线，不再展开全量审核。 |
| 原观察 | r5的加载双名／“唯一写点之一”、冲突作用域观察及r4沿用观察继续按原等级；不以本轮修启动时序为由扩修它们。 |

上表“沿用”只回答差异未牵改，不虚称本轮重新跑了41行或未施工组件的产品测试。r5的唯一阻断已经亲跑重新判定，未被作为沿用项直接免审。

### 4.2 本轮观察及一审r30观察的独立判定

**O-01｜P:L347“不阻塞”的措辞残留：非阻断。** 该句位于“无记录／请求失败→保持默认并照常启动”分支，可以解释为**失败不阻止最终启动**；词语本身不够准确，但P:L137、L342—344、L363、L377已明确首次加载必须落定后建根，且禁止fire-and-forget，不能按该括注绕过明确的完成顺序。三条亲跑启动路径也验证“先落定再建根”，故没有形成必须实现错误逻辑的合同冲突。可在后续记录修订中将其写清为“失败不阻止启动”；本轮不因此新增超时、重试或第二回退规则，也不要求先改一轮文风才PASS。

**O-02｜P:L363／L377“迟到首次加载不得回滚B”的末句：非阻断。** await合同下第一次保存前首次加载已经全部落定，末句是顺序保证的结果，不是要求生产代码实现一个不可达的迟到分支。真正可运行的④前半段——扣住GET时根0、PUT0，落定后根1、保存B且首次GET在途0——已证明该结果。测试应验证这个产生端顺序；无需伪造同一个已落定Promise再次发布、也无需在产品load/save中新增版本号或“已初始化”守卫。此处没有新增不可达生产判定，故不占最高要求第4项阻断。

| 一审r30其余观察 | 本轮处置 |
| --- | --- |
| O-03冲突作用域、O-04加载双名／写点措辞 | 对应r5的两条既有观察，未被本轮牵改；scope默认事实能支持单域冲突比较，加载“=loadBindings”的指向保留。不虚判为已有第二实现或无读者导出。 |
| O-05字面向量、O-06十六位边界、O-07空串提交反馈 | 页码合同逐字未变，按r5基线承接施工验法；没有借本轮启动整改重判解析或追加新的功能阻断。 |
| O-08文风 | 非功能／结构缺陷，不阻断。 |

**本轮阻断：无。** 未发现本次差异引入新零消费者公开面、重复业务实现、不可达生产分支或第二份绑定状态。

## §5 五项逐条表态

下表是本轮增量范围内的判定，差异之外按§4沿用，不替代终局41条全量审核。

| 最高要求 | 判 | 依据 |
| --- | --- | --- |
| 1 功能完整 | 成立 | G91的有效改键链保持单一真实消费；首次加载、保存的次序已从反例红转绿，三种初始化结果后保存／冲突／失败／重启均有本轮模型＋真实HTTP/SQLite证据。seq覆盖、归属及豁免未改。 |
| 2 模块化 | 成立 | **接口依赖**：main等待既有Promise，组件只调resolve／save，不碰内部current。**单一职责**：main组织启动，hotkeys管配置加载与生效，修法没有扩散至两个组件。**组合优先**：差异没有新增extends或继承，保留既有调用／注入。**状态纪律**：current持有者及表结构不变，await是局部执行次序，未新增模块级状态。**20KB**：无新增文件，原文件归属／预拆安排及main≈3650 B声明未变，当前代码超限count=0，钩子LIMIT=20000。未施工文件不冒称已有实测字节。 |
| 3 禁止补丁套补丁 | 成立 | 消除产生竞态的调用顺序，不是等待旧GET到来后再覆盖回来；同一current替换点、同一偏好端点，无新增兼容层或旁路。 |
| 4 禁止给不存在东西加判定 | 成立 | 既有main加载入口、SettingsDialog保存及两个解析scope均有消费；未增加“保存前再检查初始化”或“迟到再判版本”的第二守卫。O-02是不变量说明，不是新不可达代码分支。 |
| 5 修改空间 | 成立 | 改动集中于启动完成合同的几处引用，事实持有者与存储结构不变；没有新副本／队列／计时器，也没有牵动页码、主题及退出。 |

## §6 自检、身份收尾与结论

本轮只写新的 `artifacts/B05/m3-plan-second-review-r6.md`，取证文件仅写 `D:/tmp/`。未改产品代码、测试、ledger、方案或既有报告，未提交、checkout、stash、调整阈值或使用--no-verify；未运行会产生仓内构建／截图产物的产品gate。验证范围为上文方案合同，不以M2旧gate结果冒充M3施工证据。

可重跑证据：

- `D:/tmp/b05-m3-sr6-diff.cjs`／`diff.txt`：v29精确重建、实际差异及未改区核对；脚本SHA256为 `89ABFF2161C15BF0B9B0D3D37B38B377377635FDCB1FF996F985E2FCA9371996`。
- `D:/tmp/b05-m3-sr6-v29-reconstructed.md`／`v29-v30.diff`：基线与完整差异。
- `D:/tmp/b05-m3-sr6-probe.cjs`／`probe.txt`：真实端点与SQLite下的v29红、v30成功／HTTP失败／网络失败绿；脚本SHA256为 `70601B692C4124892AC46CBA1A8B709F28AB223549B578035D1DC665357C1FD1`。

上述路径的`diff.txt`、`probe.txt`等沿用同一文件名前缀`b05-m3-sr6-`。临时脚本只用于本轮取证，没有安装为产品导出、测试或新的机检工具。

```text
命令：'PLAN_BYTES='+((Get-Item artifacts/B05/m3-plan.md).Length)
命令：'PLAN_SHA256='+((Get-FileHash -LiteralPath artifacts/B05/m3-plan.md -Algorithm SHA256).Hash)
PLAN_BYTES=77083
PLAN_SHA256=DCF63D4EB5CD047D6D77BCBD3AEF6E480ABDF4D018FBF5BF6BA8EA9693A8FC81
开审、收尾及派单候选一致。

代码后缀：.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html
$codeExt='.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
命令：$over=@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $codeExt -contains $_.Extension })
命令：'CODE_COUNT='+$over.Count
CODE_COUNT=0
LIMIT=20000

本轮开审／收尾保护集：src,tests,ledger,tools,sources，按FullName排序并汇总各文件SHA256
PROTECTED_FILES=424
PROTECTED_SHA256=3BEF79027DB69AEA89FDAB140E07F699BBC663FCCECD9160525480C521415CD2
本轮开审与收尾一致。
```

**I1、I2、I3、I4均通过；M3S5-01已闭合。新增阻断0，观察单列且不计入阻断数。**

结论：**M3_PLAN_SECOND_REVIEW: PASS/0**。这是增量通过；**终局收口仍须二审全量PASS，届时才可派M3施工**。本轮基线为“增量r5 FAIL/1”，不套用“全量FAIL/1直接复跑全量”的例外；后续全量若FAIL数恰为1，按用户2026-11-16新裁定，整改后直接再跑二审全量、跳过一审增量→二审增量，直到全量PASS。

M3_PLAN_SECOND_REVIEW: PASS/0
