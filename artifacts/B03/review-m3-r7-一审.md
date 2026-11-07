PASS

# B03 / M3 候选整改轮 r7 —— 独立只读一审报告

> 一审结论：**FIRST_REVIEW_PASS**。本结论仅为独立一审通过，不代表整批最终交付 PASS；
> 依 `first-review.md` / `stage-acceptance.md`，只有一审 PASS 且与送二审候选一致时，主控才可另派
> 固定 `gpt-6.1-sol / ultra` 只读二审会话；本席无权宣布最终 PASS、不调用 Codex、不创建子代理、不集成。
> 阻断条目：**0 条**（本轮重新编号自 `FR-M3-01` 起，无条目可编）。非阻断登记：`FR-M3-N01` … `FR-M3-N04`。
> 未核验项 3 条，见 §9.2；均不影响本轮可核事实与五项结论。

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 1. 身份、绑定、隔离与审核范围

| 项 | 值 |
|---|---|
| 审核角色 | WB国际4 hy4一审审核（非 GPT 独立一审；来源执行助手 ID 14；账号/模型 `custom:workbuddy-intl4 / hy4`，Tencent Hunyuan Hy） |
| 审核会话 | 本独立只读一审会话（与作者、主控、上轮一审/二审均不同会话）；无外部会话 ID 可报，不伪造。绑定标识 = 本报告路径 + 自建镜像 `D:/tmp/m3-r7-fr-7d2b91e4` |
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.a418609d.md` |
| 候选字节（复算） | `251306`（与派单一致；审核结束再复核一次，仍一致） |
| 候选 SHA256（复算） | `1913aad0aeab13139b76eb2d76e9b3efabfcdf7030d2a6ba25fdb88bdbc105dc`（与派单一致，哈希/字节不符即 FAIL 停止的触发线未触发） |
| 候选格式 | 纯 LF（CR 计数 0）、无 BOM（首 3 字节 `35 20 42` = `# B`）、4830 行；§4 范围（175—4518 行）恰 35 个 `### <路径>` 头 |
| 上轮二审（FAIL，4 阻断，本轮 4 条修法来源） | `artifacts/B03/review-m3-r6-二审.md`（本席全文实读） |
| 上轮一审（PASS，参考） | `artifacts/B03/review-m3-r6-一审.md`（本席全文实读；不作本轮通过依据） |
| 自建镜像 | `D:/tmp/m3-r7-fr-7d2b91e4`（本会话新建，`exists before: False`）；**未复用**作者 `D:/tmp/b03r7-exec-k1`、一审 r6 `D:/tmp/m3-r6-review-a91f3e7c`、二审 `D:/tmp/m3-r6-sr-dacc160960`（三者仅做 `Test-Path` 存在性识别，未读取、未作提取源、未运行） |
| 运行证据目录 | `D:/tmp/m3-r7-fr-7d2b91e4/_work/`（脚本、日志、r6 字节副本均在此，不在仓库内） |
| 仓库写入边界 | 仅本报告；全程未写 `src/`、`tests/`、`ledger/`、`artifacts/`（除本报告）、根配置 |
| 审核范围 | §1 判据、§2.1 改动面、§2.4 开放项、§3 全 35 文件、§4 全 35 代码块、§5.1—5.5 实跑证据与 seq 映射、§6.1—6.5 全文；四条修法（B16—B19）真伪与变味、B19 反区分、不回退 B06—B15 + FR-M3-01/02/04/05、B12 四通道探针、第 4 项 35 文件自检、候选文档自洽、PENDING 边界 |

**审核环境**：本机 Bash 工具实际为 `cmd.exe`（`pwd`/`sha256sum` 不可用）；以 PowerShell + `node`/`python` 直调执行，按派单绕开 `npx`。node `v24.21.0`、Python `3.10.3`、git。系统 Chrome 可用（Playwright `channel:'chrome'`）。**未出现**动态端口 6000 / `fetch failed` / `bad port` 间歇失败，三条命令均一次通过（复跑一次取干净 UTF-8 日志，计数一致），无需区分命中面。

