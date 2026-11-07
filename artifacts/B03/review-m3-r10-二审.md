FAIL

# B03 / M3 候选整改轮 r10：独立只读二审

结论：**FAIL，阻断 2 条（SR-M3-B23、B24；B23 含两个同类位置）；非阻断 SR-M3-N10—N12。** r9 一审 FR-M3-01 **闭合**；B16—B22 全部**未回退**；独立实跑 **277/20/1 全绿**。但本轮全 35 文件扫描发现无外部消费者的导出面，以及不可达的 UI 回退和对应 token，第 4 项不成立，五项不能同时通过。新发现不是 URL catch 的问题，也不推翻已通过的功能复验。

判据 = 项目最高要求（五项原文照抄，缺一不可）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 1. 绑定、隔离和证据来源

| 项 | 本席核实值 |
|---|---|
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.f309c8ea.md` |
| 候选长度 / SHA256 | `282692` / `f309c8ea14d017f3f8190e676ba17815ffe9d5db1eda6a591c4d30c8893f1597` |
| r10 一审长度 / SHA256 | `18905` / `3935a7ff843b3501bbb9d34e6b05e171d698dbee20e213aae387936733ea54b8` |
| 历史审核上下文 | r9 一审、r7 二审；另读取 r8 一审的相关扫描记录及 35 文件哈希表用于累计改动核对。未把其结论当本轮运行证据 |
| 本席新建镜像 | `D:/tmp/m3-r10-sr-2888c23733`；创建前断言目录不存在；没有复用派单禁止的七个目录 |
| 基线与依赖 | 仓库当前 `git ls-files` 中的 src/tests/根配置复制到新目录，再以候选 §4 的 35 块覆盖；仓库当前 node_modules 离线独立复制。未复制 dist，E2E 前由本镜像现场构建 |
| 环境 | Node `v24.21.0`，Playwright `1.64.1`，系统 Chrome，仓库 HEAD `a74f6b3` |
| 只读边界 | 仓库内仅新建本报告；未改候选、src、tests、ledger、tools、配置或原件。探针、语义重建、日志、构建及临时数据库均在审核镜像/夹具临时目录 |
| 会话 | 本独立只读二审会话；没有创建子代理、启动其他 GPT 会话或执行整改；不伪造历史会话续接记录 |

候选及一审报告开审、结束前的长度和哈希一致。候选 §3 / §4 **35/35 长度、SHA256、提取字节一致，合计 196225 字节**；所有复验结束后再次核验仍一致，见附 A。运行证据均来自本席镜像，不引用作者或一审镜像的日志充当实跑。

02 原件逐条按编号读取并与账内 record 核对；本阶段 seq 144—184、560 共 42 条均有落点。`review-evidence/rules-42.txt` 留存本席原件摘读及定位。后发工程决定、G557 效力裁决、当前缺口表、fill.json 的 560 plan(3) 与 notes[13] 同步核对；历史 GRILL_ONLY 不被误作当前编码禁令。

## 2. 阻断（2 条）

### SR-M3-B23：测试夹具保留两处没有当前消费者的公开导出

**规则/seq 与原件行号**：工程最高要求第 4 项，`AGENTS.md:10`：“不放无调用方的公开面”；`:5` 明确适用于任何方案、代码、审核、验收，`:13` 明确五项并列。当前派单又明确要求扫描全部 35 文件的导出及测试辅助面，未豁免测试文件。本条是工程结构约束，**不虚构新业务 seq**；有关夹具继续支持原有 seq 144—184、560。

**现象与位置**：

| 位置 | 实际消费链 | 无消费者的部分 |
|---|---|---|
| `tests/e2e/fixtures/m3-env.js:22`：`export { profileReply, seedAccount, call };` | `call` 在 `:20` 从 `_fixture.js` 导入，`:127` 的种子建档调用使用该本地绑定；唯一导入本模块的 `account-buttons.spec.js:10` 只取 startM3Env / seedSevenStates / profileReply / seedAccount | 本模块的 **call 重导出**。r9 已删 spec 的死 import，当前没有任何具名、namespace、重导出或动态调用消费这个出口 |
| `tests/integration/account-health/_fixture.js:171`：`export function startServer(...)` | `:126` 的 m3Fixture 在同模块内直接调用 startServer；没有模块从此文件导入 startServer | startServer 的 **对外 export 可见性**。函数本体仍有真实内部用途，应保留为本模块私有 helper |

**必须区分“函数有用”和“公开面有消费者”**：本条不称 call 或 startServer 的实现无用，也不要求删除调用。m3-env 内的 call 来自 `_fixture.js` 的导入绑定，startServer 的内部调用来自词法绑定；二者都不经过各自多余的导出面。把这些内部调用、或其他模块直接从 `_fixture.js` 导入 call 的调用，算作 m3-env.call 的消费，会混淆模块边界。尤其 `_fixture.js` 的 call 原始导出有大量真实消费者，必须保留。

**复现命令**（本席镜像，探针只解析当前 src/tests 与根配置，排除审核证据目录）：

```text
node review-evidence/item4-independent.mjs
rg -n 'm3-env|export \{|\bcall\b' tests/e2e
rg -n '\bstartServer\b' src tests
```

**实跑关键行**：

```text
AST_SCAN {"modules":76,"namedDeclarations":51,"defaults":3,"reexports":3}
ZERO_CONSUMER_EXPORTS [
 {"file":"tests/integration/account-health/_fixture.js","name":"startServer","kind":"declaration","line":171,"consumers":[]},
 {"file":"tests/e2e/fixtures/m3-env.js","name":"call","local":"call","kind":"re-export","source":null,"line":22,"consumers":[]}
]
M3_ENV_IMPORTERS [{"from":"tests/e2e/account-buttons.spec.js", ...
 "names":[{"imported":"startM3Env"},{"imported":"seedSevenStates"},
          {"imported":"profileReply"},{"imported":"seedAccount"}],"line":10}]
