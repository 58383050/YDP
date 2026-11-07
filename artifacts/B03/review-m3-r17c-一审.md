结论：FAIL

FIRST_REVIEW_FAIL

# B03 / M3 r17c 独立一审报告

## 0. 绑定与依据

- 候选：`artifacts/B03/candidates/m03-plan.5c53a1f9.md`（候选层 `m03-plan.*` 计数 = **1**，`Get-ChildItem` 实测）
- 自算 SHA256：`5c53a1f949c484498358ba3af03edbb3aae51502de45a9eacac85e219e033507`（与派单一致）
- 字节数 **350648**（与派单一致）；UTF-8、无 BOM（首字节非 EF BB BF）、LF（全文无 `\r`）、**5665 行**
- 审核席：独立只读一审会话，brief nonce `710ec17c-ec55-4d45-984c-c68094bc22bb`，账号 `custom:workbuddy-intl4 / deepseek-v4.1-flash-sg`
- 范围：候选全文（首部、§1—§6.5）；独立镜像 `D:/tmp/b03r17c-res-01` 实跑与逐字节核对；**四个改动文件全部行号引用逐处核**
- 依据：项目最高要求五项、`AGENTS.md` §4/§5、本轮派单必做实测 1—8
- 结论性质：一审结论。**不宣布最终交付 PASS**；未核验项见 §13
- 会话内工具纪律：全部行号与字节经 `node -e` 直读字节后 `split('\n')`，未用 `git show | ForEach-Object`（已实证 PowerShell 5.1 管道会合并含中文相邻行：同一 HEAD `query.js` 经管道得 33 行/selected@17，经 node 直读得 37 行/selected@19——前者为伪值）

## 1. 开工 `git status --porcelain -- src tests`

```
（空）
```

## 2. 镜像与三向字节

- 镜像 `D:/tmp/b03r17c-res-01`：`git ls-files -z` 取 459 个跟踪文件逐字节复制（**无仓库 `dist/`**）；`node_modules` 由仓库同版本复制（依赖，非产品代码），E2E 产物只落镜像 `dist/web/`。
- 候选 §4 的 35 块按「开栏行末起、闭栏行首前止」以**字节偏移**抽取（先按 0x0A 建字节行表，不用 UTF-16 下标——首轮试算用字符下标导致 34 块偏小，已修正），写入镜像对应路径（LF、无 BOM）。
- §4 区域（335—4668 行）围栏 **70** 个、`###` 文件标题 **35** 个（35 块 × 2 围栏），**无表外块**。

| # | 文件 | §3 | §4 | 镜像 | 判定 |
|---:|---|---:|---:|---:|---|
| 1 | src/server/account-health/faults.js | 4480 | 4480 | 4480 | EQ |
| 2 | src/server/account-health/human-actions.js | 5678 | 5678 | 5678 | EQ |
| 3 | src/server/account-health/probe-plan.js | 4752 | 4752 | 4752 | EQ |
| 4 | src/server/account-health/probe-runner.js | 6665 | 6665 | 6665 | EQ |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 2982 | 2982 | EQ |
| 6 | src/server/account-health/repository.js | 6658 | 6658 | 6658 | EQ |
| 7 | src/server/account-health/routes.js | 4315 | 4315 | 4315 | EQ |
| 8 | src/server/platform/http-get.js | 2696 | 2696 | 2696 | EQ |
| 9 | src/server/platform/profile.js | 2796 | 2796 | 2796 | EQ |
| 10 | src/server/platform/sessions.js | 475 | 475 | 475 | EQ |
| 11 | src/server/artist-panel/stream.js | 1803 | 1803 | 1803 | EQ |
| 12 | src/server/http.js | 4153 | 4153 | 4153 | EQ |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 2347 | 2347 | EQ |
| 14 | src/server/main.js | 2508 | 2508 | 2508 | EQ |
| 15 | src/server/artist-panel/query.js | 3645 | 3645 | 3645 | EQ |
| 16 | src/server/artist-panel/routes.js | 1504 | 1504 | 1504 | EQ |
| 17 | src/server/config.js | 1210 | 1210 | 1210 | EQ |
| 18 | src/web/shell/tokens.json | 755 | 755 | 755 | EQ |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550 | 10550 | 10550 | EQ |
| 20 | src/web/App.vue | 873 | 873 | 873 | EQ |
| 21 | src/web/main.js | 1305 | 1305 | 1305 | EQ |
| 22 | playwright.config.js | 997 | 997 | 997 | EQ |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | 6326 | 6326 | EQ |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570 | 10570 | 10570 | EQ |
| 25 | tests/unit/account-health/faults.test.js | 7943 | 7943 | 7943 | EQ |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 9338 | 9338 | EQ |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 4742 | 4742 | EQ |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 4156 | 4156 | EQ |
| 29 | tests/unit/server/config.test.js | 2482 | 2482 | 2482 | EQ |
| 30 | tests/integration/account-health/_fixture.js | 6903 | 6903 | 6903 | EQ |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 20300 | 20300 | EQ |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 17287 | 17287 | EQ |
| 33 | tests/integration/account-health/sse.test.js | 3652 | 3652 | 3652 | EQ |
| 34 | tests/e2e/account-buttons.spec.js | 22593 | 22593 | 22593 | EQ |
| 35 | tests/e2e/fixtures/m3-env.js | 6310 | 6310 | 6310 | EQ |
| 合计 | 35 文件 | **195749** | **195749** | **195749** | **35/35** |

