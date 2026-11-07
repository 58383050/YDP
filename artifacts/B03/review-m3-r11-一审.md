结论：PASS

# B03 / M3 候选整改轮 r11：独立只读一审

**FIRST_REVIEW_PASS**（绑定：候选 `artifacts/B03/candidates/m03-plan.a04f2923.md`，294087 字节，
SHA256 `A04F292390B15E2C7A5A1FECC0FE2BE721A3A2275BFD6180FBA2C281ADBE9AFC`；审核会话：本独立只读一审会话，
Codeg 助手「WB国际2 DS 0.11 一审审核」（来源执行助手 ID 5，模型 custom:workbuddy-intl2 / deepseek-v4.1-flash-sg）；
环境未下发会话 ID，不伪造。范围：r10 二审阻断 SR-M3-B23/B24 的修法四处、B16—B22 不回退、第 4 项全量独立重扫、
候选自洽与边界。本席只评不改，仓库内唯一写入为本报告。）

判据 = 项目最高要求（五项原文照抄，缺一不可）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

**本轮未读任何历史审核镜像；结论由本次实跑与原件核对得出。** 未读 `D:/tmp/b03r7-exec-k1/`（作者镜像）、
未读 `D:/tmp/m3-r10-sr-*` 及任何前轮审核工作目录；只读 r10 二审**报告正文**（派单指定的依据）用于确认两条阻断
的判据边界，未复用其脚本、日志、扫描结果或结论；四个待审点的结论均由本席镜像字节与自写扫描得出。

## 1. 绑定、隔离与证据来源

| 项 | 本席核实值 |
|---|---|
| 候选层文件数 | **1**（`m03-plan.a04f2923.md`）；同目录其余 `construction-plan.*`／`fill.*`／`rule-table.*`／`m01|m02|m03-tree*` 为既有历史产物，非第二个 `m03-plan.*`，不构成阻断 |
| 候选长度 / SHA256（自算） | `294087` / `A04F292390B15E2C7A5A1FECC0FE2BE721A3A2275BFD6180FBA2C281ADBE9AFC`（文件名后缀与哈希前 8 位一致；无 BOM；UTF-8 往返一致） |
| 本席镜像 | `D:/tmp/b03r11-review-01`（新建，未复用任何既有目录） |
| 树构成 | `git ls-files` 复制 `src`/`tests`/`package.json`/`vite.config.js`/`playwright.config.js`/`.gitignore`（60 个文件）→ 再以候选 §4 的 35 块**覆盖写入**（覆盖后逐文件复核哈希 35/35，见附 A）；仓库 `dist/` 未复制，E2E 前现场构建 |
| 依赖 | 仓库 `node_modules`（86.4 MB）离线整体复制；未联网、未新增依赖（`@babel/parser` 为既有传递依赖 7.29.12） |
| 环境 | Node `v24.21.0`；Playwright CLI 直调 `node node_modules/@playwright/test/cli.js`；系统 Chrome（配置既有 `[选择]`）；仓库 HEAD `a74f6b3`（M2 收口） |
| 只读边界 | 仓库 `git status --porcelain -- src tests` 开工前与收工前均为空；本席仅在 `D:/tmp` 写脚本/日志/镜像，在仓库只写本报告 |
| 提取口径 | 从 §4 每个开栏行末（含换行）到闭栏行首三反引号之前；按 §3 的 35 行顺序逐块抽取，块名与 §3 行序一致（无 ORDER_MISMATCH） |

## 2. 本轮两个阻断的独立复核

### 2.1 SR-M3-B23（两处无消费公开导出面）

**2.1.1 `tests/e2e/fixtures/m3-env.js`**

