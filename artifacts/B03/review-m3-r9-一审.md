FAIL

# B03 / M3 候选整改轮 r9 —— 独立只读一审报告

> 一审结论：**FIRST_REVIEW_FAIL**（阻断 **1** 条 `FR-M3-01`；非阻断 `FR-M3-N01`—`FR-M3-N04`；未核验 2 项）。
> 本结论仅为独立一审，不代表整批最终交付结论；依 `first-review.md` / `stage-acceptance.md`，一审未 PASS 时不得提交二审。
> 本席不写代码、不修改候选/测试/生产数据、不集成、不调用 Codex、不创建子代理；唯一写入为本报告。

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
| 审核会话 | 本独立只读一审会话（与作者、主控、上轮一审/二审均不同会话）；无外部会话 ID 可报，不伪造。绑定标识 = 本报告路径 + 自建镜像 `D:/tmp/m3-r9-fr-5c81d2` |
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.13331284.md` |
| 候选字节（复算） | `273983`（与派单一致；审核结束再复核仍一致） |
| 候选 SHA256（复算） | `115fec5d13e16f24c61fdf8f4f1267b5d1e0569fc7b5617aeb939343d412369b`（与派单一致） |
| r8 一审（本席上轮 PASS，本轮基线） | `artifacts/B03/review-m3-r8-一审.md`；35504 字节；全文实读，**不作本轮通过依据** |
| r7 二审（3 阻断 B20—B22，r8 已闭合） | `artifacts/B03/review-m3-r7-二审.md`；43412 字节；全文实读 |
| 自建镜像 | `D:/tmp/m3-r9-fr-5c81d2/`（`Test-Path` 创建前为 `False`）；证据目录同根 |
| 未复用镜像 | `D:/tmp/b03r7-exec-k1`、`D:/tmp/m3-r8-fr-9f3c21a7`、`D:/tmp/m3-r7-fr-7d2b91e4`、`D:/tmp/m3-r7-sr-83afa782`、`D:/tmp/m3-r6-sr-dacc160960`、`D:/tmp/m3-r6-review-a91f3e7c` 均**未读取、未复用、未作提取源、未运行** |
| 环境 | Node `v24.21.0`；Playwright `1.64.1`（候选配置的系统 Chrome，`channel:'chrome'`）；仓库 commit `a74f6b3` |
| 仓库写入边界 | 仅本报告；全程未写 `src/`、`tests/`、`ledger/`、根配置；审核结束 `git status --porcelain -- src tests` 为空 |
| 审核范围 | §1 判据、§2.1 改动面、§3 全 35 文件哈希、§4 全 35 代码块、§5.1—5.6、§6.1—6.5；N01—N05 逐条验真、B20—B22 不回退、B06—B19 + FR-M3-01/02/04/05 不回退、B12 四通道、B14、候选自洽、PENDING 边界 |

**镜像搭建**：自写 `extract.mjs` 按候选 §4 约定（开栏行末含换行起 → 闭栏行首三反引号之前，含文件结尾换行）逐字节抽出 35 文件，全部 LF、无 BOM；`build-mirror.mjs` 从 `git ls-files`（459 条）复制 450 个非候选跟踪文件（35 个候选路径中 9 个在 git 内被跳过——`src/server/{http,main,config}.js`、`artist-panel/query.js`、`web/shell/tokens.json`、`web/{App,main}.js`、`playwright.config.js`、`tests/unit/server/config.test.js`；其余 26 个由候选块新建）；`node_modules/` 以 `robocopy /E` 全量复制；`dist/web/` 由候选源码 `node node_modules/vite/bin/vite.js build` 现场产出（**未使用仓库 M2 基线 dist/web**）。仓库 `src/` 处于 M2 基线（无 `account-health`），故 M3 代码只能来自候选 §4 块。

## 2. 阻断条目（1 条）

### FR-M3-01｜N03 删除的 catch 在真实链上并非不可达：`decodeURIComponent` 对含畸形百分号的 `res.url` 抛 `URIError`，`runProbe` 由「返回 uncertain」变为无判定中断

**规则/seq**：seq 158（G-CAND-165），02 原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1046`，原文（本席实读）：
> 「若平台/来源类型无可靠的账号式主页标识或不能确认同一主体，**保持停用且结果为不确定**，不可仅以网页可访问/标签页面200认定成功。」

