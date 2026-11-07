结论：PASS

FIRST_REVIEW_PASS

# B03 / M3 r17d 独立一审报告

## 0. 绑定与依据

- 候选：`artifacts/B03/candidates/m03-plan.32228096.md`（候选层 `m03-plan.*` 计数 = **1**，`Get-ChildItem` 实测）
- 自算 SHA256：`32228096973d9490c88e24335bbc2a28897ba4ffd8155b368ecbb4acf98593bd`（与派单一致）
- 字节数 **351795**（与派单一致）；UTF-8、无 BOM（首字节非 EF BB BF）、LF（全文无 `\r`）、**5667 行**
- 审核席：独立只读一审会话；账号 `custom:workbuddy-intl4 / deepseek-v4.1-flash-sg`；与作者同模型但独立会话
- 范围：候选全文（首部、§1—§6.5）；独立镜像 `D:/tmp/b03r17d-res-01` 实跑与逐字节核对；**四个改动文件全部行号引用逐处核（含简写形式）**
- 依据：项目最高要求五项、`AGENTS.md` §4/§5、本轮派单必做实测 1—8
- 结论性质：一审结论。**不宣布最终交付 PASS**；未核验项见 §12
- 工具纪律：全部行号与字节经 `node -e` 直读字节后 `split('\n')`；未用 `git show | ForEach-Object` 数行号（PowerShell 5.1 管道会合并含中文相邻行，已在前轮实证为伪值）

## 1. 开工 `git status --porcelain -- src tests`

```
（空）
```

## 2. 候选字节与格式

| 项 | 实测 |
|---|---|
| 字节数 | 351795 |
| SHA256 | 32228096973d9490c88e24335bbc2a28897ba4ffd8155b368ecbb4acf98593bd |
| BOM | 无（首字节非 EF BB BF） |
| 换行 | LF（全文无 `\r`） |
| 行数 | 5667 |
| 候选层计数 | 1（仅 `m03-plan.32228096.md`） |

派单要求的哈希与字节均相符。

## 3. 镜像与三向字节

- 镜像 `D:/tmp/b03r17d-res-01`：按 `git ls-files` 复制跟踪文件（**未复制仓库 `dist/`**），`node_modules` 以 junction 指向仓库同版本依赖（依赖，非产品代码）；构建产物只落镜像侧。
- 候选 §4 的 35 块按「开栏行末起、闭栏行首前止」以字节偏移抽取，写入镜像对应路径（LF、无 BOM）。
- 三向核对（§3 表 35 行 vs §4 抽块 vs 镜像文件）：

```
§3 rows 35 sum 195749
§4 fences 70 headings 35 blocks 35 leftover none
three-way bytes equal 35/35 sha equal 35/35
bad []
§3 rows not in §4 []
```

**35/35 全等、合计 195749 B、表外块 0、SHA 全等。** 四个改动文件镜像哈希与 §3 表逐字相符：

| 文件 | 字节 | SHA256 |
|---|---:|---|
| src/server/platform/http-get.js | 2696 | aba85fd709a67fdf0e96d7eec927213949f84ab20322fd973d66b35a6265fd7c |
| src/server/account-health/probe-runner.js | 6665 | 2e7d6e9a29549a5b4e5939e4c23120fb7a68d5f2e1091b5e0c2ba6a7e21d7d17 |
| src/server/artist-panel/query.js | 3645 | 4be57b5f52606d5bfe43580e25019dc4a57c8c76a5b4f3ed7d0344ab66d8669b |
| src/server/account-health/human-actions.js | 5678 | 87d728e37886d927548e69575950a8406efac6f2f859367c8a02e91733c44b14 |

## 4. 镜像内四条命令（node 直调，独立重跑）

控制台为 GBK 代码页，`✓/›/ℹ` 在抓取文本中显示为乱码；下列为按语义还原的同一行文本，**数字、用例名、耗时均为原文**。

### 4.1 `node node_modules/vite/bin/vite.js build`

```
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                 0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 6.14s
EXITCODE=0
```

### 4.2 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6649.2924
EXITCODE=0
```

### 4.3 `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`

```
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (508ms)

  20 passed (14.8s)
EXITCODE=0
```

同命令连续复跑第二次：`20 passed (9.6s)`，`EXITCODE=0`。

### 4.4 `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`

```
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (505ms)

  1 passed (2.9s)