| 检查点 | 镜像字节实测 | 判定 |
|---|---|---|
| `:22` 导出列表 | `export { profileReply, seedAccount };` —— `call` 项已删 | 符合 |
| `:20` 导入绑定 | `import { fakePlatform, profileReply, seedAccount, call } from '../../integration/account-health/_fixture.js';` —— `call` 绑定**保留** | 符合 |
| 该绑定是否真被使用 | `:127` `const r = await call(env.baseUrl, \`/api/accounts/${disabled.accountId}/action\`, {...})`，结果在 `:131` 参与 `status/applied` 断言 | 真实使用，非「导入留着没人用」 |
| 全仓是否仍有模块从 `m3-env.js` 导入 `call` | 全语料仅一处 import 该模块：`tests/e2e/account-buttons.spec.js:10` = `{ startM3Env, seedSevenStates, profileReply, seedAccount }`，无 `call`；全仓 `import * as` 仅 1 处（`tests/integration/identity/binding.test.js:17`，目标非本文件）；动态 `import(`／`require(` 命中 0 | 无消费者，删之正确 |
| 是否出现「删导出顺手删掉唯一使用点」 | `:127` 调用仍在，`seedSevenStates` 的停用态种子仍经真实写端点建立 | 反向问题不成立 |
| 模块导出面（AST） | 4 面：`profileReply`、`seedAccount`（specifier，均被 spec.js:10 消费）、`startM3Env`、`seedSevenStates`（declaration，spec.js:22/:23 消费） | 全部有消费者 |

**2.1.2 `tests/integration/account-health/_fixture.js`**

| 检查点 | 镜像字节实测 | 判定 |
|---|---|---|
| `:171` 声明 | `function startServer(t, routes) {` —— **无 `export` 关键字**，模块私有 | 符合 |
| 同模块内部调用 | `:126` `const api = await startServer(t, routes);`（`m3Fixture` 内），函数体 171—179 一字未动 | 真实使用 |
| 全仓是否有人从本文件导入 `startServer` | `startServer` 全仓命中：本文件 `:126/:171`；`tests/integration/library/_fixture.js:56`（该文件自己的 export，被 library 的 presence/routes 测试消费）；`tests/integration/identity/routes.test.js:18`（本文件局部函数）；`tests/integration/server/http.test.js:9`（本文件局部函数）。**无一从 account-health/_fixture.js 导入** | 无消费者，收窄正确 |
| 本文件其余导出是否有零消费 | 5 面全部有消费者：`fakePlatform`→m3-env:20/runner.test:9；`profileReply`→m3-env:20/actions.test:7/runner.test:9；`m3Fixture`→actions.test:7/runner.test:9；`seedAccount`→m3-env:20/actions.test:7/runner.test:9；`call`→m3-env:20/actions.test:7/runner.test:9 | 无其它无消费面 |

> 反例校验（本席自证检测器有效）：把 `call` 重新加回 `:22` 的导出列表、把 `export` 加回 `:171`，本席扫描器会将其列入
> `ZERO_CONSUMER_EXPORTS`（该判定逻辑与 r10 二审同口径，本席在 §4.1 用它扫出 3 个真孤儿并逐一处置，非空转）。

### 2.2 SR-M3-B24（UI 不可达尾部 + 死 token）

**`src/web/artist-panel/SourceButtons.vue:147-151` 现状**

```
147  background(item) {
148    if (!this.dark) return AB.light.background;
149    if (item.kind === 'homepage_fault') return AB.dark.faultBackground;
150    if (item.kind === 'identity_pending') return AB.dark.identityBackground;
151  },
```

**「删后无 undefined 路径」的独立证明（本席自己列链，未采信候选自述）**

1. `kind` 的产生处唯一：`toViewModel:127` = `isFault ? 'homepage_fault' : isIdentity ? 'identity_pending' : 'normal'`；
   三个布尔源为 `:121/:122` 的 `kinds.includes(...)`。**值域闭合为三值**，无第四种 kind、无外部注入 kind 的入口
   （组件只接 `accounts` prop，`toViewModel` 是唯一投影）。
2. `background` 的调用点唯一：全 `src`/`tests` 对 `background(` 的命中为 `:147` 定义与 `:156` 唯一调用；
   模板对 `buttonStyle(` 的调用唯一（`:14` `:style="buttonStyle(item)"`）；无第二处直接调 `background(...)`、
   无测试直调该私有方法。
3. `buttonStyle:152-154` 在 `mainColor(item)` 为 null 时**早退**：`mainColor:142-145` 对 `normal` 返回 `null`，
   `:154` `if (!color) return {}` —— 因此进入 `background` 的 `item.kind` 只能是 `homepage_fault` 或 `identity_pending`。
