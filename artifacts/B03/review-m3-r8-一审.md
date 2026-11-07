PASS

# B03 / M3 候选整改轮 r8 —— 独立只读一审报告

> 一审结论：**FIRST_REVIEW_PASS**（阻断 **0** 条；非阻断 `FR-M3-N01`—`FR-M3-N05`；未核验 1 项）。
> 本结论仅为独立一审通过，不代表整批最终交付 PASS；依 `first-review.md` / `stage-acceptance.md`，
> 只有一审 PASS 且送二审候选与本报告绑定候选一致时，主控才可另派固定 `gpt-6.1-sol / ultra` 只读二审。
> 本席不宣布最终 PASS、不调用 Codex、不创建子代理、不集成、不修改任何候选/代码/测试。

判据 = 项目最高要求（五项原文照抄，缺一不可）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 1. 身份、绑定、隔离与审核范围

| 项 | 值 |
|---|---|
| 审核角色 | 非 GPT 独立一审（来源执行助手 ID 5；账号/模型 `custom:workbuddy-intl2 / deepseek-v4.1-flash-sg`） |
| 审核会话 | 本独立只读一审会话（与作者、主控、上轮一审/二审均不同会话）；无外部会话 ID 可报，不伪造。绑定标识 = 本报告路径 + 自建镜像 `D:/tmp/m3-r8-fr-9f3c21a7` |
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.2e007517.md` |
| 候选字节（复算） | `271466`（与派单一致；审核结束再复核仍一致） |
| 候选 SHA256（复算） | `117775819f4550d67b373278ec2faa8e2cda013732e4b52ef7c366136298736e`（与派单一致） |
| r7 二审（FAIL，3 阻断 B20—B22，本轮修的就是这三条） | `artifacts/B03/review-m3-r7-二审.md`；43412 字节；`b5a41b56cd69c9b8c9372adcee89a89d42cc75b7095fb10ab15c2c95f67d58eb`（本席全文实读） |
| r7 一审（PASS，参考） | `artifacts/B03/review-m3-r7-一审.md`；42906 字节；`7f728fee4487abe8c9b2eb0eda9e97e64fdef1e2dad6f2a3084f7fa51f74e111`（本席全文实读，不作本轮通过依据） |
| 自建镜像 | `D:/tmp/m3-r8-fr-9f3c21a7/`（本会话新建，`Test-Path` 创建前为 `False`）；证据目录 `_work/` |
| 未复用镜像 | `D:/tmp/b03r7-exec-k1`、`D:/tmp/m3-r7-fr-7d2b91e4`、`D:/tmp/m3-r7-sr-83afa782`、`D:/tmp/m3-r6-sr-dacc160960`、`D:/tmp/m3-r6-review-a91f3e7c` 均**未读取、未复用、未作提取源、未运行** |
| 环境 | Node `v24.21.0`、Python `3.10.3`、PowerShell；Playwright `1.64.1` 使用候选配置的系统 Chrome（`channel:'chrome'`） |
| 仓库写入边界 | 仅本报告；全程未写 `src/`、`tests/`、`ledger/`、根配置；审核结束 `git status --porcelain -- src tests` 为空 |
| 审核范围 | §1 判据、§2.1 改动面、§3 全 35 文件哈希、§4 全 35 代码块、§5.1—5.6、§6.1—6.5；B20—B22 真闭合、第 4 项扫描表真伪与遗漏、两处保留分支理由、不回退 B06—B19 + FR-M3-01/02/04/05、B12 四通道与 B14、候选自洽、PENDING 边界 |

**镜像搭建**：用自写 `extract.js` 按候选 §4 约定（开栏行末含换行起 → 闭栏行首三反引号之前，含文件结尾换行）逐字节抽出 35 文件，全部 LF、无 BOM；`build-mirror.js` 从 `git ls-files` 取权威清单，复制 `src/`、`tests/` 及 `package.json`/`package-lock.json`/`playwright.config.js`/`vite.config.js`（排除 35 候选路径，由候选块覆盖），共 51 个跟踪文件；`node_modules/` 以 robocopy `/E` 全量复制；`dist/web/` 由候选源码 `node node_modules/vite/bin/vite.js build` 现场产出（**未使用仓库 M2 基线 dist/web**）。仓库 `src/` 处于 M2 基线（无 `account-health`），故 M3 代码只能来自候选 §4 块，本席自行拼装可运行树。

## 2. 阻断条目

**本轮阻断条目：0 条。** 派单规定的阻断格式为「规则/seq｜现象｜复现命令与实跑输出｜判定依据（原件文件+行号）｜修法归属层」。本轮逐条复核 B20—B22 收口、第 4 项扫描表、两处保留分支、不回退、候选自洽，未发现触发 `FIRST_REVIEW_FAIL` 的真实阻断（详见 §3—§6）。三处修法的「修法归属层」均落回二审指定的既有职责文件，未改层、未新建产品文件。

## 3. B20—B22 逐条闭合判定

### 3.1 B20（第 4 项：第二个动作判定 + 函数尾隐式 undefined 出口）——闭合

**真无第二个动作判定**：`human-actions.js:8` 仅剩 `if (action === 'disable')`（disable 与 normal 行为不同，是必要分支），全文**无** `action === 'normal'` 判定；disable 分支 `:19` 返回后，`normal` 计算 `:25-34` 直接落函数体，函数尾不再有隐式 undefined 出口。

**改动面逐字节证实**：本席由 r8 字节逆推 r7（删去 r8 的两行新增说明注释 `:23-24`，将 `:20-21` 与 `:24-33` 收进 `if (action === 'normal') { … }` 并 +2 缩进），重构结果 **5606 字节 / `3deaee7563b87c615b84f088215f2dcfab92c8bd7c14f2834332f7c0792818db`**，与 r7 一审/二审登记的 r7 哈希逐字相符。故 r7→r8 的唯一结构变化就是「删外层 if 与配对括号 + 去缩进」，唯一内容新增是两行说明注释；业务行（`already_normal` 守卫、next 构造、event、hideButton）除缩进外逐字未动。

**语义守恒自验（22/22）**：本席自写探针，将重构 r7 模块与 r8 模块同载入比对：

```text
LEGAL12 {"cases":12,"identical":12,"diffs":0}          # 3 状态 × 2 动作 × 2 hasOpenFault
COMMIT10 {"cases":10,"identical":10,"diffs":0}         # 6 状态/动作 + 2 save 失败 + 2 hasOpenFault 变体
NORMAL_FIELDS {"state":"normal","version":4,"normalSince":5000,"lastVerdict":"","nextDueAt":0,"pending":0,"eventAction":"normal","eventAt":5000,"eventVersion":4,"hideButton":false}
DISABLE_FIELDS {"state":"disabled","version":4,"plan":{"version":1,"stage":0,"anchorAt":5000,"nextDueAt":2592005000,...},"event":{"action":"disable","at":5000,"version":4},"hideButton":true}
```

`already_normal`（normal 且无新故障）、`hasOpenFault` 放行新故障、`normalSince` 刷新、`lastVerdict`/`nextDueAt`/`pending` 清零、event 的 action/at/version、hideButton 均与 r7 逐对象相同。

**「bogus 直调得到 normal 决策」是否构成新静默错误——不构成**：本席确认 `decideAction(record,'bogus')` 现在返回 normal 决策对象（r7 返回 `undefined`）。但：
1. 唯一生产调用方 `account-health/routes.js:39` 的 `commitAction` 前置 `:33` 已把 `action` 收窄为 `disable|normal`，非法动作在 `:33` 被 `badRequest('invalid_action')` 400 截止，**永不进入领域**；`decideAction/commitAction` 其余调用仅在 `human-actions.test.js`（只传 disable/normal）。
2. r7 二审 B20 明确要求「disable 之后按已保证的 normal 路径计算」，并写明「不把绕开路由的输入算作当前用户可达故障，也不要求领域再加枚举校验」。
3. 若为 bogus 再加一层领域枚举判定，正是最高要求第 4 项禁止的「对上层已保证的不变量重复校验」，修法不得新增第二层枚举/适配器。
4. 旧行为是 `undefined` → `commitAction` 间接 `TypeError`，并非更清晰的领域错误契约。

故该落体符合二审指定改法，非新阻断；候选 §5.4-3 已「差异如实登记，不作为对外行为变化宣称」。

### 3.2 B21（第 4 项：成功路径不可达 catch）——闭合

`http-get.js:67-69` 现为 `function sameOrigin(a,b){ return new URL(a).origin === new URL(b).origin; }`，**try/catch 与 false 回退已删**，`redirectedOffDomain: !sameOrigin(url, res.url)`（`:44`）语义保留。

**唯一调用链**：`sameOrigin` 为私有 helper，全仓唯一调用在 `:44`，只在 `:13` fetch 成功、`:27` `res.text()` 成功后执行；`httpGet` 生产调用方仅 `probe-runner.js:73,110`（传 `homepageUrl()` 生成的字符串），测试调用方传字符串。若 URL 不可解析，fetch 会先在 `:14-23` 失败返回 `connection`，到不了 `:44`；成功响应的 `res.url` 恒为已解析绝对 URL。故 `new URL` 在成功路径不可抛。

**真实 socket 探针（本席自写）**：

```text
ORIGIN_PROBE {
  "sameOrigin":  {"ok":true,"status":200,"redirectedOffDomain":false,"body":"hello-A"},
  "crossOrigin": {"ok":true,"status":200,"redirectedOffDomain":true,"body":"hello-B","finalUrl":"http://127.0.0.1:11913/x"},
  "badUrl":      {"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false},
  "unreachable": {"ok":false,"errorKind":"connection","redirectedOffDomain":false}
}
```

同源→false、跨域真实 302→true、非法 URL→connection（在 helper 前截止）、不可达→connection；B19 唯一计时器（`:6` 单 AbortController、`:9` 单 setTimeout、`:49-51` finally clearTimeout、三返回路径）逐字未动。

### 3.3 B22（第 4 项：零消费数据叶子）——闭合

`tokens.json` 现仅 `colors` + `accountButtons`（786 字节），`spacing.unitPx` 与 `sizes.panelWidthPx` 两节点**整删**。

- **JSON 合法**：`JSON.parse` 通过。
- **消费面**：`theme.js` 只读 `tokens.colors.light/dark`（`themeOptions` 取 primary/background/surface/appBar，`:9-14,22-23`）；`SourceButtons.vue` 读 `tokens.accountButtons`（`AB`）与 `tokens.colors`（`C`），逐叶子：`AB.stateBorderWidthPx`(:77)、`AB.secondaryDotSizePx`(:78)、`AB.fault.main`(:75)、`AB.identityPending.main`(:76)、`AB.light.background`(:148)、`AB.dark.faultBackground`(:149)、`AB.dark.identityBackground`(:150)、`AB.dark.background`(:151)；`C.light.text/surface/border`、`C.dark.background/text/border`(:98-103)。
- **剩余 20 个叶子全部有消费方**（本席独立枚举，见 §4.3）；`unitPx`/`panelWidthPx` 在 `src`/`tests` 除定义外零命中。
- **构建通过**：`vite build` exit 0（`✓ 84 modules transformed`，产出 `dist/web/index.html 407B`、`index-ARpiCAEu.css 704061B`、`index-Do17Nfdh.js 103628B`）；E2E 视觉断言 174—183 全绿。
- **未新增占位读**：组件 8px 间距仍为字面量，未把布局改为读 token，未加「字段存在」测试。

## 4. 第 4 项扫描表真伪与遗漏复核

### 4.1 导出枚举（52 具名 + 3 default）

本席自写 sweep 对 35 文件枚举 `export function/const/class` 与 `export default`：**52 具名 + 3 default = 55**，与候选 §5.6-A 的 52/3 相符；**潜在孤儿导出（无定义文件外引用且定义内仅 1 次）= 0**。全部具名导出的「定义文件外引用」最少为 2（如 `homepageIssue`/`cumulativeCheckDays`/`parseRetryAfterMs`/`createProbeRunner`/`parseHomepageUrl`/`sameAccount`/`startM3Env`/`seedSevenStates`）。

抽样 ≥10 个导出并核对真实消费方（非文本命中）：

| 导出 | 类型 | 实际消费方（本席实读） |
|---|---|---|
| `decideAction` | function | `human-actions.test.js:29,42,74,83,112,153,160`；经 `commitAction:40` 内部调用 |
| `commitAction` | function | `routes.js:39`（唯一生产方）+ `human-actions.test.js:92,95,105` |
| `applyProbeResult` | function | `probe-runner.js:31` + `human-actions.test.js` |
| `recoverByProbe` | function | `probe-runner.js:47` + test |
| `autoCheckPaused` | function | `probe-runner.js:68` + test |
| `classifyObservation` | function | `probe-runner.js:77,111` + `probe-verdict.test.js` 全量 |
| `httpGet` | async function | `probe-runner.js:73,110`（唯一白名单产品调用方）+ `runner.test.js:268,335,366` |
| `homepageUrl` | function | `probe-runner.js:72,109` + `probe-verdict.test.js` |
| `parseHomepageUrl` | function | `probe-verdict.js:28` |
| `sameAccount` | function | `probe-verdict.js:29` |
| `usableSession` | function | `probe-verdict.js:38` + test |
| `createAccountHealthRoutes` | function | `main.js:40` + `_fixture.js`/`m3-env.js` |
| `createHandler` | function | `main.js:43` + 4 个集成夹具/测试 |
| `loadConfig` | function | `main.js:12` + `config.test.js` 4 用例 + `probe-plan.test.js` |
| `createPanelRoutes` / `createEventStream` / `PANEL_CHANGED` | function/const | `main.js:24,26,39` + `_fixture`/`sse.test` |

工厂返回方法（repository 8、probe-runner 3）本席按符号名计数并核实际调用：`getRecord`(47)、`putRecord`(6)、`getFaultState`(37)、`putFaultState`(10)、`commitHumanAction`(2=定义+routes:53)、`addAction`(2=定义+repository:136)、`listActions`(10)、`countOpenFaults`(2=定义+actions.test:153)、`runProbe`(34)、`deliverResult`(24)、`checkArchivedAccounts`(3)——全部有当前调用。

### 4.2 config.js 返回字段（6 个）

`config.js` 返回 `host/port/dataDir/dbFile/libraryRoot/staticRoot`（`platformBaseUrl` 已于 r7 删除）。调用点：`config.host/port → main.js:44`；`config.dbFile → main.js:13`；`config.libraryRoot → library/routes.js:17`；`config.staticRoot → main.js:43`；`dataDir` 无生产直接读，但它是 `config.js:31`（dbFile）与 `:32`（libraryRoot 缺省）的**真实派生基值**，`config.test.js` 读取返回的 dataDir 核派生/覆盖关系。与 B16 删除的纯死字段 `platformBaseUrl` 性质不同，判「有派生消费，保留」，与 r7 二审对 B16 的裁定同口径。

### 4.3 tokens.json 全部叶子（20 个）

删除后 `colors` 12 叶（light/dark × primary/background/surface/appBar/text/border）+ `accountButtons` 8 叶（stateBorderWidthPx/secondaryDotSizePx/fault.main/identityPending.main/light.background/dark.background/dark.faultBackground/dark.identityBackground）= **20 叶，全部有消费方**（§3.3）。**注意**：候选 §5.6-C 标题写「r8 删除后 14 叶子」，实为 20；表格 4 行实际枚举 8+2+2+8=20 且正确，仅标题数字陈旧（登记 `FR-M3-N01`，非阻断）。

### 4.4 两处保留分支复核

1. **`profile.js:20-29` `parseHomepageUrl` try/catch→null**：该函数是「平台响应最终 URL 反解」职责的唯一**导出**实现（seq 158），null 是其全值契约——`sameAccount(parsed!==null)`（`profile.js:35`）与 `classifyObservation` 的 `identity_mismatch`（`probe-verdict.js:29`）直接消费 null。**本席实测：当前所有调用方传入的 `baseUrl` 均为合法绝对 URL（`http://fake.test`、`http://127.0.0.1:<port>`），catch 分支当前未被任何用例触发；且在真实链上若 `baseUrl` 不可解析，`homepageUrl` 会先生成相对/非法 URL 使 fetch 在 `http-get.js:14-23` 失败，到不了 `parseHomepageUrl`。** 故该 catch 从当前可达性看亦非被触发分支。但它是**导出纯函数**（非私有 helper）的 total-function 契约（「不匹配主页形态→null」含解析失败），删除会把契约从「返回 null」改为「抛错」；这与 B21 的私有 `sameOrigin`（唯一内部调用、输入被同一链机械保证）性质不同。**本席接受其保留**，并将「当前调用方不触发该 catch」的事实如实登记（`FR-M3-N03`），供二审裁量；本条不据此阻断。
2. **`probe-runner.js:108-118` `checkArchivedAccounts` try/catch→traces**：这是 seq 560 验收计划点 (3)「检查失败不影响主流程，仅留痕」在本域的唯一实现层（`artifacts/B03/fill.json` 的 560 项 `plan` 原文含「(3) 检查失败不影响主流程，仅留痕」）；`fetchGet` 是构造注入缝（`_fixture.js:121` 注入参数，当前 3 个用例注入非缺省实现），批量循环单账号失败不中断整批是该规则要求的当前行为，上层无第二层把异常转 traces。**保留成立**。（候选 §5.6-D 将「仅留痕」表述为「GM-239 原文要求」不精确——GM-239 原文仅「定期低频检查已归档…确认后取消归档」，该行为来自 fill.json 的 560 plan 点 (3)；登记 `FR-M3-N02`，非阻断。）

### 4.5 遗漏扫描

本席另扫「未用本地函数」与「未用 import」：**无未用本地函数**；`tests/e2e/account-buttons.spec.js:10` 从 `m3-env.js` import 了 `call` 但全文未使用（uses=1=import 行）——**仅测试文件的死 import，非产品公开面、非判定/校验，且 r7→r8 该文件逐字未动（沿用），非本轮新面**（登记 `FR-M3-N05`，非阻断）。除上述外未发现新的零消费导出、零消费 config 字段、零消费 token 叶子或不可达私有分支。

## 5. 不回退（B06—B19 + FR-M3-01/02/04/05）与 B12 四通道、B14

**文件层**：35 文件中 32 个与 r7 逐字节一致（本席以 r7 一审/二审登记的 35 哈希为基线机器比对），仅 3 个修改（B20/B21/B22）。B16（`config.js`/`repository.js`/`main.js`/`config.test.js`）、B18（`account-buttons.spec.js`）、B19（`http-get.js` 计时面）、B06—B15 判定面文件均「沿用」零改动；`http-get.js` 仅 `sameOrigin` 变化，B19 计时/finally/三返回路径逐字保留，`runner.test.js` 的 stallBody/abortBody 两用例在 276 内通过。

| 既有问题 | 本席独立证据 | 结论 |
|---|---|---|
| B06 | `query.js`→`App.vue`→`SourceButtons.vue`；四通道 JSON 200/7 画师；E2E 20 全过 | 未回退 |
| B07 | `SourceButtons.vue:75-78,98-103` 状态色/边框/圆点全来自 tokens，无第二套色值 | 未回退 |
| B08 | `routes.js:38,43,49` 按当次 homepageIssue 判新待办；actions.test 在 276 内 | 未回退 |
| B09 | `probe-runner.js` SHA 仍 `06d1cc14…`（6695B）；`receivedAt`(:76)/`parseRetryAfterMs`(:78)/`nowMs`(:91) 未动 | 未回退 |
| B10 | `human-actions.js:55-68` 原请求 at/version 审计，无缺字段回退 | 未回退 |
| B11 | `human-actions.js:76-77`、`probe-runner.js:89` 唯一组装原观察 | 未回退 |
| B12 | 见下四通道探针 | 未回退 |
| B13 | `web/main.js`、`http.js:112-114`、`stream.js` 逐字未动；145 E2E 在 20 内 | 未回退 |
| B14 | 见下 MENU 探针 | 未回退 |
| B15 | `routes.js:66` detail 透传、`SourceButtons.vue:187` 呈现；162 真实 SQLite RAISE E2E 在 20 内 | 未回退 |
| FR-M3-01 | `routes.js:49-50` 仅 `resolveIssue(targetIssue)`；`faults.js` 只解决同 issue | 未回退 |
| FR-M3-02 | `repository.js:133-138` 同一 `withTransaction` 包三写；`db.js:24` 唯一事务实现 | 未回退 |
| FR-M3-04 | 同 B10；`repository.js` 落 at/voided/detail；runner.test 在 276 内 | 未回退 |
| FR-M3-05 | `probe-plan.js:84-86` `Math.max(retryAfterMs, 7d)` | 未回退 |

**B12 四通道（本席自写 `probe-b12-r8.mjs`，真实服务 + 真实 SSE + 真实审计行 + 系统 Chrome）**：

```text
JSON  {"status":200,"artists":7,"urlFound":false}
SSE   {"actionStatus":200,"applied":true,"status":200,
       "frame":": connected | event: panel-changed | data: {\"kind\":\"account-health\",\"accountId\":3,\"change\":\"disable\",\"at\":1794002658175}","urlFound":false}
AUDIT {"rows":4,"urlFound":false}            # fault_event detail 无主页 URL
DOM   {"anchorCount":5,"anchorsWithHref":[],"titles":["主页地址待平台核实"],
       "contentHasProfile":false,"contentHasHttpUrl":false,"reviewWorkbenchCount":0,"externalRequests":[]}
```

四通道均无伪造主页 URL；`externalRequests: []` 实证裁定三「界面操作不触发外部网络请求、只读本地记录」。真实主页路径/稳定标识仍按 §6.4-1 移交 B02，未写「已实现」。

**B14（无 F13 替身、携带同一对象、诚实反馈）**：右键双问题账号打开菜单，本席实测：

```text
MENU {"opened":true,
      "entries":["acct:4:homepage_404 acct:4:identity_pending"],
      "items":["账号主页/存在性故障（…）","账号关联/归属待确认（…）"],
      "actions":["正常","停用"],
      "entryHasReviewHash":false,
      "noteAfterClick":"处理入口随审核工作台（M4）提供"}
B14  {"dualIssueExpected":"acct:4:homepage_404","dualIssuePresent":true,"identityPresent":true,"reviewWorkbenchCount":0,"noFakeHost":true}
```

`data-issue` 与域内 `sharedIssueId` 两对象同值、宿主元素计数 0、无 `#/review` 深链、提示诚实将来时；无 F13 替身。

## 6. 候选自洽

- **§3 / §4 逐字节**：`extract.js` 抽 35 块逐一匹配 §3 声明字节/SHA256，**35/35 一致，合计 195192 字节**（§3 声明 195192）；全部 LF、无 BOM。
- **§2.1 = 实际改动集**：机器比对 r8 块 vs r7 登记哈希，**恰 3 个变化**（`human-actions.js`、`http-get.js`、`tokens.json`），32 个沿用；与 §2.1 申报的 3 个修改集合完全相等，无多无少。
- **§5.3 映射**：42 数据行、42 唯一 seq = 144…184 + 560，**无缺、无多、无重复**；11 条 UI 行均有实际验收用例（E2E 20 全过）。
- **§6.4 未改**：两表仍三列、`144→158→B02`、`184→184（M4）→B03`、正文「本移交不写成『已实现』」均在；与 r7 二审记录的实质内容一致。**字节级「一字未改」因 r7 候选已删除不可复核**（登记未核验项，与 r7 二审 N09 同类局限），不作阻断。
- **PENDING 未成已决**：`§2.4-6` 清单（150、151 部分、154、155、158、179 焦点、180、183）维持；§5.3 中 150/154/158 标「PENDING 不填」、179 标焦点 PENDING；全文 `已实现/已闭合` 仅出现在 r5 既闭项（B13/B15）与否定式（「不写已实现」「不宣布闭合」）；无移交面冒充已实现。
- **§5.6 与代码一致**：表列消费方与代码实读一致（§4 已逐项复核），仅标题叶子计数与一处规则归属措辞不精确（N01/N02），不影响判定。
- **N08 已改**：§5.5-⑥ 现为 `account-buttons.spec.js:132:1`，并附勘误说明；本席 r8 实跑同为 `:132:1`（见 §7）。

## 7. 必跑命令原始计数、35 文件复验与仓库洁净度

工作目录 `D:/tmp/m3-r8-fr-9f3c21a7/mirror`，node 直调，未用 npx。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  EXIT 0   ℹ tests 276   ℹ pass 276   ℹ fail 0   ℹ cancelled 0   ℹ skipped 0   ℹ todo 0   ℹ duration_ms 3360.4068
node node_modules/vite/bin/vite.js build
  EXIT 0   ✓ 84 modules transformed.  dist/web/index.html 0.40 kB │ assets/index-ARpiCAEu.css 704.06 kB │ assets/index-Do17Nfdh.js 103.46 kB │ ✓ built in 3.63s
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
  EXIT 0   Running 20 tests using 1 worker … [6/20] … account-buttons.spec.js:132:1 › 179 … … 20 passed (9.8s)
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
  EXIT 0   [1/1] m0-smoke-empty-shell … 1 passed (2.4s)
```

三条命令计数与申报 **276 / 20 / 1** 完全相符，各执行一次即绿，无动态端口 6000 / `fetch failed` / `bad port` 签名。**用例数独立对账**：本席按 `^\s*test\(` 统计 29 个 `.test.js` 合计 **276**，其中 §5.2 的 10 个 M3 文件合计 **129**（与 §5.2 表逐行相符），本轮 0 增 0 删。

**§3↔§4 与最终复验**：抽块 35/35 匹配；全部探针/构建/E2E 结束后再次全量复核 **`FINAL 35-FILE RE-VERIFY: 35/35 ALL MATCH`，195192 字节**；候选文件在本席镜像从未被探针替换。

```text
git status --porcelain -- src tests
（空输出）
```

审核初始与结束均为空；候选 SHA256 结束复核仍 `117775819f4550d67b373278ec2faa8e2cda013732e4b52ef7c366136298736e`、271466 字节。本席唯一写入仓库的文件为本报告（在 `artifacts/` 下，不在 `src tests` 内）。

## 8. 非阻断登记与未核验项

### 8.1 非阻断（只登记，不整改）

- **FR-M3-N01｜§5.6-C 标题叶子计数陈旧。** 标题写「r8 删除后 14 叶子」，实为 **20** 叶；表内 4 行实际枚举 8+2+2+8=20 且逐叶消费方正确。纯数字陈旧，不改任何消费判定与代码，非阻断（与 N08 行号笔误同类，属记录层数字）。
- **FR-M3-N02｜§5.6-D probe-runner 行的规则归属措辞不精确。** 该行称「seq 560（GM-239）原文要求『单个账号检查失败只留痕、不抛错、不影响主流程』」；GM-239 原文仅「后端运行时定期低频检查已归档的可靠身份账号是否恢复，确认后取消归档」，该「仅留痕」行为实来自 `fill.json` seq 560 的 `plan` 点 (3)。要求真实存在（验收计划），仅出处表述不精确，保留理由成立，非阻断。
- **FR-M3-N03｜`parseHomepageUrl` catch 当前调用方不触发（可达性观察）。** 本席实测所有 `baseUrl` 均为合法绝对 URL，且真实链上不可解析 baseUrl 会先使 fetch 失败，故该 catch 当前不被触发；保留以「导出纯函数 total-function null 契约」为据（§4.4-1），本席接受，但登记供二审裁量。不据此阻断（profile.js 与 r7 逐字节一致，非本轮新面，且 r7 二审未列此条）。
- **FR-M3-N04｜§5.3 表头重复。** §5.3 表格在数据行前出现两次「表头 + 分隔行」（候选约 4570—4572 行），属 markdown 排版重复，渲染不影响、不涉判定，非阻断。
- **FR-M3-N05｜`account-buttons.spec.js` 死 import。** `:10` 从 `m3-env.js` import `call` 但全文未用；仅测试文件死 import、非产品公开面、非判定/校验，且该文件 r7→r8 逐字未动（沿用、非本轮新面），非阻断。

### 8.2 未核验项（如实登记，不影响本轮结论）

1. **§6.4 两表与 r7 候选的逐字节一致性**：r7 候选已删除、git 无记录、禁用镜像不复用，只核到实质内容（三列、`144→158→B02`、`184→184(M4)→B03`、不写已实现）与 r7 二审记录相符；不宣称完成逐字节比对。
2. **作者镜像 `D:/tmp/b03r7-exec-k1/` 及其 `r8-*.log`**：按派单未读取、未复用，故候选 §5.5 内嵌日志与作者磁盘日志的字面一致性未交叉核验；本席以自建镜像实跑为唯一运行证据。

## 9. 五项逐条表态与结论

1. **功能完整：满足。** 42 条 seq 在 §5.3 逐行登记（本席复核 42/42 无缺无多），node 276/276、E2E 20/20 + smoke 1/1 全绿；B20 合法 12 组合 + commit 10 组合经本席独立探针 **22/22 逐对象相同**，语义未丢；B21 同源/跨域语义经真实 socket 探针证实；B22 删除后构建与视觉断言 174—183 全绿；B12/B14 按裁定登记移交、不写「已实现」；PENDING 不填、不写验收条件；不丢 seq 覆盖。
2. **模块化：满足。** r8 无新增/删除 import 边；`http-get.js` 仍唯一出网点、白名单不变（egress 守卫绿）；B20 只删领域内对上层已保证动作枚举的重复判定（routes→human-actions 单向），B21 只删私有 helper 内不可达 catch，B22 只删零消费数据节点；领域可脱离 UI 测试（B20 探针为纯领域调用，全量 node 套件不依赖 Vue/DOM）。
3. **禁止补丁套补丁：满足。** 三处修法全部是删除（重复枚举判定、不可达 catch、零消费数据节点）或落体收口（normal 计算移出 if 包裹），无新建产品文件、无覆写/旁路/兼容层、无第二出网器、无第二套枚举校验；动作合法枚举唯一判定仍在 `routes.js:33`，normal 语义唯一在 `human-actions.js`，同一事实不重复表示；003/006 迁移未改。
4. **禁止给不存在的东西加判定、校验：满足（本轮新面成立）。** 二审实证三处违反（B20 重复判定+隐式 undefined 尾、B21 不可达解析回退、B22 零消费 JSON 叶子）已逐项消除；全 35 文件第 4 项穷举扫描（52 具名/3 default/6 config 字段/20 token 叶子/防御分支/测试辅助）本席独立复核：**0 孤儿导出、0 新增零消费面**；两处保留分支（`parseHomepageUrl` 导出契约 / `probe-runner:108-118` seq 560 计划点）理由成立；未新增占位消费者或「字段存在」测试。N03 为可达性观察，非新面阻断。
5. **必须留下良好的修改空间：满足。** B20 限于 `human-actions.js` 一个函数体（导出签名/调用方不变），B21 限于 `http-get.js` 一个私有 helper，B22 限于 `tokens.json` 两个叶子；三处局部小改，0 删 0 改用例；3 个修改文件集中在二审指定层，32 个沿用文件零改动；B02 真实平台 origin 责任、M4 F13 入口均按移交登记，不在本批预置。

功能完整与第 2—5 项并列成立；审核 PASS 需五项同时成立 —— 本轮五项均成立，故判 **FIRST_REVIEW_PASS（阻断 0 条）**。候选自身明示「本候选未宣布 PASS」；本结论不代替 Codex 二审，不宣布最终交付 PASS。若候选内容发生任何实质修改（含 §5.6 数字勘误），须重新绑定新候选字节、按项目流程重走一审，一审 PASS 且候选一致后方可二审。

## 附 A. 35 文件字节与 SHA256 复验（本席镜像实算 = §3 声明，35/35，合计 195192 字节）

| # | 文件 | 字节 | SHA256 | r8 处置 |
|---:|---|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 沿用 |
| 2 | src/server/account-health/human-actions.js | 5768 | 80f961065e5068fbb5a077dbe0123bbe50a25abd9af30e3834a89dd7e696f522 | r8 修改（B20） |
| 3 | src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 沿用 |
| 4 | src/server/account-health/probe-runner.js | 6695 | 06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6 | 沿用 |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 沿用 |
| 6 | src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | 沿用 |
| 7 | src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 沿用 |
| 8 | src/server/platform/http-get.js | 2770 | 31875afae87fd4166054699f7f215cad7052d87adeb4022ee2b5cda9d74364b8 | r8 修改（B21） |
| 9 | src/server/platform/profile.js | 2459 | 040817358611aaef38aac54de6d7a8b849c29b0365540b44d9128efa5fddc7a6 | 沿用 |
| 10 | src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 沿用 |
| 11 | src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 沿用 |
| 12 | src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 沿用 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 沿用 |
| 14 | src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | 沿用 |
| 15 | src/server/artist-panel/query.js | 3692 | 8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89 | 沿用 |
| 16 | src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 沿用 |
| 17 | src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | 沿用 |
| 18 | src/web/shell/tokens.json | 786 | 71e055b6fa0b8ffb3edc8d0e26543a314cb0bb2c67b77fe5a2dd7fa660345eb4 | r8 修改（B22） |
| 19 | src/web/artist-panel/SourceButtons.vue | 10583 | 5ce1c3bf58ed4f4ff6eb977f93ff6be959d3bd6702cef1806349e727e28b0499 | 沿用 |
| 20 | src/web/App.vue | 873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c | 沿用 |
| 21 | src/web/main.js | 1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef | 沿用 |
| 22 | playwright.config.js | 997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad | 沿用 |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 | 沿用 |
| 24 | tests/unit/account-health/probe-verdict.test.js | 9868 | 721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c | 沿用 |
| 25 | tests/unit/account-health/faults.test.js | 7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 | 沿用 |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 | 沿用 |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 | 沿用 |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 | 沿用 |
| 29 | tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | 沿用 |
| 30 | tests/integration/account-health/_fixture.js | 7068 | afa90cebfc3900cc497e3c1bc66527c71c3a7da6b781c7e48f213c655bb8f4f0 | 沿用 |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b | 沿用 |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 沿用 |
| 33 | tests/integration/account-health/sse.test.js | 3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f | 沿用 |
| 34 | tests/e2e/account-buttons.spec.js | 22599 | 9d62ce92dce18529ef9dbbdf37257f7a218ca20ce7cd28ef7dac14868e7fa2b9 | 沿用 |
| 35 | tests/e2e/fixtures/m3-env.js | 6316 | 29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8 | 沿用 |

## 附 B. 判据原件定位（本席实际读取，非转引方案文档）

| seq | 规则 ID | 02 原件位置 | 本轮用途 |
|---:|---|---|---|
| 144 | G-CAND-151 | `G_CURRENT_EFFECTIVE_CLEAN.json:957` | 左键真实主页（末段 PENDING，不补造）；B12 停止伪造/移交依据 |
| 149 | G-CAND-156 | `:992` | 超时/403/429 视为不确定、保留原观察与计划、7 天复检 |
| 151 | G-CAND-158 | `:1004` | 7 天复检、优先 Retry-After |
| 154 | G-CAND-161 | `:1022` | 30 天从确认停用瞬间起算 |
| 155 | G-CAND-162 | `:1028` | 同源合法跳转可接受、跨域保持不确定（B21 语义依据） |
| 158 | G-CAND-165 | `:1046` | 每平台真实主页/标识细则 PENDING（§6.4-1 移交 B02） |
| 161 | G-CAND-168 | `:1064` | 已停用不得重复提交（B20 disable 分支依据） |
| 179 | G-CAND-187 | `:1172` | 2px 只锁状态边框、焦点框另待 Grill（B18 收窄维持） |
| 184 | G-CAND-192 | `:1202` | 悬停提示三要素、详细记录走右键 F13（§6.4-2 移交 M4） |
| 560 | GM-239 | `GM_F01.json:1`（list 第 239 号） | 定期低频检查已归档账号；`checkArchivedAccounts` catch 依据为 `fill.json` 560 plan 点(3) |
| G162—G165 | — | `09_需求补全与用户裁决/当前仍待核实的需求缺口.md` | 平台 UID/主页路径/官方跳转/限流会话「待平台取证」——§6.4-1 依据 |

未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接真实平台或生产实例；未使用生产凭据。本报告是本席唯一写入仓库的文件。