**现象（真实代码位置）**：
- `src/server/platform/profile.js:21-28` 现为直调 `new URL(finalUrl)`（`:22`）、`new URL(trimSlash(baseUrl))`（`:23`），随后 `:27` 执行 `decodeURIComponent(parts[1])` / `decodeURIComponent(parts[2])`，**无任何保护**。
- 唯一调用方 `src/server/account-health/probe-verdict.js:28`：`const parsed = parseHomepageUrl(obs.finalUrl, expected.baseUrl);`，本函数无 try。
- 真实上游两处：`src/server/account-health/probe-runner.js:77`（`runProbe` 内 `classifyObservation`，**无 try**，异常直接拒绝整个探活）与 `:111`（`checkArchivedAccounts` 内，处于 `:108-120` 的 try/catch 中，降级为 `traces`，不受影响）。
- `obs.finalUrl` 来自成功 fetch 的 `res.url`（`src/server/platform/http-get.js:44` 之前的成功返回路径）。**`new URL` 不校验百分号转义**：`new URL('http://h/profile/100%/x').pathname === '/profile/100%/x'`，`new URL('http://h/profile/a%zz/x').pathname === '/profile/a%zz/x'`，二者随后 `decodeURIComponent` 均抛 `URIError: URI malformed`。
- 即：`new URL` 可解析 ≠ 身份段可解码。r9 的「不可达」论证只覆盖前者。

**复现命令与实跑输出**（本席镜像，真实回环 HTTP 服务 + 真实 `httpGet` + 真实 `runProbe`，未改候选 35 文件）：

```text
node probe-n03.mjs
DIRECT_INVALID_R9   {"threw":true,"name":"TypeError","message":"Invalid URL"}
DIRECT_INVALID_R8   {"threw":false,"value":null}
DIRECT_BAD_BASE_R9  {"threw":true,"name":"TypeError","message":"Invalid URL"}
DIRECT_BAD_BASE_R8  {"threw":false,"value":null}
MALFORMED_PCT_R9    {"threw":true,"name":"URIError","message":"URI malformed"}
MALFORMED_PCT_R8    {"threw":false,"value":null}
CROSS_ORIGIN_R9     {"threw":false,"value":null}
PATH_MISMATCH_R9    {"threw":false,"value":null}
TOO_SHORT_R9        {"threw":false,"value":null}
OK_R9               {"threw":false,"value":{"platform":"p","stableUid":"u1"}}
SAME_ACCOUNT_OK     true
SAME_ACCOUNT_NULL   false
REDIRECT_OBS        {"ok":true,"status":200,"finalUrl":"http://127.0.0.1:5933/profile/%E0%A4%A/u1","errorKind":null,"redirectedOffDomain":false}
REDIRECT_CLASSIFY_R9{"threw":true,"name":"URIError","message":"URI malformed"}
REDIRECT_PARSE_R8   {"threw":false,"parsed":null,"same":false}

node probe-n03b.mjs        # 真实 runProbe（createProbeRunner + 真实 httpGet + 真实 302）
RUNPROBE_R9         {"ok":false,"name":"URIError","message":"URI malformed"}
WRITES_AFTER_THROW  0
```

`probe-n03b` 的服务端对 `/profile/p/u1` 返回 `302 Location: /profile/%E0%A4%A/u1`，随后 200 且带 `x-page-kind: profile` / `x-account-uid: u1`。`runProbe` 直接以 `URIError` 拒绝，`putRecord`/`putFaultState` 调用数为 **0**：既无 verdict、无 `uncertain`、也无原观察与计划落库。

