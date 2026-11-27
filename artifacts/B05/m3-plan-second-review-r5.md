M3_PLAN_SECOND_REVIEW: FAIL/1

# B05 M3 施工方案二审增量 r5（v28 → v29）

## §1 基线、候选与改动完备性（I1／I4）

本轮只复核二审全量 r4 的 M3S4-01／M3S4-02、整改差异及其直接消费面，不重审 41 条全表，不回填 G 行，不重开 M2。判据回 `AGENTS.md` 最高要求及原件。下文 `P:Lx` 均指当前 `artifacts/B05/m3-plan.md:x`。

| 身份 | 独立核到的值 |
| --- | --- |
| 基线 | 二审全量 r4，`artifacts/B05/m3-plan-second-review-r4.md:1`，`FAIL/2`；v28，449 行，71482 B |
| 基线 SHA256 | `2F31C4F10CE6836D7FA0E8E7D24E348F64E81207642ED27E45C2A667D9E951DE` |
| 候选开审 | v29，464 行，75557 B |
| 候选 SHA256 | `4AB597FFE89BD64402B3EA886AB9D19740C7DE0E2D845FDEA75C6CA0000DBF59`，与本轮派单一致 |
| 一审入口 | `m3-plan-first-review-r29.md` 同一候选、增量 `PASS/7`，其 §2 为零阻断，7 是观察数；该结论只作对照 |

**I1：成立。** 本轮没有把一审自报差异当依据。用候选逆向撤销申报改动，旧行取自上轮保留的 v25 原样快照（相关行在 v25→v28 未变），重建出的 v28 **完整 SHA256 与 r4 登记完全相等**后，才执行 `git diff --no-index --unified=1`。重建、差异和探针均仅落 `D:/tmp/`；未使用禁读 tag、旧工程或旧补丁链。

```text
命令：node D:/tmp/b05-m3-sr5-diff.cjs
RECONSTRUCTED_V28_BYTES=71482
RECONSTRUCTED_V28_SHA256=2F31C4F10CE6836D7FA0E8E7D24E348F64E81207642ED27E45C2A667D9E951DE
CANDIDATE_BYTES=75557
CANDIDATE_SHA256=4AB597FFE89BD64402B3EA886AB9D19740C7DE0E2D845FDEA75C6CA0000DBF59
DIFF_HUNKS=9
DIFF_LINES=+25/-10 NET=15
SEQ_115_IDENTICAL=true
SEQ_117_IDENTICAL=true
PARSER_FILE_NOTE_IDENTICAL=true
PARSER_CONTRACT_IDENTICAL=true
WAIVER_AND_FREEZE_IDENTICAL=true
FILE_TABLE_4.1_BASELINE=15 CANDIDATE=15 SAME_PATHS=true
FILE_TABLE_4.2_BASELINE=14 CANDIDATE=14 SAME_PATHS=true
BASELINE_IDENTITY=EXACT_SHA256_MATCH
```

实际差异共 +4075 B；完整差异文件 `D:/tmp/b05-m3-sr5-v28-v29.diff`。9 个区块逐一核到如下，没有未申报的实质改动：

| 候选位置 | 实际变化 | 归属 |
| --- | --- | --- |
| P:L1 | v28 → v29 | 身份 |
| P:L7 | 追加 v29 修订史 | 两项整改的记录 |
| P:L33 | shell 只留 topbarHidden，删除滚动序号的声明并说明既有重置路径 | M3S4-02 |
| P:L39 | 增 current 唯一持有者、读写方与既有偏好键 | M3S4-01 |
| P:L89 | hotkeys 文件职责及具名消费方扩明 | M3S4-01 |
| P:L131 | store 不再声明 scrollResetSeq，并明确不存键位副本 | 两项整改 |
| P:L137 | main 启动接入 initBindings，估算 3560 → 3650 B；**明确 fire-and-forget** | M3S4-01；本轮阻断发生于此 |
| P:L341—361 | 初始化／保存／解析 current 的接口及生效合同，净增14行 | M3S4-01 |
| P:L375 | seq85 增立即生效、重启恢复、冲突／失败不改配置三断言 | M3S4-01 |

**I4：增量资格成立。** 按 `ledger/README.md:130` 的非代码对象适配，本轮没有新增判据、改变规则条目结构或状态取值；seq 集及表格结构不变，§4.1／§4.2 文件路径集合仍是 15／14。`current` 是登记一个原缺失事实的持有者，`initBindings` 是对既有加载职责明确启动入口，均属于上轮指定修法②的范围，一审 r29 已审其调用及发布面。本结论不谎称候选文字中没有新增调用名或持有者。此次新增启动时序问题可在该整改差异内判定，无须转全量才可指出。

