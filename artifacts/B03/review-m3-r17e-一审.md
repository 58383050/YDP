结论：PASS

# B03 / M3 一审（r17e 轮）

FIRST_REVIEW_PASS

## 0. 绑定

| 项 | 值 |
|---|---|
| 候选 | `artifacts/B03/candidates/m03-plan.c74bc0d7.md` |
| 自算 SHA256 | `c74bc0d777906a6fea2693315c2ed5ae8fbf1cf3940fb56f7a12c1dd7353000b` |
| 自算字节 | 356065（与派单值一致） |
| 行数 / 换行 / BOM | 5724 行 / 全 LF（CRLF 计数 0）/ 无 BOM |
| 镜像 | `D:/tmp/b03r17e-res-01`（`git ls-files -z` 459 个跟踪文件 + 候选 §4 的 35 块覆写；未复制仓库 `dist/`） |
| 审核会话 | 独立一审席（非作者会话），`workbuddy-intl4` / `deepseek-v4.1-flash-sg`，只读；派单 nonce `587451cc-77b5-4666-bf3e-e4ff4debfa82` |
| 范围 | 候选全文（356065 B）；重点 = r17e 的 `query.js:72` 单点收窄、§3 表头合计、四个改动文件行号、第 4 项五张表、B16—B24/r13/r13b 不回退、PENDING 与移交越界、上轮非阻断回归 |
| 依据 | 五项最高要求原文；`_intake/extracted/R275_D018/02_现行规则原件_已修正/`（经 `ledger/rules.jsonl` 定位 seq）；`review-m3-r17d-二审.md`、`review-m3-r17d-一审.md`、`HANDOFF-2026-11-07.md` §9 |
| 结论口径 | 本席自建镜像、自抽块、自算哈希、自跑四条命令、自写扫描；未采信候选 §5.5 的历史日志，未把上轮结论当本轮结论；未改 src/tests/候选/既有报告 |

开工 `git status --porcelain -- src tests` 为空（输出 0 行）。

## 1. 本轮变更实测

1. `src/server/artist-panel/query.js:72` 现字节为：

```
72|   return { artists, counts: { total: rows.length } };
```

`query.js` 3622 B / `00ec9034d99ee23e8c6f319449c43e41ebc9c06c9d41177dbac9c470e7b4c18f`；行数 74（r17d 亦 74，原地改，无行号漂移）；全文 `shown` 命中 **0**。
2. 全语料（`src`+`tests` 共 82 文件，含 `index.html`）`shown` 命中 **0**；`src/server/platform/http-get.js` 全文 `body` 命中 **0**（2696 B）。
3. 与 r17d 二审报告 §3 表逐行比对：**34/35 哈希与字节完全相同**，唯一变化 `query.js` 3645 → 3622（`4be57b5f52…` → `00ec9034d9…`），差值 −23 B（`", shown: artists.length"` = 23 字符）。r17d 表合计 195749；195749 − 23 = **195726**。
4. 候选首部第 3 行仍写「**本候选未宣布 PASS**」；`[选择]` 字面命中 8（其中 2 处为 §2/§2.3 标题，代码内标记 5 处：`probe-plan.js:541`、`profile.js:1159/1164`、`playwright.config.js:2058/2061`），与 r17d 同值、零新增。

## 2. 四条命令（本轮现场跑，node 直调，未用 npx）

镜像内 `node_modules` 以目录联接指向仓库既有依赖（未安装、未改仓库）。

① `node node_modules/vite/bin/vite.js build` — EXIT=0，末段：

```
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 5.34s
```

（stderr 为 Vuetify/Sass 既有弃用警告；产物落在 `D:/tmp/dist/web/`，未写仓库。）

② `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` — EXIT=0，末段：

```
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12329.6108
```

③ `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list` — EXIT=0，末段：

```
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (355ms)

  20 passed (11.4s)
```

④ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list` — EXIT=0，末段：

```
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (438ms)

  1 passed (2.6s)
```

与候选 §5.1/§5.5-㊼ 声称的 277 / 20 / 1 与 exit 0 一致；构建产物名 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js` 亦同值。

## 3. 三向字节（§3 表 vs §4 抽块 vs 镜像文件）