**判定依据**：
1. 原件 `:1046` 要求「不能确认同一主体 → 保持不确定」。最终 URL 的身份段无法解码，正是「不能确认同一主体」；r9 不产生任何判定而中断，该条规则在此输入类上未落地（最高要求第 1 项）。
2. 候选 §5.4-4、§5.6-D（候选 `:4903`）以「**不可达**」为删除依据，但该论证只覆盖 `new URL`，未覆盖 `decodeURIComponent`；此处存在「尚待校验的外部原始值」（服务端可控的路径段百分号转义），与 B21 的 `sameOrigin`（两参均已是同一链机械保证的已解析 URL、无二次解析）**不同形**。删除前提为假（最高要求第 4 项）。
3. 行为差异是真实的：r8 该路径返回 `null` → `classifyObservation` 落 `uncertain('identity_mismatch')`；r9 抛出。差异不止「契约更严格」，而是**从有判定变为无判定**。

**修法归属层**：仍在 `src/server/platform/profile.js` 同一函数（seq 158 的唯一身份反解实现）。把「不可解析 / 不可解码 → null」的 total 契约保留在该唯一解析点；**不**在 `probe-verdict` 加补偿 try、**不**新增 URL 前置校验器、**不**新增分类分支。等价做法：百分号解码失败并入既有 null 返回。**N03 按「不可达」删除不成立，应撤回该删除**（r8 的 try/catch→null 形态即满足本要求）。

**为何阻断**：真实链可达（真实 302 + 真实 fetch + 真实 `runProbe`，非绕开路由的构造直调）；行为从 `uncertain` 变为中断且零落库；该函数是 seq 158 的唯一实现；候选的「不可达」记录与事实不符。测试全绿（276/20/1）不能抵销：现有用例的真实 302（`runner.test.js:122`）跳转到 `/home` 良构路径，未覆盖畸形百分号。

**边界说明（不作阻断）**：派单要求实测的「直接传非法字符串直调」一类，本席判定**可接受**——全仓 `tests/` 对 `parseHomepageUrl` 零直接 import（仅 `probe-verdict.test.js:9` 命中 `homepageUrl`），无夹具/探针直传非法串，上层不产生该类输入。阻断点是 `decodeURIComponent` 这一**真实可达**类，与前者不同。

## 3. N03 调用链与非法输入实测（派单（一）逐项）

| 派单项 | 本席实测 | 结论 |
|---|---|---|
| `finalUrl` 来自成功 fetch 的 `res.url` | `http-get.js:44` 前仅有 `:13` fetch 成功 + `:27` `res.text()` 成功两条前置；失败路径 `finalUrl` 虽为请求串但 `errorKind` 非空，`probe-verdict.js:13` 已早退 | 成立（`new URL` 可解析） |
| `baseUrl` 来自注入配置，真实/测试路径均可解析 | 生产由 `main.js`/`routes.js` 注入；测试为 `http://fake.test`、`http://127.0.0.1:<port>`；若 baseUrl 不可用，`homepageUrl` 先产出不可 fetch 的串，`:14-23` 归 `connection` 早退 | 成立 |
| 全仓是否有直接传非法字符串的调用 | `Grep 'parseHomepageUrl|homepageUrl\\(|sameAccount'` 全仓：`parseHomepageUrl` 仅 `probe-verdict.js:3,28`；测试仅 `homepageUrl` 两处 | **零**，不构成该条阻断 |
| 「格式不匹配」仍返回 null | `CROSS_ORIGIN_R9` / `PATH_MISMATCH_R9` / `TOO_SHORT_R9` 均 `null`；`SAME_ACCOUNT_NULL=false` | 完整保留 |
| 自造非法输入直调的行为变化 | 直接非法串：r8 `null` → r9 `TypeError`；**畸形百分号（真实 `res.url` 可达）**：r8 `null` → r9 `URIError` | 前者可接受；**后者为阻断** |