## §2 两条原阻断逐条复核与自跑证据（I2）

本节是**方案契约验证**。`hotkeys.js`／新组件尚未施工，不能将仓外模型运行写成产品通过。自跑脚本 `D:/tmp/b05-m3-sr5-probe.cjs` 使用真实 `createTaskRoutes`、`createUiPrefs`、`createHandler`，监听本机临时端口、使用内存 SQLite；初始化与保存确实经既有 GET／PUT `/api/ui-prefs/waterfall_hotkeys`。前端部分按方案合同用一个闭包 current 和一个整体替换点建模，两个作用域通过 resolveKey 读取，未修改产品文件。探针中的动作名称是本地测试标识，不是新增产品数据规范。

### 2.1 M3S4-01：持有／发布／读取合同已补，整体闭合仍受本轮启动竞态阻断

上轮红态是：配置 A、B 都能落库，但 `resolveKey(scope,event)` 无配置入参，方案又没有有效配置的持有者及发布链，不能证明同一事件会随改键改变响应。

当前逐项核到：

| 要求 | 当前方案及独立核验 | 判 |
| --- | --- | --- |
| 有效配置持有者 | P:L39／L89／L341 明确 hotkeys 内 current，组件／store 不持副本；DEFAULT_BINDINGS 保留默认事实 | 原缺口已补 |
| 初始化 | P:L137／L342—347 声明 main 创建根实例前调用一次；GET 沿既有键与端点，无记录／失败保持默认 | 入口已补；完成次序见 §3 |
| 保存发布 | P:L348—350：冲突校验→PUT→成功回执在同一写点整体替换；失败不改 | 正常与失败分支均能按合同运行 |
| 解析消费 | P:L351—355 显式读 current；PanelList/list、PageInput/pageInput 两条具名 keydown，非依赖默认表的静态解析 | 原缺口已补 |
| 验法 | P:L361／L375：新键生效旧键失效／重启恢复／冲突与失败不改配置 | 三类可运行，但尚漏启动 GET 与保存相交错 |

真实现存支撑核对：`src/server/waterfall/prefs.js:12/:14—21/:59—74` 的键白名单与值规范化、`src/server/crawl/task-routes.js:46—64` 的 GET／PUT、`src/server/crawl/ui-prefs.js:6—15` 的唯一表写者均存在。不是靠新增偏好端点补缺。

```text
命令：node D:/tmp/b05-m3-sr5-probe.cjs
EVIDENCE_SCOPE=PLAN_CONTRACT_MODEL_WITH_REAL_HTTP_SQLITE_NOT_PRODUCT_HOTKEYS_TEST
NO_RECORD={"result":{"ok":true,"source":"default"},"defaultsUnchanged":true}
SAME_EVENTS_A_TO_B={"before":{"list":false,"pageInput":false},"after":{"list":true,"pageInput":true},"oldAfter":{"list":false,"pageInput":false},"save":{"ok":true,"status":200},"persistedMatches":true}
RESTART={"result":{"ok":true,"source":"stored"},"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
CONFLICT={"result":{"ok":false,"conflict":"pageInput.prev"},"putDelta":0,"currentUnchanged":true}
FAILED_SAVE={"result":{"ok":false,"status":503},"currentUnchanged":true,"persistedUnchanged":true}
```

配置 A 使用 list 的 Ctrl+A、pageInput 的 ArrowUp，配置 B 分别改为 Ctrl+L、PageUp。每个作用域使用同一个事件对象比较 A／B 的响应，并验证旧键均不再处理；重启重新加载真实持久值；作用域内冲突没有发 PUT。503 由探针 HTTP 失败注入产生，其余成功读写走原处理器和真实 SQLite；未将假数据库或假持久化当证据。

**判：原有静态归属及正常消费缺口已修；整体改键生效尚不能判闭合。** 新引入的启动加载时序仍能把成功保存结果覆盖，唯一阻断计 M3S5-01（§3），不将它与旧编号重复计数。

### 2.2 M3S4-02：已闭合

上轮红态是在 P:v28:L33／L130 新声明 scrollResetSeq，但已给出的 enter／reveal／render 合同及 shouldResetScroll 不消费该序号。当前 P:L131 已只声明 topbarHidden，P:L33 仅为删除说明；全文另一次命中在 L7 历史记述。两处都不是活字段、读取或写入。P:L163—167 的纯谓词和 P:L174—175／§6 L397 的重显／普通渲染断言仍在，TopBarActions（P:L83）承担真实横向滚动消费；没有另造序号或第二监听。