4. 亮色：`:148` 对两种可达 kind 均返回亮底；暗色：`:149`/`:150` 分别在两种可达 kind 上返回。
   **三条 return 覆盖全部可达输入**，删除尾部后无 undefined 路径。
5. `AB.dark.background` 已无任何文本读取点（`:80/:81` 分别读 `faultBackground`/`identityBackground`）。

**`src/web/shell/tokens.json` 现状**

| 检查点 | 实测 | 判定 |
|---|---|---|
| `accountButtons.dark` 叶子 | 仅 `faultBackground`（`#3A2320`）、`identityBackground`（`#2A2438`）；`background` 叶子不存在 | 符合 |
| 全仓是否仍读 `accountButtons.dark.background` | 对 `dark.background` 的全语料命中**只有一处**：`SourceButtons.vue:98` `'--sb-dark-bg': C.dark.background` | 无读取 |
| 二者是否同一路径 | 否：组件暗底用 `colors.dark.background`（`#121212`，`tokens.colors.dark`），与已删的 `accountButtons.dark.background` 是**不同父节点**；AST 成员链展开后为 `colors.dark.background`，非 `accountButtons.dark.*` | 候选表述正确 |
| JSON 合法性 | `JSON.parse` 通过；`vite build` 通过（84 modules，产物 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js`） | 合法 |
| 视觉面是否受损 | 183 暗底用例断言 fault/identity 两态暗底不同且暗于亮底，仍绿（§8）；该用例不涉及 normal 态暗底 | 行为不变 |

## 3. 不得回退项 B16—B22（逐条在镜像字节上核）

| 编号 | 本席镜像核对 | 裁定 |
|---|---|---|
| B16 | `src/server/config.js` 返回字段恰 6 个（host/port/dataDir/dbFile/libraryRoot/staticRoot），**无 `platformBaseUrl`**、全文无该串；`repository.js` 工厂方法恰 8 个（getRecord/putRecord/getFaultState/putFaultState/commitHumanAction/addAction/listActions/countOpenFaults），**无 `listRecords`/`countEvents`** | 未回退 |
| B17/B20 | `human-actions.js` 无 `unknown_action` 分支；动作分派只有 `disable`（`:8`）与直落 normal（`:25-34`），`:34` **显式 return**，无隐式 undefined 尾；无第二个 `action === 'normal'` 域枚举门。`:25` 的 `record.state === 'normal'` 是 170 幂等规则、`:95` 的是 167 冷却规则，两者是**不同规则的不同事实**，非「第二个动作枚举」 | 未回退 |
| B18 | `account-buttons.spec.js:132-142` 的 179 用例只断言 `borderTopWidth==='2px'`、`borderTopStyle==='solid'`、`borderTopColor` 为对应状态色；无 `focus()`、无 outline 断言；注释保留「键盘焦点框呈现 PENDING，不作验收」；非空断言（两态各 3 条） | 未回退 |
| B19 | `http-get.js`：`:9` 唯一 `setTimeout`→`abort`，`:49-51` `finally` 统一 `clearTimeout`；`fetch` 与 `res.text()` 都在 try 内 → **计时覆盖正文读取**；正文 `AbortError`→`timeout`、其余读错误→`read_failed`（`:35`）；两条 catch 返回结构均完整（status/finalUrl/redirectedOffDomain/errorKind/headers/body） | 未回退 |
| B21 | `sameOrigin:67-69` = `new URL(a).origin === new URL(b).origin`，**无 try/catch**；调用点 `:44` 在 `fetch` 与 `text()` 成功之后 | 未回退 |
| B22 | `tokens.json` 无 `spacing.unitPx`、无 `sizes.panelWidthPx`（顶层仅 `colors`/`accountButtons`）；`profile.js:23-32` 的 `parseHomepageUrl` **保留 try/catch→null**，注释为如实边界表述（畸形百分号→`URIError`→并入 null） | 未回退（catch 保留，r9 回归未复现） |

## 4. 第 4 项独立重扫（本席自写 AST 扫描，未复用任何历史脚本）

扫描器：`D:/tmp/b03r11-tools/item4-scan.mjs`（@babel/parser 7.29.12，经镜像 `package.json` 解析；Vue 取 `<script>` 块）。
覆盖面：`src`+`tests` 全量 js/vue + 根 `playwright.config.js`/`vite.config.js` = **76 模块**。
四类检测器均先自检再使用（检测器自检见 4.2、4.3）。

### 4.1 导出面（76 模块 127 面；35 文件范围内 55 面）

```
MODULES 76 EXPORTS 127 {"declaration":120,"specifier":2,"default":5,"export-all":0}
ZERO_CONSUMER 3
  ZERO {"file":"tests/integration/identity/_fixture.js","name":"tempDb","kind":"declaration","line":9}
  ZERO {"file":"playwright.config.js","name":"default","kind":"default","line":4}
  ZERO {"file":"vite.config.js","name":"default","kind":"default","line":4}