DYNAMIC_IMPORTS []
CALL_INTERNAL {"file":"tests/e2e/fixtures/m3-env.js","line":127,
 "bindingOrigin":"../../integration/account-health/_fixture.js","throughOwnExport":false}
STARTSERVER_INTERNAL {"file":"tests/integration/account-health/_fixture.js",
 "declaration":171,"callLine":126,"throughOwnExport":false}
M3_ENV_NAMESPACE ["call","profileReply","seedAccount","seedSevenStates","startM3Env"]
```

上列 M3_ENV_IMPORTERS 仅压缩展示 names 的 imported 字段；完整 AST 结果见 `review-evidence/item4.log`、`export-scan.json`。逐文件核对不存在 namespace 读取、export-star、require 或动态 import 漏网消费者；Playwright 通过配置默认导出的消费另行保留，不将 CLI 消费误列孤儿。`startServer` 不是测试运行器自动发现的入口；运行器消费的是通过 m3Fixture 建立的夹具流程。

**判据**：这是两个实存的、没有当前调用方的公开出口，正中 `AGENTS.md:10`，不是依据未来使用可能性增设要求。候选 §5.6-A/E 的“全部有当前消费方”不能覆盖这两个出口；文本里同名 call 的命中不能替代模块级真实消费。

**修法归属层**：只在两个既有夹具文件收窄可见性：m3-env.js 的导出列表移除 call，保留其导入和 :127 的真实使用；`_fixture.js` 的 startServer 去掉 export，保留函数及 m3Fixture 的调用。同步如实更新候选的扫描记录/文件哈希。不要删除有用函数、建立假消费者、添加“导出存在”测试、新建检查层或补丁文件。本席没有实施这些修改。

**为何阻断**：最高要求第 4 项无测试文件豁免，当前任务又要求该面全扫；277/20/1 全绿只能证明行为，不能使无调用公开面变成有调用。两处同根问题合为 **1 条**阻断。删去多余可见性即可在原职责内处理，第 2/3/5 项均无需让步。

### SR-M3-B24：UI 私有 background 的暗色尾部回退不可达，其 token 没有有效消费者

**规则/seq 与原件行号**：`AGENTS.md:10` 的“不对上层已保证的不变量重复校验，不写不可达分支”“不放无调用方的公开面”，及 `:13` 的五项并列。工程结构约束，不虚构新业务 seq；相关亮暗主题视觉仍按 seq 174/177/180/183 原件执行（G JSON 的 rule 分别在 `:1142/:1160/:1178/:1196`），本条不增加暗色正常态底色或可读性验收要求。

**现象**：`SourceButtons.vue:147-151` 的 background(item) 有尾部 `return AB.dark.background;`，对应 `tokens.json:33` 的 `accountButtons.dark.background`。文本扫描可找到读取，但该读取在当前调用链**不可达**：

1. `toViewModel:123-127` 只产生 homepage_fault、identity_pending、normal 三种 kind。
2. 模板 `:14` 调用 buttonStyle；background 唯一调用方是 buttonStyle 的 `:157`，全 src/tests 无第二处调用。
3. `mainColor:142-145` 对 normal 返回 null；`buttonStyle:154-155` 此时已返回 `{}`。因此能进入 background 的 item 只能是 homepage_fault 或 identity_pending。
4. background 在亮色时 `:148` 已返回；暗色时两种可达 kind 分别在 `:149`、`:150` 返回。尾部 `:151` 没有当前调用输入，`AB.dark.background` 叶子也没有其它消费者。组件暗底 CSS 使用的是 `colors.dark.background`（`:98`），不是这个 accountButtons 叶子。

这是与 B20/B21 相同的“上游已保证后仍留不可达尾部”问题。不能把“直接越过 buttonStyle 给 background 传 normal”或“未来有人另调 helper”算当前消费，更不能仅因 token 有一处文本引用就宣布它有效。

**复现命令**：

```text
rg -n 'AB\.dark\.background|this\.background|background\(item\)' src tests
node review-evidence/background-independent.mjs
```

**实跑关键行**：

```text
SourceButtons.vue:147:    background(item) {
SourceButtons.vue:151:      return AB.dark.background;
SourceButtons.vue:157:      return { border: `${BORDER}px solid ${color}`, color, backgroundColor: this.background(item) };
B24_BACKGROUND {"actualVisibleThemeCases":12,
 "normalizedKinds":["homepage_fault","identity_pending","normal"],
 "backgroundCalls":8,"backgroundKinds":["homepage_fault","identity_pending"],
 "fallbackHits":0,"normalStyle":{},"unusedToken":"accountButtons.dark.background"}
B24_STATIC {"caller":"SourceButtons.vue:157",
 "guard":"SourceButtons.vue:154-155 mainColor(normal) -> null -> return {}",
 "darkBranches":"SourceButtons.vue:149-150 both kinds return before :151",
 "templateCaller":"SourceButtons.vue:14 buttonStyle(item)"}
```

探针读取本席四通道的**真实 API 账号快照**，用当前组件 script 的观察副本运行 6 个可见账号×亮暗两主题；只在证据目录的副本对尾部加计数，未改候选组件。12 个样本不是不可达性的穷举证明；主要依据是上述唯一调用方及三种规范化 kind 的闭合控制流，运行交叉确认。详细返回样式见 `review-evidence/background-cases.json`。

**修法归属层**：既有 SourceButtons.vue 的背景选择职责与 tokens.json。按已有调用前提收窄 background：亮色返回原亮底，暗色在主页故障分支后直落关联待确认底色，去掉多余 identity 枚举门和不可达暗色默认回退；删除无有效消费者的 `accountButtons.dark.background` 叶子。保留正常态 buttonStyle 返回 `{}` 的现有风格，不为消耗该叶子给正常态新加底色，不新增适配器、补丁文件或“字段存在”测试。本席只给归属和最小修法，没有修改代码。

**为何阻断**：最高要求第 4 项明确禁止不可达分支与无消费公开配置；本条已给出唯一调用链与实际 token 路径，非假设风险。原有视觉 E2E 全绿恰不能证明该尾部有用途。修法只涉及同一 UI 职责的 helper 和对应配置叶子，不改变已锁视觉、不扩充 PENDING。B22 对 spacing/sizes 的原整改仍“未回退”，**不等于 tokens 全部剩余叶子都可达**；本轮新增发现单列 B24。

## 3. r9 一审 FR-M3-01：闭合

### 3.1 自造三组输入：直调与分类均不抛

命令：`node review-evidence/fr01-independent.mjs`。本席独立构造输入，而非复用一审脚本。

| 输入类 | finalUrl | baseUrl | parseHomepageUrl | classifyObservation |
|---|---|---|---|---|
| 相对 URL＋畸形百分号 | `/profile/a%xy/x` | `http://r10-local.test` | null，不抛 | uncertain / identity_mismatch |
| 绝对 URL＋畸形 UTF-8 百分号身份段 | `http://r10-local.test/profile/p/u1%F0%9F` | 同上 | null，不抛 | uncertain / identity_mismatch |
| 非法 base | `http://r10-local.test/profile/p/u1` | `::invalid base::` | null，不抛 | uncertain / identity_mismatch |

另验绝对 URL 的 `/profile/100%/u1`、跨域、路径非 profile、段数不足，均 null；正常形态返回 `{platform:'p',stableUid:'u1'}`。sameAccount 正常相等 true、null false。

**生产可达性归属**：相对 finalUrl、非法 base 的直调按派单作为解析契约探针，不宣称生产 fetch 会返回这种 finalUrl。生产真实可达的缺口是**合法绝对 URL 的路径段无法 decodeURIComponent**，下节真实 HTTP 链对此证明。

### 3.2 真实 302 → 畸形 Location → 真实 fetch → 真实 runProbe → 真库读回

本席新起回环 HTTP 服务：`/profile/p/r10-u` 返回 `302 Location: /profile/p/r10-u%zz`，目标返回 200 及正常的 x-page-kind / x-account-uid / x-homepage 证据头。经真实身份 API 建账号、真实人工停用端点保存停用态；runner 使用真实 httpGet、真实健康仓储。只在仓储边界计数，不替换落库。

```text
REAL_FETCH_OBSERVATION {"ok":true,"status":200,
 "finalUrl":"http://127.0.0.1:3598/profile/p/r10-u%zz",
 "redirectedOffDomain":false,"errorKind":null, ...}
REAL_302_RUNPROBE {"voided":false,
 "requests":["/profile/p/r10-u","/profile/p/r10-u%zz"],
 "writes":["putRecord","putFaultState"],
 "persisted":{"accountId":1,"state":"disabled","version":1,
  "plan":{"stage":0,"nextDueAt":1794604800000,"lastVerdict":"uncertain", ...,
   "lastObservation":{"status":200,"reason":"identity_mismatch","at":1794000000000}}}}
```

完整输出见 `review-evidence/fr01.log`。`persisted` 由**新建 createAccountHealthRepository 指向同一真库重新读取**，不是仅检查 runner 返回值。两次仓储写入完成、有判定、有 lastObservation，未中断；保持 disabled、stage 不推进、按既有 7 天排期、不造故障。seq 158 原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1046` 的“不能确认同一主体 → 保持停用且结果为不确定”在此输入类成立；seq 149 的原观察保留亦成立（同原件 `:992`）。

### 3.3 新用例双向判别与旧 22 条字节

`probe-verdict.test.js:206-214` 同一用例包含两段：`:208` 断言 parseHomepageUrl 返回 null，`:211-213` 对绝对 finalUrl 的 classifyObservation 断言 uncertain 和 identity_mismatch，确非只断言 null。

本席在 `review-evidence/r9-semantic/` 另建语义反向树，仅从当前 profile.js 的 parseHomepageUrl 删 try/catch 并去缩进，其余相关模块、测试均复制现候选；**不改镜像候选 35 文件**。r9 历史 profile.js 原字节不可取得，故只称“r9 语义版”，不称恢复了 r9 哈希。

```text
node --test review-evidence/r9-semantic/tests/unit/account-health/probe-verdict.test.js
  tests 23 / pass 22 / fail 1 / exit 1
  failing test: ...probe-verdict.test.js:206:1
  TypeError: Invalid URL
  input: '/profile/a%zz/x'                  # 首段先失败

node review-evidence/fr01-independent.mjs
  R9_SECOND_SEGMENT {"name":"URIError","message":"URI malformed"}
                                               # 第二段绝对 URL 单独执行也真失败
node --test tests/unit/account-health/probe-verdict.test.js
  tests 23 / pass 23 / fail 0 / exit 0
```

从当前测试原字节删新增块，并仅还原 `homepageUrl` 原导入列表，所得 **9868 字节 / SHA256 `721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c`**，与 r8/r9 审核表的旧测试文件完全相等。因此旧 **22 条及其断言逐字未动**，本轮仅新增 1 条及其导入。

### 3.4 catch 边界与 B21 的关键区别

`profile.js:23-32` 只包本函数的 URL 对象构造、origin/路径分解、decodeURIComponent；**没有 I/O、没有持久化或跨函数副作用**。跨域、路径不符、段数不足仍在原处返回 null。sameAccount 当前仍为 `parsed !== null && platform 相等 && stableUid 相等`，置于 catch 外；分类仍唯一位于 `probe-verdict.js:28-29`，未形成第二套分类。历史 profile.js 全文 byte diff 的限制见 N12，不以已删除原字节作假证明；当前三条件及旧 22 条用例、正反探针均核实。

**与 B21 不同形，catch 应保留**：sameOrigin 的唯一内部调用已经过成功 fetch 与正文读取，只比较两个已解析 URL 的 origin；它不再处理尚未保证的解码。parseHomepageUrl 还必须对远端可控 pathname 的身份段解码。成功 fetch / new URL 允许 `%zz` 或不完整 UTF-8 百分号序列存在，**并未保证 decodeURIComponent 成功**。本席真实 302 链已经走到该错误面，因此这是外部输入边界的实际失败处理；既非凭导出函数身份保留“全值契约”，也非靠新测试制造原本不存在的消费者。null 由既有 identity_mismatch 分支直接消费，修法归属正确。

**裁定：FR-M3-01 闭合。**

## 4. B16—B22 逐项未回退

| 编号 | 本席静态与运行核对 | 裁定 |
|---|---|---|
| B16 | config 无 platformBaseUrl；repository 无 listRecords/countEvents；剩余八方法 getRecord/putRecord/getFaultState/putFaultState/commitHumanAction/addAction/listActions/countOpenFaults 分别有生产或实际断言调用；dataDir 为 dbFile/libraryRoot 真实派生及配置断言消费 | **未回退** |
| B17 / B20 | human-actions:8 只分 disable；其余合法路径直落 normal，:34 显式返回；没有第二个 `action === 'normal'` 域枚举门或隐式 undefined 尾。routes:33 保留唯一外部枚举校验；合法人工动作及幂等/新待办用例全绿 | **未回退** |
| B18 | 179 E2E :132-142 只锁 2px / solid / 对应状态色；没有 focus() / outline 断言或新焦点设施；焦点 PENDING | **未回退** |
| B19 | http-get:6/9 唯一 AbortController / setTimeout；外层 finally:49-51 清理，覆盖连接失败、正文失败、成功三出口；正文 AbortError→timeout，非 abort→read_failed | **未回退** |
| B21 | sameOrigin:67-69 仅直接比较 origin，无 catch/false 回退；真实同源/跨源 302 用例全绿；不与本轮 profile 解码 catch 混同 | **未回退** |
| B22 | tokens 顶层仅 colors/accountButtons；无 spacing/sizes；逐叶实际消费核对见 §7；另一个不可达 token 新问题单列 B24 | **未回退** |

B19 另用本席独立真实 HTTP 服务复验，命令 `node review-evidence/body-boundary-independent.mjs`：

```text
B19_INDEPENDENT {"name":"stall","status":200,"errorKind":"timeout","elapsedMs":95}
B19_INDEPENDENT {"name":"cut","status":200,"errorKind":"read_failed","elapsedMs":7}
B19_INDEPENDENT {"name":"ok","status":200,"errorKind":null,"elapsedMs":3}
```

timeoutMs=80；stall 为发送响应头和部分正文后不 end，cut 为正文首段刷出后切断，未把主动清理 socket 当超时。全量测试中的 149/151 两条正文边界用例也通过，接收时间/原观察/排期路径未改。

## 5. B06—B15、早期一审缺陷与四通道

此处“早期 FR-M3-01”指人工正常只解决同一故障，**与 r9 URL 解码 FR-M3-01 撞号，分别核验**。

| 问题 | 当前唯一落点与本席证据 | 结论 |
|---|---|---|
| B06 | query 本地记录→API→web/main→App props→SourceButtons；组件无固定账号矩阵；七态真库、20 E2E、本席四通道 | 未回退 |
| B07 | 状态色/背景/边框值唯一取自 tokens；组件 CSS 变量消费，无第二份状态主色实现 | 未回退 |
| B08 | routes:38/43/49 针对当次 homepageIssue；actions.test:188 起核对独立旧问题不放行、新主页故障可再裁决 | 未回退 |
| B09 | runner:66 sentAt 作审计，:76 receivedAt 作 Retry-After 起点，:78/91 消费；真实时钟推进集成用例通过 | 未回退 |
| B10 | applyProbeResult:55-67 与 appendVoidedAudit:53-65 原请求 at/version 无缺字段回退；本席真库审计含 reqVersion/curVersion | 未回退 |
| B11 | runner:89 唯一组装 observation，human-actions:76-77 随 plan 保留，仓储落库；403/429 区分用例及本席 302 真库读回 | 未回退 |
| B12 | 无伪造主页；JSON/SSE/审计 detail/浏览器 DOM 四通道自行探测；真实主页仍按 §6.4 移交 B02 | 未回退；不冒称主页功能闭合 |
| B13 | web/main:17-18 订阅 panel-changed→refresh，http raw 路由不提前结束；E2E :328 起以 window 标记证明后台恢复不 reload | 未回退 |
| B14 | query 投影同一 issue→DOM data-issue；可点击入口诚实反馈 M4，宿主 0、hash 空；本席双问题探针 | 未回退；无 F13 替身，真入口仍移交 M4 |
| B15 | routes:66 透传真实 error.message，组件:187 呈现；真实 SQLite RAISE 的 E2E :304 起及动作集成用例通过 | 未回退 |
| 早期 FR-M3-01 | routes:49-50→resolveIssue 只解决 targetIssue；actions.test:243 起另一独立故障仍 open | 未回退 |
| FR-M3-02 | repository:133-138 同一 withTransaction 包住状态/动作/故障；actions.test:273 起故障清除失败四者真库全回旧值 | 未回退 |
| FR-M3-04 | 旧请求身份与时间在 fault_event 中保留；runner.test:210 起断言旧 at 与 reqVersion；本席审计读回亦符合 | 未回退 |
| FR-M3-05 | parseRetryAfterMs＋planAfterVerdict 唯一计算 max(明确等待,7d)；真实秒数/HTTP 日期/receivedAt 三场景通过 | 未回退 |

**四通道独立探针**：`node review-evidence/four-channel-independent.mjs`。真实 API / SSE / SQLite / 构建后的 Chrome 页面；全部快照留 `four-channel-snapshots.json`。查询完整序列化内容与 DOM，不只搜单个 href；所有通道均无 `/profile/` 及本机假平台 origin 输出。

```text
B12_JSON {"status":200,"artists":7,"noFakeUrl":true}
B12_SSE {"status":200,"frame":"event: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":3,\"change\":\"normal\",\"at\":1794005887470}\n\n","noFakeUrl":true}
B12_AUDIT {"rows":5,"noFakeUrl":true,
 "voidedAudit":{"event_type":"voided_audit","at":1794000000123,"voided":1,
 "detail":"acct:3:homepage_404｜结果已作废/因人工状态已改变而无效｜reqVersion=0｜curVersion=1"}}
B12_DOM {"count":6, ...,"noFakeUrl":true}
B14 {"sharedIssue":"acct:4:homepage_404 acct:4:identity_pending",
 "hostCount":0,"hash":"","note":"处理入口随审核工作台（M4）提供"}
UI_NETWORK {"platformDelta":0,"allSameOrigin":true}
```

DOM 六个可见按钮逐个核验均为 A、href=null、title=“主页地址待平台核实”；停用第七个隐藏。双问题入口的 data-issue 与该账号 API 返回的两条 issue **完全相等**；hover / 右键 / 主题操作平台请求增量为 0，浏览器请求全部同源。本席未搭建任何 F13 宿主。

## 6. 候选自洽与 PENDING

| 检查项 | 独立结果 |
|---|---|
| §3 / §4 | 35 块逐字节提取，全部匹配声明长度/哈希；196225 字节；附 A 列全量 |
| §2.1：r9→r10 | 与 r9 一审附表的 35 个哈希对比，**恰 2 个变化**：profile.js（2653→2796），probe-verdict.test.js（9868→10570）；其余 33 一致。与 §2.1 口径一致 |
| r8→r10 累计 | 与 r8 一审附表比对，**恰 3 个变化**：上两项＋account-buttons.spec.js（22599→22593，r9 已删 call 死 import）。不把累计三项误说成 r10 新改三项 |
| §5.2 计数 | 16+23+16+23+8+3+4+20+13+4=130；其余基线 147；独立总运行 277，+1 成立；E2E 20 / smoke 1 |
| §5.3 | 42 数据行、42 唯一 seq，集合恰为 144—184＋560；一表头，无重复数据 |
| §5.6-D | profile catch 已改为“可达（外部输入边界真防御）”；§5.4-4 旧删除依据保留为历史并有 r10 推翻注记，未冒充当前结论 |
| §5.6 全扫结论 | **有缺口，见 B23/B24**。独立 AST 为 51 个具名声明＋3 default＋3 个重导出；不把 human-actions.test.js:166 字符串中的 export function 当真导出。候选的 52/全部有消费方不是独立验证结果 |
| §6.4 当前内容 | 两个三列移交登记均保留：144→158→B02；184→184（M4）→B03。明确“不写已实现”，无新增宿主或伪造主页 |
| §6.4 历史逐字节未动 | **不可核**，旧候选已删且不读禁用镜像；只能核当前内容及历史报告所记实质边界。当前该节 2441 字节 / SHA256 `e60ccd25ed084734082805798ebdf97acfd43d85993c4870a8b33ad4ef7fab3b`；不把当前 hash 当历史比较证明 |

PENDING 仍未决：150 大量启动节流/精确触发，151 其它更长等待及群体退避，154 尚未定的异常边界，155 未核实跨域迁移，158 各平台真实主页/稳定标识/会话事实，179 焦点展示，180/183 暗底具体 Hex/实际可读性。当前只实现已锁面；未把 [选择] 的 30d 归档低频常量、通用假平台路径或测试实现路线升格为产品裁决。§6.4 两处移交不因此变成“已完成”。560 的失败留痕出处是 fill.json plan(3)，非冒称 GM-239 原文逐句写明。

历史缺件只限制精确文本 diff：r9 profile.js 的原字节哈希只能登记，不能复算；本席反向实验明确使用语义版。旧 22 条测试以完整旧文件哈希重建成功，与此限制不同。不能据缺件否定已经独立证明的 r10 行为，也不能据当前行为伪造历史字节一致性。

## 7. 第 4 项：全 35 文件再扫

扫描不止 export 文本命中。具名声明、default、重导出按 AST 单列，沿规范化模块路径核对消费；工厂返回方法逐个追调用；config 返回字段、tokens 每叶、私有 helper 的失败/默认路径及 Vue 模板事件逐个核对。审查发现 B23（两个无外部消费的导出面）和 B24（不可达 UI 回退及其 token）两类问题；以下“可达”均指当前真实职责，不以“未来可能”背书。

| 文件（共覆盖 35） | 逐项核对与结论 |
|---|---|
| faults.js | 8 导出；归并/解决/审计/账号读取有真实调用；trusted=false 在当前纯函数用例消费，非只看 runner 的 trusted=true；audit 身份无缺字段回退 |
| human-actions.js | 5 导出；disable/normal 直落、幂等/新待办、save 失败、版本作废、观察保留、冷却均有行为调用；无第二个 normal 枚举校验 |
| probe-plan.js | 14 导出，stage/累计示例/离线补检及时间常量有真实计算断言；Retry-After 原始外部头的空/秒/日期/坏值分支归同一层；不加时钟修复 |
| probe-runner.js | 工厂 3 方法 runProbe/deliverResult/checkArchivedAccounts 均由实际集成场景消费；ctx 时间省略与显式路径均存在；归档 lastCheckedAt 缺省与单账号失败留痕在现有注入边界处理，不建新调度器 |
| probe-verdict.js | 唯一三分类；errorKind/status/跨域/身份/主页结构/会话各有可达样本；null 消费没有新分类实现 |
| repository.js | 工厂 8 方法有调用；空记录缺省由未写健康态的真实账号消费；plan 的空基线源自 006 默认 {}；主待办无归属的作废审计用 fault_id=0 与可追 detail 有实际样本；事务失败可达 |
| account-health/routes.js | 两工厂有装配调用；id/action 校验位于 HTTP 外部边界，非法输入用例真实触发；成功无 reason、失败有 error 的 null 序列化有真实出口 |
| http-get.js | 唯一出网点有真实 runner 消费；fetch/正文失败均可达；外部证据头缺失默认值可达；sameOrigin 无不可达 catch |
| profile.js / sessions.js | 3＋1 导出有实际分类/构造/测试消费；百分号解码失败为本席真实 302 证明的外部边界；会话目前确无授权记录，按登录需求 uncertain，不预建登录能力 |
| artist-panel/stream.js | PANEL_CHANGED/createEventStream 与 subscribe/publish/close/subscriberCount 有当前调用或实际事件断言；事件常量契约与单流消费核对，无重复推送面 |
| http.js | handler 有真实服务消费；matchRoute/readBody/sendJson/sendStatic 为内部有调用 helper；原始 HTTP/JSON/路径/文件/异常均为实际边界，raw 由 SSE 真消费者使用 |
| migration006 | 只扩本域非键列；列被健康仓储读取/写入；003/006 职责与已登记哈希保持；没有后置迁移补丁 |
| main.js | 仅装配现有服务；config 字段实际消费；presence catch 处理现有磁盘边界，不扩大网络出口 |
| artist-panel/query.js / routes.js | 有健康/无健康投影由当前调用及既有集成场景消费；无故障/无 detail/无 q 为真实空状态；不再构造主页；raw SSE 实际消费 |
| config.js | 6 字段：host/port→listen，dbFile→openDatabase，libraryRoot→库服务，staticRoot→静态服务；dataDir 为真实派生与覆盖断言使用。配置无文件/目录读失败/坏 JSON 均是当前文件输入边界 |
| tokens.json | 共 20 叶；12 个 colors 叶→themeOptions/Vuetify/组件 CSS 变量；accountButtons 中 7 个叶→状态边框、圆点及两种问题态的亮暗背景；**第 8 个 accountButtons.dark.background 仅被不可达回退读取（B24），不能计作真实消费**。spacing/sizes 不存在 |
| SourceButtons.vue | props→viewModels→模板有真实数据链；data/computed/methods 均有模板或事件消费者；health 字段不重验；hover 无对象、故障无原因、请求/持久化失败为真实状态；没有未来焦点设施；**background 暗色尾部回退不可达，见 B24** |
| App.vue / web/main.js | default/组件和 props 真实装配；本地读取与单条 EventSource 有实际页面消费；不存第二份领域事实 |
| playwright.config.js | 默认导出由 CLI 消费，系统 Chrome/本地 webServer 配置实际运行，不误列孤儿 |
| probe-plan.test.js / probe-verdict.test.js | 16/23 用例实跑；纯函数断言及新增两段路径逐条核；局部 obs/helper 有调用。新首段注释失真另记 N10 |
| faults.test.js / human-actions.test.js | 16/23 用例实跑；本地 rec/empty/helper 与字段均有实际断言；故障归属、保留独立问题、幂等与版本审计不变 |
| dependency-direction.test.js / egress-whitelist.test.js / config.test.js | 8/3/4 项实跑；依赖图/路径扫描 helper 有真实调用；非空断言确实生效；配置派生/目录异常不是仅证明一个孤立字段可读 |
| integration/_fixture.js | fakePlatform 的 redirect/stall/abort 能力有真实调用；m3Fixture/seed/profileReply/call 有消费；**startServer 本体有内部调用，export 面无外部消费（B23）** |
| integration/runner.test.js / actions.test.js / sse.test.js | 20/13/4 项实跑；正文看门狗用于缺陷反向失败，非产品未来防御；临时库/事件/时间/故障字段有实际断言，事务及同 issue 保留完整 |
| e2e/account-buttons.spec.js / fixtures/m3-env.js | 20 项实跑；七态全真库；CSS helper 的每个返回属性有断言；spec 死 call import 确已删；**m3-env 的 call 重导出未删（B23）**，其余重导出/工厂字段有真实消费 |

与一审差异：本席把**导出的外部消费**和**本地实现调用**分开查，并解析 export specifier 列表；不能仅统计 export function/const/default 或用全仓同名引用放行。测试通过不自动证明导出面已最小化。本条扫描没有修改任何产品或测试文件，也没有给被扫对象加占位调用。

## 8. 必跑命令及复验原文

工作目录统一为 `D:/tmp/m3-r10-sr-2888c23733`，node 直调，未用 npx。完整日志在该目录 `review-evidence/`。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 277
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4120.5773

node node_modules/vite/bin/vite.js build
✓ 84 modules transformed.
dist/web/assets/index-ARpiCAEu.css  704.06 kB
dist/web/assets/index-Do17Nfdh.js   103.46 kB
✓ built in 4.88s

node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
[6/20] ...account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
20 passed (9.8s)

node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
[1/1] ...smoke.spec.js:3:1 › m0-smoke-empty-shell
1 passed (2.6s)
```

四条 exit 均为 0；三组测试 **277/20/1** 相符。构建只有现有 Sass 弃用提示。未用外部平台、账号凭据或生产数据。

独立附加复验入口：

```text
node review-evidence/fr01-independent.mjs
node --test review-evidence/r9-semantic/tests/unit/account-health/probe-verdict.test.js  # 预期 exit 1，23/22/1
node --test tests/unit/account-health/probe-verdict.test.js                           # exit 0，23/23/0
node review-evidence/four-channel-independent.mjs
node review-evidence/body-boundary-independent.mjs
node review-evidence/item4-independent.mjs
node review-evidence/background-independent.mjs
```

item4 探针输出扫描事实，exit 0 不代表项目第 4 项 PASS；扫描发现的两处无外部消费出口由本报告裁为 B23。background 探针的零尾部命中与静态闭合调用前提共同支撑 B24，不能因命令 exit 0 就放行。反向语义实验与其余成功检查各自独立，不拿一个成功命令替代另一个失败或不可核项目。

仓库既有三项结构校验亦通过：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条）`、`PASS BATCH-TABLE B03`。这些只证明规则账/结构一致，不代替本次运行验收。

## 9. 一审 N01—N03 的独立裁定

| 一审编号 | 本席编号与裁定 |
|---|---|
| N01 | **SR-M3-N10，非阻断**。确认 :207 注释机制不准确：:208 的相对 URL 在 new URL 先抛 TypeError，未走到 decodeURIComponent。新增用例第二段的绝对 URL 单独在 r9 语义版抛 URIError，r10 为 uncertain；本席另有绝对 URL 直调 null 与真实 302 链，故 FR-M3-01 闭合不依赖错误注释。“不影响判别力”应限定为整条用例的第二段仍具判别力，不能把首段说成已测试解码失败 |
| N02 | **SR-M3-N11，非阻断**。确认生产成功观测 finalUrl 是 Response.url，恒为绝对 URL；首段相对输入不证明生产可达。不能借该段给 catch 辩护。本席保留 catch 的依据是远端绝对 URL 的百分号解码真实失败；新增直调断言未增加第二套产品校验，故不单列阻断 |
| N03 | **SR-M3-N12，非阻断/证据限制**。接受 §6.4 历史逐字节一致性不可核，不能引用一审就写“已核实未动”。本席只核当前 2441 字节、两表归属及诚实未完成状态。r8/r9 profile.js 原字节同样缺件，历史全文精确 diff 不背书；r9 反向实验明确为语义重建。当前行为/旧 22 条测试哈希证明与该历史文档限制分开登记 |

非阻断只登记，不要求为注释或历史缺件单独整改，也没有修改绑定候选。若因 B23 产生新内容候选，应按项目流程回一审，一审 PASS 且候选一致后再二审；本报告不代行集成或派单。

## 10. 五项逐条表态

1. **功能完整：本阶段已锁、未移交部分的复验成立。** 42 seq 落点完整，277/20/1 全绿；FR-M3-01 真实可达解码失败已恢复 uncertain 与持久观察。真实主页/F13 真入口依授权移交，PENDING 未冒称已决，不把 M3 阶段复验写成 B03 全批完成。
2. **模块化：满足。** 领域纯函数、runner 编排、platform 观察、repository 持久与 UI 投影依赖单向；领域可脱离 UI 运行；没有新增层或反向依赖。
3. **禁止补丁套补丁：满足。** URL 修法回到唯一解析职责，null 经原分类消费；没有补偿 try、第二出网器、前置校验器、后置迁移或第二待办状态。
4. **禁止给不存在的东西加判定、校验：不满足，SR-M3-B23、B24。** URL catch 是必要防御，B20—B22 均未回退；但两个无当前外部消费的夹具公开出口，以及不可达 UI 回退/对应 token 仍存在。行为通过不能抵销该要求。
5. **必须留下良好的修改空间：核心职责成立，B23 可局部收窄。** 本轮 URL 修法仅同一函数与既有测试；B23 只需在既有两个夹具收窄可见性；B24 只需收窄现有 UI helper 并删对应不可达叶子，均不需建立新机制。该可局部修正性不替代实际整改。

**最终 FAIL，阻断 2 条。FR-M3-01 闭合；B16—B22 全部未回退；277/20/1 全绿；第 4 项未通过，五项未同时成立。**

## 附 A. 全部 35 文件长度与 SHA256

提取时及所有复验结束后均逐项匹配候选 §3，35/35，合计 196225 字节。r9 语义树和所有探针在 review-evidence 内，不混入本表。

| # | 文件 | 字节 | SHA256 |
|---:|---|---:|---|
| 1 | `src/server/account-health/faults.js` | 4480 | `2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30` |
| 2 | `src/server/account-health/human-actions.js` | 5768 | `80f961065e5068fbb5a077dbe0123bbe50a25abd9af30e3834a89dd7e696f522` |
| 3 | `src/server/account-health/probe-plan.js` | 4752 | `c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6` |
| 4 | `src/server/account-health/probe-runner.js` | 6695 | `06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6` |
| 5 | `src/server/account-health/probe-verdict.js` | 2982 | `1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527` |
| 6 | `src/server/account-health/repository.js` | 6658 | `15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4` |
| 7 | `src/server/account-health/routes.js` | 4315 | `3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423` |
| 8 | `src/server/platform/http-get.js` | 2770 | `31875afae87fd4166054699f7f215cad7052d87adeb4022ee2b5cda9d74364b8` |
| 9 | `src/server/platform/profile.js` | 2796 | `6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec` |
| 10 | `src/server/platform/sessions.js` | 475 | `11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4` |
| 11 | `src/server/artist-panel/stream.js` | 1803 | `9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5` |
| 12 | `src/server/http.js` | 4153 | `71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8` |
| 13 | `src/server/db/migrations/006_account_health_columns.sql` | 2347 | `0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3` |
| 14 | `src/server/main.js` | 2508 | `f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4` |
| 15 | `src/server/artist-panel/query.js` | 3692 | `8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89` |
| 16 | `src/server/artist-panel/routes.js` | 1504 | `77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2` |
| 17 | `src/server/config.js` | 1210 | `f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c` |
| 18 | `src/web/shell/tokens.json` | 786 | `71e055b6fa0b8ffb3edc8d0e26543a314cb0bb2c67b77fe5a2dd7fa660345eb4` |
| 19 | `src/web/artist-panel/SourceButtons.vue` | 10583 | `5ce1c3bf58ed4f4ff6eb977f93ff6be959d3bd6702cef1806349e727e28b0499` |
| 20 | `src/web/App.vue` | 873 | `2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c` |
| 21 | `src/web/main.js` | 1305 | `59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef` |
| 22 | `playwright.config.js` | 997 | `6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad` |
| 23 | `tests/unit/account-health/probe-plan.test.js` | 6326 | `fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980` |
| 24 | `tests/unit/account-health/probe-verdict.test.js` | 10570 | `190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1` |
| 25 | `tests/unit/account-health/faults.test.js` | 7943 | `ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388` |
| 26 | `tests/unit/account-health/human-actions.test.js` | 9338 | `87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69` |
| 27 | `tests/unit/account-health/dependency-direction.test.js` | 4742 | `3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5` |
| 28 | `tests/unit/platform/egress-whitelist.test.js` | 4156 | `33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063` |
| 29 | `tests/unit/server/config.test.js` | 2482 | `36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1` |
| 30 | `tests/integration/account-health/_fixture.js` | 7068 | `afa90cebfc3900cc497e3c1bc66527c71c3a7da6b781c7e48f213c655bb8f4f0` |
| 31 | `tests/integration/account-health/runner.test.js` | 20300 | `19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b` |
| 32 | `tests/integration/account-health/actions.test.js` | 17287 | `6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e` |
| 33 | `tests/integration/account-health/sse.test.js` | 3652 | `f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f` |
| 34 | `tests/e2e/account-buttons.spec.js` | 22593 | `cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487` |
| 35 | `tests/e2e/fixtures/m3-env.js` | 6316 | `29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8` |

## 附 B. 最终只读检查

```text
git status --porcelain -- src tests
（空输出）
```

开审及报告落盘前均为空；报告写入不触及 src/tests。候选及一审报告结束绑定仍匹配 §1。仓库唯一新增写入为本报告；未执行整改。