> r8 侧行为证据说明：r8 候选已删除、禁用镜像不复用。本席以「r9 文件 −2 行注释 + 回填 try/catch」做结构近似重建，得 `2453` 字节（r8 登记 `2459`），**差 6 字节，不宣称逐字节还原**；r8 行为结论取自 r8 一审 §4.4-1 对同一函数的自述（「删除会把契约从『返回 null』改为『抛错』」）与 r7/r8 附 A 的同一 `2459 / 040817…` 登记。本报告不以该重建作任何通过/不通过依据，阻断仅依赖 r9 现行代码的真实可达性。

## 4. N01—N05 逐条验真（已清 / 未清）

| 项 | 本席独立核对 | 判定 |
|---|---|---|
| **N05** 死 import | `tests/e2e/account-buttons.spec.js:10` 现为 `{ startM3Env, seedSevenStates, profileReply, seedAccount }`，`call` 已删；四项用途计数 `2/2/2/7`（均 ≥2）；`call` 仍由 `_fixture.js:181` 导出，`actions.test.js:7`、`runner.test.js:9` 导入并实际调用，`m3-env.js:20,22,127` 中转与自用 | **已清** |
| **N03** 删 catch | 见 §2/§3：删除后 `decodeURIComponent` 在真实可达输入上抛错，删除依据「不可达」不成立 | **未清** |
| **N01** 叶子计数 | §5.6-C 标题现为「r8 删除后 **20** 叶子」，表内 8+2+2+8=20 | **已清** |
| **N02** 规则出处 | §5.6-D 该行（候选 `:4906`）现写「该行为来自 `artifacts/B03/fill.json` seq 560 的 `plan` 点 (3)『检查失败不影响主流程，仅留痕』（GM-239 原文仅『定期低频检查已归档…确认后取消归档』）」 | **已清** |
| **N04** 重复表头 | §5.3 段（候选 `:4561-4613`）机器统计：表头 **1**、分隔行 **1**、数据行 **42**、唯一 seq **42**（144…184 + 560，无缺无多无重） | **已清** |

## 5. B20 / B21 / B22 闭合不回退

三个文件本轮**逐字节沿用**（哈希与 r8 附 A 一致），并逐条复核结构：

- **B20**：`human-actions.js:8` 仅 `if (action === 'disable')`；全文无 `action === 'normal'` 判定；disable 在 `:19` 返回后，normal 计算 `:25-34` 直接落函数体，`:34` 显式返回，**无函数尾隐式 undefined 出口**。`commitAction:39-48` 未动。
- **B21**：`http-get.js:67-69` 为 `function sameOrigin(a, b) { return new URL(a).origin === new URL(b).origin; }`，**无 try/catch、无 false 回退**；`:44` `redirectedOffDomain: !sameOrigin(url, res.url)` 语义保留。B19 计时面：`:6` 单 `AbortController`、`:9` 单 `setTimeout`、`:49-51` `finally { clearTimeout }`，三条返回路径（`:14-23`/`:26-38`/`:40-48`）逐字未动。
- **B22**：`tokens.json` 仅 `colors`（12 叶）+ `accountButtons`（8 叶），**无 `spacing` / `sizes` 节点**，`JSON.parse` 通过。

## 6. 全量不回退、B12 四通道与 B14

**文件层**：35 文件中 33 个与 r8 附 A 的字节/SHA **逐一致**（机器比对，`unexpected=0`），仅 `profile.js`（2459→2653）与 `account-buttons.spec.js`（22599→22593）变化，与 §2.1 申报**完全相等**（2 改 / 33 沿用）。B16（`config.js` 无 `platformBaseUrl`、`repository.js` 无 `listRecords/countEvents`，grep 命中 0）、B18（spec 内 `focus(`/`outline` 命中 0）、B19（见 §5）均无回退。