- SHA256 三向亦全等（表列哈希 = §4 抽块哈希 = 镜像文件哈希）；不一致数 **0**；§3 有而 §4 无 **0**、§4 有而 §3 无 **0**。
- §3 口径核实：表头写「合计 195749 字节」= 表内 35 行实测和（机算 195749）✓；「改动 4 个（http-get / probe-runner / query / human-actions）、沿用 31 个」与处置列四行（第 2、4、8、15 行记 r17/r17b 收窄）一致 ✓。**上一轮 FR-02（表头 195946 与行和不符）已闭合。**

## 3. 镜像内四条命令（node 直调，独立重跑）

控制台为 GBK 代码页，`✓/›/ℹ` 等符号在抓取文本中显示为乱码；下列为按语义还原的同一行文本，**数字、用例名、耗时均为原文**。

### 3.1 `node node_modules/vite/bin/vite.js build`

```
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                 0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.75s
EXITCODE=0
```

stderr 仅既有 Vuetify/Sass 弃用警告；产物落镜像 `D:/tmp/b03r17c-res-01/dist/web/`，未写仓库 `dist/`。

### 3.2 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3736.7654
EXITCODE=0
```

### 3.3 `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`

```
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (419ms)

  20 passed (11.9s)
EXITCODE=0
```

### 3.4 `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`

```
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (395ms)

  1 passed (2.5s)