```

35 文件范围内：**55 面 = 50 具名声明 + 3 default + 2 重导出（`export { … }` specifier）**，与候选 §5.6 口径一致；
其中零消费仅 `playwright.config.js` default（消费方为 Playwright CLI，非 import，非孤儿）。

| 文件（35 文件内 20 个含导出面） | 导出面 | 消费方结论 |
|---|---|---|
| faults.js | 8（sharedIssueId / HOMEPAGE_FAULT_KIND / homepageIssue / recordTrusted404 / resolveIssue / appendVoidedAudit / openIssuesFor / faultsForAccount） | 全部有产品/测试消费者 |
| human-actions.js | 5（decideAction / commitAction / applyProbeResult / recoverByProbe / autoCheckPaused） | 全部有消费者 |
| probe-plan.js | 14 | 全部有消费者（产品 + probe-plan.test 等） |
| probe-runner.js | 1（createProbeRunner；工厂 3 方法由集成用例消费） | 有消费者 |
| probe-verdict.js | 1（classifyObservation） | 有消费者 |
| repository.js | 1（工厂 8 方法逐方法有调用） | 有消费者 |
| routes.js | 2 | main.js + 三处夹具 |
| http-get.js | 1（httpGet） | probe-runner + runner.test |
| profile.js | 3（homepageUrl / parseHomepageUrl / sameAccount） | probe-verdict + 测试（parseHomepageUrl 由 r10 用例直接消费） |
| sessions.js | 1（usableSession） | probe-verdict + 测试 |
| stream.js | 2 | main/_fixture/m3-env/sse.test |
| http.js | 1（createHandler） | main + 5 处夹具/测试 |
| query.js | 1（listArtistPanel） | artist-panel/routes + 8 处集成测试 |
| artist-panel/routes.js | 1（createPanelRoutes） | main/_fixture/sse.test |
| config.js | 1（loadConfig） | main + config.test |
| App.vue / SourceButtons.vue | 2 default | web/main.js、App.vue |
| playwright.config.js | 1 default | Playwright CLI（非 import 消费） |
| m3-env.js | 4（profileReply / seedAccount / startM3Env / seedSevenStates） | 全部 spec.js:10 消费；**无 `call`** |
| _fixture.js（account-health） | 5（fakePlatform / profileReply / m3Fixture / seedAccount / call） | 全部有消费者；**无 `startServer`** |

### 4.2 函数内不可达 return（0 处，含检测器自检）

检测规则：同块中「必然终止」语句之后的语句；「必然终止」递归覆盖 `return`/`throw`/`break`/`continue`、
两分支皆终止的 `if`、块尾终止的 `BlockStatement`、`try/catch/finally` 均终止的 `TryStatement`。

```
MODULES 76 UNREACHABLE_HITS 0
SELFTEST_HITS 2 (expect 2: a 的 return 3 与 b 的 return 3；d 合法)
```

（自检样例：`if(x){return 1}else{return 2} return 3;` 与 `try{return 1}catch{return 2} return 3;` 均被检出；
`if(x) return 1; return 2;` 不误报。B24 的尾部即属此类，已删。）

### 4.3 tokens.json 叶子（19 叶，零消费 0）

```
LEAVES 19  EXACT_READ 13  WHOLESALE_OBJECT_READS colors.light, colors.dark
```

| 叶子 | 读取方 |
|---|---|
| colors.light.primary / background / appBar；colors.dark.primary / surface / appBar（6） | `src/web/shell/theme.js:22`/`:23` 以对象整体传入 `themeOptions()`，`:9-14` 逐键读取 `primary/background/surface/appBar`（本席读 theme.js 原文核实，非仅凭成员链） |
| colors.light.surface / text / border；colors.dark.background / text / border（6） | `SourceButtons.vue:29-34`（CSS 变量 `--sb-*`） |
| accountButtons.stateBorderWidthPx / secondaryDotSizePx（2） | `SourceButtons.vue:8/:9`（BORDER/DOT） |
| accountButtons.fault.main / identityPending.main（2） | `SourceButtons.vue:6/:7`（FAULT/IDENTITY） |
| accountButtons.light.background / dark.faultBackground / dark.identityBackground（3） | `SourceButtons.vue:79/:80/:81`（`background()` 三条 return） |
| **合计 19，零读取 0** | 无 `accountButtons.dark.background`、无 `spacing.*`、无 `sizes.*` |

（检测器自检：向 19 叶注入一个「有父对象整体读取、但自身无读取」的叶子，修好后的检测器会把它判为 `ZERO_READ`
——首版因把嵌套成员表达式的中间前缀误当整体读取而漏判，本席已改为只记「最大成员链」并单独处理整体对象读取，
自检通过后才用于判定。）

### 4.4 config.js 字段（6 字段，零读取 0）

| 字段 | 读取方（含行） |
|---|---|
| host | `src/server/main.js:44` `server.listen(config.port, config.host, …)`、`:45` 日志；`config.test.js` |
| port | `main.js:44`、`:45`；`config.test.js` 4 用例 |
| dataDir | `config.js:31` 派生 `dbFile`、`:32` 派生 `libraryRoot`；`config.test.js:12/13/14/24` 断言派生与覆盖 |
| dbFile | `main.js:13` `openDatabase(config.dbFile)`；`config.test.js` |
| libraryRoot | `src/server/library/routes.js:17` `initialRoot: config.libraryRoot`；`config.test.js` |
| staticRoot | `main.js:43` `staticRoot: config.staticRoot` |

（`dataDir` 为对象字面量简写属性，首版正则漏采，已按 `config.js:30` 补入并人工核实上表读取方。）

### 4.5 本项新发现（与候选 §5.6 对照）

| 发现 | 位置 | 是否本轮漏报 | 处置 |
|---|---|---|---|
| `tempDb` 导出无外部消费者 | `tests/integration/identity/_fixture.js:9`（`:21` 同模块内部使用） | **否**。该文件不在 35 文件内、不被 35 文件任一导入，属 M2 既有字节（HEAD `a74f6b3` 同形，`git log` 确认最后改动为 M2 收口提交），r11 未触；候选 §5.6 已明写「db.js、identity/library 等非本批文件不在本轮 35 文件扫描范围」 | 登记 N03，归 M2/B02 范围处置，不阻断本轮 |
| `playwright.config.js` / `vite.config.js` default | 根配置 | 否，CLI 消费 | 不登记为缺陷 |
| 35 文件范围内其它零消费面 | — | **无** | — |

## 5. 候选自洽与边界核查

| 检查项 | 本席独立结果 | 判定 |
|---|---|---|
| §3 / §4 字节与哈希 | 35 块逐字节抽取，**35/35** 长度与 SHA256 一致；合计 **196148 字节**（与 §3 声明同值）；抽取后覆盖写入镜像，再逐文件复核仍 35/35（附 A） | 一致 |
| §3「4 修改 / 31 沿用」 | 与 r10 二审附 A 的 35 行交叉核对：**31 行哈希完全相同、4 行不同**，差值 `tokens.json -31`、`SourceButtons.vue -33`、`_fixture.js -7`、`m3-env.js -6`，合计 `-77`，`196225-77=196148` | 一致（差值恰等于各自声称的单行/单词删除：一行 31 字节 JSON 叶、一行 33 字节 `return AB.dark.background;`、`export ` 7 字节、`, call` 6 字节；无其它改动的字节空间） |
| §2.1 改动面描述 | 四处内容与镜像字节逐条相符（§2.1.1/§2.1.2/§2.2）；行号引用见 N01 | 实质一致 |
| §2.3 `[选择]` | 全文 `[选择]` 命中：§2.3 标题、S1—S14 说明（明示 r10/r11 零新增）、以及既有代码注释（probe-plan.js、profile.js、probe-verdict.js、playwright.config.js）；**r11 未新增任何 `[选择]`** | 一致 |
| §5.1 计数 | 本席实跑 277/20/1；构建产物哈希 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js` 与候选 §5.1/§5.5-㉖ **同值**（独立复现） | 一致 |
| §5.2 逐文件计数 | 10 个 `.test.js` 合计**实跑 130**（本席单独运行该 10 文件：tests 130 / pass 130 / fail 0），其余基线 147，合计 277；r11 0 增 0 删 | 一致 |
| §5.3 seq 映射 | 表格 **42 数据行、42 个唯一 seq**，集合**恰为 144—184 + 560**，缺 0、多 0、表头 1 个 | 一致 |
| §5.5 ㉓—㉗ | ㉓277/0、㉔20 passed（179 仍 `:132:1`、183 在列）、㉕1 passed、㉖构建哈希与体积——**均与本席实跑逐项对上**；㉗的 55 面/19 叶/3 条 return/唯一调用方与 §4 独立结论一致 | 一致（㉗标注精度见 N02） |
| §5.6 扫描范围 | 明写「范围 = 35 个文件」，并声明 db.js/identity/library 等不在范围；与 4.5 的 `tempDb` 归属不冲突 | 未越权 |
| §6.4 两处移交 | 144→158→B02、184→M4 两条三列表俱在，均写「不写成已实现」；无新增宿主、无伪造主页 | 未写成已实现 |
| PENDING | §2.4-6 列 150、151 部分、154、155、158、179 焦点、180、183；§5.3 的 158/179 行注明 PENDING；180/183 暗底 Hex 与可读性未擅自指定 | 未被写成已决 |
| 自宣 PASS | 首屏第 3 行与 §6.1 均写「本候选未宣布 PASS」；全文无「结论：PASS」 | 符合 |