抽块法：自开栏行末起、至闭栏行首三反引号前的字节（含文件结尾换行）。§3 表 35 行、§4 块 35 个、路径集合与顺序完全一致；**表外文件块 0**（全文 81 个围栏块中，其余 46 个为 §5.1 命令块与 §5.5 日志块，均无 `### <路径>` 文件头）。

| # | 文件 | §3 字节 | §4 字节 | 镜像字节 | §3 SHA256(前10) | §3=§4=镜像 |
|---:|---|---:|---:|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 4480 | 4480 | 2c6d4e3a3b | 一致 |
| 2 | src/server/account-health/human-actions.js | 5678 | 5678 | 5678 | 87d728e378 | 一致 |
| 3 | src/server/account-health/probe-plan.js | 4752 | 4752 | 4752 | c14b2f4b50 | 一致 |
| 4 | src/server/account-health/probe-runner.js | 6665 | 6665 | 6665 | 2e7d6e9a29 | 一致 |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 2982 | 2982 | 1faacf50fe | 一致 |
| 6 | src/server/account-health/repository.js | 6658 | 6658 | 6658 | 15eda3ebc2 | 一致 |
| 7 | src/server/account-health/routes.js | 4315 | 4315 | 4315 | 3bf1db90fb | 一致 |
| 8 | src/server/platform/http-get.js | 2696 | 2696 | 2696 | aba85fd709 | 一致 |
| 9 | src/server/platform/profile.js | 2796 | 2796 | 2796 | 6abf2d35f2 | 一致 |
| 10 | src/server/platform/sessions.js | 475 | 475 | 475 | 11dbd53897 | 一致 |
| 11 | src/server/artist-panel/stream.js | 1803 | 1803 | 1803 | 9d8c6cd43a | 一致 |
| 12 | src/server/http.js | 4153 | 4153 | 4153 | 71b676c685 | 一致 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 2347 | 2347 | 0190b2fa52 | 一致 |
| 14 | src/server/main.js | 2508 | 2508 | 2508 | f7841a7e50 | 一致 |
| 15 | src/server/artist-panel/query.js | 3622 | 3622 | 3622 | 00ec9034d9 | 一致 |
| 16 | src/server/artist-panel/routes.js | 1504 | 1504 | 1504 | 7715998429 | 一致 |
| 17 | src/server/config.js | 1210 | 1210 | 1210 | f146bf1f8e | 一致 |
| 18 | src/web/shell/tokens.json | 755 | 755 | 755 | e0ec7276a7 | 一致 |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550 | 10550 | 10550 | 204d025f0b | 一致 |
| 20 | src/web/App.vue | 873 | 873 | 873 | 2b6240a0c6 | 一致 |
| 21 | src/web/main.js | 1305 | 1305 | 1305 | 59ed513e9e | 一致 |
| 22 | playwright.config.js | 997 | 997 | 997 | 6f88279655 | 一致 |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | 6326 | 6326 | fa3a3c2b36 | 一致 |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570 | 10570 | 10570 | 190fd27ac8 | 一致 |
| 25 | tests/unit/account-health/faults.test.js | 7943 | 7943 | 7943 | ef6807028e | 一致 |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 9338 | 9338 | 87170b7b8f | 一致 |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 4742 | 4742 | 3df0e97b3e | 一致 |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 4156 | 4156 | 33b60b8be6 | 一致 |
| 29 | tests/unit/server/config.test.js | 2482 | 2482 | 2482 | 36c7ad2884 | 一致 |
| 30 | tests/integration/account-health/_fixture.js | 6903 | 6903 | 6903 | 810de23ce5 | 一致 |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 20300 | 20300 | 19171d07c0 | 一致 |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 17287 | 17287 | 6902c29434 | 一致 |
| 33 | tests/integration/account-health/sse.test.js | 3652 | 3652 | 3652 | f2e2985438 | 一致 |
| 34 | tests/e2e/account-buttons.spec.js | 22593 | 22593 | 22593 | cfa9b8b4cb | 一致 |
| 35 | tests/e2e/fixtures/m3-env.js | 6310 | 6310 | 6310 | 58fc13e941 | 一致 |

**35/35 全等，合计 195726 B。**

表头算式（逐行重算）：

```
§3 35 行字节逐行相加 = 195726
r17d 表 35 行合计   = 195749
唯一变化文件        = query.js  3645 → 3622  (−23)
195749 − 23         = 195726      ✓ 表头成立
```