EXITCODE=0
```

**277 / 20 / 1 全绿、四条 exit 全 0**，与派单期望一致；无用例因 r17 删键失败。

## 4. 四个改动文件行号逐处核对（本轮核心）

方法：镜像文件按字节切行；候选内所有指向这四个文件的 `:N` / `:N—M` / `:N-M` 逐处取该行原文比对所述语句。带「原」字者为历史引用，按上一轮一审口径（`review-m3-r17b-一审.md` §7）单独标注。

### 4.1 `src/server/platform/http-get.js`（镜像 65 行 / 2696 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 6 / 121 / 5508 | 原 :22 / :36 / :46 | 22 `};`、36 `}`、46 `clearTimeout(timer);` | 历史引用（带「原」），不指向现存语句；按上轮口径可接受，但不可按镜像定位 |
| 6 / 121 / 5622 | :25 | `await res.text();` | 指向所述语句 ✓ |
| 121 | :9 | `const timer = setTimeout(() => controller.abort(), timeoutMs);` | ✓ 建 timer |
| 121 | :45-47 | `} finally {` / `clearTimeout(timer);` / `}` | ✓ finally 清理 |
| 121 / 5508 | :40.body、:29.body | 40 `finalUrl: res.url,`、29 `status: res.status,` | r16 时点探针输出原文，候选已注明「探针行号为 r16 时点、不随删行机械换算」→ 非当前定位，可接受 |
| 121 | probe-verdict.test.js:159 | `assert.doesNotMatch(VERDICT_SRC, /obs\.body\|username\|avatar\|资料\s*API/);` | ✓（另文件，实测相符） |
| 4873 / 5472 | :41 | `redirectedOffDomain: !sameOrigin(url, res.url),` | ✓ 唯一调用点 |
| 5469 | :14-23 | `} catch (err) {` … `}` | ✓ fetch catch 块 |
| 5470 | :24-36 | `try {` … `}` | ✓ `res.text()` try/catch 块 |
| 5471 | :52-57 | 52—55 `headers.get(..) ?? ''`、56 注释、57 `retryAfter: … ?? ''` | ✓ 五个 `??` 默认全在区间内 |
| 5472 | :63-65 | `function sameOrigin(a, b) {` … `}` | ✓（无 try/catch） |
| 5508 | :15 | `return {` | ✓ 第一 return 分支 |
| 5398 / 5620 | 第 24 行 / :24 | 现 24 为 `try {`；`res.text` 由 26→25 | 删除位置的历史引用，与当前字节自洽（删 24 行 → 其后上移 1）✓ |
| 5622 | :13 | `res = await fetch(url, { signal: controller.signal, redirect: 'follow' });` | ✓ |
| 5622 | :27 `res.text()` | 27 为 `return {`；`res.text()` 在 **25** | ✗ 代码注释内失效行号（D-2，候选已登记，见 §10） |

### 4.2 `src/server/account-health/probe-runner.js`（镜像 126 行 / 6665 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 7 / 122 / 302 / 5532 / 5619 | :60 | `return { voided: false, record };` | ✓ 无 `faults` |
| 122 | :45 / :48 / :51 | `let faults = prevFaults;` / `faults = resolveIssue(…);` / `faults = recordTrusted404(…).state;` | ✓ 局部 faults 三处 |
| 122 / 302 / 5509 | :56 | `repo.putFaultState(prevFaults, faults);` | ✓ 落库 |
| 122 / 302 / 5509 | :59 | `publish({ kind: 'account-health', … });` | ✓ |
| 133 / 5505 | 原 :41 / :39 | 41 `return { voided: true, record };`；39 `const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });` | 原=历史；39 ✓ |
| 197 | :77 | `const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl });` | ✓ runProbe 内 |
| 223 / 5476 / 5527 | :108-118 | `try {` … `} catch (err) {` | ✓ checkArchivedAccounts catch |
| 5474 | :27 / :66 / :101 | `ctx.nowMs ?? now()` 三处 | ✓ |
| 5475 | :105 | `if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {` | ✓ |
| 5424 | :47 | `record = recoverByProbe(record);` | ✓ |
| 5424 / 5505 | :68 | `if (autoCheckPaused(record, sentAt)) {` | ✓ |
| 5427 / 5430 / 5431 / 5428 | :77,111 / :73,110 / :72,109 / :28,67 / :29 / :40,56 / :55 | `classifyObservation` / `fetchGet` / `homepageUrl` / `getRecord` / `getFaultState` / `putFaultState` / `putRecord` | ✓ 全部命中所述调用 |
| 5505 | :81 | `return deliverResult(` | ✓ |
| 5509 | :56 / :59 | 同上 | ✓ |
| 5509 | runner.test.js:193 / :191 / :192 | `assert.deepEqual(a.faults, b.faults);` / `const a = readerA.getFaultState();` / `const b = readerB.getFaultState();` | ✓ 与候选表述一致（a/b 来自 getFaultState，不是 deliverResult 返回字段） |

### 4.3 `src/server/artist-panel/query.js`（镜像 73 行 / 3645 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 8 / 313 | :47 | `faults: openFaultsByAccount.get(account.id) ?? [],` | ✓ 删 `lastVerdict` 的落点（删后该行即 faults） |
| 12 / 5621 | :57/:58/:59 → :56/:57/:58 | 56 `selected: repo.isSelected(artist.id),`、57 `formerNames: names.formerNames,`、58 `platformNames: names.platformNames,` | ✓（D-1 修正后逐字相符） |
| 15 / 19 / 24 / 5506 / 5522 | HEAD `query.js:19—21`、`:19`、`:20`、`:21` | HEAD blob 实测（node 直读 git，37 行）：19 `selected: …`、20 `formerNames: …`、21 `platformNames: …` | ✓ 与 r15 更正一致 |
| **123** | **:46 / :48** | 46 `state: rec.state,`；**48 `},`**（faults 在 **47**） | **✗ 错**（详见 FR-01） |
| 123 / 5510 | `:45`（r16 探针 `:45.lastVerdict`） | 45 `health: {` | 探针输出为 r16 时点，候选已标注 → 可接受 |
| **5477** | **:24 / :27 / :48** | 24 `const list = openFaultsByAccount.get(f.accountId) ?? [];` ✓；27 `… detailByIssue.get(f.issue) ?? '');` ✓；**48 `},`**（第三个 `??` 在 **47**） | **✗ 错**（详见 FR-01） |
| 5506 / 5507 | :56 / :57 / :58 | 同 D-1 行 | ✓ |
| 5428 | query:42 / query:13 | `const rec = health.getRecord(account.id);` / `const faultState = health === null ? null : health.getFaultState();` | ✓ |
| 5546 | :3-8,13,40-48 | 3—7 头注释、8 `import`、13 `getFaultState`、40—48 health 投影块 | ✓ 区域引用，覆盖所述改动面 |
| 5548 | :25-27 | 25—26 注释、27 `list.push({ issue: f.issue, … })` | ✓ |
| 5510 / 5503 | 原 :47 / 原 :154 | 历史引用 | 可接受 |

### 4.4 `src/server/account-health/human-actions.js`（镜像 96 行 / 5678 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 9 / 124 / 300 / 5511 / 5532 / 5619 | :19 / :34 | `return { next, event: { action: 'disable' }, hideButton: true };` / `return { next, event: { action: 'normal' }, hideButton: false };` | ✓ event 仅 `action` |
| 132 / 5504 / 5511 | 原 :47 / 原 :19 / 原 :34 | 历史引用（r13b 删 commitAction.event、r17 收窄嵌套 at/version） | 可接受 |
| 5484 | :42-45 | `try {` / `save(decided.next);` / `} catch (err) {` / `return { applied: false, … };` | ✓ |
| 5511 | human-actions.test.js:34 / :84 | `assert.equal(d.event.action, 'disable');` ×2 | ✓ |
| 5511 | repository.js:147 | `event.at,`（addAction 实参对象内） | ✓ 不冒充 decideAction.event 的读者 |

### 4.5 小结

- 四个文件行号引用去重后 **74 处**（候选内含跨文件同句引用，已逐处归属）：**指向所述语句 71 处**、**错误 2 处**（均 query.js 的 `:48`）、**已登记失效 1 处**（http-get 注释 `:27`，D-2）。
- 派单点名的六处（http-get 三 return `:15—22/:27—35/:37—44`、`res.text` `:25`、sameOrigin 调用 `:41`、collectHeaders 相关 `:52—57`、sameOrigin 函数 `:63—65`）**全部与镜像逐字相符** ✓。
- 但「四个文件全部引用都要过」这一要求下，query.js 尚有两处未随 r17 删行同步，构成阻断（FR-01）。

## 5. 五张表重扫（自建，不抄历史报告）

**A. 导出面**：AST（@babel/parser，镜像内既有依赖）枚举 35 文件 → **52 具名 + 3 default = 55 面**（52 = 50 具名声明 + 2 重导出 `profileReply/seedAccount`），与候选口径一致。全语料（src + tests + playwright.config.js）找读者：**零消费仅 `playwright.config.js default`**，由 Playwright CLI 消费（非 import），候选已如此登记 ✓。`startServer` 已不在导出面、`m3-env` 无 `call` 重导出 ✓。

**B. 不可达 return**：`http-get.js` 三个 return（15—22 / 27—35 / 37—44）**均无 `body`**；`SourceButtons.vue background()` 仅 3 条 return（148 亮色 / 149 fault / 150 identity），**无尾部 return**；`human-actions.decideAction` normal 路径**显式 return :34**，全文无 `unknown_action` ✓。

**C. tokens 19 叶**：JSON 遍历得 **19** 叶（colors 12 + accountButtons 7）；`spacing.unitPx`、`sizes.panelWidthPx`、`accountButtons.dark.background` **均不存在**（`accountButtons.dark` 仅 `faultBackground/identityBackground`）✓。组件 `C.dark.background` 取的是 `colors.dark.background`（另一叶，仍在）✓。

**D. config 6 字段**：返回对象 **host / port / dataDir / dbFile / libraryRoot / staticRoot**，无 `platformBaseUrl` ✓；三层优先链在 `:26/:29/:32` ✓；`config.js:10-15`（ENOENT→{}）、`:16-21`（JSON.parse catch）与候选一致 ✓。

**E. 测试辅助**：`fakePlatform` 无 `clear()`；`m3Fixture` 返回 **8 字段**（db/identityRepo/services/platform/published/setNow/api/START_MS）；`m3-env.js` 导出 `profileReply, seedAccount, startM3Env, seedSevenStates`（无 `call`）；`_fixture.js` `startServer` 无 `export` ✓。

**F. 返回对象属性逐键**：`httpGet` 三 return 无 `body`，全文 `\bbody\b` 命中 **0** ✓；`deliverResult` :60 无 `faults`，局部 faults 在 :45/:48/:51 且 :56 落库、:59 publish ✓；`listArtistPanel` 投影 45—48 仅 `state`/`faults`，全文 `lastVerdict` 命中 **0** ✓；`decideAction` :19/:34 `event` 仅 `action` ✓；保留键 `selected`/`formerNames`/`platformNames` 无假消费者 ✓。
**未新增零读者局部/参数/导入（逐文件）**：`http-get.js` controller/timer/res 全读、无 import；`probe-runner.js` 14 个具名导入全部在文内有调用点（httpGet:73,110、homepageUrl:72,109、classifyObservation:77,111、applyProbeResult:31、recoverByProbe:47、autoCheckPaused:68、recordTrusted404:51、resolveIssue:48、appendVoidedAudit:39、sharedIssueId:48、HOMEPAGE_FAULT_KIND:24,65、isArchivedCheckDue:105、ARCHIVED_CHECK_INTERVAL_MS:122、parseRetryAfterMs:78）；`query.js` hoverNames:32 / searchArtists:69；`human-actions.js` initialPlan:16 / planAfterVerdict:72 / withinCooldown:95。四处均未新增零读者面 ✓。

## 6. B16—B24 与 r13/r13b 删除项逐项实测（未回退）

| 项 | 实测 | 结论 |
|---|---|---|
| B16 | `config.js` 无 `platformBaseUrl`；`repository.js` 无 `listRecords`/`countEvents`，工厂 8 方法 | 未回退 |
| B17 / B20 | `human-actions.js` 无 `unknown_action`；normal 显式 `return { next, event: { action: 'normal' }, hideButton: false }`（:34） | 未回退 |
| B18 | `account-buttons.spec.js:132-138` 179 用例只断 `borderTopWidth='2px'` / `borderTopStyle='solid'` / `borderTopColor`；焦点框 PENDING 不设断言 | 未回退 |
| B19 | 计时器 `:9`；`res.text()` 在 try（24—36）内 `:25`；fetch catch 14—23；abort→timeout 见 `:20`、`:33`；finally 45—47 清理 | 未回退 |
| B21 | `sameOrigin`（63—65）直比 origin，无 try/catch | 未回退 |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`profile.js parseHomepageUrl` try/catch→null（23—32）保留 | 未回退 |
| B23 | `m3-env.js` 无 `call` 导出；`_fixture.js` `startServer` 无 `export` | 未回退（行号表述有误，见 N-01） |
| B24 | `background()` 3 条 return（148/149/150）、无暗色尾部；tokens 无 `accountButtons.dark.background` | 未回退 |
| r13 六删 | `fakePlatform` 无 `clear()`；`m3Fixture` 返回 8 字段（无 dir/stream/clock/publish/routes） | 未回退 |
| r13b 三删 | `seedAccount` 返回 4 键（accountId/platform/accountUid/homepagePath，无 artistId）；`commitAction` 返回无 `event`；`deliverResult` 作废分支返回无 `audit` | 未回退 |

## 7. 越界检查

- **PENDING 未写成已决**：§5.3 的 150（「plan(4) PENDING 不填」）、154（「PENDING 不填」）、158（「PENDING 不填；平台主页/稳定标识细则随 §6.4-1 移交 B02 核实」）、179（「键盘焦点框呈现 PENDING 不作验收」）明写 PENDING；151 / 155 / 180 / 183 行仅用例映射，无「已实现/已决」字样；§2.4-6 清单（150、151 部分、154、155、158、179 焦点、180、183）保留 ✓
- **移交未写成已实现**：§6.4-1（144→B02）写「本移交不写成「已实现」；左键主页验收随 B02 平台主页路径核实闭环」；§6.4-2（184→M4）写「本移交不写成「已实现」」；§5.3 两行亦写「不得写成已实现」✓
- **`[选择]` 计数 8**：全文 `[选择]` 词面 **8** 处（115 标题、248 标题、250 说明、537、1155、1160、2054、2057），与「工程选择清单 8 处」及收工脚本断言口径一致；本轮无新增标记 ✓（该计数为词面计数，非语义计数，沿用前轮口径）
- **首部**：第 3 行仍写「**本候选未宣布 PASS**」✓

## 8. seq 抽查（原件核对，5 条）

| seq | 候选规则 ID | 原件核对结果 | 判定 |
|---:|---|---|---|
| 510 | G-CAND-531 | `ledger/rules.jsonl` seq=510；原件：仅 F17 500px 列表的勾选数量提示「已选总数 N」与「当前筛选内已选 M」，两数来自完整真实勾选集合与当前合法筛选集合的**交集**，「不得写死或伪造数值」 | 未写宽 ✓ |
| 560 | GM-239 | 原件仅「后端运行时定期低频检查已归档的可靠身份账号是否恢复，确认后取消归档」；候选未把「检查失败不影响主流程，仅留痕」归给 GM-239，而标注为 `fill.json` seq 560 的 plan 点 (3) | 未写宽 ✓（且已勘误出处） |
| 179 | G-CAND-187 | 原件：边框 2px（非 1.5px 或 3px），「此 2px 只锁定按钮状态边框；键盘焦点框的具体展示另待 Grill」 | 未写宽 ✓ |
| 183 | G-CAND-191 | 原件：深色主题低饱和暗底，**保留** #A54438/#66509B 状态边框与主色、2px 边框、文字对应色；「暗底具体 Hex/实际可读性视觉验收未锁定」 | 未写宽 ✓ |
| 158 | G-CAND-165 | 原件：无可靠账号式主页标识或不能确认同一主体 → 保持停用且结果为不确定，不得以可访问/200 认定成功；「每个平台允许何种具体稳定 ID/网址…尚 PENDING」 | 未写宽 ✓ |

## 9. 阻断

### FR-01（阻断，违反第 1 项「可验证」与第 5 项「同一事实不得多处重复表示」）query.js 两处行号未随 r17 删行同步

- 位置：候选 **`:123`**（§2.1 query.js 条目）、候选 **`:5477`**（§5.6-D `??` 默认分支行）
- 现象（node 直读镜像 `src/server/artist-panel/query.js`，3645 B / 73 行）：
  - `:123`「投影只留 `state`/`faults`（**:46/:48**）」——46 = `state: rec.state,` ✓，但 **48 = `},`**；`faults` 在 **47**（`faults: openFaultsByAccount.get(account.id) ?? [],`）。
  - `:5477`「query.js:**24/:27/:48** get()??[] / ??''」——24 ✓、27 ✓，但 **48 = `},` 不含任何 `??`**；全文 `??` 仅三处：**24、27、47**。
- 成因：r17 删除 `query.js:47` 的 `lastVerdict` 投影键后，其下整体上移 1 行；D-1 只同步了 §5.6-F 的 `:57/:58/:59`，**同一删除造成的另两处引用未同步**。这与本轮自述「§2.1 行号全部重取，不再用机械偏移」（候选 `:12`）及 §6.1 第 5 项「同一语句单一行号表示…不用机械偏移」（候选 `:5540`）直接矛盾。
- 违反：
  - **第 1 项**：行号是方案落点与证据的唯一索引；`§5.6-D` 该行结论「可达，保留」以「`??` 默认在 :48」为证据，按镜像核对不到该语句，判定不可执行。
  - **第 5 项**：同一位置事实（health 投影 faults 行）在 §2.1/§5.6-D 写 `:48`、在 §5.6-F 写 `:58`→修正后 `:57`，两处表示互相矛盾。
- 复现：

```bash
cd "D:/tmp/b03r17c-res-01"
node -e "const L=require('fs').readFileSync('src/server/artist-panel/query.js','utf8').split('\n');for(const n of [24,27,44,45,46,47,48,49,56,57,58])console.log(n+'| '+JSON.stringify(L[n-1]))"
```

输出（节选）：

```
24| "      const list = openFaultsByAccount.get(f.accountId) ?? [];"
27| "      list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' });"
45| "          health: {"
46| "            state: rec.state,"
47| "            faults: openFaultsByAccount.get(account.id) ?? [],"
48| "          },"
49| "        };"
56| "      selected: repo.isSelected(artist.id),"
57| "      formerNames: names.formerNames,"
58| "      platformNames: names.platformNames,"
```

- 修法边界（不越权指定，仅供主控派单参考）：只改这两处文档行号（`:48`→`:47`），零代码；不得顺带重排其它引用。修后须回一审（内容层，`§5.6-D` 判定字段的证据行变更），一审 PASS 且候选一致才可进二审。

## 10. D-1 / D-2 处置裁定

**D-1（§5.6-F `:57/:58/:59` → `:56/:57/:58`）：可接受。**
理由：① 实测 `:56` = `selected: repo.isSelected(artist.id),`、`:57` = `formerNames: names.formerNames,`、`:58` = `platformNames: names.platformNames,`，逐字相符；② 零代码、仅文档层，未改任何判定字段；③ 成因已在 §6.3（候选 `:5621`）如实登记；④ 属记录层可核事实的更正，不是「后置迁移修缮基线」。
**但修法不完整**：同一删除造成的 `:123`、`:5477` 两处未同步，构成 FR-01——D-1 本身可接受，不能据此认为本轮行号已收口。

**D-2（`http-get.js` 末尾注释「`:27 res.text()` 成功后」，现 `res.text()` 在 `:25`）：可接受（非阻断），附关闭条件。**
理由：① 该行号位于产品代码注释内，不构成任何判定字段、证据索引或用例断言，不影响 seq 覆盖与 42 条落点；② 候选已如实登记失效事实、成因与**正确修法方向**（删注释内行号而非重排行号），并给出 owner（S4）；③ 该注释是对「同一位置事实」的第二处表示，本身即第 5 项所指的结构性隐患，删除行号是收敛而非补丁；④ 若判阻断，代价是再开一轮仅改 2 行注释，与本轮「文档同步」定位不成比例，且不改变任何可验结论。
**关闭条件（须在后续轮落）**：删除 `http-get.js:61` 注释中的 `:13` / `:27` 两个行号（或改为不含行号的表述）；**不得**改成 `:25` 硬编码——否则下一次删行会再次失效（r17b 已实证）。关闭时该文件字节与 §3 哈希须同步更新。

## 11. 非阻断登记

| 编号 | 位置 | 现象 | 说明 |
|---|---|---|---|
| N-01 | 候选 `:170`、`:5494`、`:5581` | `_fixture.js:171` 标为 `startServer` 的 export 可见性；镜像 `:171` 实为 `export async function call(base, pathname, …)`，`startServer` 在 **:161**（`function startServer(t, routes) {`，确无 export） | 事实（B23）成立，仅行号错；r11 遗留，非本轮改动面 |
| N-02 | 候选 `:5476` | 「`_fixture.js:121` 注入参数」；镜像 `:121` 为 routes 数组闭合 `];`，`fetchGet` 注入在 **:117** `createAccountHealthServices({ …, fetchGet })` | 同上，行号错 |
| N-03 | 候选 `:170`、`:5581` | 「`startServer` … `:126` 调用未动」；镜像 `:126` 为 `});`，实际调用在 **:122** `const api = await startServer(t, routes);` | 同上 |
| N-04 | 候选 `:4678`、`:4679` vs `:5378`、`:5387` | §5.1 命令块写 `--reporter=line`，§5.5-㊺/㊻ 记录 `--reporter=list`（本轮派单命令亦为 `list`） | 两种均为合法 reporter，计数不受影响；同一命令两处表示不一致，建议统一 |
| N-05 | 候选 `:5512` | 「其余归因 0 键（98 中余 92 键…）」——98 为 r13 时点口径，r13b 已删 3 键、r17 又收窄 4 键，表内逐键列出 17 键；「余 92」未随轮次重算 | 仅汇总算术陈旧，不影响逐键结论（该行已不再使用「均有间接消费」的总断言） |
| N-06 | 候选 `:1` | 标题仍写「整改轮 r17b」，r17c 记录在 `:12` | 记录层表述，非事实错误 |

## 12. 五项逐条结论

1. **功能完整** —— **不成立（受 FR-01 影响）**。规则落地与 seq 覆盖本身完整：42/42 逐行在册、四条命令 277/20/1 全绿、B16—B24 与 r13/r13b 全部未回退；但「可验证」在 §5.6-D 的 query.js `??` 默认一项上不成立（`:48` 无该语句，按镜像核对不到），与上一轮 FR-01 的判据同源。
2. **模块化** —— **成立**。零 import 边变化（r17/r17b 只删自身返回对象的字段与一处局部声明）；`http-get.js` 仍为唯一出网点、白名单未变（egress 守卫用例绿）；分类/排期/持久化/处置各自唯一实现未动；领域可脱离 UI 测试（node 套件 277 条不依赖 Vue/DOM，本轮镜像独立复跑通过）。
3. **禁止补丁套补丁** —— **成立**。四处收窄均落在既有 `return` 内，r17b 删的是遗留局部声明而非加旁路；无新建文件、无覆写/兼容层、无第二实现、不靠补消费者保面；未对基线做后置迁移修缮。
4. **禁止给不存在的东西加判定、校验** —— **成立**。四处无读者返回面已删（httpGet 三 return 无 `body`、`deliverResult` 无 `faults`、投影无 `lastVerdict`、`event` 仅 `action`）；`http-get.js` 全文 `body` 命中 0；四文件未新增零读者局部/参数/导入（逐文件见 §5-F）；保留键未造假消费者；防御分支逐条有可达性依据（§5-D）。
5. **必须留下良好的修改空间** —— **不成立**。同一位置事实仍多处表示且已互相矛盾：health 投影 faults 行在 §2.1/§5.6-D 为 `:48`、在 §5.6-F 为 `:57`（修正后）；`http-get.js` 注释 `:27` 与正文 `:25` 并存（D-2）。本轮自述「行号一律重取、不用机械偏移」被 FR-01 证伪。

## 13. 未核验项

1. r16 / r17 候选字节已从候选层删除，带「原」的历史行号（http-get `:22/:36/:46`、`第 24 行`、probe-runner `原 :41`、human-actions `原 :19/:34/:47`、query `原 :47`、`原 :154`）**无法对历史字节复算**，本轮只核其与当前字节的自洽性与上下文标注。
2. §5.6 的机扫口径（60 返回对象 / 215 键 / 10 spread / 归因 0 键 98）由执行席脚本 `r13-retprops-scan.mjs` 产出，该脚本不在仓库；本轮按候选逐键抽核与自建 AST 导出面/JSON 叶子扫描复核，**未重跑该脚本**，故「98」的原始口径未独立复现。
3. §5.4 的区分能力（r5—r10 历史字节上的 FAIL/PASS 判别）依赖已删除的历史候选字节，**未复现**。
4. E2E 视觉断言的实际渲染像素值未逐条人工复核，仅以用例通过为证据。
5. 「其余 31 个文件与 r16 候选逐字节一致」无法直接验证（r16 候选已删）；本轮只验证了它们与 §3 表 / §4 抽块 / 镜像三方一致。
6. B12/B14 移交面的跨批闭环（B02 平台主页路径核实、M4 工作台宿主）不在本批范围，未核。

## 14. 收工 `git status --porcelain -- src tests`

```
（空）
```

（本轮只读仓库产品代码；镜像、脚本、构建产物均在 `D:/tmp/`，未落仓库 `src/`、`tests/`、候选或既有报告。）

---

**汇总**：候选字节、三向 35/35、195749 B、四条命令 277/20/1、B16—B24 与 r13/r13b 删除项、PENDING/移交/`[选择]`/首部声明、5 条 seq 原件核对**均通过**；**唯一阻断为 FR-01**（query.js 两处 `:48` 未随 r17 删行同步）。因该处属内容层（§5.6-D 判定字段的证据行），修后须回本席一审；一审 PASS 且候选一致后方可由主控提交二审。