## 6. 非阻断（只登记，不混入阻断计数）

- **N01（文字精度，建议改表）**：§2.1 与 §5.6-D 的行号沿用 r10 编号。r11 删掉一行后，`buttonStyle` 的唯一调用点
  实际在 `SourceButtons.vue:156`（候选写 `:157`）、`mainColor` 早退实际在 `:153-154`（候选写 `:154-155`）；
  同一段里 `:149/:150` 反而正确（删除点之前不受影响），可见是局部未随字节更新。结论（唯一调用方 + 早退 + 三态闭合）
  经本席独立复核成立，故仅登记；建议下一轮把这四处引用改成 r11 实际行号。
- **N02（文字精度，建议标注）**：§5.5-㉗ 把 `MODULES_PARSED 76` 与 `EXPORT_TOTAL 55` 并列，易被读成「76 模块共 55 面」。
  本席独立计数：76 模块共 **127** 面，**55 面是 35 文件范围内的数**。§5.6 正文已写明范围，故不构成漏报；建议在 ㉗ 标注范围。
- **N03（范围外既有事实）**：`tests/integration/identity/_fixture.js:9` 的 `export function tempDb` 无外部消费者
  （`:21` 同模块使用；`tests/integration/server/db.test.js:56` 是同名局部函数，不构成消费）。该文件为 M2 既有字节、
  不在 35 文件内、r11 未触、候选 §5.6 已声明范围，故**不是本轮漏报**；建议在 M2/B02 归属范围按同一口径收窄。