即派单所述「表头 195749 改 195726」由表内实测算得，未出现第二个数；**不阻断**。

## 4. 四个改动文件行号逐处核

读法：node 读镜像字节 → `split('\n')` → 打印该行原文（未用 PowerShell 管道计行，规避 5.1 中文行合并）。「原」= 历史引用，只核自洽标注。

### 4.1 `src/server/platform/http-get.js`（66 行）

| 候选行 | 引用 | 镜像原文 | 判定 |
|---:|---|---|---|
| 6 / 125 / 5564 | `:22` `:36` `:46`（均标「原」） | 22 `};` / 36 `}` / 46 `clearTimeout(timer);` | 历史，自洽（r16 三 return 收口与 finally 行） |
| 6 / 125 | `:25` `body = await res.text()` → `await res.text()` | 25 `await res.text();` | 正确 |
| 125 | `:9` 建 timer | 9 `const timer = setTimeout(() => controller.abort(), timeoutMs);` | 正确 |
| 125 | `:45-47` finally 清理 | 45 `} finally {` / 46 `clearTimeout(timer);` / 47 `}` | 正确 |
| 4878 / 5528 | `:41` sameOrigin 唯一调用 | 41 `redirectedOffDomain: !sameOrigin(url, res.url),` | 正确 |
| 5525 | `:14-23` fetch catch | 14 `} catch (err) {` … 23 `}` | 正确 |
| 5526 | `:24-36` res.text catch | 24 `try {` / 25 `await res.text();` … 36 `}` | 正确 |
| 5527 | `:52-57` headers.get ?? '' | 52–57 五行 `?? ''`（含 retryAfter） | 正确 |
| 5528 | `:63-65` sameOrigin 直比、无 catch | 63 `function sameOrigin(a, b) {` / 64 `return new URL(a).origin === new URL(b).origin;` / 65 `}` | 正确 |
| 5564 | `:15` 分支 | 15 `return {` | 正确（fetch catch 的 return 首行） |
| 5564 | `:40.body` `:29.body`（标「r16 二审读取探针」） | 40 `finalUrl: res.url,` / 29 `status: res.status,` | 历史引用（探针时点行号），见 §9-N3 |
| 5677 | `:24`（r17 的 `let body = '';`） | 24 `try {` | 历史（该声明已在 r17b 删除），自洽 |
| 5680 | `:27`（注释原写）/ `:25` / `:13` | 27 `return {` / 25 `await res.text();` / 13 `res = await fetch(...)` | 正确；`:27` 系源码注释里的失效行号，已登记 §9-N3 |

源码 61 行注释仍写「:13 fetch 成功、:27 res.text() 成功后」，实际 `res.text()` 在 25 —— 见 §9-N3。

### 4.2 `src/server/account-health/probe-runner.js`（127 行）

| 候选行 | 引用 | 镜像原文 | 判定 |
|---:|---|---|---|
| 7 / 126 / 306 / 5565 / 5589 / 5676 | `:60` 返回收窄 | 60 `return { voided: false, record };` | 正确（无 `faults`） |
| 7 / 126 / 306 | `:56` 落库 | 56 `repo.putFaultState(prevFaults, faults);` | 正确 |
| 7 / 126 / 306 | `:59` publish | 59 `publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });` | 正确 |
| 126 | `:45` `:48` `:51` 局部 faults | 45 `let faults = prevFaults;` / 48 `faults = resolveIssue(...)` / 51 `faults = recordTrusted404(...).state` | 正确 |
| 25 / 137 / 5561 | `:39` appendVoidedAudit | 39 `const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });` | 正确 |
| 137 / 5561 | `:41`（标「原」） | 41 `return { voided: true, record };` | 历史，自洽（audit 已删） |
| 25 / 137 / 5561 | `:64-69` runProbe | 64 注释 / 65 `async function runProbe(...)` / 66 `const sentAt = ...` / 67 `const record = ...` / 68 `if (autoCheckPaused(record, sentAt)) {` / 69 `return { skipped: 'cooldown', record };` | 正确 |
| 201 | `:77` classifyObservation | 77 `const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl });` | 正确 |
| 227 / 5532 / 5584 | `:108-118` 归档检查 try/catch | 108 `try {` … 118 `} catch (err) {` | 正确 |
| 5530 | `:27` `:66` `:101` ctx.nowMs ?? now() | 27 / 66 / 101 均为 `ctx.nowMs ?? now()` 形态 | 正确 |
| 5531 | `:105` lastCheckedAt ?? 0 | 105 `if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {` | 正确 |
| 5561 | `:81` deliverResult 调用 | 81 `return deliverResult(` | 正确 |

