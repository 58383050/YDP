FAIL

# B03 / M3 候选整改轮 r7：独立只读二审

结论：**FAIL，3 条阻断（SR-M3-B20—B22）**。B16、B18、B19 闭合；B17 未闭合。独立必跑结果为 **276 / 20 / 1，全绿、无跳过**；四项不变量成立。未通过原因是最高要求第 4 项的具体剩余问题，不能由测试全绿抵销。

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 1. 绑定、隔离与证据来源

| 项 | 本席复算结果 |
|---|---|
| 唯一候选 | `artifacts/B03/candidates/m03-plan.a418609d.md` |
| 字节 / SHA256 | `251306` / `1913aad0aeab13139b76eb2d76e9b3efabfcdf7030d2a6ba25fdb88bdbc105dc` |
| r7 一审 | `artifacts/B03/review-m3-r7-一审.md` |
| 字节 / SHA256 | `42906` / `7f728fee4487abe8c9b2eb0eda9e97e64fdef1e2dad6f2a3084f7fa51f74e111` |
| r6 二审 | `artifacts/B03/review-m3-r6-二审.md`；40254 字节；`9d1a09beb38ee9d1279c9f49cd8bc562d0d5ced3f689b4c7cd45d7655cdae379` |
| 本席新建镜像 | `D:/tmp/m3-r7-sr-83afa782/`；创建前不存在 |
| 本席证据目录 | `D:/tmp/m3-r7-sr-83afa782/review-evidence/`（下文命令相对镜像根） |
| 环境 | Node `v24.21.0`，PowerShell，Playwright 使用候选配置的系统 Chrome |

先核绑定，两份均匹配才继续；结束前再次复算仍匹配。§4 35 个代码块按候选约定提取原始 LF 字节，不改换行、不加 BOM，逐一匹配 §3 的长度与 SHA256，合计 **194922 字节，35/35 一致**。运行所需其余 51 个文件从当前仓库工作树的 `git ls-files` 清单复制，复制时逐字节核对；依赖从仓库 `node_modules` 复制。没有复制 `dist`；在本镜像先执行 Vite build 再跑 E2E。

未复用、未读取三个禁用镜像：`D:/tmp/b03r7-exec-k1`、`D:/tmp/m3-r7-fr-7d2b91e4`、`D:/tmp/m3-r6-sr-dacc160960`。没有读取禁用 tag、旧工程或旧补丁链；没有连接真实平台或生产实例。

r6 字节比较只取历史 M3 快照的文件副本，不在其目录执行代码。对每个副本先用 **r6 二审附 A 的长度和 SHA256**核实；35/35 都取得匹配字节，再复制到本镜像 `review-evidence/r6-bytes/`。来源与逐文件结果保存在 `r6-comparison.json`（主要来自 r6 一审镜像 `D:/tmp/m3-r6-review-a91f3e7c`，其他来源如有使用亦逐项登记）。这不是复用历史镜像执行。r6 http-get.js 独立复算为 **2117 字节 / `20620e3d8d02c27822c6f77a6e2180c7da7c10dbc4e8fac9db5e730b987b11a5`**，在本镜像作为独立模块供同一探针调用；没有替换任何 r7 候选文件。

一审报告和 r6 二审用于交叉核对问题及绑定，不取其探针输出作本轮证据。本轮所有运行输出均来自本席脚本或本席直接执行的必跑命令。正文超时、动作边界、四通道、URL 边界、token 消费者探针均由本席新写。

## 2. 阻断

### SR-M3-B20：B17 只删显式回退，第二次动作判定与隐式 undefined 出口仍在