EXITCODE=0
```

**277 / 20 / 1 全绿、四条 exit 全 0**，与派单期望一致；无用例因删键失败。

**环境说明（非产品失败，非阻断）**：本轮 account-buttons 的第一次执行在用例 174 报 `Error: browserType.launch: Target page, context or browser has been closed`（浏览器启动竞态，Chrome 启动后即被关闭；**不是页面断言失败**，error-context 无 DOM/断言差异），随即重跑 20/20、再跑 20/20 均绿；vite build / node 套件 / smoke 均一次通过。该签名与本轮候选字节无关，登记为环境波动。

## 5. 四个改动文件行号逐处核对（本轮核心）

方法：镜像文件按字节切行；候选内所有指向这四个文件的 `:N` / `:N—M` / `:N-M` 及简写组合逐处取该行原文比对所述语句。带「原」字者为历史引用，按上轮一审口径（`review-m3-r17b-一审.md` §7）单独标注。

### 5.1 `src/server/platform/http-get.js`（镜像 65 行 / 2696 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 6 / 122 / 5509 | 原 :22 / :36 / :46 | 22 `};`、36 `}`、46 `clearTimeout(timer);` | 历史引用（带「原」），不指向现存语句；可接受 |
| 6 / 122 / 5509 | :25 | `await res.text();` | ✓ |
| 122 | :9 | `const timer = setTimeout(() => controller.abort(), timeoutMs);` | ✓ 建 timer |
| 122 | :45-47 | `} finally {` / `clearTimeout(timer);` / `}` | ✓ finally 清理 |
| 122 / 5509 | :40.body、:29.body | 40 `finalUrl: res.url,`、29 `status: res.status,` | r16 时点探针输出，候选已注明「不随删行机械换算」→ 非当前定位，可接受 |
| 4874 | :41 | `redirectedOffDomain: !sameOrigin(url, res.url),` | ✓ 唯一调用点 |
| 5470 | :14-23 | `} catch (err) {` … `}` | ✓ fetch catch 块 |
| 5471 | :24-36 | `try {` … `}` | ✓ `res.text()` try/catch 块 |
| 5472 | :52-57 | 52/53/57 三处 `?? ''`（54/55 为 `=== '1'`、56 注释），全部落在区间内 | ✓ |
| 5473 | :63-65 | `function sameOrigin(a, b) {` … `}` | ✓（无 try/catch） |
| 5509 | :15 | `return {` | ✓ 第一 return 分支 |
| 5399 / 5621 | 第 24 行 / :24 | 现 24 为 `try {` | 删除位置的历史引用，与当前字节自洽（删 24 行 → 其后上移 1）✓ |
| 5624 | :13 | `res = await fetch(url, { signal: controller.signal, redirect: 'follow' });` | ✓ |
| 5624 | :27 `res.text()` | 27 为 `return {`；`res.text()` 在 **25** | ✗ 代码注释内失效行号（D-2，候选已登记，见 §7） |

### 5.2 `src/server/account-health/probe-runner.js`（镜像 126 行 / 6665 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 7 / 123 / 303 / 5533 / 5620 | :60 | `return { voided: false, record };` | ✓ 无 `faults` |
| 123 | :45 / :48 / :51 | `let faults = prevFaults;` / `faults = resolveIssue(…);` / `faults = recordTrusted404(…).state;` | ✓ 局部 faults 三处 |
| 123 / 303 / 5510 | :56 | `repo.putFaultState(prevFaults, faults);` | ✓ 落库 |
| 123 / 303 / 5510 | :59 | `publish({ kind: 'account-health', … });` | ✓ |
| 198 | :77 | `const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl });` | ✓ runProbe 内 |
| 224 / 5477 / 5528 | :108-118 | `try {` … `} catch (err) {` | ✓ checkArchivedAccounts catch |
| 5475 | :27 / :66 / :101 | `ctx.nowMs ?? now()` 三处 | ✓ |
| 5476 | :105 | `if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {` | ✓ |
| 5425 | :47 | `record = recoverByProbe(record);` | ✓ |
| 5425 | :68 | `if (autoCheckPaused(record, sentAt)) {` | ✓ |
| 134 / 5506 | :39 | `const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });` | ✓ |
| 5431 | :73 / :110 | `const obs = await fetchGet(url);` | ✓ |
| 5427 / 5430 / 5431 / 5428 | :72/:109、:77/:111、:28/:67、:29、:40/:56、:55 | homepageUrl / classifyObservation / getRecord / getFaultState / putFaultState / putRecord | ✓ 全部命中所述调用 |
| 5510 | :191 / :192（runner.test.js） | `const a = readerA.getFaultState();` / `const b = readerB.getFaultState();` | ✓ 与候选表述一致 |

### 5.3 `src/server/artist-panel/query.js`（镜像 73 行 / 3645 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 8 / 124 / 314 / 5620 | :47 | `faults: openFaultsByAccount.get(account.id) ?? [],` | ✓ 删 `lastVerdict` 的落点 |
| **124** | **:46 / :47** | 46 `state: rec.state,`；47 `faults: … ?? [],` | **✓ FR-01 已消**（上轮误作 :48） |
| **5478** | **:24 / :27 / :47** | 24 `const list = … ?? [];`；27 `… detailByIssue.get(f.issue) ?? '');`；47 `faults: … ?? [],` | **✓ FR-01 已消**（上轮误作 :48） |
| 5507 / 5622 | :56 | `selected: repo.isSelected(artist.id),` | ✓ |
| 5508 / 5622 | :57 / :58 | `formerNames: names.formerNames,` / `platformNames: names.platformNames,` | ✓ |
| 5511 | :45（r16 探针 `:45.lastVerdict`） | 45 `health: {` | 探针输出为 r16 时点，候选已标注 → 可接受 |
| 5547 | :3-8,13,40-48 | 3—7 头注释、8 `import`、13 `getFaultState`、40—48 health 投影块 | ✓ 区域引用 |
| 5549 | :25-27 | 25—26 注释、27 `list.push({ issue: f.issue, … })` | ✓ |
| 5428 | :42 / :13 | `const rec = health.getRecord(account.id);` / `const faultState = … health.getFaultState();` | ✓ |
| 5507 / 5508 | HEAD `query.js:19` / `:20` / `:21` | git blob 实测（37 行）：19 `selected: …`、20 `formerNames: …`、21 `platformNames: …` | ✓ |

### 5.4 `src/server/account-health/human-actions.js`（镜像 96 行 / 5678 B）

| 候选行 | 引用 | 镜像该行原文（节选） | 判定 |
|---|---|---|---|
| 9 / 125 / 301 / 5512 / 5620 | :19 / :34 | `return { next, event: { action: 'disable' }, hideButton: true };` / `return { next, event: { action: 'normal' }, hideButton: false };` | ✓ event 仅 `action` |
| 5485 | :42-45 | `try {` / `save(decided.next);` / `} catch (err) {` / `return { applied: false, … };` | ✓ |
| 133 / 5505 | 原 :47 | 历史引用（r13b 删 commitAction.event） | 可接受 |
| 134 / 5506 | 原 :41 | 历史引用（r13b 删 deliverResult 作废分支 audit） | 可接受 |
| 5425 | probe-runner:47 / :68 | 已列于 §5.2 | ✓ |

### 5.5 小结

- 四个文件行号引用去重后 **74 处**：**指向所述语句 73 处**、**已登记失效 1 处**（http-get 注释 `:27`，D-2，非阻断）。
- 上轮 FR-01 的两处 `:48` **均已改为 `:47`**（候选 `:124`、`:5478`），与镜像逐字相符。
- 派单点名的六处（http-get 三 return `:15—22/:27—35/:37—44`、`res.text` `:25`、sameOrigin 调用 `:41`、collectHeaders 相关 `:52—57`、sameOrigin 函数 `:63—65`）**全部逐字相符**。
- **四个改动文件内无阻断级行号错误。**

## 6. 非阻断回归（上轮 6 条 + FR-01 + D-2）

| 编号 | 上轮现象 | 本轮实测 | 判定 |
|---|---|---|---|
| N-01 | `_fixture.js:171` 标为 `startServer` 的 export 可见性（实为 `call`；`startServer` 在 :161） | 候选 `:171` 已写 `_fixture.js:161`；`:5495` 亦写 :161；`call :171` 保留于 `:66`、`:4887` | **已消** |
| N-02 | 「`_fixture.js:121` 注入参数」（实际 `fetchGet` 注入在 :117） | 候选 `:5477` 已写 `_fixture.js:117`；全文无 `:121` | **已消** |
| N-03 | 「`startServer` … `:126` 调用未动」（实际调用在 :122） | `:5495` 已改 :122；但 `:67`、`:5440`、`:5582` 仍写 `:126` | **仍存（3 处，非阻断；`_fixture.js` 非四改动文件）** |
| N-04 | §5.1 命令块写 `--reporter=line`，§5.5 记录 `list` | `:4679`、`:4680` 已改 `--reporter=list`；全文无 `--reporter=line` | **已消** |
| N-05 | 「其余归因 0 键（98 中余 92 键…）」未随轮次重算 | `:5513` 改显式减法：98 − 本表另列 8 键（selected / formerNames / platformNames / httpGet.body / deliverResult.faults / health.lastVerdict / event.at / event.version）= **90**；8 键逐行在表（`:5507`、`:5508`×2、`:5509`、`:5510`、`:5511`、`:5512`×2），算术成立 | **已消**（98 的原始口径不可独立复现，见 §12-2） |
| N-06 | 标题仍写「整改轮 r17b」 | 第 1 行标题、第 3 行状态行均为 **r17d**（并注明代码状态 = r17b） | **已消** |
| FR-01 | query.js 两处 `:48` 应为 `:47` | `:124` = `:46/:47`；`:5478` = `:24/:27/:47` | **已消** |
| D-2 | `http-get.js` 注释「`:27 res.text()`」失效 | 第 61 行注释 `:13`/`:27` 原样保留（按派单「维持不修」） | **维持（非阻断，关闭条件已登记）** |

## 7. 五张表重扫（自建，不抄历史报告）

**A. 导出面**：`m3-env.js` 导出 `profileReply, seedAccount, startM3Env, seedSevenStates`（**无 `call`**）；`_fixture.js` `startServer` 无 `export`（`:161` 为 `function startServer(t, routes) {`）、`call` 为 `export async function call`（`:171`）。本轮未重跑 55 面全语料 AST 扫描（见 §12-7），点名事实全部相符。

**B. 不可达 return**：`http-get.js` 三个 return（15—22 / 27—35 / 37—44）**均无 `body`**（机检 hasBody=false）；`SourceButtons.vue background()` 仅 3 条 return（148 亮色 / 149 fault / 150 identity），**无尾部 return**；`human-actions.decideAction` normal 路径**显式 return :34**，全文无 `unknown_action` ✓。

**C. tokens 19 叶**：JSON 遍历得 **19** 叶；`spacing`、`sizes` 顶层键**不存在**（故 `spacing.unitPx`、`sizes.panelWidthPx` 均不存在）；`accountButtons.dark` 仅 `faultBackground` / `identityBackground`，**无 `background`** ✓。

**D. config 6 字段**：返回对象 **host / port / dataDir / dbFile / libraryRoot / staticRoot**，无 `platformBaseUrl` ✓；三层优先链在 `:26/:29/:32` ✓；`config.js:10-15`（ENOENT→{}）、`:16-21`（JSON.parse catch）与候选一致 ✓。

**E. 测试辅助**：`fakePlatform` 无 `clear()`（全文无 `clear(`）；`m3Fixture` 返回 **8 字段**（db / identityRepo / services / platform / published / setNow / api / START_MS）；`m3-env.js` 导出如上（无 `call`）；`_fixture.js` `startServer` 无 export ✓。

**F. 返回对象属性逐键**：`httpGet` 三 return 无 `body`，全文 `\bbody\b` 命中 **0** ✓；`deliverResult` :60 无 `faults`，局部 faults 在 :45/:48/:51 且 :56 落库、:59 publish ✓；`listArtistPanel` 投影 45—48 仅 `state`/`faults`，全文 `lastVerdict` 命中 **0** ✓；`decideAction` :19/:34 `event` 仅 `action` ✓；保留键 `selected`/`formerNames`/`platformNames` 无假消费者 ✓。
**未新增零读者局部/参数/导入（逐文件）**：`http-get.js` controller/timer/res 全读、无 import；`probe-runner.js` 14 个具名导入全部有调用点（httpGet:73,110、homepageUrl:72,109、classifyObservation:77,111、applyProbeResult:31、recoverByProbe:47、autoCheckPaused:68、recordTrusted404:51、resolveIssue:48、appendVoidedAudit:39、sharedIssueId:48、HOMEPAGE_FAULT_KIND:24,65、isArchivedCheckDue:105、ARCHIVED_CHECK_INTERVAL_MS:122、parseRetryAfterMs:78）；`query.js` hoverNames:32 / searchArtists:69；`human-actions.js` initialPlan:16 / planAfterVerdict:72 / withinCooldown:95。四处均未新增零读者面 ✓。

## 8. B16—B24 与 r13/r13b 删除项逐项实测（未回退）

| 项 | 实测 | 结论 |
|---|---|---|
| B16 | `config.js` 无 `platformBaseUrl`；`repository.js` 无 `listRecords`/`countEvents` | 未回退 |
| B17 / B20 | `human-actions.js` 无 `unknown_action`；normal 显式 `return { next, event: { action: 'normal' }, hideButton: false }`（:34） | 未回退 |
| B18 | `account-buttons.spec.js` 179 用例只断 2px 边框三属性；焦点框 PENDING 不设断言（前轮已核，本轮字节未变） | 未回退 |
| B19 | 计时器 `:9`；`res.text()` 在 try（24—36）内 `:25`；fetch catch 14—23；abort→timeout 见 `:20`、`:33`；finally 45—47 清理 | 未回退 |
| B21 | `sameOrigin`（63—65）直比 origin，无 try/catch | 未回退 |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`profile.js parseHomepageUrl` try/catch→null 保留 | 未回退 |
| B23 | `m3-env.js` 无 `call` 导出；`_fixture.js` `startServer` 无 `export` | 未回退（行号表述残留见 N-03） |
| B24 | `background()` 3 条 return（148/149/150）、无暗色尾部；tokens 无 `accountButtons.dark.background` | 未回退 |
| r13 六删 | `fakePlatform` 无 `clear()`；`m3Fixture` 返回 8 字段（无 dir/stream/clock/publish/routes） | 未回退 |
| r13b 三删 | `seedAccount` 返回 4 键（accountId/platform/accountUid/homepagePath，无 artistId）；`commitAction` 返回无 `event`；`deliverResult` 作废分支返回无 `audit` | 未回退 |

## 9. 越界检查

- **PENDING 未写成已决**：§5.3 的 150（`plan(4) PENDING 不填`）、154（`PENDING 不填`）、158（`PENDING 不填；平台主页/稳定标识细则随 §6.4-1 移交 B02 核实`）、179（`键盘焦点框呈现 PENDING 不作验收`）明写 PENDING ✓
- **移交未写成已实现**：§6.4-1（144→B02）写「本移交不写成「已实现」；左键主页验收随 B02 平台主页路径核实闭环」；§6.4-2（184→M4）写「本移交不写成「已实现」」；§5.3 两行亦写「不得写成已实现」✓
- **`[选择]` 计数 8**：全文词面 **8** 处（`:116`、`:249`、`:251`、`:538`、`:1156`、`:1161`、`:2055`、`:2058`），与「工程选择清单 8 处」一致；本轮无新增标记 ✓
- **首部**：第 3 行仍写「**本候选未宣布 PASS**」✓

## 10. 阻断与非阻断登记

**阻断：无。**

非阻断（仅登记，不要求本轮整改）：

| 编号 | 位置 | 现象 | 说明 |
|---|---|---|---|
| R17D-N-01 | 候选 `:67`、`:5440`、`:5582` | `startServer` 同模块调用仍写 `:126`；镜像 `:126` 为 `});`，实际调用在 `:122` | N-03 的残留；`_fixture.js` 非四改动文件，不触发本轮阻断；`:67` 属 r11 历史记录块，建议后续统一为 `:122` 或去行号 |
| R17D-N-02 | 候选 `:5513` | 「98 − 8 键 = 90」算术成立、8 键逐行在表；但 98 的原始口径（r13 机扫）脚本不在仓库，且表内另登记 r13/r13b 的 9 个键，90 的语义边界不可独立复现 | 沿用 r17c N-05 的「汇总口径不可独立复现」，不影响逐键结论 |
| R17D-N-03 | `http-get.js:61` 注释 `:13`/`:27` | `:27` 已失效（`res.text()` 在 `:25`） | D-2，按派单维持不修；关闭条件 = 后续轮删除注释内行号，不得改 `:25` 硬编码 |

## 11. 五项逐条结论

1. **功能完整 —— 成立**。42 条逐行在册；镜像四条命令 277/277、E2E 20/20 + smoke 1/1、vite build exit 0 全绿；B16—B24 与 r13/r13b 删除项逐项未回退；FR-01 两处行号已收口，§5.6-D 的 query.js `??` 默认项现可按镜像定位（`:24/:27/:47`）。不丢 seq 覆盖。
2. **模块化 —— 成立**。零 import 边变化（只删自身返回对象字段与一处局部声明）；`http-get.js` 仍为唯一出网点、白名单未变（egress 守卫用例绿）；分类/排期/持久化/处置各自唯一实现未动；领域可脱离 UI 测试（277 条 node 套件不依赖 Vue/DOM）。
3. **禁止补丁套补丁 —— 成立**。四处收窄均落在既有 `return` 内，r17b 删的是遗留局部声明；无新建文件、无覆写/旁路/兼容层、无第二实现、不靠补消费者保面；未对基线做后置迁移修缮。
4. **禁止给不存在的东西加判定、校验 —— 成立**。四处无读者返回面已删（httpGet 三 return 无 `body`、`deliverResult` 无 `faults`、投影无 `lastVerdict`、`event` 仅 `action`）；`http-get.js` 全文 `body` 命中 0；四文件未新增零读者局部/参数/导入；保留键未造假消费者；防御分支逐条有可达性依据。
5. **必须留下良好的修改空间 —— 成立**。r17 四处收窄与 r17b 删行均为单点局部改动，不牵涉调用方/接口/其它文件；同一事实不重复表示：返回面消费口径只在 §5.6-F 登记、seq→用例映射只在 §5.3 登记；四个改动文件的行号已按 r17b 当前字节逐行重取，FR-01 两处矛盾已消除。残留 `:126`（测试文件描述）与 D-2（注释内行号）已登记，不影响判定与可修改性。

## 12. 未核验项

1. r16 / r17 候选字节已从候选层删除，带「原」的历史行号（http-get `:22/:36/:46`、`第 24 行`、probe-runner `原 :41`、human-actions `原 :19/:34/:47`、query `原 :47`、`原 :154`）**无法对历史字节复算**，本轮只核其与当前字节的自洽性与上下文标注。
2. §5.6 的机扫口径（60 返回对象 / 215 键 / 10 spread / 归因 0 键 98）由执行席脚本 `r13-retprops-scan.mjs` 产出，该脚本不在仓库；本轮按候选逐键抽核与自建 AST/JSON 叶扫描复核，**未重跑该脚本**，故「98」的原始口径与「余 90」的语义边界未独立复现。
3. §5.4 的区分能力（r5—r10 历史字节上的 FAIL/PASS 判别）依赖已删除的历史候选字节，**未复现**。
4. E2E 视觉断言的实际渲染像素值未逐条人工复核，仅以用例通过为证据。
5. 「其余 31 个文件与 r16 候选逐字节一致」无法直接验证（r16 候选已删）；本轮只验证了它们与 §3 表 / §4 抽块 / 镜像三方一致。
6. B12/B14 移交面的跨批闭环（B02 平台主页路径核实、M4 工作台宿主）不在本批范围，未核。
7. 全语料 55 面导出 AST 全扫未重跑（仅核点名事实：m3-env 无 call、_fixture startServer 无 export、call 在 :171）。

## 13. 收工 `git status --porcelain -- src tests`

```
（空）
```

（本轮只读仓库产品代码；镜像、脚本、构建产物均在 `D:/tmp/`，未落仓库 `src/`、`tests/`、候选或既有报告。）

---

**汇总**：候选哈希/字节相符；三向 35/35、195749 B、表外块 0；四条命令 277/20/1 全绿、exit 全 0（E2E 一次启动竞态已如实登记并连续两次复绿）；四个改动文件 74 处行号引用中 73 处正确、1 处为已登记非阻断 D-2；**FR-01 两处 `:48`→`:47` 均已收口**；N-01/N-02/N-04/N-05/N-06 已消，N-03 残留 3 处 `:126`（测试文件描述，非阻断）；五张表、B16—B24、r13/r13b、PENDING/移交/`[选择]`/首部声明均通过。**判 FIRST_REVIEW_PASS。** 依 `AGENTS.md` §5，一审 PASS 且候选一致后方可由主控提交二审；本席无权宣布最终交付 PASS。