**B12 四通道（本席自写 `probe-b12.mjs`：真实服务 + 真实 SSE + 真实 DB 事件表；DOM 通道由 E2E 实跑覆盖）**：

```text
B12_JSON        {"status":200,"artists":7,"hasHttpUrl":false,"hasProfilePath":false}
B12_SSE_TRIGGER {"status":200,"applied":true}
B12_SSE         {"status":200,"hasHttpUrl":false,"hasProfilePath":false,
                 "frame":": connected\n\nevent: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":8,\"change\":\"disable\",\"at\":1794003884500}"}
B12_AUDIT       {"rows":4,"types":["404"],"hasHttpUrl":false,"hasProfilePath":false}
B12_DOM_SOURCE  {"artists":7,"hasUrl":false,"hasProfile":false}
```

四通道均无伪造主页 URL；SSE 载荷只带「变了什么」。DOM 面由 `account-buttons.spec.js` 的 144/184 用例（真实浏览器、真实服务）覆盖，20/20 全过。

**B14（无 F13 替身、携带同一对象）**：本席直接读投影面：

```text
{"artists":7,"dualId":4,
 "dualFaults":[{"issue":"acct:4:homepage_404","kind":"homepage_404",...},
               {"issue":"acct:4:identity_pending","kind":"identity_pending",...}],
 "faultAccounts":[{"id":1,"f":["acct:1:homepage_404"]},{"id":2,"f":["acct:2:identity_pending"]},
                  {"id":4,"f":["acct:4:homepage_404","acct:4:identity_pending"]},{"id":6,"f":["acct:6:homepage_404"]}],
 "hasUrl":false,"hasProfile":false}
```

双问题账号携带两个独立 `sharedIssueId`，投影无 URL、无 `/profile/`；E2E 第 20 例断言 `data-issue` 同值、点击提示「处理入口随审核工作台（M4）提供」、宿主计数 0、无深链。无 F13 替身。

## 7. 候选自洽

- **§3 / §4 逐字节**：抽出 35 块逐一匹配 §3 声明字节/SHA256，**35/35 一致，合计 195380 字节**（§3 声明 195380）；全部 LF、无 BOM。全部探针/E2E 结束后再次全量复核仍 35/35。
- **§2.1 = 实际改动集**：机器比对 r9 块 vs r8 附 A 哈希，**恰 2 个变化**（`profile.js`、`account-buttons.spec.js`），33 个沿用；与 §2.1 申报集合完全相等。
- **§5.3**：1 表头 + 1 分隔行 + 42 数据行 + 42 唯一 seq（含 560），无重复表头（N04 已清）。
- **§5.6**：C 标题 20（N01 已清）；D 行出处为 `fill.json` seq 560 plan 点 (3)（N02 已清）；A/B/E 段与 r8 一致。
- **§6.4**：两表仍在（2 分隔行），`144 → 158 → B02`、`184 → 184（M4）→ B03`，正文「本移交不写成『已实现』」保留。**与 r8 的逐字节一致性不可复核**（r8 候选已删除、git 无记录、禁用镜像不读），只核到实质内容与 r7 二审 §5 记录相符（见未核验项 1）。
- **PENDING 未成已决**：§2.4-6 清单（150、151 部分、154、155、158、179 焦点、180、183）维持；§5.3 中 150/154/158 标「PENDING 不填」，179 标焦点 PENDING；无移交面冒充已实现。

## 8. 必跑命令原始计数、仓库洁净度

工作目录 `D:/tmp/m3-r9-fr-5c81d2/mirror`，node 直调，未用 npx。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  EXIT 0   ℹ tests 276   ℹ pass 276   ℹ fail 0   ℹ cancelled 0   ℹ skipped 0   ℹ todo 0   ℹ duration_ms 3473.6426
node node_modules/vite/bin/vite.js build
  ✓ 84 modules transformed.  dist/web/index.html 0.40 kB │ assets/index-ARpiCAEu.css 704.06 kB │ assets/index-Do17Nfdh.js 103.46 kB │ ✓ built in 3.43s
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
  Running 20 tests using 1 worker … [6/20] account-buttons.spec.js:132:1 › 179 …  20 passed (10.1s)
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
  [1/1] m0-smoke-empty-shell   1 passed (2.4s)