- **N04（引用标注，建议）**：§5.6-E 引用 `m3-env.js:22 export { profileReply, seedAccount, call }` 时，该行内容已是
  删除前（r10 态）的形态；结论列已注明 r11 删除，建议在引用处标「r10 态」以免被读成当前字节。

## 7. 五项逐条表态

1. **功能完整：成立。** 42 条 seq 映射表 42/42 无缺；r11 未改任何 `.test.js`/`.spec.js`（35 文件中 4 个改动均为
   tokens/组件/两个夹具，0 用例增删），故 seq→用例映射与 r10 已审状态逐字相同；本席独立实跑 277/20/1 全绿，
   179 仍 `:132:1`、183 暗底断言仍绿；B12/B14 移交面未写成已实现，PENDING 未被写成已决。
2. **模块化：成立。** 四处改动零 import 边变化（`call` 的 import 仍在且被使用，`startServer` 只是去掉可见性关键字）；
   领域（probe-plan/probe-verdict/human-actions/faults）可脱离 UI 由 `node --test` 直接跑；出网仍唯一在
   `platform/http-get.js`，分类/排期/持久化/处置各自唯一实现未动。
3. **禁止补丁套补丁：成立。** 修法全落在既有职责内做减法（删一个导出项、去一个 `export`、删一个不可达 `return`、
   删一个零消费叶子），无新建文件、无覆写/旁路/兼容层、无第二实现、无后置迁移；未靠「补消费者」保面。
