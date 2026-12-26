# 第二阶段消耗额度链产品交付 · Group 独立定向绿态取证

- 日期：2026-12-19（Asia/Shanghai）
- 基线：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`（`main`，真实工作树含既有已跟踪/未跟踪改动）+ Astra `report-astra-phase2-gates-product-remediation.md` 的产品交付
- 模式：消耗额度链；Group 仅独立执行测试/门禁取证，不编写或修改测试，不改产品，不做产品初步定位/根因分析，不派子任务，不提交，不启停生产服务
- 结论：**未全绿，非 PASS**。原 97 文件 561 案例、4 文件补证、union 8 批（138 文件 673 案例）与 801 三轮复验均无失败；但在对全部改动模块做独立 import 反查后，新增执行的 87 个直接消费者文件（322 案例）中有 **2 文件 4 例失败**（`946-success-window-original-port.test.mjs` 3 例、`80-static-formats-chain.test.js` 1 例），且两文件在修复前（红态基线）副本中均为全绿。按派单「未绿不启动实机或全量门禁」，本轮不启动实机/全量门禁，交主控决定下轮。

## 1. 接手与已有成果核对

- 原会话 01a28d69-ea29-7021-9752-bcacb21b6c42 因 provider 元数据错误中断；其日志、临时副本、逐批日志与报告前证据均已保留并复用。
- 独立副本：`D:\tmp\r275-phase2-gates-green-20261219-162825\repo`（系统临时目录，非仓库内）；修复前红态基线副本：`D:\tmp\r275-phase2-gates-red-20261219-151408\repo`。
- 副本指纹核对：`env/worktree-hashes.csv` 记录 2175 个文件（`src`/`tests`/`package.json`/`package-lock.json`/`vite.config.js`/`启动R275.bat` 等）的 SHA-256；本轮收尾时重算，**2174 一致 / 1 差异（`AGENTS.md`，非产品/测试）/ 0 缺失**；`src/**`、`tests/**` 差异 **0**、无新增文件。副本仍与当前工作树源码/测试逐字节一致，复用结果有效。
- 隔离环境：每批独立 `R275_DATA_DIR`（`D:\tmp\...\data\<set>-batchN`）、独立回环端口（见 §2 表）、执行前清除 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 及大小写变体并清空既有 `R275_*`、设 `NO_PROXY=*`。网络仅仓库既有 MockAgent/本机回环合成响应；未读取生产库、账号、Cookie、真实图片或凭据。
- 隔离静态构建：在副本内执行 `npm run build`，**EXIT=0**，Vite `5.4.21`，790 modules，耗时 15.84s，生成 `dist/web/index.html` 与 `assets/`（仅副本内，未写共享 `dist`、未启停生产）。未构建前 batch1 的 `888` 用例因缺 `dist/web` 失败 1 例，构建后通过（`logs/batch1.pre-build.result.json` 对比 `logs/batch1.result.json`）。

## 2. 去重与逐批执行结果

### 2.1 去重口径

- 原 97 文件清单：`phase2-gates-independent-red/manifest/selected-tests.txt`（97 文件 / 561 案例）。
- union：97 文件并入「与本轮改动直接消费者」后为 138 文件（`manifest/union.txt`，`manifest/union-sources.csv` 记录来源）。
- consumer：本单独立按 import 路径反查 16 个改动产品的直接消费方，补出 union 未包含的 87 文件（`manifest/consumer/batch1..5.txt`）。
- **实际执行并集：225 个唯一文件**（97 + 41 + 87，`manifest/all-executed-files.txt`）；无重复计数。
- 原「57 文件 385 案例」定向集（`report-group-phase2-all-targeted-green.md`）经比对 57 文件全部包含在原 97 清单内，已随原 97 一并重跑。

### 2.2 原 97 文件（5 批，沿用中断会话已完成结果，副本指纹本次复核）

| 批次 | 文件数 | tests | pass | fail | cancel | skip | exit | 耗时(s) | 端口 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| orig97-batch1 | 23 | 101 | 101 | 0 | 0 | 0 | 0 | 43.8 | 8911 |
| orig97-batch2 | 25 | 183 | 183 | 0 | 0 | 0 | 0 | 257.7 | 8912 |
| orig97-batch3 | 25 | 157 | 157 | 0 | 0 | 0 | 0 | 76.5 | 8913 |
| orig97-batch4 | 13 | 55 | 55 | 0 | 0 | 0 | 0 | 102.2 | 8914 |
| orig97-batch5 | 11 | 65 | 64 | 0 | 0 | 1 | 0 | 83.3 | 8915 |
| **合计** | **97** | **561** | **560** | **0** | **0** | **1** | — | — | — |

skip 为 `tests/integration/platform/504-gallery-verification.test.mjs:7`（`skip: !process.env.R275_X_COOKIE_FILE`），保留环境 skip，未读取生产凭据。

### 2.3 4 文件补证（沿用中断会话结果）

`node --test --test-concurrency=1 tests/integration/identity/25-real-startup.test.mjs tests/integration/library/640-fast-start.test.mjs tests/integration/library/640-startup-library-scan.test.mjs tests/integration/platform/212-shared-image-routing.test.mjs`

**exit 0**，4 文件 41 案例：**41 pass / 0 fail / 0 cancel / 0 skip**（耗时 182.0s，端口 8866）。

- `25-real-startup` 六场景（normal/busy/locked/limited/stalled/cross）全过；
- `640-fast-start` 两个原红用例（`desktop serves writes... while quick_check is pending`、`归属已知时也必须等 quick_check 放行才写原图`）均通过，其余 6 例通过；`640-startup-library-scan` 8 例通过；`212-shared-image-routing` 13 例通过（含纠偏后的 `219 P 原图实际发起才落一条 image 观测`）。

### 2.4 union 8 批（138 文件；延续 1–4，补齐 5–8）

| 批次 | 文件数 | tests | pass | fail | cancel | skip | exit | 耗时(s) | 端口 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| union-batch1 | 18 | 62 | 62 | 0 | 0 | 0 | 0 | 74.1 | 9001 |
| union-batch2 | 18 | 95 | 95 | 0 | 0 | 0 | 0 | 116.3 | 9002 |
| union-batch3 | 18 | 119 | 119 | 0 | 0 | 0 | 0 | 151.5 | 9003 |
| union-batch4 | 18 | 102 | 102 | 0 | 0 | 0 | 0 | 64.8 | 9004 |
| union-batch5 | 18 | 113 | 113 | 0 | 0 | 0 | 0 | 157.6 | 9005 |
| union-batch6 | 18 | 72 | 71 | 0 | 0 | 1 | 0 | 19.8 | 9006 |
| union-batch7 | 18 | 73 | 73 | 0 | 0 | 0 | 0 | 11.0 | 9007 |
| union-batch8 | 12 | 37 | 37 | 0 | 0 | 0 | 0 | 2.7 | 9008 |
| **合计** | **138** | **673** | **672** | **0** | **0** | **1** | — | — | — |

skip 仍为 `504-gallery-verification`（X 凭据）。union 覆盖：831 全组 4 文件、25-real-startup、640-fast-start / startup-library-scan、801 及 798–803、1066（16 文件）、708（6 文件）、472（2 文件）、549（10 文件）、668/683/688/1068 现有测试、212/219 等。

### 2.5 consumer 5 批（新增 87 个直接消费者文件）

以 import 语句反查 16 个改动产品模块的直接消费方（`env/call-surface.csv`），取 union 未含的 87 文件分 5 批执行：

| 批次 | 文件数 | tests | pass | fail | cancel | skip | exit | 耗时(s) | 端口 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| consumer-batch1 | 18 | 83 | 80 | 3 | 0 | 0 | **1** | 36.7 | 9101 |
| consumer-batch2 | 18 | 64 | 63 | 1 | 0 | 0 | **1** | 128.6 | 9102 |
| consumer-batch3 | 18 | 67 | 67 | 0 | 0 | 0 | 0 | 22.1 | 9103 |
| consumer-batch4 | 18 | 30 | 30 | 0 | 0 | 0 | 0 | 21.2 | 9104 |
| consumer-batch5 | 15 | 78 | 78 | 0 | 0 | 0 | 0 | 12.2 | 9105 |
| **合计** | **87** | **322** | **318** | **4** | **0** | **0** | — | — | — |

**全量并集汇总（225 文件，995 案例）**：**990 pass / 4 fail / 0 cancel / 1 skip**；有失败的两批退出码为 1（consumer-batch1、consumer-batch2），其余批次退出码 0。

### 2.6 801 截断完整性多轮复验（≥3 轮）

`tests/integration/restore/801-pending-terminal-no-retry.test.js` 三轮独立复验（独立数据目录 8881/8882/8883）：

| 轮次 | tests | pass | fail | exit | 两例结果 |
|---|---:|---:|---:|---:|---|
| recheck801-r1 | 3 | 3 | 0 | 0 | 三例均过（含 `:12` 与 `:69` 并发截断） |
| recheck801-r2 | 3 | 3 | 0 | 0 | 三例均过 |
| recheck801-r3 | 3 | 3 | 0 | 0 | 三例均过 |

另在 orig97-batch4、batch6、union-batch6 各通过一次。多轮均为绿，无间歇漏报。

## 3. 失败事实（2 文件 4 例）

> 两文件均不在此前 97/union 选集中，由本单独立 import 反查（consumer 批次）补出；在修复前基线副本（`r275-phase2-gates-red-20261219-151408\repo`）中均通过，在当前副本（=当前工作树源码/测试）中失败。以下仅记录测试断言与实测事实，不做根因结论。

### 3.1 `tests/integration/b12/946-success-window-original-port.test.mjs`（3 失败）

- 实测：consumer-batch1 中 3 fail / 0 pass；隔离单跑 exit 1，tests 3 / pass 0 / fail 3。修复前基线副本单跑 **exit 0，3/3 pass**。
- 失败断言与实测：

| 用例 | 断言位置 | 预期 | 实际 |
|---|---:|---|---|
| 946 陈旧成功不构成同批证据（:159） | :167 | `status === 'failed_temporary'` | `'available'` |
| 946 同时段成功允许确认（:172） | :177 | `request()` 以 `card_source_unavailable` 拒绝 | 未拒绝（`actual: undefined`） |
| 946 原口始终置首（:187） | :197 | `pages === [{ port: 7912 }]` | `[]` |

- 客观关联：该测试导入 `src/server/wiring/download-domain.js` 的 `createDownloadWiring`；测试 harness 传入 `isImportPending: () => true`。本轮整改在 `src/server/download/domain.js:74` 将 `saveHeld: isImportPending` 传入 `createCardResolver`，并在 `src/server/download/card-resolver.js:139` 增加 `if (saveHeld?.()) return { deferred: true };`（见 `env/remediation-red-to-green.diff`）。

### 3.2 `tests/integration/image/80-static-formats-chain.test.js`（1 失败）

- 实测：consumer-batch2 中 1 fail / 7 pass；隔离单跑 exit 1，tests 8 / pass 7 / fail 1。修复前基线副本单跑 **exit 0，8/8 pass**。
- 失败断言：`:372` `assert.match(formatSrc, /classifyImageSource\(bufferSource\(buf\)\)/, '缓冲入口消费同一分类')`。
- 实测：当前 `src/server/image/format.js` 为 `classifyImageSource(bufferSource(buf), full)`（`:374`），正则要求紧跟 `)` 故不匹配；`function classifyImageSource` 仍为单一定义（`:361`，1 处）。同文件另外 7 例（含真实解码/HTTP/静态格式链）全部通过。

## 4. 五项最高要求独立核对（结构/调用面，不等于功能收口）

1. **功能完整**：原 97（560/561，1 环境 skip）、4 文件补证（41/41）、union（672/673，1 skip）、801 三轮（9/9）均无失败；但 consumer 批发现 2 文件 4 例失败（§3），且实机 S 项未收口。**本轮不判功能完整通过**。
2. **模块化**：
   - 依赖接口：16 个改动模块的 import 均为命名导出来源（`env/call-surface.csv` 记录各模块 src/test 直接导用方数量与清单，例：`image/format.js` src 8 / test 6；`library/routes.js` src 2 / test 21；`platform/profile.js` src 8 / test 8；`waterfall/order.js` src 0 / test 5；`waterfall/view.js` src 0 / test 3）。
   - 单一职责：改动集中于各模块既有职责（短链解析/归属、启动扫描、下载闸门、PNG 完整性、瀑布流排序投影）；导出面见 `phase2-gates-independent-green-contract.json` 的 `modules`。
   - 组合优先继承：整改 diff 中新增 `extends` **0** 处。
   - 状态纪律：16 个改动模块无顶层 `let`/`var`，仅常量 `Set`（`card-resolver.js:26`、`input-resolve.js:18`）；无新增模块级可变状态；快照 `stateHolders` 43 项已登记。
   - 20KB：`src`、`tests` 超 20000 字节文件 **0** 个（`env/size-scan-over-20kb.txt`）。
3. **禁止补丁套补丁**：整改 diff 未见同一规则双实现；`classifyImageSource` 唯一实现（1 处），`saveHeld` 仅 `card-resolver.js:139` 一处判定、`domain.js:74` 一处装配。**观察**：`80` 源码形状断言因新增 `full` 参数失效、`946` 测试夹具与新 `saveHeld` 闸门冲突（§3），属本轮改动未同步的消费方断言/夹具事实，交主控。
4. **禁止给不存在的东西加判定**：新增 `saveHeld` 有实际装配方（`domain.js:74` 传入 `isImportPending`）；diff 中未发现新增无调用方公开面或不可达分支。
5. **良好的修改空间**：`env/remediation-red-to-green.diff`（54,953 B）显示 17 文件改动；`启动R275.bat` 与 `scanner.js` 的整文件 diff 来自 CRLF→LF（见 §5），忽略 CR 后为小改动。

## 5. 真实工作树与暂存 diff（含 bat / scanner / startup-samples / 新增文件）

- **暂存区**：本轮收尾时 `git diff --cached --name-only` 为空（0 文件），`git diff --cached --check` exit 0。注：本轮接手初期曾观察到 `启动R275.bat` 处于暂存状态（首列 `M`），后续被并行任务改为仅工作树修改；本单未改动暂存区。
- **工作树**：存量跟踪修改 111 文件（`src/` 60、`tests/` 47、`启动R275.bat` 1，其余为 artifacts）；`git status --short` 共 505 行；未跟踪 `src/` 9 文件、`tests/` 24 文件（`git status --short --untracked-files=all -- src tests`）。
  - 未跟踪 `src/` 9 文件：`backup/steps.js`、`crawl/port-history.js`、`download/local-placement.js`、`identity/{candidate-evidence,candidate-review,first-full,link-credits,link-import}.js`、`waterfall/card-file.js`。
- **`启动R275.bat`**：vs HEAD 原始 +110/−89（换行为 CRLF→LF）；忽略 CR 后 +27/−6（内容为接手时既有启动脚本变更）。
- **`src/server/library/scanner.js`**：vs HEAD 原始 +176/−176（整文件 CRLF→LF）；忽略 CR 后 +4/−4；本轮整改 red→green 忽略 CR 为 **+3/−3**（`registered` 与 `deferred.set(relPath,{verify,changed:!indexed})`）。
- **`src/server/identity/startup-samples.js`**：vs HEAD 为 +41 行（接手时已有函数）；本轮整改 red→green 仅删除文件末尾 1 个空行。
- **`git diff --check`**：exit 0（输出 0 字节）；`git diff --cached --check` exit 0。证据见 `env/git-diff-check.txt`、`env/git-diff-names.txt`、`env/git-diff-stat.txt`。
- 整改 red→green 差异完整保存在 `env/remediation-red-to-green.diff`（17 文件均确认 changed=True）。

## 6. 门禁与快照

| 项 | 结果 |
|---|---|
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=2442`（`env/verify-readers.log`） |
| 20KB 扫描（src,tests 及规定扩展名） | 超限 **0**（`env/size-scan-over-20kb.txt`） |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`（`env/verify-batch-plan.log`） |
| `node tools/verify-schedule.mjs` | exit 0，历史过渡模式 PASS（55 项 / 1120 条 / 历史后发 19；不宣称有效矩阵通过）（`env/verify-schedule.log`） |
| `node tools/verify-batch-table.mjs B03` | exit 0，196/196 对齐，`PASS BATCH-TABLE B03`（`env/verify-batch-table-B03.log`） |
| `git diff --check` | exit 0（`env/git-diff-check.txt` 0 字节） |
| 归属快照 `node tools/export-contract.mjs` | exit 0，`modules=591 seq=434/30 missing=2(124,125) state=43`，374,539 B → `phase2-gates-independent-green-contract.json` |
| 隔离 `npm run build` | exit 0，Vite 5.4.21，790 modules，15.84s（副本 `dist/web`） |
| 副本指纹 | 2175 文件；src/tests 差异 0；工作树仅 `AGENTS.md` 变化 |

## 7. 测试缺口与未收口（仅记事实，未编写/未归因）

### 7.1 多画师排序 / 刷新（本轮 waterfall 改动的报告缺口）

- 现有相关覆盖（本轮已执行/在 union 内）：`tests/unit/waterfall/668-display-source-authority.test.js`、`tests/unit/similarity/688-order-change.test.js`、`tests/unit/web/688-refresh-body.test.js`、`tests/integration/similarity/688-order-projection.test.js`（consumer）、`tests/unit/similarity/1068-cross-artist-reorder.test.js`、`tests/unit/similarity/1068-partial-not-complete.test.js`、`tests/unit/similarity/1068-scope-cluster-projection.test.js`、`tests/integration/similarity/1068-domain-scope-projection.test.js`（consumer）、`tests/unit/web/1068-selection-wiring.test.js`、`tests/unit/similarity/683-*.js` 等。
- 缺测事实：在 `tests/` 中检索未见覆盖「同轮多画师主卡优先」「刷新后归属变化」「发布集合读取次数对照」的既有用例；本单未新增测试。

### 7.2 站口并发 / 优先级（S7–S10 报告缺口）

- 现有相关覆盖（仓库既有，本轮未全部执行，仅记录）：`tests/integration/crawl/221-multi-port-concurrency.test.mjs`、`221-port-capacity.test.mjs`、`221-port-wait.test.mjs`、`221-pixiv-image-observation.test.mjs`、`tests/integration/platform/239-site-isolation.test.mjs`、`tests/integration/cover/821-metadata-lane.test.mjs`、`tests/integration/closing29/1098-f04-*`、`1098-unified-ports`、`212-shared-image-routing`、`219-port-window-restart`，以及 `94–98` 详情优先级系列（含 `95-prefetch-promotion`）。
- 缺测事实：在 `tests/` 中检索未见覆盖「同口异站」「勾选与详情预加载竞争」「缓存命中与真实发送对照」的既有用例关键词；本单未新增测试。

### 7.3 其它

- `tests/integration/platform/504-gallery-verification.test.mjs:7` 真实 X cookie 用例保持 skip（缺 `R275_X_COOKIE_FILE`，未读取生产凭据）。
- 实机仍未收口的 S1–S13：本轮未启动实机、未运行全量门禁、未宣称通过；按派单保留待真实验收证据。
- `verify-schedule.mjs` 为历史过渡模式，有效矩阵切换仍需后续全量有效义务核查，本单不判矩阵通过。

## 8. 下一步（交主控）

1. 本轮**未全绿**：4 例失败集中在 `946-success-window-original-port.test.mjs`（3）与 `80-static-formats-chain.test.js`（1），且两者在修复前基线副本均绿。按派单不启动实机/全量门禁。
2. 请主控据客观事实裁决：两处是产品改动与既有直接消费者断言/夹具的冲突，还是需返回 Astra 整改/测试纠偏；本单未做归因、未改测试或产品。
3. 其余 225 文件并集中已执行的 990 个案例通过、1 个环境 skip，801 三轮复验绿，640 两例、831 全组、25-real-startup、212/219 均绿。

## 9. 证据索引

- 报告：本文件
- 机器汇总：`phase2-gates-independent-green/evidence/summary.json`
- 环境与门禁：`phase2-gates-independent-green/env/{git-status-branch.txt,git-diff-stat.txt,git-diff-cached-stat.txt,git-diff-names.txt,git-diff-cached-names.txt,git-diff-check.txt,git-diff-cached-check.txt,size-scan-over-20kb.txt,verify-readers.log,verify-batch-plan.log,verify-schedule.log,verify-batch-table-B03.log,call-surface.csv,remediation-red-to-green.diff}`
- 副本基线：`phase2-gates-independent-green/env/green-copy/{worktree-hashes.csv,changed-since-red.txt,new-since-red.txt}`、`env/red-copy/`（红态基线对比）
- 清单：`phase2-gates-independent-green/manifest/{all-executed-files.txt,union.txt,union-sources.csv,orig97/,union/,consumer/}`
- 原始日志：`phase2-gates-independent-green/logs/{orig97-batch1..5,union-batch1..8,consumer-batch1..5,batch6,recheck801-r1..3,regress-red-946,regress-green-946,regress-red-80,regress-green-80}.{result.json,stdout.log,stderr.log}` 及 `build.{stdout,stderr}.log`
- 归属快照：`phase2-gates-independent-green-contract.json`
- 执行脚本：`phase2-gates-independent-green/run-batch.ps1`
