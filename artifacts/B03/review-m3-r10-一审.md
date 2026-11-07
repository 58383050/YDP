PASS

# B03 / M3 候选整改轮 r10 —— 独立只读一审报告

> 一审结论：**FIRST_REVIEW_PASS**（阻断 **0** 条；非阻断 `FR-M3-N01`—`FR-M3-N03`；未核验 2 项）。
> 本结论仅为独立一审，不代表整批最终交付结论；依 `first-review.md` / `stage-acceptance.md`，一审 PASS 且候选一致时方可提交二审。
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
| 审核会话 | 本独立只读一审会话（与作者、主控、r9 一审会话均不同会话）；无外部会话 ID 可报，不伪造。绑定标识 = 本报告路径 + 自建镜像 `D:/tmp/m3-r10-fr-7b3c9e21` |
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.f309c8ea.md` |
| 候选字节（复算） | `282692`（与派单一致；审核结束复核仍一致） |
| 候选 SHA256（复算） | `f309c8ea14d017f3f8190e676ba17815ffe9d5db1eda6a591c4d30c8893f1597`（与派单一致） |
| r9 一审（本席上轮，本轮基线） | `artifacts/B03/review-m3-r9-一审.md`；全文实读；**不作本轮通过依据** |
| 自建镜像 | `D:/tmp/m3-r10-fr-7b3c9e21/`（`Test-Path` 创建前为 `False`） |
| 未复用镜像 | `D:/tmp/m3-r9-fr-5c81d2`、`D:/tmp/b03r7-exec-k1`、`D:/tmp/m3-r8-fr-9f3c21a7`、`D:/tmp/m3-r7-fr-7d2b91e4`、`D:/tmp/m3-r6-review-a91f3e7c` 均**未读取、未复用、未作提取源、未运行** |
| 环境 | Node `v24.21.0`；Playwright `1.64.1`（候选配置的系统 Chrome，`channel:'chrome'`）；仓库 commit `a74f6b3` |
| 仓库写入边界 | 仅本报告；全程未写 `src/`、`tests/`、`ledger/`、根配置；审核结束 `git status --porcelain -- src tests` 为空 |
| 审核范围 | §1、§2.1—2.5、§3 全 35 文件哈希、§4 全 35 代码块、§5.1—5.6、§6.1—6.5；FR-M3-01 闭合复验、N01—N05 不回退、B06—B22 不回退、B12 四通道、B14、候选自洽、PENDING 边界 |

**镜像搭建**：自写 `extract.mjs` 按候选 §4 约定（开栏行末含换行起 → 闭栏行首三反引号之前，含文件结尾换行）逐字节抽出 35 文件；`git ls-files` 之外的 `node_modules/` 以 `robocopy /E` 全量复制；`dist/web/` 由候选源码 `node node_modules/vite/bin/vite.js build` 现场产出（**未使用仓库 M2 基线 dist/web**）。仓库 `src/` 处于 M2 基线（`src/server/account-health` 与 `src/server/platform/profile.js` 均不存在），故 M3 代码只能来自候选 §4 块。

## 2. 对上轮 `FR-M3-01` 的判定：**已闭合**

### 2.1 三组反例在 r10 下返回 null 而非抛错（本席自建镜像实跑，未改候选 35 文件）

```text
node probe-literal.mjs        # 派单原文三组字面量
LITERAL "/profile/100%/x" "http://h.test"        => {"threw":false,"value":null}
LITERAL "/profile/a%zz/x" "http://h.test"        => {"threw":false,"value":null}
LITERAL "http://h.test/profile/p/u1" "not a url" => {"threw":false,"value":null}