4. **禁止给不存在的东西加判定、校验：成立。** 本席独立重扫：76 模块 127 面中，35 文件范围内零消费仅
   `playwright.config.js` default（CLI 消费）；不可达 return 0 处；19 个 token 叶全部有读取方（含 theme.js 的
   整体对象读取，已读原文核实 `palette.*` 逐键消费）；config 6 字段全部有读取方。B23 两处、B24 两处已消除，
   且未引入新的 undefined 路径（可达输入上恒有返回值）。
5. **必须留下良好的修改空间：成立。** 四处均为单点局部减法，不牵涉调用方、接口或其它文件；同一事实仍只在一处表示
   （`call` 的消费面只在 `_fixture` 导出与各导入方；暗底事实只在 tokens 一处；seq→用例只在 §5.3 一处）。

**综合：五项同时成立，本轮 PASS。** 四条非阻断只登记，其中 N01/N02/N04 为文字/引用精度，N03 为范围外既有事实；
均不改变本轮结论，也不构成「以结构好补功能缺」或反之。

## 8. 必跑命令与原文（本席镜像 `D:/tmp/b03r11-review-01`，node 直调，未用 npx）

```text
node node_modules/vite/bin/vite.js build
✓ 84 modules transformed.
dist/web/index.html                  0.40 kB │ gzip:   0.30 kB
dist/web/assets/index-Ii6HrSVy.css 704.06 kB │ gzip:  83.73 kB
dist/web/assets/index-D9Y0z2_l.js  103.45 kB │ gzip:  37.56 kB
✓ built in 3.44s
（stderr 仅有 Vuetify/Sass 既有弃用提示 256 条，非错误）
```

```text
node --test
ℹ tests 277
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3441.7697
```

```text
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list
Running 20 tests using 1 worker
  ok  6 [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  ok 10 [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  ...
  20 passed (9.9s)
```

```text
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list
Running 1 test using 1 worker
  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (347ms)
  1 passed (2.5s)
```

三条计数：**node 277 pass / 0 fail；e2e account-buttons 20 passed；smoke 1 passed**。

## 9. 未核验项与限制（如实登记）

1. **r10 候选原字节不可得**（作者已删除、且不读其镜像）：无法做 r10↔r11 逐字节 diff。本席改用 r10 二审附 A 的
   35 行长度/哈希做交叉核对（31 同 / 4 异 / 差值恰等于单行删除），并逐文件读 r11 字节确认无第四处改动；
   此为本轮「只改了这 4 个文件、且只改了声称的那几处」的最强可得证据，不宣称等同完整字节 diff。
2. **作者镜像 `D:/tmp/b03r7-exec-k1` 未读取**（按硬约束）：其日志原文（§5.5-㉓—㉗ 括注的文件）只以本席实跑复核，
   未核文件是否存在；本报告全部运行数字来自本席镜像。
3. **§6.4 历史逐字节未动**仍不可核（r10 已登记 SR-M3-N12 的同类限制延续），本轮只核当前两表内容与归属。
4. §5.6-D 中若干防御分支（如 `probe-runner.js:105 acc.lastCheckedAt ?? 0`、`health/routes.js:65-66`）本席做了
   静态可达性核对，未逐一构造运行时反例；这些面 r11 逐字未动，沿用前两审结论。