### 4.3 `src/server/artist-panel/query.js`（74 行）

| 候选行 | 引用 | 镜像原文 | 判定 |
|---:|---|---|---|
| 3 / 121 / 5454 / 5568 / 5681 | `:72` | 72 `return { artists, counts: { total: rows.length } };` | 正确 |
| 8 / 127 / 317 / 5533 / 5679 | `:47` | 47 `faults: openFaultsByAccount.get(account.id) ?? [],` | 正确（`??` 行；`lastVerdict` 删除位） |
| 127 | `:46` `:45` | 46 `state: rec.state,` / 45 `health: {` | 正确（投影只留 state/faults） |
| 5533 | `:24` `:27` | 24 `const list = openFaultsByAccount.get(f.accountId) ?? [];` / 27 `list.push({ issue: ..., detail: detailByIssue.get(f.issue) ?? '' });` | 正确 |
| 17 / 21 / 26 / 138 / 5562 / 5579 | `HEAD query.js:19`（19—21） | 仓库 HEAD query.js 19 `selected:` / 20 `formerNames:` / 21 `platformNames:` | 正确（HEAD 实测） |
| 12 / 5678 | `:57/:58/:59`（标「原写」）→ `:56/:57/:58` | 56 `selected:` / 57 `formerNames:` / 58 `platformNames:` / 59 `accounts,` | 正确（主控集成修正有据） |
| 5562 / 5563 / 5678 | `:56` / `:57` / `:58` | 同上 | 正确 |
| 5566 | `:47`（标「原」）/ `:45` | 47 `faults: ...` / 45 `health: {` | 历史，自洽 |
| 5603 | `:3-8` 注释块 | 3–8 为健康域可读面与 144 移交注释 | 正确 |
| 5605 | `:25-27` 注释块 | 25–27 为 172/B14 共享标识注释 | 正确 |

### 4.4 `src/server/account-health/human-actions.js`（97 行）

| 候选行 | 引用 | 镜像原文 | 判定 |
|---:|---|---|---|
| 9 / 128 / 304 / 5567 / 5589 / 5676 | `:19` | 19 `return { next, event: { action: 'disable' }, hideButton: true };` | 正确 |
| 9 / 128 / 304 / 5567 / 5589 / 5676 | `:34` | 34 `return { next, event: { action: 'normal' }, hideButton: false };` | 正确 |
| 5540 | `:42-45` save try/catch | 42 `try {` / 43 `save(decided.next);` / 44 `} catch (err) {` / 45 `return { applied: false, reason: 'save_failed', record, error: err };` | 正确 |
| 136 / 5560 | `:47`（标「原」） | 47 `return { applied: true, record: decided.next };` | 历史，自洽（`event` 已删） |
| 128 / 5567 | `:19.at/version` `:34.at/version`（探针口径） | 19/34 现为 `{ action }`，无 `at`/`version` | 历史引用，与「已收窄」结论自洽 |

**结论：四文件当前定位 0 处错位。**（另：候选 68 行、5638 行的 `_fixture.js :126 同模块内部调用` 与实际 `:122` 不符，属夹具私有性说明，非四文件当前定位，见 §9-N1。）

## 5. 第 4 项五张表重扫（自写，非抄表）

扫描方式：`@babel/parser`（项目既有依赖，镜像内直调）解析 35 文件（含 Vue `<script>` 块）+ 全语料 74 个 js/vue 的成员读取计数 + JSON 叶子枚举。

**A. 导出面** — 50 具名声明 + 2 重导出 + 3 default = 55 面，与 §5.6-A 同数。

- 50 具名声明逐名做「他文件引用」计数：**ZERO consumer = 0**。
- 2 重导出 = `m3-env.js` 的 `export { profileReply, seedAccount };`（spec.js 消费）；`call` 项不存在。
- 3 default = `SourceButtons.vue`、`App.vue`、`playwright.config.js`。
- `_fixture.js` 仅 5 个导出（`fakePlatform/profileReply/m3Fixture/seedAccount/call`），**`startServer` 无 `export`**；`m3-env.js` 导出 4 个（`startM3Env/seedSevenStates` + 2 重导出），**无 `call`**。