**镜像搭建**：用自建 `extract.py` 按候选 §4 约定（开栏行末含换行起 → 闭栏行首三个反引号之前，含文件结尾换行）逐字节抽出 35 文件，全部 LF、无 BOM；`copy_repo.py` 从 `git ls-files` 取权威清单，排除 35 块路径、`node_modules/`、`dist/` 及非运行必需目录，复制 54 个文件并双向 SHA256 比对 `ALL COPIES BYTE-IDENTICAL: True`；`node_modules/` 以 robocopy `/E` 全量复制（exit 1 = 成功）；`dist/web/` 由 M3 候选源码 `node node_modules/vite/bin/vite.js build` 现场产出（**未使用仓库 M2 基线 dist/web**）。仓库既有 `src/tests` 未被本席写入。判据原件实际读取：`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 `:957`（seq144）、`:992`（seq149）、`:1004`（seq151）、`:1046`（seq158）、`:1172`（seq179）、`:1178`（seq180）、`:1196`（seq183）、`:1202`（seq184）；`09_需求补全与用户裁决/当前仍待核实的需求缺口.md` 的 G162—G165 行；`06_后发工程决定与裁决/` 两份文件存在性核对。未重问 D001—D018 与已 Locked 的 G。

## 2. 阻断条目

**本轮阻断条目：0 条。** 派单规定的阻断格式为「规则/seq｜现象｜复现命令与实跑输出（截关键行）｜判定依据（原件文件+行号）｜修法归属层」；本轮逐条复核二审 4 条阻断的收口、四条修法是否到位与未变味、B19 是否真修、不回退、第 4 项自检与候选自洽，未发现任何触发 `FIRST_REVIEW_FAIL` 的真实阻断（详见 §3—§8）。四条修法的「修法归属层」经核对均落回二审指定的既有职责文件，未改层。

## 3. 四条修法是否真到位且未变味

全仓 grep 先做：`platformBaseUrl` / `R275_PLATFORM_BASE_URL` / `listRecords` / `countEvents` / `unknown_action` 在镜像 `src/` 与 `tests/` **各零命中**（Grep 工具对全部 .js/.vue/.json/.sql 文件；结论 `No matches found` ×2）。候选文档内这 5 词共 14 处命中，全部落在**说明文字**：§0 抬头（7—9 行）、§2.1 改动面（51—61 行）、§3 处置列的文字（140/144/155 行）、§5.4-2 静态复现描述（4652—4653 行）、§6.1 表态（4759—4760 行）；**§4 的 35 个代码块内零命中**（已由抽出后对镜像 src/tests 的 grep 独立证实）。「说明」与「代码」已区分。

### 3.1 SR-M3-B16（第 4 项）——真到位

- `config.js`（−2 行）：删除 `platformBaseUrl` 字段及其 `R275_PLATFORM_BASE_URL` env/文件读取与「来源主页 URL base」注释；`loadConfig` 现只返回 `host/port/dataDir/dbFile/libraryRoot/staticRoot` 六项。
- `main.js`（−2/+1 行）：删除引用该字段的过时注释行；`createAccountHealthServices({ db, clock, publish })` 与 `createPanelRoutes({ repo, health: health.repo, stream })` 均无 baseUrl 注入链（B12 同时成立，见 §6）。
- `repository.js`（+1/−16 行）：删除零调用公开方法 `listRecords()`（12 行）与 `countEvents()`（3 行），并把 `:169` 注释「与事件历史」半句去掉；`countOpenFaults()` 保留（真实集成调用方 `actions.test.js:153`）。现存方法 `getRecord/putRecord/getFaultState/putFaultState/commitHumanAction/addAction/listActions/countOpenFaults` 全部有调用方（§7 orphan 扫描）。
- `config.test.js`（−6 行 = 1 用例）：删除 `m0-config-platform-base-url`；**未增「字段不存在」式反向凑数断言**（全文 4 用例，见 §8 计数）。r7 用例名逐字核对：仅 `m0-config-defaults / m0-config-env-overrides / m0-config-file-loads-and-env-overrides / 配置路径是目录时不静默回退默认配置`。

### 3.2 SR-M3-B17（第 4 项）——删得对，未变味

`human-actions.js` 相对 r6 的差异为 **+0/−1 行**，仅删 `return { noop: 'unknown_action' };`（r6 `:35`）。删分支后 `normal` 路径逐项保留：

| 语义 | r7 代码位置 | 结论 |
|---|---|---|
| `already_normal` 幂等 | `human-actions.js:24` `if (record.state === 'normal' && !hasOpenFault) return { noop: 'already_normal' }` | 保留 |
| `hasOpenFault` 时仍可提交 | 同 `:24` 条件含 `!hasOpenFault`，为真时不提前 noop、继续构造 next | 保留 |
| `normalSince` 刷新 | `:29` `plan: { ...record.plan, normalSince: nowMs, lastVerdict: '', nextDueAt: 0, pending: 0 }` | 保留 |
| event 结构 | `:33` `event: { action: 'normal', at: nowMs, version: next.version }, hideButton: false` | 保留 |

路由对外部输入的唯一动作校验 `account-health/routes.js:33` `if (action !== 'disable' && action !== 'normal') throw badRequest('invalid_action');` 逐字未动；`invalid_action` HTTP 400、合法两动作、幂等、保存失败用例均在 276 全量内通过（§8）。本文件其余函数（`commitAction/applyProbeResult/recoverByProbe/autoCheckPaused`）零改动 → B10/B11/FR-M3-01/02/04 的相关面未回退（§5）。删除的是上层已保证后的不可达回退，不是合法业务路径。

### 3.3 SR-M3-B18（seq 179）——真到位，无搭便车

`account-buttons.spec.js` 相对 r6 的差异为 **+3/−11 行 = 净 −8 行**，全部落在 179 用例与 css() 辅助函数：

- `css()`（`:31-42`）删除 `outlineStyle`/`outlineWidth` 两个返回字段；其余 5 字段全有读取方（`.color` 14、`.borderTopColor` 19、`.borderTopWidth` 6、`.borderTopStyle` 2、`.backgroundColor` 13 处引用，Python 字节级统计），无死字段。全文件 `outline`/`.focus(` 命中数 **0**。
- 179 用例（`:132-142`）改名为「179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）」，删 `fault.focus()` 与 outline 排除断言，**只剩状态边框三属性断言**：`:136` `borderTopWidth === '2px'`、`:137` `borderTopStyle === 'solid'`、`:138` `borderTopColor === 状态色`（对 fault/identity 两态各一遍）。
- **未搭便车放宽其它用例**：r7 共 20 个 `test(`（与 r6 相同）；把 r6 一审 §3.9 与候选 §5.5-② 记录的 r6 行号逐一对照 r7，全部**统一后移/前移 8 行**——`spec.js:272-273→264`、`385-388→377/380`、`397→389`、`400→392`、`403→395`、`224→216`、`265→257`、`312→304`、`336→328`、`379→371`、`391→383`。净 −8 行与「其它用例一律未动」互为印证；B12/B14 关键断言（`href` toBeNull、`page.content()` 不含 `/profile/`、`data-issue`、`review-workbench` 计数 0、诚实提示）逐字仍在。

判据回原件：`G_CURRENT_EFFECTIVE_CLEAN.json:1172`「此2px只锁定按钮状态边框；键盘焦点框的具体展示另待Grill，不得将焦点框默认为同一边框」——删除「焦点框不得 2px solid」越权门槛、不作未发生焦点状态的验收，符合原件；已锁的状态边框厚度/线型/颜色验收保留。

### 3.4 SR-M3-B19（第 1 项）——真到位且未引入第二套机制

`http-get.js`（+37/−32 行）相对 r6 的实测差异与逐项判定：

- **单一计时/单一控制器**：全文只有 `http-get.js:6` 一个 `AbortController`、`:9` 一个 `setTimeout`；无第二次计时、无第二个 AbortController。
- **`finally` 覆盖全部返回路径**：外层 `try`（`:10`）包住 fetch 内 try/catch（`:12-24` 的 return）、`res.text()` 内 try/catch（`:26-39` 的 return）、成功 return（`:40-48`）三条路径，`finally { clearTimeout(timer) }`（`:49-51`）对三者均执行；r6 的两处提前 `clearTimeout`（fetch catch 内与响应头后 `:23`）已删。旁证：全量 276 用例 `duration_ms 3420/3478` 即进程正常退出，无遗留 5s 计时器拖尾。
- **abort 归类**：fetch 阶段 `errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection'`（`:20`）；正文阶段 `errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed'`（`:35`）。正文 abort 归 `timeout`（不降级 `read_failed`）；**非 abort 的读错误仍只给 `read_failed`**（由 abortBody 反例用例断言，§8 计数）。
- **分类/排期/持久化未动**：`probe-verdict.js`、`probe-plan.js`、`probe-runner.js`、`repository.js`（除 B16 删两方法外）均为「沿用」文件，SHA256 与 r6 §3 逐一相符；`errorKind` 仍只由 `http-get.js` 一处产出、只由 `classifyObservation` 一处消费。

夹具 `_fixture.js`（+31/−1 行）新增能力经读码核实：`stallBody`（`:38-48`）`res.writeHead(...)` + `res.write(r.body ?? '')` 后 **`stalls.push(res); return;` 不调用 `res.end()`**，socket 真被 hold 住，由 `t.after`（`:72-76`）`for (const res of stalls.splice(0)) res.destroy(); server.closeAllConnections();` 收尾；`abortBody`（`:51-60`）`res.write(r.body ?? '', () => res.destroy())` 等首个分段刷出套接字后切断，是**非 abort 的读错误**；既有回复形态（含 `retry-after` 头，`_fixture.js:61-68`）与对外接口未动；重定向分支的 `return;` 是 r6 既有（r6 `:33` 已存在），非 r7 新增。

`runner.test.js`（+69/−0 行）新增 2 用例：用例一注入 `httpGet(url, {timeoutMs:50})` 直测 `errorKind==='timeout'` 且 `obsMs<2000`，再走 `runProbe` 全链路断言 `lastVerdict==='uncertain'`、`lastObservation.status===200`、`lastObservation.reason==='transient_or_throttled'`、`nextDueAt - START_MS === 7*DAY_MS`、不建故障、重启读回一致；用例二断言 `read_failed` 分类边界。

## 4. B19 是真修还是测试适形（本轮最重要功能点）

### 4.1 r6 原始字节的来源与哈希绑定

r6 候选 `m03-plan.09a448f5.md` 已从 `artifacts/B03/candidates/` 删除、git 中亦无（r6 一审 §3.13 记录其当时为 untracked）。本席**未复用**三个禁用镜像；在 `D:/tmp` 其余（非禁用）历史轮次目录中找到 **8 份** r6 `http-get.js` 字节副本，SHA256 全部 = `20620e3d8d02c27822c6f77a6e2180c7da7c10dbc4e8fac9db5e730b987b11a5`、2117 字节，与 **r6 一审 §3.3 第 8 行** 和 **r6 二审 附A 第 8 行** 独立登记的 r6 SHA 逐字相符。本席采用 `D:/tmp/fr3-hy4-r3clean-9c2e71/src/server/platform/http-get.js`，实读确认为缺陷版：`:23` 响应头后 `clearTimeout(timer)`、正文读 `:26` 不受计时约束，正文 catch `:33` 一律 `read_failed`，无 `finally`。哈希身份来自两份权威报告，不是对任意临时目录的信任。

### 4.2 反向区分两次实跑（镜像内，仅替换该文件，其余不动）

命令：`node --test --test-name-pattern "SR-M3-B19" tests/integration/account-health/runner.test.js`

```text
==== 运行 A：http-get.js 换成 r6 原始字节（SHA 20620e3d… 复验通过）====
EXIT 1
  ✖ 149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19） (5089.9352ms)
  ✔ 149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19） (74.0734ms)
  ℹ tests 2
  ℹ pass 1
  ℹ fail 1
  ℹ duration_ms 5335.3894
  Error: 探活未在超时时限内收口：响应头已到但正文停滞时 timeoutMs 未约束正文读取

（恢复 r7 字节：http-get.js SHA 复验 = a76e93528b1762fe996f59a8b7e313c88860b562edb44b8e652cfbe6960712cd）

==== 运行 B：r7 修复后字节 ====
EXIT 0
  ✔ 149/151 响应头已到、正文停滞时按 timeoutMs 收口…（r7 / SR-M3-B19） (198.6043ms)
  ✔ 149 正文读到一半被切断…read_failed（r7 / SR-M3-B19） (61.9338ms)
  ℹ tests 2
  ℹ pass 2
  ℹ fail 0
  ℹ duration_ms 433.847
```

日志：`_work/b19-r6-reverse.log`、`_work/b19-r7-fixed.log`。r6 字节上 stallBody 用例因看门狗 5s 真 FAIL（正文停滞未收口），abortBody 用例按申报是「非判别用例、修前修后均绿」，与候选 §5.4-2 一致。恢复后 35 文件哈希 **ALL MATCH**（§8 末）。**结论：B19 是真修，不是测试适形**；新用例确有「r6 FAIL / r7 PASS」的反向区分能力，且假平台真 hold socket。

### 4.3 修后行为链（读码 + 用例实跑双证）

```text
http-get.js:20/35  errorKind:'timeout'
  → probe-verdict.js:13  if (obs.errorKind) return uncertain('transient_or_throttled')
  → probe-runner.js:89   observation: { status: obs.status, reason, at: sentAt }
  → human-actions.js:77  next.plan = { ...next.plan, lastObservation: result.observation }   [149 持久]
  → probe-plan.js:84-86  nextDueAt: nowMs + Math.max(retryAfterMs, RECHECK_MS)，RECHECK_MS = 7*DAY_MS
  → repository.js:putRecord 落库；runner.test.js 重启 createAccountHealthRepository(fx.db) 读回一致
```

B19 用例一逐项断言了 `status===200`、`reason==='transient_or_throttled'`、`nextDueAt - START_MS === 7*DAY_MS`、重启读回 `lastObservation`/`nextDueAt` 相等，实跑通过（运行 B）。`max(retryAfterMs, 7d)` 的 Retry-After 分支由在册的 FR-M3-05 用例（秒数 30 天、HTTP 日期、从 receivedAt 起算）覆盖，均在 276 全量内。`lastObservation` 三字段 `{status, reason, at}` 由 `probe-runner.js:89` 一处组装，无第二套存储。

## 5. 不回退逐条代码核对（不以「测试绿」代替）

26 个「沿用」文件 SHA256 与 r6 §3 逐一相符（机器比对，见 §8 与 `changeset.py`）；9 个修改文件的 r6→r7 精确差异见 §3，全部落在 B16—B19 指定区域。逐条：

| 项 | 代码实据（镜像行号） | 结论 |
|---|---|---|
| B06 M5 接缝 | `artist-panel/query.js` → `App.vue` props → `SourceButtons.vue`；真实 API `GET /api/artist-panel`（四通道探针实跑 200、7 画师）；20 个 E2E 全过 | 未回退 |
| B07 单一颜色来源 | `SourceButtons.vue:71-78` 仅从 `tokens.json` 取色；组件无字面色值；`tokens.json` 为唯一色值出处 | 未回退 |
| B08 独立故障不放行 | `account-health/routes.js:38,43,49` `openIssues.includes(targetIssue)`；在册「同账号保留的独立问题不构成新待办」用例在 276 内 | 未回退 |
| **B09 从 receivedAt 起算** | `probe-runner.js` 是 26 个「沿用」文件之一（SHA `06d1cc14…` 与 r6 相同）：`:66` `sentAt` 仅作 `result.at` 旧请求审计、`:76` `const receivedAt = now()`、`:78` `parseRetryAfterMs(obs.headers.retryAfter, receivedAt)`、`:91` `{ nowMs: receivedAt }`。**B19 只改 `http-get.js`（出网点），未改 `probe-runner.js` 的起算点**；在册「151 Retry-After 秒数从响应接收时刻起算、请求发出时间只作旧请求审计」用例在 276 内 | **未回退，B19 未把「收到响应起算」改成「发出起算」** |
| B10 旧请求审计、无旧兜底 | `human-actions.js:55-68` 版本不符即带 `at/fromVersion/currentVersion` 返回、无缺字段分支；`faults.js:53-65` `appendVoidedAudit` 由 `audit.at` 落 `event.at`；全 src 无 `?? nowMs`/`result.at ??` 命中（Grep 零命中） | 未回退 |
| B11 uncertain 原观察 | `human-actions.js:77-78`、`probe-runner.js:89`、`probe-verdict.js:13-14`（403/429）；在册「重启读回可区分 403 与 429」用例在 276 内 | 未回退 |
| B12 停止伪造 | 见 §6 四通道探针 + 静态读取面 | 未回退 |
| B13 已打开页自动更新 | `web/main.js:17-18` `EventSource('/api/artist-panel/stream')` → `panel-changed` → `refresh()`；`http.js:112-114` raw 路由；`stream.js` 广播原语；`sse.test.js` 为「沿用」文件；145 E2E 用例在 20 内 | 未回退 |
| B14 不建替身 | 见 §6 | 未回退 |
| B15 真实保存错误 | `account-health/routes.js:66` `detail: result.error?.message ?? null`；`SourceButtons.vue:187` `未生效（${result.detail ?? result.reason ?? 'unknown'}）`；`SQLite RAISE(ABORT,'review_disk_failure')` E2E 在 20 内 | 未回退 |
| FR-M3-01 / seq163,172 | `account-health/routes.js:38,49-50` 仅 `resolveIssue(faultState, { issue: targetIssue })`；`faults.js:43-48` `resolveIssue` 只改同 issue 的 open→resolved | 未回退 |
| FR-M3-02 三写同事务 | `repository.js:133-139` `commitHumanAction` 在同一 `withTransaction(db, …)` 内 `putRecord` + `addAction` + `putFaultState`；`db.js:24` 唯一 `withTransaction` 定义 | 未回退 |
| FR-M3-04 / seq168 | 同 B10；`repository.js:116-125` 落 `event.at = e.at`、`detail` 含 `reqVersion/curVersion`；在册用例在 276 内 | 未回退 |
| FR-M3-05 Retry-After | `probe-plan.js:84-86` `Math.max(retryAfterMs, RECHECK_MS)`，`RECHECK_MS = 7*DAY_MS`（`:7`）；秒数/日期用例在 276 内 | 未回退 |

## 6. B12 四通道探针（本席自写 `probe-b12-r7.mjs`，真实服务 + 真实 SSE + 真实审计行 + 真实 Chrome）

镜像根目录 `probe-b12-r7.mjs`：以产品代码 `createHandler({ routes, staticRoot: 现场构建的 dist/web })` 起真实服务、临时库、真实身份 API 建档 7 账号、`deliverResult` 造真实可信 404 与作废审计各一条、`POST /api/accounts/:id/action` 触发真实 `panel-changed` 广播、系统 Chrome 加载前端。URL 形状检测 `https?://`、`/profile/`、`profile_url`、`homepageUrl`、`baseUrl`、`href=` 带协议。

```text
SEEDED accounts: 7
JSON status: 200 artists: 7 account keys: ["id","platform","accountUid","displayName","status","health"]
JSON channel urlFound: false
JSON sample health: {"state":"active","lastVerdict":"still_not_recovered","faults":[{"issue":"acct:1:homepage_404","kind":"homepage_404","detail":"acct:1:homepage_404｜结果已作废/因人工状态已改变而无效｜reqVersion=-1｜curVersion=0"}]}
AUDIT fault_event rows: 2
AUDIT details: 404|可信主页 404/410，本轮仍未恢复 || voided_audit|acct:1:homepage_404｜结果已作废/因人工状态已改变而无效｜reqVersion=-1｜curVersion=0
AUDIT channel urlFound: false
AUDIT /faults urlFound: false
SSE action status: 200 applied: true
SSE payload: ": connected\n\nevent: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":3,\"change\":\"disable\",\"at\":1700000000000}\n\n"
SSE channel urlFound: false
DOM anchors: 6 all href=null, title=主页地址待平台核实（停用账号已隐藏，故 6 而非 7）
DOM any <a href> with URL: false   pageContainsProfile: false
DOM content urlFound: false   DOM externalRequests: []
DOM channel urlFound: false
B12 FOUR-CHANNEL PROBE: PASS (zero homepage URL on all 4 channels)
```

静态面同时核对：`artist-panel/query.js` 仅 `import { hoverNames, searchArtists } from '../identity/names.js'`（`query.js:8`），`listArtistPanel(repo, {q, health})` 无 homepage 投影、无 `homepageUrl` import、无 `baseUrl` 参数；`main.js:27/39` 无 baseUrl 注入链；`artist-panel/routes.js` 去 baseUrl 参数；`SourceButtons.vue:7-18` `<a>` 无 `href/target/rel`，`title="主页地址待平台核实"`；`artist-panel/` 全目录 grep `homepageUrl|/profile/|baseUrl|?? nowMs` **零命中**。四通道任一未产出新主页 URL。`DOM externalRequests: []` 另实证裁定三「界面操作不触发外部网络请求、只读本地记录」。真实主页路径/稳定标识仍按 §6.4-1 移交 B02，未写成已实现。

**B14**：全 src `#/review`/`ReviewWorkbench` 仅见于 `SourceButtons.vue:55-56` **注释**；无执行路由、无宿主、无占位工作台；前端 `[data-testid="review-workbench"]` 计数 0（E2E `:395`）。`data-issue` = `menu.faults.map((f) => f.issue).join(' ')`（`SourceButtons.vue:51`），`f.issue` 来自 `query.js:27` → `repository.js:53` → `faults.js:6 sharedIssueId` **单一实现**，UI 未再拼 `acct:<id>:…`。提示 `SourceButtons.vue:57`「处理入口随审核工作台（M4）提供」诚实、将来时、不冒充已进 F13。§6.4-2 移交登记完整。

## 7. 第 4 项自检（上轮二审靠此项抓出 B16/B17）

本席扫全部 35 文件（及镜像全 src/tests 共 87 个文件做引用计数）：

- **无调用方的导出函数/字段**：`orphan_scan.py` 对 35 文件的 51 个 `export function/const` 逐一全库按词边界计数，结果 **`potential orphan exports: NONE`**（最少引用者 `parseRetryAfterMs`/`cumulativeCheckDays`/`createProbeRunner`/`startM3Env`/`seedSevenStates` 均有 ≥3 处引用）。r7 新增面 `stallBody`/`abortBody`（夹具 reply 能力，非导出）由 B19 两用例真实消费；`settleGuard()` 为 runner.test.js 局部函数，被两用例 `Promise.race` 消费。无新增占位消费者。
- **上层已保证后的重复校验**：动作枚举唯一校验在 `routes.js:33`，`human-actions.js` 删掉第二层 `unknown_action` 兜底后不再有重复校验；`SourceButtons.vue:118` 注释明示「记录形状由读取面保证，不重复校验」。
- **不可达分支 / 为「以后可能」写回退**：`human-actions.js` 不可达 `unknown_action` 已删；`faults.js:54-55`「不设缺字段回退」、`human-actions.js:52-53`「不为缺字段调用保留回退」逐字在；`http-get.js` 三条返回路径（fetch 失败 / 正文失败 / 成功）均可达且有消费方；`sameOrigin` 的 URL 解析 try/catch 属出网边界对外部 `res.url` 的既有防御，非「以后可能」回退（r6 沿用、二审未列）。
- **一处边界项（非本轮新面，登记见 N04）**：`config.js` 返回的 `dataDir` 字段在生产代码无直接 `config.dataDir` 消费方，但它在 `config.js:26` 是计算 `dbFile`（`:31`）与 `libraryRoot`（`:32`）的真实基值，二者分别由 `main.js:13`、`library/routes.js:17` 消费，且 `config.test.js:12,24,44,50` 验证其派生语义。与 B16 删除的 `platformBaseUrl`（无任何派生、无任何生产用途的纯死字段）性质不同；属 r3—r6 沿用面，本席判其不构成 B16 类「无调用方公开面」，仅登记供主控/二审裁量，不阻断、不据此重开 B16。

**结论**：本轮 r7 的 9 个改动文件均为删除或原职责内收口，未引入任何新的无调用公开面、重复校验、不可达分支或未来回退；B16/B17/B18 三处实证违反已消除，且未以「字段不存在」反向断言、占位消费者或新焦点样式凑数。第 4 项对本轮候选成立。

## 8. 必跑命令原始计数、35 文件复验与仓库洁净度

镜像内 node 直调，E2E 前由 M3 源码 `node node_modules/vite/bin/vite.js build`（exit 0，`✓ built in 3.41s`，产出 `dist/web/index.html` 407 B、`assets/index-ARpiCAEu.css` 704061 B、`assets/index-Do17Nfdh.js` 103628 B；Sass 既有弃用提示，无 `fetch failed`/`bad port`/6000 签名）。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  EXIT 0   ℹ tests 276   ℹ suites 0   ℹ pass 276   ℹ fail 0   ℹ cancelled 0   ℹ skipped 0   ℹ todo 0   ℹ duration_ms 3420.5491（复跑 3478.0438，计数一致）
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
  EXIT 0   Running 20 tests using 1 worker … 20 passed (9.8s)
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
  EXIT 0   Running 1 test using 1 worker … 1 passed (2.5s)
```

8 项静态守卫真实出现在 276 全量日志（`:171-178`）：account-health 只依赖 db/platform/域内、无反向依赖、stream.js 无 import、platform 基础层无 import、db 写入口唯一（只有 repository.js 直接依赖 db.js）、全服务端 import 图无环、账号健康表结构只在 003/006 两处定义、account-health 域不含第二套主待办/事件状态实现。

**计数变化对账**：`changeset.py` 以 r6 两份报告登记的 r6 SHA 与 r7 §3 SHA 比对，实际改动文件恰 9 个，与 §2.1 申报的 9 个集合 `SET EQUAL: True`（不多不少，26 个沿用）。`counts.py`：config.test.js `test(` 5→4（−1）、runner.test.js 18→20（+2）、全仓 29 个 `.test.js` 合计 `test(` = **276**，与 node 实跑 276 相等 → 275→276 = 删 1 加 2 对得上；E2E 20 项数量不变。

**§3↔§4 一致性**：`extract.py` 抽 35 块逐一校验 §3 声明字节/SHA256：`ALL 35 BLOCKS MATCH: True`，合计 **194922 字节**（§3 声明 194922）；全部 LF、无 BOM。B19 反区分恢复 r7 字节后、四通道探针运行后，最终再次全量复核：**`FINAL 35-FILE RE-VERIFY: ALL MATCH`**。逐文件哈希见附 A。

**候选文档自洽**：§5.3 的 149/151/179 三行与改后代码一致——149/151 行列入两条 B19 新用例（含「正文停滞按 timeoutMs 收口」「非 abort 读错误保持 read_failed」），179 行改为「状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收」，均与 `runner.test.js:320/361` 与 `account-buttons.spec.js:132` 实测吻合。§2.4-6 PENDING 清单（150、151 部分、154、155、158、179 焦点呈现、180、183）维持「本批不填、不写验收条件」；全文 `已实现/已闭环` 仅出现在否定式（「不写成『已实现』」「不宣布闭合」「本候选未宣布 PASS」）；02 原件 `:1178`（seq180 待决）、`:1196`（seq183 未锁定）亦印证。**PENDING 未被写成已决**。

```text
git status --porcelain -- src tests
（空；EXIT 0）
```

仓库全量 `git status --porcelain` 仅 6 个既有 untracked（候选文档、两份 r6 报告、fill 快照、`tmp_q.py` 等），审核前后一致；本席唯一写入仓库的文件为本报告（在 `artifacts/` 下，不在 `src tests` 内）。候选 SHA256 审核结束复核仍为 `1913aad…bdbc105dc`、251306 字节。未复用三个禁用镜像。

## 9. 非阻断登记与未核验项

### 9.1 非阻断登记（只登记，不整改）

- **FR-M3-N01｜候选 §5.5-⑥ 内嵌日志行号 `spec.js:134:1` 与实测 `spec.js:132:1` 差 2 行。** 本席镜像 Playwright 实跑输出为 `[6/20] … account-buttons.spec.js:132:1 › 179 状态边框固定 2px…`（与 Python 字节级行号 132 一致），候选 §5.5-⑥ 写 `:134:1`。用例序号 `[6/20]`、用例名、`20 passed` 均一致，属内嵌机器日志的行号陈旧/誊录差异，不改判定、不影响功能与 seq 179 覆盖。登记供主控/二审决定是否核正文档数字，不作阻断。
- **FR-M3-N02｜`main.js` 注释「首行保留」为近似表述。** §2.1 B16 称「删除引用该字段的过时注释行（144/B12 注释首行保留）」；精确字节比对显示首行末字符由 `；`（r6，`efbc9b`）改为 `。`（r7，`e38082`），即保留首行但随删去续行把分号收为句号。纯注释、1 字符、语义不变，不构成「改动面不等」的功能偏差（stage-acceptance「非语义排版错误不独立阻断」），登记说明 §2.1 措辞可更精确。
- **FR-M3-N03｜§6.4 两表「与 r6 逐字未动」无法做字节级独立证实。** r6 候选已删除、git 无记录、仅存在于三个禁用镜像（本席不复用）。可核的实质一致：表头三列「源 seq｜目标 seq｜最终验收证据所在批」、两行 `144→158→B02` 与 `184→184（M4）→B03`、末句「本移交不写成『已实现』」、诚实 PENDING、与 r6 一审 §3.9/§3.12 及 r6 二审 §3 的记录逐项相符；未写「已实现/已闭环」。字节级「逐字」列为证据局限（§9.2-2），不影响本阶段必要判断，登记不阻断。
- **FR-M3-N04｜`config.dataDir` 返回字段无生产直接消费方（沿用边界项）。** 详见 §7 末段：它是 `dbFile`/`libraryRoot` 的真实派生基值、被 config 测试验证派生语义，与 B16 删除的纯死字段 `platformBaseUrl` 性质不同；属 r3—r6 沿用面、非本轮新面。本席判其不构成第 4 项阻断，仅登记供主控/二审裁量是否在未来独立候选中收窄 config 公开面，不据此重开 B16、不要求本轮顺手改。
- **沿用登记（不重新编号、不扩大整改范围）**：二审非阻断 `SR-M3-N07`（无 href 的 `<a>` 键盘语义/焦点可达性）按派单本轮不整改，候选 §2.4-5「登记维持，不写已解决」逐字在；r6 一审 N01—N06 已由 r6 二审逐条表态，本轮不重复处置。

### 9.2 未核验项（如实登记，不影响本轮结论）

1. 作者镜像 `D:/tmp/b03r7-exec-k1/` 及其 `r7-*.log`、`m03-gen-r7-candidate.mjs` 按派单未读取、未复用，故候选 §5.5 内嵌日志与作者磁盘日志的字面一致性未交叉核验；本席以自建镜像实跑为唯一运行证据（三条命令、B19 反区分、四通道探针均本会话产生）。
2. §6.4 两表与 r6 候选的**逐字节**一致性（见 N03）：r6 候选字节不可得且禁用镜像不复用，只核实到实质内容与格式一致；不宣称完成逐字节比对。
3. `06_后发工程决定与裁决/`、`09_需求补全与用户裁决/` 全文未逐字重读（按派单「禁重问」与 02 原件权威顺序）；本轮判据落在已实读的 02 原件 `:957/:992/:1004/:1172/:1178/:1196/:1202`、09 缺口表 G162—G165 行、冻结/账表格式与既有两轮报告记录。若主控认为需补证裁决条目原文，可由二审补核。

## 10. 五项逐条表态（项目最高要求，缺一不可）

1. **功能完整：满足。** 42 条 seq 在 §5.3 逐行登记、276/276 + 20/20 + 1/1 三条命令全绿；B19 已承诺的「响应头已到、正文停滞」超时失败分支经 r6 字节真 FAIL → r7 真 PASS 的反向区分与全链路断言（timeout→uncertain→lastObservation 持久/重启读回→max(retryAfter,7d) 排期）实证收口；B18 删除空通过与越权门槛后 179 已锁的状态边框 2px/solid/状态色仍实际验收；B12/B14 按裁定登记移交且不写「已实现」；PENDING 不填、不写验收条件；不丢 seq 覆盖。
2. **模块化：满足。** r7 无新增/删除 import 边；`http-get.js` 仍为唯一出网点、白名单不变（egress 守卫绿）；计时覆盖归回出网点自身职责，分类（probe-verdict.js）/排期（probe-plan.js）/持久化（repository.js）/处置（human-actions.js）各自唯一实现未动（26 沿用文件 SHA 相符）；8 项静态守卫真实执行，域纯函数可脱离 UI/DB 测试；B19 新用例在既有集成职责内经真实 socket 与注入 clock 驱动，无 UI 依赖。
3. **禁止补丁套补丁：满足。** 四条修法全部是删除（孤立字段、零调用方法、不可达分支、失真断言）或在既有职责内收口（计时器 `finally` 统一清理 + 正文阶段 abort 归位 timeout 分类）；无新建产品文件、无覆写/旁路/兼容层、无第二出网器、无第二套枚举校验、无占位消费者；`errorKind:'timeout'/'read_failed'` 仍只由 `http-get.js` 一处产出、只由 `classifyObservation` 一处消费；003/006 迁移未改。
4. **禁止给不存在的东西加判定、校验：满足（本轮新面成立）。** 二审实证的三处违反（B16 无调用公开面、B17 上层保证后的不可达回退、B18 给未发生焦点状态与 PENDING 样式加通过条件）已逐项消除；未加「字段不存在」反向凑数断言、未加占位消费者、未为 179 新增焦点样式/键盘设施；51 个导出符号全有消费方；B19 新增夹具能力有真实用例消费。唯一边界项 `config.dataDir` 为沿用面且有真实派生用途，登记于 N04，不构成本轮新面违反。
5. **必须留下良好的修改空间：满足。** B19 计时边界一个改动只涉出网点一个文件与其既有用例；B18 收窄只涉 179 一个用例（净 −8 行且其它用例零改动）；B16 删除落回 config/main/repository/config.test 四文件原职责；同一事实不重复表示（动作枚举只在 routes.js、超时归类只在 http-get.js、分类/排期/持久化/共享故障 ID 各一处）；9 个修改文件集中在二审指定层，26 个沿用文件零改动。真实平台 origin 消费责任在 B02、F13 入口在 M4，均按移交登记，不在本批预置。

功能完整与第 2—5 项并列成立；审核 PASS 需五项同时成立 —— 本轮五项均成立，故判 **FIRST_REVIEW_PASS**（阻断 0 条）。候选自身明示「本候选未宣布 PASS」；本结论不代替 Codex 二审，不宣布最终交付 PASS。修订任何候选内容后需重新绑定新候选、按项目流程重走一审，一审 PASS 且候选一致后再二审。

## 附 A. 35 文件字节与 SHA256 复验（本席镜像实算 = §3 声明，35/35）

| # | 文件 | 字节 | SHA256 = 镜像实算 | r7 处置 |
|---:|---|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 沿用 |
| 2 | src/server/account-health/human-actions.js | 5606 | 3deaee7563b87c615b84f088215f2dcfab92c8bd7c14f2834332f7c0792818db | r7 修改（B17） |
| 3 | src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 沿用 |
| 4 | src/server/account-health/probe-runner.js | 6695 | 06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6 | 沿用 |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 沿用 |
| 6 | src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | r7 修改（B16） |
| 7 | src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 沿用 |
| 8 | src/server/platform/http-get.js | 2584 | a76e93528b1762fe996f59a8b7e313c88860b562edb44b8e652cfbe6960712cd | r7 修改（B19） |
| 9 | src/server/platform/profile.js | 2459 | 040817358611aaef38aac54de6d7a8b849c29b0365540b44d9128efa5fddc7a6 | 沿用 |
| 10 | src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 沿用 |
| 11 | src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 沿用 |
| 12 | src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 沿用 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 沿用 |
| 14 | src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | r7 修改（B16） |
| 15 | src/server/artist-panel/query.js | 3692 | 8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89 | 沿用 |
| 16 | src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 沿用 |
| 17 | src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | r7 修改（B16） |
| 18 | src/web/shell/tokens.json | 864 | 51f37e2b6dec2594c30f23c5ef1983a2405a0798fc94583f916244c58b579acd | 沿用 |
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
| 29 | tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | r7 修改（B16） |
| 30 | tests/integration/account-health/_fixture.js | 7068 | afa90cebfc3900cc497e3c1bc66527c71c3a7da6b781c7e48f213c655bb8f4f0 | r7 修改（B19） |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b | r7 修改（B19） |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 沿用 |
| 33 | tests/integration/account-health/sse.test.js | 3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f | 沿用 |
| 34 | tests/e2e/account-buttons.spec.js | 22599 | 9d62ce92dce18529ef9dbbdf37257f7a218ca20ce7cd28ef7dac14868e7fa2b9 | r7 修改（B18） |
| 35 | tests/e2e/fixtures/m3-env.js | 6316 | 29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8 | 沿用 |

35/35 相符，合计 194922 字节；LF、无 BOM；B19 反区分恢复后及全部探针运行后 `FINAL 35-FILE RE-VERIFY: ALL MATCH`。机器清单 `_work/extract-manifest.json`。r6 SHA 对照来自 r6 一审 §3.3 与 r6 二审 附A，`changeset.py` 比对得 9 改 / 26 沿用。

## 附 B. 判据原件定位（实际读取，非转引方案文档）

| seq | 规则 ID | 02 原件位置 | 本轮用途 |
|---:|---|---|---|
| 144 | G-CAND-151 | `G_CURRENT_EFFECTIVE_CLEAN.json:957` | 左键真实主页（PENDING/不据本条补造规则）；B12 停止伪造与 §6.4-1 移交依据 |
| 149 | G-CAND-156 | `:992` | 超时等观察视为不确定、持久保留原观察及计划、7 天复检 —— B19 收口与 B11 依据 |
| 151 | G-CAND-158 | `:1004` | 7 天复检、优先遵守 Retry-After、不为 7 天绕开限流 —— B09 / FR-M3-05 / B19 排期依据 |
| 158 | G-CAND-165 | `:1046`（末句 PENDING） | 平台主页路径/稳定标识细则待核 —— §6.4-1 移交 B02 |
| 179 | G-CAND-187 | `:1172` | 2px 只锁状态边框、焦点框另待 Grill —— B18 收窄依据 |
| 180 | G-CAND-188 | `:1178` | 具体背景色/对比度验收「仍为后续待决」 —— PENDING 边界 |
| 183 | G-CAND-191 | `:1196` | 暗底 Hex/可读性「未锁定，不擅自指定」 —— PENDING 边界 |
| 184 | G-CAND-192 | `:1202` | 详细记录继续右键进入既有 F13 处理入口 —— §6.4-2 移交 M4 依据 |
| G162—G165 | — | `09_需求补全与用户裁决/当前仍待核实的需求缺口.md` | 平台实际 UID、主页路径、官方跳转、限流/会话取证「待平台取证」 —— §6.4-1 依据 |

未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接生产实例；未使用生产凭据。本报告是本席唯一写入仓库的文件。