## 附 A. 35 块哈希比对（脚本输出摘录，`D:/tmp/b03r11-tools/extract.mjs`）

```text
§3 rows: 35
§4 blocks: 35
 1 OK  src/server/account-health/faults.js decl=4480 act=4480
 2 OK  src/server/account-health/human-actions.js decl=5768 act=5768
 3 OK  src/server/account-health/probe-plan.js decl=4752 act=4752
 4 OK  src/server/account-health/probe-runner.js decl=6695 act=6695
 5 OK  src/server/account-health/probe-verdict.js decl=2982 act=2982
 6 OK  src/server/account-health/repository.js decl=6658 act=6658
 7 OK  src/server/account-health/routes.js decl=4315 act=4315
 8 OK  src/server/platform/http-get.js decl=2770 act=2770
 9 OK  src/server/platform/profile.js decl=2796 act=2796
10 OK  src/server/platform/sessions.js decl=475 act=475
11 OK  src/server/artist-panel/stream.js decl=1803 act=1803
12 OK  src/server/http.js decl=4153 act=4153
13 OK  src/server/db/migrations/006_account_health_columns.sql decl=2347 act=2347
14 OK  src/server/main.js decl=2508 act=2508
15 OK  src/server/artist-panel/query.js decl=3692 act=3692
16 OK  src/server/artist-panel/routes.js decl=1504 act=1504
17 OK  src/server/config.js decl=1210 act=1210
18 OK  src/web/shell/tokens.json decl=755 act=755
19 OK  src/web/artist-panel/SourceButtons.vue decl=10550 act=10550
20 OK  src/web/App.vue decl=873 act=873
21 OK  src/web/main.js decl=1305 act=1305
22 OK  playwright.config.js decl=997 act=997
23 OK  tests/unit/account-health/probe-plan.test.js decl=6326 act=6326
24 OK  tests/unit/account-health/probe-verdict.test.js decl=10570 act=10570
25 OK  tests/unit/account-health/faults.test.js decl=7943 act=7943
26 OK  tests/unit/account-health/human-actions.test.js decl=9338 act=9338
27 OK  tests/unit/account-health/dependency-direction.test.js decl=4742 act=4742
28 OK  tests/unit/platform/egress-whitelist.test.js decl=4156 act=4156
29 OK  tests/unit/server/config.test.js decl=2482 act=2482
30 OK  tests/integration/account-health/_fixture.js decl=7061 act=7061
31 OK  tests/integration/account-health/runner.test.js decl=20300 act=20300
32 OK  tests/integration/account-health/actions.test.js decl=17287 act=17287
33 OK  tests/integration/account-health/sse.test.js decl=3652 act=3652
34 OK  tests/e2e/account-buttons.spec.js decl=22593 act=22593
35 OK  tests/e2e/fixtures/m3-env.js decl=6310 act=6310
RESULT: 35/35 consistent, bad=0
```

（复验后再次逐文件复算：`35-file re-verify after runs: 35/35 consistent`。）

与 r10 二审附 A 的交叉核对：

```text
r11 rows 35 r10 rows 35
r11 total bytes 196148
identical hashes vs r10: 31 / 35
changed vs r10: 4
  src/web/shell/tokens.json  786 -> 755  (delta -31)
  src/web/artist-panel/SourceButtons.vue  10583 -> 10550  (delta -33)
  tests/integration/account-health/_fixture.js  7068 -> 7061  (delta -7)
  tests/e2e/fixtures/m3-env.js  6316 -> 6310  (delta -6)
delta sum -77
```

## 附 B. 只读收尾

```text
git status --porcelain -- src tests
（空输出，开工前与收工前各一次）
```

仓库内唯一新增写入为本报告；未改候选、`src`、`tests`、`ledger`、`tools`、`git` 索引；未新建候选；未连接生产、
未使用真实账号凭据；平台数据仅来自镜像内本地假平台服务。本席只做一审，是否二审由主控决定。