**B. 不可达 return / 防御分支**（逐条对镜像）：

- `http-get.js` 三条 return（15 / 27 / 37）全部可达（fetch 失败 / 正文失败 / 成功），且**均无 `body` 键**。
- `sameOrigin`（63–65）无 try/catch，直比 origin。
- `SourceButtons.vue background()`（147–151）**3 条 return**：148 亮色、149 `dark.faultBackground`、150 `dark.identityBackground`；无暗色尾部第 4 条。
- `human-actions.js decideAction` 仅 19 / 34 两条显式 return，无 `unknown_action`、无落空路径。
- `profile.js parseHomepageUrl` 保留 try/catch→null（外部输入边界）。
- `probe-runner.js` 108–118 catch 保留（注入缝 `fetchGet` 当前被 3 个用例使用，非「以后可能」）。

**C. tokens 19 叶** — 实测叶子恰 19，逐叶有读者：

| 叶 | 读者 |
|---|---|
| `colors.{light,dark}.{primary,background,surface,appBar}`（8） | `theme.js:84/:85` → `themeOptions(palette)` 的 `palette.primary/background/surface/appBar` |
| `colors.{light,dark}.text`（2） | `SourceButtons.vue:99-100` CSS 变量 |
| `colors.{light,dark}.border`（2） | `SourceButtons.vue:102-103` |
| `accountButtons.stateBorderWidthPx` / `secondaryDotSizePx` | `SourceButtons.vue:77` / `:78` |
| `accountButtons.fault.main` / `identityPending.main` | `SourceButtons.vue:75` / `:76` |
| `accountButtons.light.background` | `SourceButtons.vue:148` |
| `accountButtons.dark.faultBackground` / `dark.identityBackground` | `SourceButtons.vue:149` / `:150` |

`accountButtons.dark.background` **不存在**（dark 子对象仅 `faultBackground`/`identityBackground`）；`spacing.unitPx`、`sizes.panelWidthPx` **0 命中**。

**D. config 6 字段** — `host/port/dataDir/dbFile/libraryRoot/staticRoot`，无 `platformBaseUrl`；`dataDir` 为 `dbFile`(:31) 与 `libraryRoot`(:32) 的真实派生输入；三层 `??` 链在 :26/:29/:32。

**E. 返回对象属性逐键找读者**（全语料成员读取计数）：

| 键 | 成员读取 | 读者 | 判定 |
|---|---:|---|---|
| `.shown` | **0** | — | 删除正确，删后全语料 0 |
| `.total` | 2 | `schema-negative.test.js:74` / `:93`（均只读 `counts.total`） | 保留有据 |
| `.body` | 65（均为 HTTP 请求体/`res.json()`/`Response.body`/假平台输入） | 无一是 httpGet 返回对象 | 删三处 `body` 键正确 |
| `.faults` | 51 | `runner.test.js:193` 的 `a.faults/b.faults` 来自 `getFaultState()`；`health.faults` 为 query 投影 | deliverResult 删 `faults` 正确 |
| `.lastVerdict` | 16 | 全部为 `rec.plan.lastVerdict` 持久化面/出站序列化，无投影读者 | 删投影键正确 |
| `.event` | 3（同一文件 `human-actions.test.js:34/77/84`） | 只读 `.event.action` 与 `undefined` | `{ action }` 足够 |
| `.selected` | 1 | `identity/routes.js:26` 的 `body?.selected`（请求体，非面板行） | 面板行仍 0 产品读者 |
| `.formerNames` | 3 | 定义行 1 + `names.test.js:167/171` 读 `hoverNames()` 返回对象 | 面板行仍 0 产品读者 |
| `.platformNames` | 2 | 定义行 1 + `names.test.js:172` 读 `hoverNames()` | 同上 |
| `.clear` | 1 | `stream.js:36 clients.clear()`（Set） | `fakePlatform.clear` 已删 |

保留键 `selected`/`formerNames`/`platformNames`：**仍无产品读者，且未见任何造假消费者**（无新增读取、无测试为它们补断言）。

**F. 未新增零读者局部/参数/导入（逐文件）** — 35 文件 AST 逐文件结果：