**规则/seq**：`AGENTS.md:10`（最高要求第 4 项）、`:13`（并列通过门槛）；业务枚举对应 seq 144 / G-CAND-151，原件 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:957`。不另外发明第三种业务动作。

**现象**：候选 `human-actions.js:21` 仍有 `if (action === 'normal')`，`:35` 允许从函数尾隐式返回 undefined。路由 `account-health/routes.js:32-33` 已保证仅 disable/normal 能进入；disable 在领域 `:19` 返回后，剩余唯一合法动作就是 normal，第二个枚举判定多余。`commitAction:40-41` 又无条件读取 `decided.noop`，非法动作绕开路由直接调用时只是间接 TypeError，并非明确的领域错误契约。候选自身 §2.1 的 `:61-63` 声称“无第二个 if”，与 §4 实际代码不符。

**复现命令**：

```text
node review-evidence/action-boundary-independent.mjs
node review-evidence/four-channel-independent.mjs
```

**本席实跑关键输出**：

```text
B17_REMAINDER {"secondNormalGuard":true,"directResultType":"undefined","commitResult":{"name":"TypeError","message":"Cannot read properties of undefined (reading 'noop')"}}
LEGAL_ACTIONS_R6_R7 {"cases":12,"identical":true,"checked":["already_normal","hasOpenFault","normalSince","event","disable","already_disabled"]}
HTTP_ACTION_BOUNDARY {"status":400,"body":{"error":"invalid_action"}}
```

直接非法调用仅用于揭示剩余控制流，**不把绕开路由的输入算作当前用户可达故障，也不要求领域再加枚举校验**。阻断事实是既然上层已经保证，领域仍重复判断，并保留无法在合法路径走到的函数尾；候选还错误宣称该判定不存在。

**判定依据**：`AGENTS.md:10` 原文“不对上层已保证的不变量重复校验，不写不可达分支”；原件 JSON `:957` 及路由 `:33` 确认合法枚举边界。r6 二审 B17 的最小修法也明确要求 disable 之后按已保证的 normal 路径计算。并非因为本轮使用了 if 语法本身就阻断，而是同一输入保证在上下两层重复。

**修法归属层**：既有 `human-actions.js`。保留 disable 分支；其后直接执行现有 normal 计算，移除 normal 外层 if 及相应括号。`already_normal`、`hasOpenFault`、`normalSince`、event 字段和持久边界不改。路由保留唯一枚举校验；不用新适配器、第二层枚举或占位错误处理。同步纠正候选“无第二个 if”的失实说明。

**为何阻断**：B17 要求未闭合，直接违反最高要求第 4 项；合法动作 12 个组合及 276 测试通过并不能证明多余分支已经删除。改法仅落回原领域职责，没有新增业务要求。

### SR-M3-B21：唯一出网点的 sameOrigin 仍为上游已保证的 URL 格式保留不可达异常回退

**规则/seq**：`AGENTS.md:10,13`；属于 M3 公共基础模块结构要求，不虚构新业务 seq。相关跨域观察语义仍按 seq 155 / G-CAND-162（原件 JSON `:1028`），本条不改它。

**现象**：`platform/http-get.js:65-70` 的私有 `sameOrigin` 用 try/catch 把 URL 解析错误回退为 false。但它的唯一调用在 `:44`：必须先经过 `:13` 的成功 fetch、`:27` 的成功正文读取，才比较原请求 URL 和 Response.url。当前真实调用链 `probe-runner.js:72-73` 传的是 `homepageUrl()` 生成的普通字符串；无法解析的 URL 已在 fetch catch `http-get.js:14-23` 返回 connection，根本到不了该 helper。成功 HTTP 响应的 res.url 则是已经解析过的绝对 URL。这里没有尚待校验的外部原始值，也没有任何直接调用 sameOrigin 的测试消费者。

**复现命令**：

```text
rg -n 'sameOrigin|homepageUrl|fetchGet' src/server/platform/http-get.js src/server/account-health/probe-runner.js
node review-evidence/origin-boundary-independent.mjs
```

**本席实跑关键输出**：

```text
ORIGIN_BOUNDARY {"successfulRequests":2,"helperCalls":2,"helperCatchHits":0,"allSuccessfulPairsParse":true,"badUrlRejectedBeforeHelper":true,"sameOrigin":true,"crossOrigin":true}
```

探针使用两个真实回环 HTTP 服务，覆盖同源成功、跨源真实 302 及非法 URL。它在证据目录建立插桩副本 `http-get-observed.mjs`，只计数 helper 进入与 catch 命中，**不改候选 35 文件**。三次探针本身不是不可达性的穷举证明；判定主要依据上述唯一调用链和成功 fetch 的 URL 解析前提，实跑交叉确认非法 URL 已在前层截止。

**判定依据**：`AGENTS.md:10` 的“不对上层已保证的不变量重复校验”“不写不可达分支”“不为『以后可能』写回退”。当前没有 Request 对象、可变 toString 对象、替代 fetch 实现等消费者，不能为这些未存在输入保留此分支。JSON `:1028` 要求识别实际跨域跳转，并不要求把这里不存在的格式异常伪装成跨域结果。

**修法归属层**：仍在 `platform/http-get.js` 的原 helper，直接比较两 URL 的 origin，去掉不可达 catch/false 回退；不得另加前置 URL 校验器、适配器或第二套出网实现。保留真实跨域返回 true、同源返回 false 的 redirectedOffDomain 语义，保留 fetch 失败归 connection 和 B19 的唯一计时器。

**为何阻断**：本轮明确要求第 4 项扫满 35 文件，此处属于真实存在、却没有可达输入的回退；“沿用 r6”不能豁免。本条是结构阻断，不声称已复现用户可见的跨域误判，也不增加产品核验条件。

### SR-M3-B22：tokens.json 保留两个无任何消费者的公开配置叶子

**规则/seq**：`AGENTS.md:10,13`。本条针对候选文件中的无调用数据公开面，不借未来 M5 的 500px 面板规则给当前空消费者背书；不扩充 seq 179 或 PENDING 焦点要求。

**现象**：`src/web/shell/tokens.json:2-6` 公开 `spacing.unitPx` 和 `sizes.panelWidthPx`，在完整镜像 src/tests 中均只有定义、没有消费。当前两个 JSON 导入方 `theme.js` 仅访问 tokens.colors；`SourceButtons.vue:73-74` 仅访问 tokens.accountButtons、tokens.colors；没有动态枚举或索引消费这两个节点。组件现有 8px CSS 也是字面量，未读取 unitPx。把整个 JSON 文件 import 进来不等于其中每个公开叶子均有调用用途。

**复现命令**：

```text
rg -n 'panelWidthPx|unitPx|tokens\.sizes|tokens\.spacing' src tests
node review-evidence/token-consumers-independent.mjs
```

**本席实跑关键输出**：

```text
TOKEN_CONSUMERS {"key":"unitPx","hits":[]}
TOKEN_CONSUMERS {"key":"panelWidthPx","hits":[]}
TOKEN_IMPORT_CONSUMPTION {"file":"src/web/shell/theme.js","hits":[{"line":3,"text":"import tokens from './tokens.json';"},{"line":22,"text":"light: themeOptions(tokens.colors.light),"},{"line":23,"text":"dark: { dark: true, ...themeOptions(tokens.colors.dark) },"}]}
```

rg 仅命中 tokens.json 的两行定义；探针排除定义文件后两者 hits 均为空。与已有调用的状态色、2px 边框、6px 圆点以及被测试实际读取的配置派生值有别，这两个字段连测试消费者也没有。

**判定依据**：`AGENTS.md:10` 明确“不放无调用方的公开面”，`:13` 明确所有五项并列。施工方案 `construction-plan.md:158,363,683` 的 token 组织方式只能帮助定位职责，不能替代该最高要求或成为保留未使用字段的验收授权；不以“以后 M5 会用”通过本轮。

**修法归属层**：现有 tokens 职责。最小改法是删除没有当前消费者的 spacing/sizes 两节点，保留已有 UI 消费的颜色及 accountButtons；未来出现实际尺寸/间距消费者时再在原职责内落地。若选择把已有真实布局改为消费间距 token，须在同一职责内完成真实消费并说明选择，不能加无效果读操作或自证“字段存在”的测试。**本条不要求提前建设 M5、不要求新样式系统、不指定新的尺寸。**

**为何阻断**：全局自检发现的第 4 项明确违反；符号导出扫描的“51 个 export 都有引用”不能覆盖 JSON 公开数据叶子。删去无用途数据即可收口，不破坏本批行为或已锁 seq。

## 3. B16—B19 逐条复核

### B16：闭合

`config.js` 真删 platformBaseUrl 及 env/文件读取；`config.test.js` 与 r6 精确差异只有删去原孤立字段用例（−6 行），没有新增“断言不存在”的凑数用例。`repository.js` 真删 listRecords/countEvents；本席沿调用核对剩余 8 方法：

| 方法 | 当前实际调用 |
|---|---|
| getRecord | routes:34、probe-runner:28,67、artist-panel/query:42 |
| putRecord | repository:135、probe-runner:55 |
| getFaultState | routes:35,79、probe-runner:29、query:13 |
| putFaultState | repository:137、probe-runner:40,56、测试种子 |
| commitHumanAction | routes:53 |
| addAction | repository:136（真实人工处置事务内部调用） |
| listActions | actions.test:70,131,183 等、runner.test:40,303（有实际日志断言） |
| countOpenFaults | actions.test:153（实际主待办去重断言） |

不存在为删而删导致唯一业务实现丢失：列表读取由身份仓储账号清单 + getRecord 组合；事件历史由 getFaultState 读出，未被删除；人工动作仍走同一事务。

`loadConfig` 剩余字段核对：host/port → main:44；dbFile → main:13；libraryRoot → library/routes:17；staticRoot → main:43。**dataDir 的返回属性没有生产直接读取者，这一点接受一审记录，但本席独立接受其当前用途**：config:26 的值真实参与 :31 的 dbFile 与 :32 缺省 libraryRoot 派生，配置测试 :12-14、:24-26、:44-50 读取返回 dataDir 并检查路径派生/覆盖关系，不是只证明一个对其他行为无影响的孤立字段能被解析。它与 platformBaseUrl 的纯孤立解析不同，也与 B22 的零消费者 token 不同；本裁定不以“沿用”或未来用途为理由。

### B17：未闭合，剩余见 B20

独立 r6→r7 字节差异只有删掉 `return { noop: 'unknown_action' };` 一行，第二个 normal if 原样存在。正常两动作语义没删过头：本席 3 状态 × 2 动作 × 2 hasOpenFault 的 **12 组合逐对象深比较与 r6 完全相同**；already_normal、hasOpenFault 放行新故障、normalSince 刷新、event 的 action/at/version、hideButton 均保留。路由仍 400 截止非法动作。不能因此把结构整改判为闭合。

### B18：闭合

179 当前只检验 fault、identity 两态的状态 border 三属性：2px、solid、对应状态色；焦点具体展示明确 PENDING。css() 剩余 color/borderTopColor/borderTopWidth/borderTopStyle/backgroundColor 均有实际读取；outline 两死字段已删。未引入 focus、tabindex、键盘事件或新的焦点设施，组件字节与 r6 一致。

本席使用哈希核实的 r6 `account-buttons.spec.js` 逐一比较全部 20 个 test 块：**除第 6 个（179）外，其余 19 个 test 块正文逐字相同**，不是只拿日志行号推断。完整 diff 为 `review-evidence/r6-r7.diff`，逐用例结果为 `e2e-line-comparison.json`。文件净 −8 行；第 1—5 例由于 css helper 去两行而前移 2 行，第 7—20 例前移 8 行，不能把前五例也写成统一 −8。

| 用例序号 | r6 行 | r7 行 | test 块正文 |
|---:|---:|---:|---|
| 1 | 61 | 59 | 逐字一致 |
| 2 | 88 | 86 | 逐字一致 |
| 3 | 99 | 97 | 逐字一致 |
| 4 | 108 | 106 | 逐字一致 |
| 5 | 120 | 118 | 逐字一致 |
| 6 | 134 | 132 | 仅此 179 用例改变 |
| 7 | 152 | 144 | 逐字一致 |
| 8 | 166 | 158 | 逐字一致 |
| 9 | 187 | 179 | 逐字一致 |
| 10 | 207 | 199 | 逐字一致 |
| 11 | 224 | 216 | 逐字一致 |
| 12 | 248 | 240 | 逐字一致 |
| 13 | 265 | 257 | 逐字一致 |
| 14 | 283 | 275 | 逐字一致 |
| 15 | 296 | 288 | 逐字一致 |
| 16 | 312 | 304 | 逐字一致 |
| 17 | 336 | 328 | 逐字一致 |
| 18 | 360 | 352 | 逐字一致 |
| 19 | 379 | 371 | 逐字一致 |
| 20 | 391 | 383 | 逐字一致 |

原件 JSON `:1172` 只锁状态 border，并将焦点展示留待 Grill；删去“不许 2px solid outline”的排除门槛已满足原阻断修法，既不要求证明不存在独立焦点框，也不以未发生的 focus 状态验收。

### B19：闭合；本席双向真实 socket 探针成立

命令：

```text
node review-evidence/body-timeout-independent.mjs
```

同一服务处理函数 `writeHead(200)`、`write('partial-body-has-been-sent')` 后保持连接；没有 end。探针按相同 timeoutMs:50 先调用 r6 原始字节，再调用 r7 字节。关键原始输出：

```text
BODY_TIMEOUT {"version":"r6","timeoutMs":50,"elapsedMs":369,"settled":false,"serverSentPartial":true,"serverEnded":false,"errorKind":null,"status":null}
BODY_TIMEOUT {"version":"r7","timeoutMs":50,"elapsedMs":56,"settled":true,"serverSentPartial":true,"serverEnded":false,"errorKind":"timeout","status":200}
NON_ABORT_READ {"errorKind":"read_failed","status":200}
SUCCESS {"ok":true,"status":200}
B19_CHAIN {"retryAfter":null,"receivedAt":1700000013000,"sentAt":1700000000000,"lastObservation":{"status":200,"reason":"transient_or_throttled","at":1700000000000},"state":"disabled","lastVerdict":"uncertain","waitDays":7,"persisted":true,"faults":0}
B19_CHAIN {"retryAfter":"2592000","receivedAt":1700000013000,"sentAt":1700000000000,"lastObservation":{"status":200,"reason":"transient_or_throttled","at":1700000000000},"state":"disabled","lastVerdict":"uncertain","waitDays":30,"persisted":true,"faults":0}
```

r6 的“hang”指保持 socket 时在 369ms 观察窗口内仍未 settle（超过 timeoutMs 七倍）；不是声称无限等待的数学证明。记录未 settle 后才由审核销毁该轮 socket 清理，不把强制关闭后的 read_failed 当成产品 timeout。r7 确实在收到状态 200 后、正文未 end 时按时返回 timeout。

全链路使用真实临时身份 API 建档并人工停用、同一真库的真实服务、真实 httpGet；注入 clock 将接收时刻与发出时刻拉开 13000ms，重建健康仓储从 DB 读回观察及计划。检查到了 max(Retry-After,7d) 两侧，同时断言无新故障。不是仅调用 planAfterVerdict 自证计算。

静态路径核对：

- http-get:6 **1 个 AbortController**，:9 **1 个 setTimeout**；外层 try:10/finally:49-51 覆盖 fetch 失败返回:15-23、正文失败返回:29-38、成功返回:40-48 三条路径。没有响应头后提前清 timer。
- fetch AbortError → :20 timeout；正文 AbortError → :35 timeout；非 abort 正文错误 → :35 read_failed，独立切断正文探针亦成立。
- errorKind → probe-verdict:13 的 uncertain/transient_or_throttled → probe-runner:89 组装原观察 → human-actions:76-77 随计划保留 → repository:35-45 落库；probe-plan:84-86 唯一计算 nowMs + max(retryAfterMs,7d)。
- **B09 没改**：probe-runner 原始 SHA256 仍是 `06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6`（6695 字节）。:76 取 receivedAt，:78 从它解析 Retry-After，:91 从它排期；sentAt 用于 :86/:89 的请求时间/审计，不是重试起算点。上述 13000ms 探针再次实际区分了两时刻。
- 新集成夹具 `_fixture.js:38-48` 确有 writeHead + write + stalls.push + return，不调用 end；`:72-76` 才在收尾 destroy。abortBody:51-60 的分段刷出后 destroy 用于 read_failed，有当前两个新增测试消费者。新用例不是 writeHead 后立刻 end 的假停滞。

B21 的不可达 origin 解析回退是另一个结构问题，不推翻本节 B19 的超时功能闭合。

## 4. 四通道、四项不变量与不回退

本席命令：

```text
node review-evidence/four-channel-independent.mjs
```

由真实种子记录驱动真实 API/DB/SSE 与构建后的浏览器页面，采集完整快照 `four-channel-snapshots.json`。关键输出：

```text
B12_JSON {"status":200,"artists":7,"noFakeUrl":true}
B12_SSE {"status":200,"frame":"event: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":1,\"change\":\"normal\",\"at\":1793999767320}","noFakeUrl":true}
B12_AUDIT_DETAIL {"rows":6,"voidedAudit":{"event_type":"voided_audit","detail":"acct:1:homepage_404｜结果已作废/因人工状态已改变而无效｜reqVersion=0｜curVersion=1"},"noFakeUrl":true}
```

DOM 六个可见账号均为 A、href=null、title=“主页地址待平台核实”；页面 content 无 /profile/ 伪造路径；右键入口 `data-issue="acct:4:homepage_404 acct:4:identity_pending"`，与同账号两个领域对象一致；点击提示“处理入口随审核工作台（M4）提供”；review host=0、无 review hash 跳转，所有浏览器请求同源，UI 操作新增平台请求=0。完整逐元素数组见独立日志，未引用一审输出。

| 不变量 | 独立证据与判定 |
|---|---|
| I1 无伪造主页输出 | JSON、SSE、审计 detail、DOM 均 CLEAN；投影 query 不拼 homepage；成立 |
| I2 不建 F13 替身、携带同一对象 | 双故障 sharedIssueId 一致、宿主为零、真实提示、不跳转；成立 |
| I3 UI 不驱动平台抓取 | 浏览器同源、本地假平台 UI 增量 0；动作只写本地；成立 |
| I4 既有修复行为不回退 | 下表代码逐条核对 + 本轮必跑用例；成立。B20—B22 是本轮仍需消除的结构问题，不虚称它们是行为回退 |

| 既有问题 | 本轮代码核对（本镜像行号）及独立运行覆盖 |
|---|---|
| B06 | query:31-73 → 本地读取面 → web/main:24-27 → App props → SourceButtons；真实 7 画师四通道及 E2E 144/145/162/184，不含组件内固定账号矩阵 |
| B07 | SourceButtons:71-78 的状态色来自 tokens，:153-160 只消费；无第二套状态色值。B22 是其他无消费者叶子，不是主色来源回退 |
| B08 | routes:38,43,49 按当次 homepageIssue 判断新待办；actions.test:188 起验证独立旧问题不放行、后续新主页故障可重裁 |
| B09 | probe-runner:66,76,78,86,89,91；哈希未变；必跑 receivedAt 用例及本席 B19 时差探针成立 |
| B10 | human-actions:55-68 原请求 at/version 审计，不作缺字段回退；faults:53-65 唯一格式；四通道真库 voided_audit 带 reqVersion/curVersion |
| B11 | human-actions:76-77 保留观察；runner:89 唯一组装；runner.test:282 起 DB 读回 403 与429，独立 B19 读回 200/超时观察 |
| B12 | 四通道均不输出伪造主页；主页功能仍登记 B02，未冒充已实现 |
| B13 | web/main:17-18 订阅 panel-changed → refresh；http:112-114 raw 路由；E2E:328 起以 window 标记证明后台恢复后不 reload 即重现按钮 |
| B14 | query:25-27 投影同一 issue，SourceButtons:48-63 携带与诚实反馈；本席双故障 DOM 探针，没有 F13 替身 |
| B15 | routes:66 真实 error.message→detail，SourceButtons:187 呈现；E2E:304 起真实 SQLite RAISE(ABORT,'review_disk_failure')，失败保持旧状态并显示真实原因 |
| FR-M3-01 | routes:49-50 仅 resolveIssue(targetIssue)，faults:43-48 只解决同 issue；actions.test:243 起双故障仍保留另一个 |
| FR-M3-02 | repository:133-138 同一 withTransaction 包住 putRecord/addAction/putFaultState；db.js:24 为唯一事务实现；actions.test:273 起中途失败四者全回旧值 |
| FR-M3-04 | 同 B10；repository:117-123 落 at/voided/detail；runner.test:210 起数据库旧请求身份/时间断言 |
| FR-M3-05 | probe-plan:84-86 取更大等待；runner.test:236、250、263 的秒数/HTTP 日期/receivedAt 场景及本席 7d/30d 探针 |

## 5. 全 35 文件第 4 项自检与边界

本席检查了全部 35 个代码块及实际 src/tests 调用，未把 export 文本命中等同于有效消费。`export-audit.json` 枚举 51 个具名导出，并另查工厂返回方法、配置返回字段、Vue methods/computed、JSON token、私有 helper、测试辅助字段及 fallback。被本文件内部真实调用的函数也沿内部链追踪；同名测试辅助函数的其他文件定义不冒充导出调用证据。

**结论：第 4 项不成立，明确问题为 B20、B21、B22。** 删除的旧字段/方法没有残留占位消费者；其余已有公开函数或方法有当前产品/测试调用，纯领域测试仍可独立于 UI。测试专用的常量、导出与方法只按其当前真实断言判断，不拿“将来调用”解释。不能以 51 个导出都有引用宣布整个 35 文件零问题。

| 文件组（覆盖附 A 全部 35 个） | 实质检查 |
|---|---|
| faults / human-actions / probe-plan / probe-verdict | 核实唯一归并/解决/作废审计、唯一排期/分类及真实测试输入；human-actions 剩余 B20；未新加阈值、未来枚举或缺字段审计回退 |
| probe-runner / repository / health routes | 路由外部 ID/action 边界与已保证的域输入分开看；8 仓储方法及 runner 三方法均有实际调用；事务/版本/观察落库真实；没有把 B04 调度或 B02 事实提前实现 |
| http-get / profile / sessions | 计时与三返回路径实跑；http-get 私有 helper 剩余 B21；profile 原输入契约由本地假平台当前测试实际消费，parseHomepageUrl 负责观测身份不匹配；sessions 的“无合法会话”被当前分类及测试消费，不预建登录能力 |
| artist-panel stream / http / main / query / panel routes | 真实 JSON/SSE 接线与广播，不复制领域状态；raw 响应处理有本轮 SSE 调用；main 只组合；健康读取可选路径仍有身份域现有测试调用；未因一审声称无 orphan 就放行未查对象 |
| migration006 / tokens / SourceButtons / App / web main / Playwright config | 003/006 责任边界及现有字段持久化；tokens 存在 B22；Vue 状态/方法均有模板或事件消费者，B18 后未加焦点/键盘设施；构建与本地 E2E 配置有当前用途 |
| 7 个 unit 文件 | 实读 plan/verdict/fault/actions 行为断言及 dependency/egress 守卫、config 解析与派生；config 只删孤立用例；css 死字段不藏在 helper；没有为新缺口新造产品判据 |
| integration 的 fixture/runner/actions/sse 四文件 | 反例夹具 stallBody/abortBody 被两个新测试调用；新增看门狗用于真实反向失败诊断，非产品兜底；已核实真实 socket、事务失败、原观察、收到响应时间 |
| E2E spec / fixture | 七态真实记录、真实持久化/读取/交互；19 例逐字未动，179 收窄，20 例全跑；无 F13 替身，无真实平台 URL 伪造 |

PENDING 和移交逐条核对：

| seq | 原件位置（G JSON） | 本轮边界判定 |
|---|---:|---|
| 150 | :998 | 大量启动节流及未锁精确触发未定；只验已锁补检一次与有效补检重排；没有宣布调度器已经实现 |
| 151 部分 | :1004 | 已锁 7d 与明确更长 Retry-After 约束保留；不补其它退避/大量账号算法 |
| 154 | :1022（并核 :1064/:1070/:1118） | 确认锚点及后发保存/幂等边界有效；未补设备时钟修复或泛化并发规则 |
| 155 | :1028 | 同源合法跳转可核验；未核实跨域迁移保持 uncertain，未自动改写身份 URL |
| 158 | :1046；09 缺口表:8 | 假平台 /profile 协议只作现有本地测试输入；真实平台实际 UID/主页路径/会话事实仍待核实，移交 B02 |
| 179 焦点 | :1172 | 只验状态边框，撤去排除门槛；焦点展示未宣布已决 |
| 180 | :1178 | 保留主色，不新定暗底具体 Hex/可读性阈值 |
| 183 | :1196 | 实现 token 是当前暗底取值，不写为用户 Locked Hex；不新定实际可读性门槛 |

候选 §6.4 两表当前三列、源目标和未完成状态均核实：`144 → 158 → B02`，`184 → 184（M4） → B03`。正文明确移交部分不写“已实现”，主页和 F13 真入口仍待接。仅确认本轮实质边界，不声称拿到了已删除 r6 候选全文并完成表格逐字节比较。

## 6. 必跑命令与原始计数

工作目录均为 `D:/tmp/m3-r7-sr-83afa782`，全部 node 直调，没有 npx。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

exit 0，`review-evidence/node-test.log` 原始末段：

```text
ℹ tests 276
ℹ suites 0
ℹ pass 276
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3965.1038
```

E2E 前现场构建：

```text
node node_modules/vite/bin/vite.js build
✓ 84 modules transformed.
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-ARpiCAEu.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-Do17Nfdh.js   103.46 kB │ gzip: 37.57 kB
✓ built in 4.77s
```

exit 0，`build.log`；仅既有 Sass 弃用提示，未使用仓库 M2 dist。

```text
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  20 passed (10.0s)
```

exit 0，`account-buttons.log`。

```text
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
[1/1] [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell
  1 passed (2.6s)
```

exit 0，`smoke.log`。三条命令计数与申报 **276/20/1** 完全相符，各执行一次即绿；日志未命中动态端口 6000、fetch failed 或 bad port，不把环境失败与 B20—B22 混为一谈。

PowerShell 重定向保留的原日志为 UTF-16；另生成同名 `.utf8.txt` 便于阅读，内容对应，不把编码转换当重新实跑。

## 7. 一审 N01—N04 逐条表态及非阻断

| 一审项 | 本席独立裁定 |
|---|---|
| N01 | **确有证据行号笔误**，本席实测也是 :132:1，候选 §5.5-⑥ 的 :134:1 不准确。按下述 N08 记录，不能默认为 §5 记录层免审修改 |
| N02 | **接受为纯注释标点变化**。r6→r7 diff 证明 main.js 保留注释末尾 `；`→`。`，无行为变化、无新增规则。这里的“首行”是该两行注释中的首行，不是 main.js 物理第一行。候选可更精确描述，不独立阻断 |
| N03 | **接受为证据局限**。有哈希核实的 r6 35 个代码文件，不等于有 r6 候选 §6.4 的历史文档字节。本席只核本轮表的三列、归属、诚实未完成状态与原件，不宣称逐字节历史一致。见 N09 |
| N04 | **接受其派生基值结论，但使用本席依据**。dataDir 的当前真实派生与配置测试读取已在 B16 逐项核实；不因一审登记或 r6 沿用而豁免它，也不把未来用途算作消费。本席判 B16 闭合 |

**SR-M3-N08（非阻断）——内嵌日志行号为内容中的记录笔误。** 本席不把 :134 说成实跑准确值；该处应为 :132。用例名、序号及 20 passed 已被本席独立重现，不存在未执行 PASS 冒充已执行，故这一个行号笔误不另列阻断。本报告只登记勘误，不修改绑定候选。按 `AGENTS.md:87-91`，候选内嵌证据不在明确列举的记录层豁免文件/位置中；若把候选 :134 改为 :132，会产生新候选字节和 SHA，**需随新候选回一审，一审 PASS 且候选一致后再二审**。不能用“记录性笔误”绕过候选绑定。本次仅在本报告指出事实，本身不要求为 N08 单独重跑已有命令；本轮 B20—B22 的产品内容整改本来就需回一审。

**SR-M3-N09（非阻断）——§6.4 历史逐字节一致性未核实。** r6 候选已删，未从禁用镜像取文档。本审接受当前实质内容与移交边界，而不为“逐字未动”提供未取得的历史字节证明。代码的 r6→r7 比较已另以 35 文件哈希核实，不能混用两种证据能力。

r6 的 SR-M3-N07（无 href 的 a 键盘语义/焦点可达性）继续登记，没有声称解决，没有要求本轮以焦点新设施绕过 PENDING。

## 8. 五项逐条表态与结论

1. **功能完整**：本阶段 42 条均保留审核落点，已锁行为的在册测试、独立超时链与四通道实跑成立；没有丢 seq。真实主页/F13 真入口保持授权移交，PENDING 不冒充已决。B17 的整改完成声明与代码不符，不能写四条全闭合。
2. **模块化**：依赖方向、领域纯函数、编排、仓储/事务和 UI 读取分层成立，领域测试不依赖 Vue/DOM；没有为本次整改新增层。
3. **禁止补丁套补丁**：当前改动回到既有职责，没有第二出网器、第二套排期/分类/主待办或后置迁移修缮；003/006 没改。此项不能抵销第 4 项。
4. **禁止给不存在的东西加判定、校验**：**不满足，B20—B22**。动作重复判定及隐式尾部、成功 URL 路径的不可达解析回退、零消费者 JSON 配置叶子，均有具体代码与调用链依据；不是为严格而新增业务门槛。
5. **必须留下良好的修改空间**：核心规则有单一归属，B20—B22 均能在原文件局部处理，不需扩大接口、增补丁、建未来宿主或重写模块。结构修改空间不能代替删除已确认的第 4 项违反。

**最终 FAIL，3 条阻断。** B16/B18/B19 闭合，B17 未闭合；四项不变量成立、276/20/1 全绿，但五项没有同时成立。整改候选内容后应绑定新版本回一审；一审 PASS 且候选字节一致后方可二审。本席未执行任何整改。

## 附 A. 35 文件长度与 SHA256 复验

候选抽取时及全部复验结束后均 **35/35 匹配**，194922 字节；r7 候选文件在镜像中从未被探针替换。独立 r6 原字节和 URL 计数插桩副本都放在 review-evidence，未污染本表。

| # | 文件 | 字节 | SHA256 |
|---:|---|---:|---|
| 1 | `src/server/account-health/faults.js` | 4480 | `2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30` |
| 2 | `src/server/account-health/human-actions.js` | 5606 | `3deaee7563b87c615b84f088215f2dcfab92c8bd7c14f2834332f7c0792818db` |
| 3 | `src/server/account-health/probe-plan.js` | 4752 | `c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6` |
| 4 | `src/server/account-health/probe-runner.js` | 6695 | `06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6` |
| 5 | `src/server/account-health/probe-verdict.js` | 2982 | `1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527` |
| 6 | `src/server/account-health/repository.js` | 6658 | `15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4` |
| 7 | `src/server/account-health/routes.js` | 4315 | `3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423` |
| 8 | `src/server/platform/http-get.js` | 2584 | `a76e93528b1762fe996f59a8b7e313c88860b562edb44b8e652cfbe6960712cd` |
| 9 | `src/server/platform/profile.js` | 2459 | `040817358611aaef38aac54de6d7a8b849c29b0365540b44d9128efa5fddc7a6` |
| 10 | `src/server/platform/sessions.js` | 475 | `11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4` |
| 11 | `src/server/artist-panel/stream.js` | 1803 | `9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5` |
| 12 | `src/server/http.js` | 4153 | `71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8` |
| 13 | `src/server/db/migrations/006_account_health_columns.sql` | 2347 | `0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3` |
| 14 | `src/server/main.js` | 2508 | `f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4` |
| 15 | `src/server/artist-panel/query.js` | 3692 | `8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89` |
| 16 | `src/server/artist-panel/routes.js` | 1504 | `77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2` |
| 17 | `src/server/config.js` | 1210 | `f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c` |
| 18 | `src/web/shell/tokens.json` | 864 | `51f37e2b6dec2594c30f23c5ef1983a2405a0798fc94583f916244c58b579acd` |
| 19 | `src/web/artist-panel/SourceButtons.vue` | 10583 | `5ce1c3bf58ed4f4ff6eb977f93ff6be959d3bd6702cef1806349e727e28b0499` |
| 20 | `src/web/App.vue` | 873 | `2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c` |
| 21 | `src/web/main.js` | 1305 | `59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef` |
| 22 | `playwright.config.js` | 997 | `6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad` |
| 23 | `tests/unit/account-health/probe-plan.test.js` | 6326 | `fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980` |
| 24 | `tests/unit/account-health/probe-verdict.test.js` | 9868 | `721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c` |
| 25 | `tests/unit/account-health/faults.test.js` | 7943 | `ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388` |
| 26 | `tests/unit/account-health/human-actions.test.js` | 9338 | `87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69` |
| 27 | `tests/unit/account-health/dependency-direction.test.js` | 4742 | `3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5` |
| 28 | `tests/unit/platform/egress-whitelist.test.js` | 4156 | `33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063` |
| 29 | `tests/unit/server/config.test.js` | 2482 | `36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1` |
| 30 | `tests/integration/account-health/_fixture.js` | 7068 | `afa90cebfc3900cc497e3c1bc66527c71c3a7da6b781c7e48f213c655bb8f4f0` |
| 31 | `tests/integration/account-health/runner.test.js` | 20300 | `19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b` |
| 32 | `tests/integration/account-health/actions.test.js` | 17287 | `6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e` |
| 33 | `tests/integration/account-health/sse.test.js` | 3652 | `f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f` |
| 34 | `tests/e2e/account-buttons.spec.js` | 22599 | `9d62ce92dce18529ef9dbbdf37257f7a218ca20ce7cd28ef7dac14868e7fa2b9` |
| 35 | `tests/e2e/fixtures/m3-env.js` | 6316 | `29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8` |

## 附 B. 42 条 seq 对原件的审核索引

下表从规则账定位编号后回到 02 原件精确 id，实读该条正文；原件行号按实际文本计算。正文已逐条核对，不以候选对规则的转述作为判据。完整原件摘读位于本镜像 `review-evidence/rules-42.txt`。

| seq | 原件编号 | 02 原件位置 | 审核落点 |
|---:|---|---|---|
| 144 | G-CAND-151 | `G_CURRENT_EFFECTIVE_CLEAN.json:957` | faults / routes / UI；主页已登记移交 B02 |
| 145 | G-CAND-152 | `G_CURRENT_EFFECTIVE_CLEAN.json:963` | human-actions / runner / UI / SSE |
| 146 | G-CAND-153 | `G_CURRENT_EFFECTIVE_CLEAN.json:970` | probe-plan；150/151/154 只验已锁面 |
| 147 | G-CAND-154 | `G_CURRENT_EFFECTIVE_CLEAN.json:980` | probe-plan；150/151/154 只验已锁面 |
| 148 | G-CAND-155 | `G_CURRENT_EFFECTIVE_CLEAN.json:986` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 149 | G-CAND-156 | `G_CURRENT_EFFECTIVE_CLEAN.json:992` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 150 | G-CAND-157 | `G_CURRENT_EFFECTIVE_CLEAN.json:998` | probe-plan；150/151/154 只验已锁面 |
| 151 | G-CAND-158 | `G_CURRENT_EFFECTIVE_CLEAN.json:1004` | probe-plan；150/151/154 只验已锁面 |
| 152 | G-CAND-159 | `G_CURRENT_EFFECTIVE_CLEAN.json:1010` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 153 | G-CAND-160 | `G_CURRENT_EFFECTIVE_CLEAN.json:1016` | probe-plan；150/151/154 只验已锁面 |
| 154 | G-CAND-161 | `G_CURRENT_EFFECTIVE_CLEAN.json:1022` | probe-plan；150/151/154 只验已锁面 |
| 155 | G-CAND-162 | `G_CURRENT_EFFECTIVE_CLEAN.json:1028` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 156 | G-CAND-163 | `G_CURRENT_EFFECTIVE_CLEAN.json:1034` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 157 | G-CAND-164 | `G_CURRENT_EFFECTIVE_CLEAN.json:1040` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 158 | G-CAND-165 | `G_CURRENT_EFFECTIVE_CLEAN.json:1046` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 159 | G-CAND-166 | `G_CURRENT_EFFECTIVE_CLEAN.json:1052` | probe-runner / human-actions / faults；560 调度接缝 B04 |
| 160 | G-CAND-167 | `G_CURRENT_EFFECTIVE_CLEAN.json:1058` | probe-runner / human-actions / faults；560 调度接缝 B04 |
| 161 | G-CAND-168 | `G_CURRENT_EFFECTIVE_CLEAN.json:1064` | human-actions / routes / repository；B17 结构问题见 B20 |
| 162 | G-CAND-169 | `G_CURRENT_EFFECTIVE_CLEAN.json:1070` | human-actions / routes / repository；B17 结构问题见 B20 |
| 163 | G-CAND-170 | `G_CURRENT_EFFECTIVE_CLEAN.json:1076` | human-actions / routes / repository；B17 结构问题见 B20 |
| 164 | G-CAND-172 | `G_CURRENT_EFFECTIVE_CLEAN.json:1082` | probe-runner / human-actions / faults；560 调度接缝 B04 |
| 165 | G-CAND-173 | `G_CURRENT_EFFECTIVE_CLEAN.json:1088` | probe-runner / human-actions / faults；560 调度接缝 B04 |
| 166 | G-CAND-174 | `G_CURRENT_EFFECTIVE_CLEAN.json:1094` | faults / repository / query；同一共享对象 |
| 167 | G-CAND-175 | `G_CURRENT_EFFECTIVE_CLEAN.json:1100` | human-actions / routes / repository；B17 结构问题见 B20 |
| 168 | G-CAND-176 | `G_CURRENT_EFFECTIVE_CLEAN.json:1106` | probe-runner / human-actions / faults；560 调度接缝 B04 |
| 169 | G-CAND-177 | `G_CURRENT_EFFECTIVE_CLEAN.json:1112` | human-actions / routes / repository；B17 结构问题见 B20 |
| 170 | G-CAND-178 | `G_CURRENT_EFFECTIVE_CLEAN.json:1118` | human-actions / routes / repository；B17 结构问题见 B20 |
| 171 | G-CAND-179 | `G_CURRENT_EFFECTIVE_CLEAN.json:1124` | human-actions / routes / repository；B17 结构问题见 B20 |
| 172 | G-CAND-180 | `G_CURRENT_EFFECTIVE_CLEAN.json:1130` | faults / repository / query；同一共享对象 |
| 173 | G-CAND-181 | `G_CURRENT_EFFECTIVE_CLEAN.json:1136` | probe-verdict / platform；平台事实及 PENDING 不补造 |
| 174 | G-CAND-182 | `G_CURRENT_EFFECTIVE_CLEAN.json:1142` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 175 | G-CAND-183 | `G_CURRENT_EFFECTIVE_CLEAN.json:1148` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 176 | G-CAND-184 | `G_CURRENT_EFFECTIVE_CLEAN.json:1154` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 177 | G-CAND-185 | `G_CURRENT_EFFECTIVE_CLEAN.json:1160` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 178 | G-CAND-186 | `G_CURRENT_EFFECTIVE_CLEAN.json:1166` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 179 | G-CAND-187 | `G_CURRENT_EFFECTIVE_CLEAN.json:1172` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 180 | G-CAND-188 | `G_CURRENT_EFFECTIVE_CLEAN.json:1178` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 181 | G-CAND-189 | `G_CURRENT_EFFECTIVE_CLEAN.json:1184` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 182 | G-CAND-190 | `G_CURRENT_EFFECTIVE_CLEAN.json:1190` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 183 | G-CAND-191 | `G_CURRENT_EFFECTIVE_CLEAN.json:1196` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 184 | G-CAND-192 | `G_CURRENT_EFFECTIVE_CLEAN.json:1202` | tokens / SourceButtons / E2E；184 真入口移交 M4 |
| 560 | GM-239 | `GM_F01.json:1` | probe-runner / human-actions / faults；560 调度接缝 B04 |

## 附 C. 最终只读检查

仓库仅写本报告，运行代码、探针、构建及日志均在本席新镜像。

```text
git status --porcelain -- src tests
<空输出>
```

初始和最终均为空。候选与一审报告结束前的长度/SHA 再次匹配任务绑定。没有用修改 src/tests 来使测试通过。