node probe-m3-01.mjs          # 绝对 URL 形态（真实 res.url 形态）
PCT_100_R10       {"threw":false,"value":null}
PCT_ZZ_R10        {"threw":false,"value":null}
BAD_BASE_R10      {"threw":false,"value":null}
RELATIVE_R10      {"threw":false,"value":null}
```

### 2.2 沿 `classifyObservation` 得到 uncertain（不是抛）

```text
CLASSIFY_PCT_R10  {"threw":false,"value":{"verdict":"uncertain","reason":"identity_mismatch"}}
CLASSIFY_100_R10  {"threw":false,"value":{"verdict":"uncertain","reason":"identity_mismatch"}}
CLASSIFY_OK_R10   {"threw":false,"value":{"verdict":"success","reason":"same_account_homepage"}}
```

### 2.3 真实链复跑（真实 302 → 真实 fetch → 真实 `runProbe`；r9 此处抛错且零落库）

本席自建 `probe-m3-01.mjs`：本地真实 HTTP 服务对 `/profile/p/u1` 返回 `302 Location: /profile/%E0%A4%A/u1`，随后 200 且带 `x-page-kind: profile` / `x-account-uid: u1` / `x-homepage: 1`；`createProbeRunner` 注入真实 `httpGet` 与计数仓储。

```text
RUNPROBE_R10 {"ok":true,"voided":false,"verdict":"uncertain","lastObservation":{"status":200,"reason":"identity_mismatch","at":1794000000000}}
WRITES_AFTER 2 [["putRecord","uncertain",{"status":200,"reason":"identity_mismatch","at":1794000000000}],["putFaultState"]]
```

r9 一审同一链路为 `{"ok":false,"name":"URIError","message":"URI malformed"}`、`WRITES_AFTER_THROW 0`；本轮恢复为「有判定 + 两次落库」。seq 158（`G_CURRENT_EFFECTIVE_CLEAN.json:1046`「若平台/来源类型无可靠的账号式主页标识或不能确认同一主体，保持停用且结果为不确定」）在该输入类上重新落地。

**判定：`FR-M3-01` 已闭合。** 修法落在 `src/server/platform/profile.js` 同一函数（seq 158 唯一身份反解实现），未在 `probe-verdict` 加补偿 try、未新增前置校验器、未新增分类分支。

## 3. 新用例真伪与判别力（派单（一）逐项）

| 检查项 | 本席实测 | 结论 |
|---|---|---|
| 是否同时断言「null + uncertain」 | `probe-verdict.test.js:208` 断言 `parseHomepageUrl('/profile/a%zz/x', baseUrl) === null`；`:211-213` 经 `classifyObservation`（finalUrl = `<baseUrl>/profile/p/uid-1%zz`）断言 `verdict==='uncertain'` 且 `reason==='identity_mismatch'` | 两段都在，非只断言 null |
| 是否真能在 r9 字节上 FAIL | 本席以「删 `try` / `catch`、去缩进、其余逐字保留」重建 r9 语义版（`r9variant/src/server/platform/profile.js`，2743 字节；r9 候选已删，不能逐字节还原，见 §7.2）：`node --test` 得 `tests 23 / pass 22 / fail 1`，失败签名 `TypeError: Invalid URL`（`:208` 首断言） | **真 FAIL**，与作者 §5.5-⑱ 同签名 |
| 该用例的两段是否都能独立区分 | r9 语义版下 `classifyObservation` 单独复跑得 `{"threw":true,"name":"URIError","message":"URI malformed"}` | 第二段（真实解码路径）独立可判别 |
| 在 r10 上是否 PASS | `node --test tests/unit/account-health/probe-verdict.test.js` → `tests 23 / pass 23 / fail 0` | PASS |
| 是否放进既有职责文件 | 落在既有 `tests/unit/account-health/probe-verdict.test.js`（无新文件、无新目录层） | 是 |
| 旧 22 条是否逐字未动 | 从 r10 文件删去新增块（684 字节）并把导入行还原为 `import { homepageUrl } from`，所得字节 **9868 / `721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c`**，与 r9 §3 登记的该文件字节/哈希**完全相等** | **逐字未动（机器证明）** |

## 4. 恢复的 catch 是否只包必要的（派单（二））

`profile.js:22-33` 全文为：`try { new URL(finalUrl) → new URL(trimSlash(baseUrl)) → origin 比对 → pathname 分段 → decodeURIComponent×2 }`，`catch { return null }`。函数体内**没有任何 I/O、没有调用其它域函数、没有跨函数副作用**，catch 覆盖范围 = 该纯解析函数自身。

- 未把别处逻辑顺手包进去：`sameAccount`（`:35-42`）、`trimSlash`（`:44-46`）均在 try 之外，逐字未动。
- 格式不匹配的 null 路径**未被吞并或改变**（实跑）：

```text
CROSS_ORIGIN_R10   {"threw":false,"value":null}   # 跨域
PATH_MISMATCH_R10  {"threw":false,"value":null}   # 路径不是 /profile/...
TOO_SHORT_R10      {"threw":false,"value":null}   # 段数不足
OK_R10             {"threw":false,"value":{"platform":"p","stableUid":"u1"}}
SAME_ACCOUNT_OK true / SAME_ACCOUNT_NULL false
```

- 合法 URL 的返回值、`sameAccount` 消费面（`parsed !== null` 与 `identity_mismatch`）与调用方接口零改动：`probe-verdict.js` 本轮字节未变（哈希与 r9 相同）。

## 5. 既有闭合面不回退（派单（三））

| 面 | 本席核对 | 结论 |
|---|---|---|
| **B20** | `human-actions.js` 全文仅 `:8 if (action === 'disable')`，无 `action === 'normal'` 判定；normal 路径 `:25-34` 直落函数体并显式返回 | 不回退 |
| **B21** | `http-get.js:67-69` `sameOrigin` 无 try/catch、无 false 回退；`:44` 语义保留；`:6` 单 `AbortController`、`:9` 单 `setTimeout`、`:50` `finally clearTimeout` | 不回退 |
| **B22** | `tokens.json` 顶层键 = `colors,accountButtons`，`spacing`/`sizes` 均不存在 | 不回退 |
| **B16** | `config.js` 中 `platformBaseUrl` 命中 0；`repository.js` 中 `listRecords|countEvents` 命中 0 | 不回退 |
| **B18** | `account-buttons.spec.js` 中 `.focus(`/`outline` 命中 0 | 不回退 |
| **B19** | `http-get.js` 计时结构与三条返回路径逐字未动（文件哈希与 r9 相同） | 不回退 |
| **B06—B15 + FR-M3-01/02/04/05** | 相关 33 个文件哈希与 r9 逐一相同（§6.1）；`actions.test`/`runner.test`/`sse.test` 全绿 | 不回退 |
| **B12 四通道** | 本席自写 `probe-b12.mjs`（真实 API + 真实 SSE + 真实 DB 事件表）：见下 | 无伪造主页 URL |
| **B14** | `SourceButtons.vue:51` `data-issue`、`:57` 诚实提示；E2E 第 20 例断言 `hash===''`、`[data-testid="review-workbench"]` 计数 0、本地记录可见 | 无 F13 替身 |

```text
B12_JSON   {"status":200,"artists":2,"hasHttpUrl":false,"hasProfilePath":false}
B12_SSE    {"status":200,"hasHttpUrl":false,"hasProfilePath":false,
            "frame":"event: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":2,\"change\":\"disable\",\"at\":1700000000000}"}
B12_AUDIT  {"rows":1,"types":["404"],"hasHttpUrl":false,"hasProfilePath":false,
            "detailSample":["可信主页 404/410，本轮仍未恢复"]}
B12_DOM_SOURCE {"hasUrlKey":false,"hasProfileLiteral":false}
```

DOM 通道由 `account-buttons.spec.js` 的 144/184 用例（真实浏览器、真实服务）覆盖，本轮 20/20 全过。

## 6. 候选自洽（派单（四））

- **§3 / §4 逐字节**：抽出 35 块逐一匹配 §3 声明字节/SHA256，**35/35 一致，合计 196225 字节**（§3 声明 196225）；全部 LF、无 BOM。全部探针/E2E 结束后再次全量复核仍 35/35。
- **§2.1 = 实际改动集**：机器比对 r10 块 vs r9 一审附 A 的 35 个哈希，**恰 2 个变化**——`src/server/platform/profile.js`（2653→2796）、`tests/unit/account-health/probe-verdict.test.js`（9868→10570）；其余 33 个逐字节沿用（含 r9 已改的 `account-buttons.spec.js`）。与 §2.1 申报集合**完全相等**。
  - 说明：派单括注「profile.js + spec.js + probe-verdict.test.js 三个」按 **r8→r10 累计**成立（spec.js 于 r9 删死导入、r10 维持未动）；按 **r9→r10** 计为 2 个，与 §2.1 标题「r10 相对 r9 候选的改动」自洽。两种口径不矛盾，非缺件。
- **用例计数**：§5.2 表 16+23+16+23+8+3+4+20+13+4 = **130**（r9 列 129，+1）；全量 `node --test` 实测 **277**，与申报 277 一致。
- **§5.6-D 保留理由已改**：`profile.js parseHomepageUrl` 行由 r9 的「不可达、删除」改为「可达（外部输入边界真防御）」并注明 r10 恢复与判别出处；§5.4-4 保留 r9 原文并加 r10 推翻注记。
- **§6.4 未动**：两表仍在，`144 → 158 → B02`、`184 → 184（M4）→ B03`，正文「本移交不写成『已实现』」保留；与 r9 候选的逐字节一致性不可复核（r9 候选已删，见 §7.2），实质内容与 r9 一审 §7 记录相符。
- **PENDING 未成已决**：§2.4-6 清单（150、151 部分、154、155、158、179 焦点、180、183）维持；§5.3 中 150/154/158 标「PENDING 不填」，179 标焦点 PENDING；新增用例只固定「不可解码 → null → 不确定」这一 total 契约，未替 PENDING 的平台细则填空。
- **§5.3**：1 表头 + 1 分隔行 + 42 数据行 + 42 唯一 seq（144…184 + 560，无缺无多无重），N04 维持。

## 7. 必跑命令、仓库洁净度

工作目录 `D:/tmp/m3-r10-fr-7b3c9e21/mirror`，node 直调，未用 npx。

### 7.1 三条命令原始计数

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  ℹ tests 277   ℹ pass 277   ℹ fail 0   ℹ cancelled 0   ℹ skipped 0   ℹ todo 0   ℹ duration_ms 3411.1161

node node_modules/vite/bin/vite.js build
  ✓ 84 modules transformed.  dist/web/assets/index-ARpiCAEu.css 704.06 kB │ assets/index-Do17Nfdh.js 103.46 kB │ ✓ built in 3.37s

node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
  Running 20 tests using 1 worker … [6/20] account-buttons.spec.js:132:1 › 179 …  20 passed (9.8s)

node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
  [1/1] smoke.spec.js:3:1 › m0-smoke-empty-shell   1 passed (2.5s)
```

三条计数与申报 **277 / 20 / 1** 完全相符；179 用例行号 `:132:1` 与 §5.5-⑳ 同值（N08 维持）；构建产物哈希与 §5.5-㉒ 同值（`index-ARpiCAEu.css` / `index-Do17Nfdh.js`）。各执行一次即绿，无动态端口冲突 / `fetch failed` / `bad port` 签名。

### 7.2 反向判别（本席复现，非引用作者日志）

```text
r9 语义版（无 try/catch）：tests 23 / pass 22 / fail 1
  TypeError: Invalid URL            ← :208 首断言
r9 语义版 classifyObservation 单跑：{"threw":true,"name":"URIError","message":"URI malformed"}
r10 现行字节：            tests 23 / pass 23 / fail 0
```

r9 候选 `m03-plan.13331284.md` 已删除且 git 无记录，**r9 `profile.js` 的原始字节不可复得**（2653 字节 / `47163c30…e0be` 只能登记、不能复算）；本席以「同函数删 try/catch、去缩进」重建其语义（2743 字节），行为等价性由上述两组签名佐证。该不可核验项不影响本轮结论：阻断闭合只依赖 r10 现行代码的可达性与新用例的判别力。

### 7.3 仓库洁净度

```text
git status --porcelain -- src tests
（空输出）
```

审核初始与结束均为空；候选 SHA256 结束复核仍 `f309c8ea…1597`、282692 字节。本席唯一写入仓库的文件为本报告（在 `artifacts/` 下，不在 `src tests` 内）。

## 8. 非阻断登记与未核验项

### 8.1 非阻断（只登记，不整改）

- **FR-M3-N01｜新用例首断言注释与实测机制不符。** `probe-verdict.test.js:207` 写「身份段含畸形百分号（new URL 可解析、decodeURIComponent 抛 URIError）→ null，不抛」，但其输入 `'/profile/a%zz/x'` 是**相对 URL**，实际是在 `new URL` 处抛 `TypeError: Invalid URL`（本席 r9 语义版实跑签名，候选 §5.4-5 也如实写为 TypeError）。断言结果（null）正确、第二段已覆盖真实解码路径，故不影响判别力与闭合判定；属测试内注释与 §5.4-5 的表述不一致，记录层。
- **FR-M3-N02｜首断言输入类不在生产可达面。** 生产 `finalUrl` 恒为 `res.url`（绝对 URL），相对 URL 分支只为契约兜底；真正对应 `FR-M3-01` 的是 `:211-213` 的绝对 URL 段。不构成「给不存在的东西加判定」（产品侧 catch 本就存在，测试只固定契约），但判别力应归功于第二段。
- **FR-M3-N03｜§6.4 与 r8/r9 的逐字节一致性不可复核。** r9 候选已删除、git 无记录、禁用镜像不复用；只核实质内容（三列、`144→158→B02`、`184→184(M4)→B03`、不写已实现）。与 r9 一审未核验项同类。

### 8.2 未核验项（如实登记）

1. r9 `profile.js` / r9 候选 §4 的原始字节（用于精确 diff）：候选已删，本席只做语义等价重建，不宣称逐字节还原；结论不依赖该项。
2. 作者镜像 `D:/tmp/b03r7-exec-k1/` 内 `r10-*.log` 的原文：按派单未读取该目录；本报告全部运行证据来自自建镜像实跑，二者计数一致但不宣称字面比对。

## 9. 五项逐条表态与结论

1. **功能完整：满足。** 42 条 seq 映射 42/42、node 277/277、E2E 20/20 + smoke 1/1 全绿；seq 158 在「最终 URL 身份段不可解码」这一真实可达输入类上恢复「保持停用且结果为不确定」（`FR-M3-01` 闭合，真实 302 + 真实 fetch + 真实 `runProbe` 复跑：uncertain + 两次落库）。
2. **模块化：满足。** 产品 import 边零变化；仅新增 1 条测试 import 边（tests → platform，与既有 `homepageUrl` 同向）；`http-get.js` 仍唯一出网点、白名单不变；分类/排期/持久化/处置各自唯一实现未动；领域可脱离 UI 测试（277 项 node 套件不依赖 Vue/DOM）。
3. **禁止补丁套补丁：满足。** 修法为同一函数内恢复 try/catch→null，未新建文件、未加补偿 try、未加前置校验器、未加分类分支；「不可解析/不可解码 → null」的 total 契约仍只在 `parseHomepageUrl` 一处，`probe-verdict:28` 直接消费 null。
4. **禁止给不存在的东西加判定、校验：满足。** 该 catch 处在外部输入边界（`res.url` 的 pathname 可含任意百分号序列），本席以真实 302 链复现其可达性，非「上层已保证的不变量」重复校验；与 B21 的私有 `sameOrigin`（两参由同一链机械保证）不同形，B21 删除维持。新增用例判别真实（r9 语义版 FAIL / r10 PASS），非「给不存在的东西补证据」。
5. **必须留下良好的修改空间：满足。** 本轮改动限于 `profile.js` 一个函数体（try/catch + 注释如实化）与 `probe-verdict.test.js` 一条用例 + 一行导入；导出签名、调用方、既有 22 条用例（哈希级证明未动）与 B20—B22/B12/B14 面均未受影响；同一事实不重复表示（null 契约一处、seq→用例映射一处）。

功能完整与第 2—5 项并列：五项同时成立，**判 FIRST_REVIEW_PASS（阻断 0 条）**。上轮 `FR-M3-01` 判 **已闭合**。本结论不代替二审，也不宣布最终交付结论；送二审须绑定同一候选字节（`f309c8ea…1597` / 282692）。