- 未使用 import：**0 处（35/35 文件）**。
- 零引用顶层非导出声明：**0 处**。
- 未使用参数：4 处，全部为既有形态且非本轮引入 —— `probe-plan.test.js:30 (_, i)`（占位）、`runner.test.js:311 (resolve, reject)`（Promise executor 签名）、`sse.test.js:38 (req, res)`（createServer 签名）、`probe-runner.js:17/24/65` 为我的扫描器把对象模式默认值 `fetchGet = httpGet`、`kind = HOMEPAGE_FAULT_KIND` 误计，非真实未用参数。
- `query.js` 本轮仅删一个返回键，**无新增声明、无新增参数、无新增导入**。

## 6. B16—B24 与 r13/r13b 不回退（逐项实测）

| 项 | 断言 | 实测 | 结论 |
|---|---|---|---|
| B16 | config 无 `platformBaseUrl`；repository 无 `listRecords`/`countEvents` | `platformBaseUrl` 0；`listRecords` 0；`countEvents` 0 | 不回退 |
| B17 | human-actions 无 `unknown_action` | 0 命中 | 不回退 |
| B20 | normal 路径显式 return，不重复枚举 | `decideAction` 仅 19/34 两 return，normal 由 34 显式返回 | 不回退 |
| B18 | seq179 只断 2px/solid/状态色 | `spec.js:132-142` 仅 `borderTopWidth/Style/Color`，显式「焦点框 PENDING 不作验收」 | 不回退 |
| B19 | http-get 超时覆盖响应体读取 | timer 于 :9 建，`await res.text()` 在 :25，finally :45-47 才 clear；`abort→timeout` 保留 | 不回退 |
| B21 | `sameOrigin` 无 try/catch | 63–65 直比 origin | 不回退 |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`parseHomepageUrl` 留 try/catch | 两键 0 命中；profile.js try/catch 在 | 不回退 |
| B23 | m3-env 无 `call` 导出；`_fixture startServer` 无 export | `export { profileReply, seedAccount };`；`function startServer(t, routes) {`（:161） | 不回退 |
| B24 | `background()` 3 条 return；无 `accountButtons.dark.background` | 148/149/150 三条；dark 子对象无 `background` | 不回退 |
| r13 六删 | `fakePlatform.clear` + m3Fixture `dir/stream/clock/publish/routes` | `clear` 0；m3Fixture 返回恰 8 键 `db/identityRepo/services/platform/published/setNow/api/START_MS` | 不回退 |
| r13b 三删 | `seedAccount.artistId`、`commitAction.event`、`deliverResult.audit` | seedAccount 返回 4 键（无 artistId）；commitAction 返回 `{ applied, record }`；probe-runner 无 `audit:` 键（仅 :39 `applied.audit`） | 不回退 |

`schema-negative.test.js` 与 HEAD 一致（`git hash-object` = `git rev-parse HEAD:…` = `2940a0004070b8d8c92af39fd943ce943ed37c21`），**测试未被改**。

## 7. seq 抽查（原件核对，非抄候选）