```text
命令：rg -n "scrollResetSeq" artifacts/B05/m3-plan.md
命中行：7（修订史）、33（已删声明与替代路径）；活字段声明 0。

命令：node D:/tmp/b05-m3-sr5-probe.cjs
SCROLL_RESET={"remainingLines":[7,33],"activeDeclarations":0,"predicateCases":7,"enter":0,"render":73,"reveal":0,"sharedCounter":false}
PROBE_ASSERTIONS=PASS EXPECTED_RACE_REPRODUCED=true
```

7 组手写输入覆盖 enter、真正 false→true 的 reveal、未反转的 reveal 与普通 render；消费模型从 scrollLeft=88 进入归0，用户滚到73后普通渲染保持73，再次重显归0。验证的是方案已声明事件→纯谓词→消费点的可实行性，没有把它称作已建组件的 E2E。

**I2 汇总：M3S4-02 绿；M3S4-01 原缺口正常路径绿，但新增启动交错红，因此 I2 未整体通过。**

## §3 唯一阻断：M3S5-01，启动 GET 迟到覆盖已成功保存的有效绑定

**【方案位置】** P:L137 明定在创建根实例前调用 `initBindings()`，但采用 **fire-and-forget**；P:L342—347 明定 GET 有记录便整体替换 current，没有等待或与保存互斥的契约。P:L349 又明定成功 PUT 更新同一个 current。P:L361／L375 宣称保存后新键生效、旧键失效，却只列三个顺序执行的用例。