```

三条命令计数与申报 **276 / 20 / 1** 完全相符；179 用例行号与 §5.5-⑮ 的 `:132:1` 同值（N08 维持）；构建产物哈希与候选 §5.5-⑰ 同值（`index-ARpiCAEu.css` / `index-Do17Nfdh.js`）。各执行一次即绿，无动态端口 6000 / `fetch failed` / `bad port` 签名。

```text
git status --porcelain -- src tests
（空输出）
```

审核初始与结束均为空；候选 SHA256 结束复核仍 `115fec5d…369b`、273983 字节。本席唯一写入仓库的文件为本报告（在 `artifacts/` 下，不在 `src tests` 内）。

## 9. 非阻断登记与未核验项

### 9.1 非阻断（只登记，不整改）

- **FR-M3-N01｜§5.4-4 / §5.6-D 的「不可达」记录与事实不符。** 两处把 `parseHomepageUrl` 的 catch 记为「不可达（r9 删除）」，依据只覆盖 `new URL`，未覆盖 `decodeURIComponent`。与 `FR-M3-01` 同源，撤回删除后自然消失；单独列出以便二审定位文字面。
- **FR-M3-N02｜`profile.js` 新增注释的断言偏窄。** `:19-20` 写「均已是可解析的绝对 URL，不设解析失败回退」——对 `new URL` 成立，但函数随后还做百分号解码，该句未覆盖第二层解析。属记录层表述，不单独阻断。
- **FR-M3-N03｜§6.4 与 r8 的逐字节一致性不可复核。** r8 候选已删除，git 无记录，禁用镜像不复用；只核实质内容（三列、`144→158→B02`、`184→184(M4)→B03`、不写已实现）。与 r8 未核验项同类。
- **FR-M3-N04｜作者镜像日志未交叉核验。** 候选 §5.5 内嵌 `D:/tmp/b03r7-exec-k1/r9-*.log` 的原文，本席按派单未读取该目录；本报告运行证据全部来自自建镜像实跑，二者计数一致但不宣称字面比对。

### 9.2 未核验项（如实登记）

1. §6.4 两表相对 r8 候选的逐字节一致性（同上 N03）。
2. r8 `profile.js` 的原始字节（用于精确 diff）：r8 候选已删除，本席只做结构近似重建（2453 vs 2459），不宣称还原；阻断不依赖该项。

## 10. 五项逐条表态与结论

1. **功能完整：不满足。** 42 条 seq 映射 42/42、node 276/276、E2E 20/20 + smoke 1/1 全绿；但 seq 158 在「最终 URL 身份段不可解码」这一**真实可达**输入上不产生「不确定」判定，`runProbe` 中断且零落库（`FR-M3-01`）。全绿不能抵销未覆盖的输入类。
2. **模块化：满足。** r9 无新增 import 边，仅删 1 条测试 import 项；`http-get.js` 仍唯一出网点、白名单不变；分类/排期/持久化/处置各自唯一实现未动；领域可脱离 UI 测试（276 项 node 套件不依赖 Vue/DOM）。
3. **禁止补丁套补丁：满足。** 本轮只有两处删除 + 记录层勘误；无新建产品文件、无覆写/旁路/兼容层、无第二出网器、无第二套枚举校验；身份反解仍只在 `profile.js` 一处。
4. **禁止给不存在的东西加判定、校验：不满足。** N05 死导入删除成立；但 N03 的删除前提「catch 不可达」为假——`decodeURIComponent` 对真实 `res.url` 可抛错。删除反而移除了外部输入边界上唯一处理层，制造了「上层未保证却按已保证处理」的新缺口。
5. **必须留下良好的修改空间：满足。** 改动限于 `profile.js` 一个函数体、`spec.js` 一行导入；接口与调用方不变，用例 0 增 0 删；0 个新增文件。

功能完整与第 2—5 项并列：第 2/3/5 项成立，**第 1、4 项不成立**，故判 **FIRST_REVIEW_FAIL（阻断 1 条）**。本结论不代替二审，也不宣布最终交付结论。整改须绑定新候选字节并重走一审；一审 PASS 且候选一致后方可二审。

## 附 A. 35 文件字节与 SHA256 复验（本席镜像实算 = §3 声明，35/35，合计 195380 字节）

| # | 文件 | 字节 | SHA256 | r9 处置 |
|---:|---|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 沿用 |
| 2 | src/server/account-health/human-actions.js | 5768 | 80f961065e5068fbb5a077dbe0123bbe50a25abd9af30e3834a89dd7e696f522 | 沿用 |
| 3 | src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 沿用 |
| 4 | src/server/account-health/probe-runner.js | 6695 | 06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6 | 沿用 |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 沿用 |
| 6 | src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | 沿用 |
| 7 | src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 沿用 |
| 8 | src/server/platform/http-get.js | 2770 | 31875afae87fd4166054699f7f215cad7052d87adeb4022ee2b5cda9d74364b8 | 沿用 |
| 9 | src/server/platform/profile.js | 2653 | 47163c309a1e698af08c7d9136ccf4f5cda5aa0fcb6eb605f2aa3e9b22d4e0be | r9 修改（N03） |
| 10 | src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 沿用 |
| 11 | src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 沿用 |
| 12 | src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 沿用 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 沿用 |
| 14 | src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | 沿用 |
| 15 | src/server/artist-panel/query.js | 3692 | 8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89 | 沿用 |
| 16 | src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 沿用 |
| 17 | src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | 沿用 |
| 18 | src/web/shell/tokens.json | 786 | 71e055b6fa0b8ffb3edc8d0e26543a314cb0bb2c67b77fe5a2dd7fa660345eb4 | 沿用 |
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
| 34 | tests/e2e/account-buttons.spec.js | 22593 | cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487 | r9 修改（N05） |
| 35 | tests/e2e/fixtures/m3-env.js | 6316 | 29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8 | 沿用 |

## 附 B. 判据原件定位（本席实际读取，非转引方案文档）

| seq | 规则 ID | 02 原件位置 | 本轮用途 |
|---:|---|---|---|
| 144 | G-CAND-151 | `G_CURRENT_EFFECTIVE_CLEAN.json:957` | 左键真实主页（末段 PENDING，不补造）；B12 移交依据 |
| 149 | G-CAND-156 | `:992` | 超时/403/429 视为不确定、保留原观察与计划、7 天复检 |
| 151 | G-CAND-158 | `:1004` | 7 天复检、优先 Retry-After |
| 154 | G-CAND-161 | `:1022` | 30 天从确认停用瞬间起算 |
| 155 | G-CAND-162 | `:1028` | 同源合法跳转可接受、跨域保持不确定 |
| 158 | G-CAND-165 | `:1046` | **本轮阻断判据**：「不能确认同一主体 → 保持不确定」 |
| 161 | G-CAND-168 | `:1064` | 已停用不得重复提交 |
| 179 | G-CAND-187 | `:1172` | 2px 只锁状态边框、焦点框另待 Grill |
| 184 | G-CAND-192 | `:1202` | 悬停三要素、详细记录走右键 F13 |
| 560 | GM-239 | `GM_F01.json:1`（list 第 239 号） | 定期低频检查已归档；catch 依据为 `fill.json` 560 plan 点(3) |
| G162—G165 | — | `09_需求补全与用户裁决/当前仍待核实的需求缺口.md` | 平台 UID/主页路径/官方跳转/限流会话「待平台取证」 |

未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接真实平台或生产实例；未使用生产凭据。本报告是本席唯一写入仓库的文件。