`ledger/rules.jsonl` 定位 → `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 原文：

| seq | 规则 ID | 原件要点 | 候选写法 | 判定 |
|---:|---|---|---|---|
| 510 | G-CAND-531（choice A） | 「已选总数 N」+「当前筛选内已选 M」；N 来自完整真实勾选集合，M = 该集合 ∩ 当前合法筛选集合；示例 48/7 不得写死；**不要求任何服务端返回字段** | §5.6-F：selected 依据 seq 510，行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面、落 B03-01 组 | 未写宽；**`counts.shown`（= 筛选命中画师数）既非 N 也非 M，删除不触规则要求**；M 的计算面未在本批声称已实现 |
| 560 | GM-239（choice B） | 「后端运行时定期低频检查已归档的可靠身份账号是否恢复，确认后取消归档」 | 候选明写「GM-239 原文仅此」，「检查失败不影响主流程、仅留痕」出自 `fill.json` seq 560 plan 点 (3)，并标 r8 一审出处勘误 | 未写宽，且把规则与验收计划分层，自洽 |
| 179 | G-CAND-187（V05=B） | 边框 2px（非 1.5/3px）、故障 #A54438 / 待确认 #66509B；**焦点框展示另待 Grill，不得默认同一边框** | E2E 只断 2px/solid/色，显式「键盘焦点框呈现 PENDING 不作验收」 | 未写宽 |
| 183 | G-CAND-191（V10=B） | 深色低饱和深红棕/深紫灰底；严格保留 #A54438/#66509B 与 2px；**暗底具体 Hex 与可读性视觉验收未锁定，不擅自指定** | E2E 断亮度低于浅底、两态底色不同，**不断具体 Hex**，注释写明「暗底具体 Hex 原件未锁定，本批不指定」 | 未写宽 |

## 8. 越界检查

- **PENDING 未写成已决**：§2.4-6 清单与 r6—r8 相同（150、151 部分、154、155、158、179 焦点呈现、180、183），明写「本批不填、不写验收条件」；§5.3 对 150/154/158 逐行标「PENDING 不填」，179 标「焦点呈现 PENDING」；180/183 的测试只断亮度关系，不断 Hex/对比度。
- **移交未写成已实现**：§6.4-1（144 → B02）与 §6.4-2（184 → M4）均写「**本移交不写成「已实现」**」，§2.4-2/§2.4-3 同口径；§5.3 的 144/184 行备注亦为「已登记移交／不得写成已实现」。
- **首部**：仍写「本候选未宣布 PASS」。
- **`[选择]`**：字面 8（含 2 处标题）、代码内 5，与上轮同值、零新增。

## 9. 上轮非阻断回归（r17d 二审 §8）

| 编号 | r17d 判法 | 本轮实测 | 结论 |
|---|---|---|---|
| R17D-N-01 | `_fixture.js` 的 `:126` 同模块调用定位笔误（真实 :122），判非阻断 | 候选 68 行、5638 行仍写「`:126` 同模块内部调用」；`_fixture.js:122` 才是 `const api = await startServer(t, routes);`，:126 为 `});` | **仍存在，仍非阻断**（夹具私有性、同模块事实可独立复现；不涉四产品文件当前定位、不改导出面/行为/判定；5550 行已正确给 :122） |
| R17D-N-02 | 「98 原始归因口径不可从当前字节还原」；不得把算术成立写成集合已复现 | 5569 行现写「98 为 r13 机扫口径、**不可独立复现**」，并把 9 键另列、余 89 键（98−9=89，算术正确） | **已如实降级，符合上轮判法** |
| R17D-N-03 | `http-get.js:61` 注释内 `:27` 失效（`res.text()` 在 :25），已登记 owner=S4 | 注释仍在（61 行），5680 行仍登记「登记不修，owner = S4；关闭条件 = 后续轮删除注释内 `:13`/`:27`，不得改成 `:25` 硬编码」 | **仍存在，仍非阻断**（已明示、已登记的注释定位债，未充当功能/上游保证的唯一证明） |

## 10. 五项逐条结论（逐项给结论）

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。——通过。** §5.3 表实测 42 行、42 个唯一 seq，144—184 与 560 无缺无多；本轮删键后镜像内 277 / 20 / 1 独立全绿、`vite build` exit 0（§2）；r17e 删除的是一个 0 读者字段，任何可达行为路径未变，无用例因删键失败；PENDING 与 144/184 移交如实保留，通过仅限本候选已裁定的 M3 范围，不宣布跨批完成。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试。——通过。** 本轮零 import 边变化；`account-health` 仍只依赖 `db`/`platform`，`artist-panel` 不 import `identity`/`account-health`（注入 `health`）；分类/排期/处置/持久化/编排各一处实现；node 套件（277）在镜像内不启浏览器独立通过，依赖方向与出网守卫用例在册。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。——通过。** r17e 改的是既有返回对象字面量本身（原地删键），未新建文件、未加覆写/旁路/兼容层、未为无用面造消费者；`counts.total` 的唯一权威表示仍在 `query.js:72` 一处；迁移 003/006 未改，无后置修缮。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。——通过。** 上一轮唯一阻断 `counts.shown` 已删，全语料 `shown` 0 命中、`.shown` 成员读取 0；四文件当前返回面无 `body`/`faults`/`lastVerdict`/`event.at`/`event.version`；50 具名导出 0 零消费者；tokens 19 叶、config 6 字段逐项有读者；35 文件 0 未用 import、0 零引用局部声明、0 新增参数。保留键 `selected`/`formerNames`/`platformNames` 仍无产品读者但均有规则或 M2 基线依据，且未造假消费者（按 r13b 主控裁定与 §5.6-F 登记，本轮未动）。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。——通过。** 本轮改动 = 1 文件 1 行（−23 B），34 块字节不变、§3 表仅一行数值变、表头合计随实测同步；无跨文件连锁修改；同一事实（`counts` 形状）只在 `query.js:72` 表示一次。**残留的同事实重复表示**仅两处已登记注释债（`http-get.js:61` 注释内行号、候选内 `_fixture :126` 说明），均属记录层、已明示、不影响判定，按第 5 项「同一事实不得在多处重复表示」本应在后续轮清掉，故列为非阻断（§11-N1/N3），不阻断本轮。

## 11. 非阻断登记（只登记，不整改）

- **N1**：候选 68 行、5638 行 `_fixture.js :126 同模块内部调用` 与镜像 :122 不符（R17D-N-01 残留，范围未扩大）。违反第 5 项（同事实第二处表示），不违反第 1—4 项。
- **N2**：`src/server/platform/http-get.js:61` 注释写 `:27 res.text()`，实际 :25（R17D-N-03 残留，已登记 owner=S4、关闭条件已定）。属注释定位债，未充当功能证据。
- **N3**：候选 125 行引用 r16 探针 `http-get.js:40.body` / `:29.body` 时未重复 §5.6-F 的「探针行号为 r16 时点」注记；当前 :40/:29 分别为 `finalUrl`/`status`。因句首已标「r16 二审读取探针」，读者不致误认当前定位，仅登记。
- **N4**：§3 第 15 行与 §2.1 第 8 行的「health 投影 `:47` 删 lastVerdict」未加「原」字（删后 :47 为 `faults:`）；§5.6-F 已标「原 :47」。与 r17d 一审 FR-01 裁定的 `:47` 口径一致，仅表述可更严，登记不阻断。
- **N5**：`[选择]` 字面计数 8 中有 2 处是章节标题（§2、§2.3），代码内实标 5 处。与历轮同值、零新增，仅提示计数口径含标题。

## 12. 未核验项（如实登记）

1. 未打开 `D:/tmp/b03r7-exec-k1/` 下 r17e 的四个日志（`r17e-*.log`）：本席以自建镜像重跑取代，四条命令结论来自本轮现场输出，不依赖该目录是否存在。
2. 「其余 34 块字节不变」是对 `review-m3-r17d-二审.md` §3 表（35 行字节+SHA256）比对得出，非对 r17d 候选文件本体比对 —— 该候选文件已被 r17e 更替，目录内不存在（`artifacts/B03/candidates/` 无 `m03-plan.32228096.md`）。
3. 未重跑 r13 的「60 返回对象 / 215 键 / 10 spread」全语料机扫（工具 `r13-retprops-scan.mjs` 不在镜像内）；第五张表按「四文件返回对象逐键 + 保留键 + 导出面/叶子/字段全量」重建，未覆盖的 35 文件其余返回对象沿用前轮登记，本轮无改动。
4. 未回退旧字节重跑 §5.4 的判别用例（旧字节 FAIL / 新字节 PASS 的区分能力），本轮无新增判别需求。
5. 未核 §5.2 的「逐文件用例计数」明细（277 总数已由本轮实跑独立确认）。
6. 未核 M0/M1/M2 既有域（本批不改）与 `ledger/`、`tools/` 校验器 —— 本轮对象仅为候选与 35 文件字节。

## 13. 收工

```
$ git status --porcelain -- src tests
（空）
```

仓库产品代码、测试、候选、既有报告均未改动；镜像与脚本全部在 `D:/tmp/` 下，未落仓库。本报告是本次审核唯一写入仓库的文件。

---

**FIRST_REVIEW_PASS** — 绑定候选 `artifacts/B03/candidates/m03-plan.c74bc0d7.md`（356065 B / `c74bc0d777906a6fea2693315c2ed5ae8fbf1cf3940fb56f7a12c1dd7353000b`），审核会话 = 独立一审席（`workbuddy-intl4` / `deepseek-v4.1-flash-sg`，nonce `587451cc-77b5-4666-bf3e-e4ff4debfa82`）。本席无权宣布最终交付 PASS，是否进入二审由主控决定。