**【原件义务】** seq85／G-CAND-91，`D:/tmp/b05-m3-obligations.md:7`；独立回读 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:555`（ID）及 **`:558`（rule 原文）**：

> 允许用户自定义已有操作的应用内快捷键

> 并允许冲突校验后的自定义

这要求自定义配置真实用于操作响应，而不是保存成功后被无关旧读响应恢复为另一配置。该问题冲突最高要求 **第1项“功能完整”**；仅计一个功能阻断，不因异步问题额外捏造第3／4项重复阻断。

**【现存代码事实】** 原 GET 在 `src/server/crawl/task-routes.js:46—51` 读取当时的 `prefs.get(key)`，PUT 在同文件 `:54—64` 写入并回执，`createUiPrefs` 是实际表读写器。GET 的读取与响应送达并非不可分割。服务端没有、也不应新增“替前端撤销旧 GET”的机制。新 hotkeys 尚未施工，因此这里阻断的是 v29 **已经写定的不安全启动合同**，不是将探针模型伪称为现存界面 Bug。

**【我的反证与原文】** 同一真实端点先保存 A；开始启动 GET，等原处理器已读取 A 后仅扣住其响应发送；按 P:L137 的 fire-and-forget 允许根实例进入可操作期；设置保存 B，真实 PUT 200、两作用域新键立即生效；释放旧 GET 回执。没有伪造 GET／PUT 的 JSON、没有替换全局 fetch、没有改仓内业务函数。唯一延迟在探针的 HTTP 响应交付层，SQLite 和偏好处理器始终为真实实现。

```text
命令：node D:/tmp/b05-m3-sr5-probe.cjs
RACE_BEFORE_RELEASE={"rootCreated":true,"getCapturedA":true,"save":{"ok":true,"status":200},"newKeys":{"list":true,"pageInput":true}}
RACE_AFTER_RELEASE={"currentIsA":true,"persistedIsB":true,"newKeys":{"list":false,"pageInput":false},"oldKeys":{"list":true,"pageInput":true},"currentMatchesPersisted":false}
AWAIT_BEFORE_ROOT_CONTROL={"save":{"ok":true,"status":200},"newKeys":{"list":true,"pageInput":true},"currentMatchesPersisted":true}
DEFAULT_BINDINGS_MUTATED=false
PROBE_ASSERTIONS=PASS EXPECTED_RACE_REPRODUCED=true
```

探针 exit=0 表示其断言成功验证了**预期的错误终态**，不表示候选业务通过。关键交错代码如下（完整可执行脚本在 `D:/tmp/b05-m3-sr5-probe.cjs`）：

```js
const bootPromise = concurrent.initBindings(); // 不等待，按 P:L137
const rootCreated = true;
await gate.captured.promise;                   // 原 GET 已经读到 A
await concurrent.saveBindings(savedB);         // 原 PUT 200，current=B
gate.release.resolve();                       // 仅释放那一份旧 GET
await bootPromise;                            // 按加载合同，current=A
const durable = await persisted();            // 再 GET，数据库仍为 B
```

**【后果】** 保存反馈成功后，已验证的新键在两个消费方均失效，旧键重新触发；有效配置与持久配置分叉，重启又恢复 B。没有后续编辑、没有改作用域、没有非法配置即可发生。网络响应可被调度延后，“窗口极短”不能排除可达路径；把测试写成先 `await initBindings` 会避开生产合同的 fire-and-forget，不能证明生产合同正确。

**【最小修法边界】** 留在既有 `web/main.js` 启动接线与 `hotkeys.js` 加载职责：将 P:L137 的 fire-and-forget 改成**等待这一次初始化完成（成功载入或失败保持默认）后再创建可交互的根实例**，使设置保存不可能早于未完成的首次加载；同步 P:L342—347／L361 及 §6 行85 的完成次序。增加“扣住首次 GET、不得在其完成前进入可保存设置的交互期；释放／失败后正常启动，随后保存 B，迟到加载不能回滚 B”的可运行判据。上面的等待启动对照已给出没有新增队列、时间戳或第二绑定状态的修法可行性；本审核不代写产品代码。

**与一审及旧观察的关系：** 一审 r29 的 O-03 提到了同一时序，本轮不采信其“不阻断”理由，依据是上述独立真实读写交错及 G91 功能后果；并非以它曾写“观察”决定等级。本条也不是重开 r4 O-02 的主题异步启动观察：旧主题合同未写死不安全完成顺序，此次 **v29 新增 P:L137 明定 fire-and-forget，与无条件加载替换组合成了可执行反例**。只改文风或把顺序测试继续 await 不构成修复。

## §4 改动面消费端核对（I3）

按非代码对象适配，逐核改动段的下游文件表、接口表、状态表及 §6 验法，不要求尚未施工的组件已有 import。计划内的调用必须具名、数据必须有唯一来路。

| 改动的事实／接口 | 生产／写入与具名消费端 | 反证及判定 |
| --- | --- | --- |
| current／DEFAULT_BINDINGS | P:L39／L89／L341：hotkeys 内唯一 current；默认表初值，成功加载或保存经同一替换点发布 | 单独的默认事实与当前有效事实有不同职责，不是两份可变绑定；探针 `DEFAULT_BINDINGS_MUTATED=false`。无组件或 store 副本安排。启动发布顺序仍红，见唯一阻断。 |
| initBindings（=loadBindings） | P:L137 唯一启动调用点 web/main；P:L342 将两个名称指为同一加载本体；GET 使用既有端点 | 消费方存在；Promise 可用于启动完成。不是因为模型测试能调用就认定有生产读者。命名双称列观察，不据此强制新增一个包装器或两个导出。 |
| saveBindings(v) | P:L39／L89／L96：SettingsDialog；P:L348—350：校冲突后 PUT 成功才整体发布 | 同事件 A/B 行为分叉，冲突 PUT 增量0；503 后 current 与持久值均不变。PUT 成功必须来自既有真实写面，未改协议。 |
| validateBinding(action,key,current) | P:L348—350／L357—358：saveBindings 使用，输入为唯一有效配置 | 有真实内部调用；服务端 `validatePrefValue` 管键值形状，前端本函数管键位冲突，是不同规则，不构成重复校验。冲突作用域说明列观察。 |
| resolveKey('list',event) | P:L138／L351—355：PanelList 根 keydown 消费 current，成功处理再走现有选择链 | A→B 时同一 Ctrl+L 事件 false→true；保存后 Ctrl+A 为 false；没有固定默认表的第二解析实现。 |
| resolveKey('pageInput',event) | P:L85／L351—355：PageInput 输入框 keydown 消费 current，提交链仍见 P:L211—246 | A→B 时同一 PageUp 事件 false→true；旧 ArrowUp false。未新开 preview／waterfall 空作用域；鼠标 Shift/Ctrl 固定语义未被改键合同误改。 |
| scrollResetSeq 删除 | P:L33／L131 删除；P:L83 的 TopBarActions 消费 P:L163—167 的事件谓词，P:L175／L397 验重显行为 | 活字段0；enter/reveal/render 7组及滚动值反证通过，未留下无人读取的 setter／序号。 |

**I3：正常消费、失败分支及下游交叉引用均能闭环；启动交错不能通过。** 不因多节重复描述同一合同而认定存在多个实现，也不将同一竞态在 I2／I3／§3 重复计阻断。一审 r29 的整体“可交施工”与本轮独立结果有冲突，后续应以新整改及审核承接；不改写其既有报告以消除差异。

## §5 未牵改项与观察（不占阻断数）

### 5.1 原件、页码及豁免回归

P:L123 的两阶段说明、P:L191—210 的解析合同及 §6 行117（P:L387）与 v28 **逐字节相同**；完整差异没有触及它们。整串 ASCII 白名单、空串→empty、全零 invalid、前导零、overflow 交服务端夹取，均未被换回原黑名单或大数拒收。没有为热键初始化另加页码校验器。

seq115 的义务表裁决注记仍在，P:L241—243／§6 行115（P:L385）的 122-a 保留、122-b 豁免与终局“不涉及”口径一致，防回潮条款仍在。`updateHint`／`frozenTotal`／`count()`／`/api/waterfall/count`／`onCrawlChanged` 的机制删除未被本轮变更逆转；历史 L7 不当活引用。本轮不以“缺提示”阻断，也不把下载态等已归属事项扩回 M3。

r4 的观察逐项与差异对照：

| 原观察 | 本轮独立复核与处置 |
| --- | --- |
| O-01 seekTo 两入口 | P:L211—239 未变；保留消费/追加接缝施工验法，未新增第二请求实现。仍观察。 |
| O-02 主题异步启动 | 主题持有者与加载段未变，仍由施工明确启动完成接线；不据它强迫本轮改主题。与新明定的热键 fire-and-forget 分开判。 |
| O-03 批量部分失败后的界面刷新 | panel-selection／ArtistPanel 原合同未变，未禁止失败后按真实状态刷新。仍观察。 |
| O-04 16位边界及空串编辑／提交反馈 | 三处解析合同未变，未把空串可编辑改成可提交；保留边界向量的施工验法要求。没有把旧观察升为新阻断。 |
| O-05 scroll-visibility 归属／AppBar 收尾 | 既有职责与 scoped `--untracked -- src tests tools` 检索未动，未扩删历史报告或 Vuetify 组件。 |
| O-06 Esc 层级 | P:L240／L245—246 未变，未增加全局退出路径。 |
| O-07 recover 承载 | 退出／恢复协议未变，未将队列单点冒充全部恢复生产者。 |
| O-08 EventSource 返回值 | panel-stream 的唯一实例／处理器登记与重建重放合同未变，消费方未被允许持私有副本。 |
| O-09 历史文件名／报告计数 | 本轮未改旧报告；历史记录差异不作功能或结构阻断。 |

### 5.2 本轮非阻断观察

**O-01（P:L346—347／L89／L349）：** `initBindings` 与 `loadBindings` 写明为同一件加载职责，但前者是启动调用名、后者列函数签名；“同一写点”与“唯一写点之一”也并存。结合 L342 的“=loadBindings”足以恢复单一本体、整体替换的意图，不能据此断言已有两个零消费函数或两套实现。施工时保持一个生产加载入口、一个当前配置持有者；无需为了文字专门另造导出包装器。此项不占第3／4项阻断。

**O-02（P:L333—335／L357—358）：** 默认表在 list、pageInput 均有 Ctrl+A；合法性可由作用域恢复，不能把它们当同一作用域冲突。本轮探针按 scope 校冲突，不把“所有作用域全局互斥”偷偷当规则。现合同未明写冲突域粒度，施工用同域冲突／跨域同键两组用例承接。方案未要求错误的全局冲突算法，因此不以这一省略阻断。

一审 r29 的 O-04／O-05／O-06 属上述旧解析验法观察，未被本次差异违规处理；O-07 为文风，不计阻断。一审 O-03 已由本轮独立反证升为 §3 唯一阻断，不留在“非阻断观察”中重复挂账。

## §6 五项逐条表态、只读自检与结论

| 最高要求 | 本轮增量判定 | 依据 |
| --- | --- | --- |
| 1 功能完整 | **不成立** | seq85 的有效改键合同虽然补上持有／发布／消费，但 P:L137 与 L342—349 的新启动时序能撤回成功保存的生效结果。真实端点读写的交错反证见 §3。M3S4-02 已闭；缺提示不计问题。 |
| 2 模块化（四子条及20KB） | 本轮改动成立 | **依赖接口**：main 调加载入口、组件调 resolveKey／saveBindings，不准碰模块私有 current；既有 prefs 公共读写协议未改。**单一职责**：hotkeys 管应用键位的加载、生效、解析及冲突；main 负责启动接线，未分散至组件。**组合**：差异未新增 extends，既有注入／事件未改。**状态纪律**：current 已登记唯一持有者，默认表不改写，scrollResetSeq 删除；没有新队列或未登记模块状态。**体积**：现有 web/main.js 实测3519 B，方案≈3650 B；ArtistPanel 实测18700 B、原≤650 B增量仍在，≤19350 B；PanelList 实测7361 B、原≈10 KB仍在；server/main.js 实测19923 B、既定装配下沉2371 B方案未动。新建文件集合不变、职责未扩成其他业务，钩子 LIMIT=20000 未变。尚未施工文件不虚报实测大小。 |
| 3 禁止补丁套补丁 | 本轮未发现违反 | current 管有效绑定，DEFAULT_BINDINGS 管默认事实；服务器形状校验与客户端冲突校验不同。两个消费端共用同一解析，未改成组件补默认、覆盖默认表或第二写面。启动竞态按功能后果计1条，不把时序错误凭空说成已有两套业务规则。 |
| 4 禁止给不存在东西加判定 | 本轮改动成立 | init／load 是同一已具名启动职责，save、validate、两 scope 解析有消费；不存在新增端点。scrollResetSeq 的活声明／调用均0，既有事件谓词仍消费。空 preview 分支未复活，解析或 seq115 没有新防护／回退。O-01 双名在施工时维持单入口，不要求新增无消费者包装函数。 |
| 5 修改空间 | 本轮未发现违反 | 绑定事实在一个模块由同一发布点维护，默认表不随保存改写；组件／store 不存副本。重置从既有事件导出，不加第二计数器。两项整改没有牵改页码／豁免／退出等无关合同；修正启动顺序可留在现有两个职责中完成，不需要散布兼容层。 |

因此**五项未同时成立，不能交施工**。只有 §3 的 M3S5-01 计入阻断数；§5.2 两条观察及原观察沿用均不占数。

本轮使用 `prove-it` 的证据复核原则：命令亲跑、失败终态亲自断言、明确方案模型与产品实现的界线。没有将尚未施工的组件拿现有 M2 测试冒充通过；未运行会生成仓内截图／构建产物的产品 gate，未新增仓内测试或散文机检工具。本次只读方案审核也没有可截图的已实现界面变化。证据文件在 `D:/tmp/b05-m3-sr5-{diff.cjs,diff.txt,v28-reconstructed.md,v28-v29.diff,probe.cjs,probe.txt}`；这些是一次性取证，不是产品公开面或新增 gate。

两份可重跑脚本的 SHA256：`probe.cjs` 为 `ED05519B71D071D354731E5385877DE98D8EA2617B57A2051322862BBC32035C`；`diff.cjs` 为 `823EA0DBCC2F4AB2AE814341F124BBD3293B185806F48AFCC89A40DC282769B2`。

只读及收尾核验：

```text
代码后缀范围：.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html
命令前定义：$codeExt='.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
命令：Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $codeExt -contains $_.Extension }
CODE_COUNT=0
LIMIT_LINE=LIMIT=20000

保护集：src,tests,ledger,tools,sources，逐文件FullName与SHA256排序后汇总
PROTECTED_FILES=424
PROTECTED_SHA256=060E36BEB3BA82237780812E049DB47793D0C9C2CF01035C5A5C2F0349937E6B
开审与收尾保护集一致。

候选收尾：
PLAN_BYTES=75557
PLAN_LINES=464
PLAN_SHA256=4AB597FFE89BD64402B3EA886AB9D19740C7DE0E2D845FDEA75C6CA0000DBF59
开审、收尾及派单候选一致。
```

本轮仓内只新建本报告，其他人工写入仅为 `D:/tmp/` 的取证文件；未修改 src／tests／ledger／方案／既有报告，未提交、checkout、stash、调整体积限制或使用 --no-verify。I1成立；I2未整体通过（已修归属正常路径及序号删除通过，新增启动交错失败）；I3消费与引用在位但启动反证不通过；I4增量资格成立。

后续限于 §3 的最小边界整改，并由一审增量核同候选后续接二审。**增量 PASS 仍须补二审全量，全量 PASS 才构成 M3 方案收口、可派施工的前提。** 本轮没有替用户作终局记账，也不重新裁决已有豁免。

M3_PLAN_SECOND_REVIEW: FAIL/1
