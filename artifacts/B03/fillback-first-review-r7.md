# B03 账目 r7 一审报告（待依赖口径重判 · 同一任务续会话）

**只读审核**：本轮未修改任何文件；判据对 `ledger/rules.jsonl` 原件与 `src/` 代码，不对报告自洽。

## 开工核验

| 对象 | 送审哈希 | 实测 | 结论 |
|---|---|---|---|
| `artifacts/B03/fill.json` | `d7dd5467…1e` | 238451 B，SHA256 一致 | 匹配 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `e8b4ab3a…f` | 226680 B，SHA256 一致 | 匹配 |
| `artifacts/B03/fillback-fix-report-r7.md` | — | 24060 B | 已读全文 |

- fill.json：196 行、24 notes、无 BOM；`status` 分布 `{未实现 138, 已实现 36, 待依赖 22}` = 196，与报告 §1「36/22/138」一致。
- CSV：556 行（UTF‑8 BOM / CRLF / 10 列）、555 数据行；状态分布 `{未设计/未实现/未验收 532, 已实现/已验收 23}`，与「23 已勾 / 532 未勾」一致。
- 复跑校验：`PASS BATCH-TABLE B03`（T5/T6/T7）、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS V1–V7`。
- 报告 §0 开工核验哈希为 **r6 状态**（fill `0938ea84…` / CSV `d0ef2d95…`），与送审 r7 哈希不同；按 r7 建立在 r6 之上理解。

---

## 结论：**FAIL**（6 项阻断，PASS 须 0 阻断）

核心问题分三类：① `待依赖` 被用到原文**显式排除**或**纯否定型已证**的义务上（146/147/573）；② 一行**有生产调用链**的交付被以「0 生产调用方」误降（557）；③ 状态事在 fill.json / CSV / 派生账三处表示且值冲突，r7 新增校验从未被真数据触发。

---

## 一、22 条待依赖逐条表

**(a) 全部 22 条 `batch=B03`（BATCH_PLAN.csv 逐条核对），22/22 成立。`depends` 全合法**：非空数组、元素均 `B\d{2}`、∈ {B00…B12}、**均不含 B03**；非待依赖行带 depends 0 条、待依赖行缺 depends 0 条。分布：`B04`×7、`B06`×4、`B05`×3、`B08`×2、`B04+B05`×2、`B02+B12`×1、`B04+B08`×1、`B07`×1、`B05+B06`×1。

记号：`✔*` = 实质成立但 `loc` 指到注释行（定位缺陷，见 §一·附）；`✘` = 条件不成立。

| seq | id | (a) | (b) 本批可运行交付 + 生产调用链 | (c) 原文完整行为至少一项须他批 + (c1)/(c2) | 证据 | 判定 |
|---|---|---|---|---|---|---|
| 144 | G-CAND-151 | ✔ | ✔ `SourceButtons.vue:75` ← `App.vue:9`；处置端点 `account-health/routes.js:24`；e2e 6 例 | ✔ (c1)「按钮左键继续打开该账号真正的原平台主页URL」(c2) @B02 真实主页 URL 结构 + @B12 清单回扫（`main.js:55-56` 已登记移交） | 报告自述「现实现与测试为不可跳转，与原文相反」，左键 URL 确未交付 | **待依赖 成立** |
| 145 | G-CAND-152 | ✔ | ✔ `decideAction:8` ← `commitAction:39` ← `routes.js:39`；`initialPlan` `probe-plan.js:35`；`hideButton` 经 `SourceButtons.vue:75` | ✔ (c1)「停用账号进入…定期主页探活轮询；未来……重新出现在画师列表」(c2) @B04 抓取轮次与后台任务 | `runProbe` 0 生产调用方（`routes.js:23` 仅解构 `{repo,clock,publish}` 丢弃 runner），本批只交付停用持久化/1‑2‑4 阶梯 | **待依赖 成立** |
| 146 | G-CAND-153 | ✔ | ✔ `stageIntervalMs:18` ← `initialPlan:40` ← `decideAction:16` ← `commitAction:39` ← `routes.js:39` + 用例 3 例 | **✘** (c1) 引「每一次正式探活之间的间隔依次是1、2、4…」(c2) @B04「间隔应用于实际探活的调度执行」 | **原文 G-CAND-153 末句：「本轮仅更新Grill需求文件，不修改或启动任何原始源码」**；本条只定义 1→2→4→4→4 间隔序列，调度器为原文显式排除项，且本批已由 `stageIntervalMs` 生产链端到端交付 | **判错 → 应改 已实现（B2）** |
| 147 | G-CAND-154 | ✔ | ✔ 30/60/120 固定换算 `stageIntervalMs:18` ← `initialPlan:40` ← `routes.js:39` + 用例 2 例 | **✘** (c1)「一律按每个月单位固定30天换算…」(c2) @B04「换算计划的调度执行」 | **原文末句：「只记录需求，不实施调度器」**；换算规格本批已端到端交付，@B04 调度执行是原文明确不要的东西 | **判错 → 应改 已实现（B3）** |
| 166 | G-CAND-174 | ✔ | ✔ `faults.js:24/:69` ← `routes.js:79` 只读面 + 用例 3 例 | ✔ (c1)「每次新可信404作为独立时间顺序事件附历史」+「复用既有F13路径」(c2) 404 观察 @B04、F13 处理区 @B08（seq 1103 S10‑2 登记） | 原文含「历史事件持久化及UI细节须在后续实施前核对」 | **待依赖 成立** |
| 172 | G-CAND-180 | ✔ | ✔ `sharedIssueId`/`resolveIssue` ← `routes.js:53/:79` + 用例 5 例 | ✔ (c1)「只要一边处理了，另一边的提醒或变化也会一起消失」另一入口 (c2) @B08 F13 处理区 | — | **待依赖 成立** |
| 173 | G-CAND-181 | ✔ | ✔ `faults.js` 判定 ← `routes.js:79` + 用例 4 例 | ✔ (c1)「达到现行可信故障条件后按已有流程办理」既有流程载体 (c2) @B08（seq 1103 登记） | 原文末「GRILL ONLY，未实现」是对**原始脚本状态**的注记，非本批范围豁免；本批已交付「暂态异常不进 F13/不标故障色」判定面且有生产链 | **待依赖 成立** |
| 543 | GM-010 | ✔ | ✔ `afterBind:27` ← `writeBinding:84` ← `routes.js:45`；`repo.addFetchScope:29` | ✔ (c1)「自动纳入既定抓取范围」+「勾选仅影响瀑布流展示」(c2) 抓取调度 @B04、展示 @B05（seq 640 登记） | — | **待依赖 成立** |
| 544 | GM-011 | ✔ | ✔ `repository.js:220` = `setAccountFirstFullDone` 体内 `run` 行；调用 `binding.js:255` ← `restoreAccount:251` ← `ACCOUNT_CHANGES['active']:268` ← `applyAccountChange:271` ← `routes.js:56`；用例 `repository.test.js:33` | ✔ (c1)「首次抓取全部历史作品」抓取执行面 (c2) @B04 | — | **待依赖 成立** |
| 545 | GM-027 | ✔ | ✔* `loc` `repository.js:208` 是**注释行**；真实承载 `addFetchScope:209` ← `afterBind:29` ← `writeBinding:84` ← `routes.js:45`（产出 scope 行） | ✔ (c1)「全量抓取该画师可访问的历史作品」(c2) @B04 | `ev` 把 `first_full_pending` 事件（`binding.js:49`，在 `registerArtist:45` 内、0 生产调用方）算作交付证据；`repository.test.js:47` 直接调 `registerArtist` 属测试驱动 | **待依赖 成立（定位缺陷 D1）** |
| 551 | GM-130 | ✔ | ✔* `loc` `binding.js:2` 是**注释行**；真实承载 `001_identity.sql:33 UNIQUE (artist_id, platform, account_uid) -- 551` + `writeBinding:84` ← `routes.js:45` | ✔ (c1)「同一画师同一平台多账号并存、统一管理」的抓取遍历数量比对 (c2) @B04 | 唯一键真实存在且有生产写路径 | **待依赖 成立（定位缺陷 D1）** |
| 553 | GM-132 | ✔ | ✔ `binding.js:84` = `writeBinding` ← `routes.js:45`；`001_identity.sql:31` = `first_full_done CHECK`（注释 `-- 544/553/561`） | ✔ (c1)「新增同平台账号补扫该账号全部历史」补扫执行/去重入流 (c2) @B04；DPY 标记点/入候选 @B05（seq 752/755 登记） | — | **待依赖 成立** |
| 568 | GM-014 | ✔ | ✔ `setArtistSelection:19` ← `routes.js:26`；用例 `routes.test.js:13`（勾选/取消后抓取集合快照不变） | ✔ (c1)「画师勾选只确定当前瀑布流显示哪些画师」——按勾选过滤展示是**正向展示行为** (c2) @B05 瀑布流/排序/预览 | 本批只证「不决定抓取」这一半；`choice=待核对`，查 `09_需求补全与用户裁决/` D001—D018 无 GM-014/568 命中，按 AGENTS.md §2 第 4 级仍生效 | **待依赖 成立** |
| 573 | GM-064 | ✔ | ✔ `scanner.js:33-36` ← `scanner.scan` ← `routes.js:49`；用例 `scanner.test.js:51`（目录树逐字节不变、不入瀑布流） | **✘** (c1)「也不直接塞进瀑布流」(c2) @B05 瀑布流数据面 | **原文三项全为否定型义务**：「不乱移动、不猜测归属，也不直接塞进瀑布流」。`scanner.js:33` 明确「不记录、不移动、不改名、不入瀑布流，只进人工核对清单」，`parsed===null` 直接 `continue`、根本不 `upsertFile` → B03 域层已端到端证明该缺席，**不需要 B05 的瀑布流来证明一个缺席**。按第 2 项「领域可脱离 UI 测试」，把 B05 展示面列为「他批必须提供的完整行为」属过度保守，且是给不存在的正向功能加依赖（第 4 项） | **判错 → 应改 已实现（B4）** |
| 576 | GM-142 | ✔ | ✔* `loc` `removal.js:1` 是**模块头注释**；真实承载 `removeArtist:19` ← `scanner.js:96` ← `routes.js:49` | ✔ (c1)「同步删除该画师的普通封面缓存」缓存实现/淘汰 (c2) @B06（跨批登记 seq 740 GM-120） | — | **待依赖 成立（定位缺陷 D1）** |
| 579 | GM-172 | ✔ | ✔* `loc` `path-config.js:7` 是**注释行**；真实承载 `deriveBackupDir:8` ← `createPathConfig:23` | ✔ (c1)「安全更新默认管理备份目录，不丢失已有备份记录」备份记录保留与目录导出 (c2) @B07 GM_F11（ev r4 已登记移交） | — | **待依赖 成立（定位缺陷 D1）** |
| 580 | GM-173 | ✔ | ✔* `loc` `path-config.js:25` 是**注释行**；真实承载 `gate`/`pauses:27-35` ← `createPathConfig` | ✔ (c1)「暂时暂停受影响的正式图片下载，路径安全切换后自动恢复」下载暂停/恢复执行 (c2) @B06 | — | **待依赖 成立（定位缺陷 D1）** |
| 581 | GM-175 | ✔ | ✔ `createRemoval` ← `routes.js:11`；`removeArtist` ← `scanner.js:96`；用例 `removal.test.js:74` | ✔ (c1)「只终止该画师的相关任务」任务面 (c2) @B04（RUN‑01/S09/S14） | — | **待依赖 成立** |
| 582 | GM-226 | ✔ | ✔* `loc` `removal.js:21` 是**注释行且标的是 `583(3)`**（与 582 错配）；真实承载 `removeArtist` cleanups `:19-30`（可重入 `:23-24`）← `scanner.js:96` | ✔ (c1)「同步清理…下载和相似关系记录」中下载记录 (c2) @B06、相似关系 @B05 | — | **待依赖 成立（定位缺陷 D1）** |
| 583 | GM-227 | ✔ | ✔ `loc` `removal.js:19` = `function removeArtist`，真实符号且有生产链 | ✔ (c1)「立即从当前瀑布流及画师列表删除…不要求重启页面」展示侧 (c2) @B05 | — | **待依赖 成立** |
| 586 | GM-252 | ✔ | ✔ `presence.js:34 verifyPresence` ← `main.js:75` + `routes.js:49`；用例 `presence.test.js:56` | ✔ (c1)「确认丢失后更新相应下载状态」下载状态机 (c2) @B06（seq 738 GM-317 登记） | `ev`/报告写 `main.js:79`，实为 `:75`（行号小误 D2） | **待依赖 成立** |
| 587 | GM-272 | ✔ | ✔* `loc` `presence.js:26` + `removal.js:3` **均为注释行**；真实承载：软件内无删除原图入口（路由与域文件枚举，缺席型）+ `verifyPresence` ← `main.js:75`/`routes.js:49`；用例 `routes.test.js:32` | ✔ (c1)「是否重新下载由用户主动发起（GM-251/252/264/317）」重新下载执行 (c2) @B06（seq 738 GM-317 登记） | 同批 seq 588（GM-288「再次主动点下载直接重下」）为 `未实现`，未与 587 重复表示同一事实 | **待依赖 成立（定位缺陷 D1）** |

**(a) 22/22；(b) 实质 22/22 成立（9 条 `loc` 指注释行，字面不满足「该行是符号」，见下）；(c) 19 成立 / 3 不成立（146、147、573）。**

### 附：定位缺陷清单（不改变状态判定，但违反「实现位置可回查」，须整改）

9 条 `loc` 指到**注释/模块头**而非符号：`545 → repository.js:208`（应 `:209/:211`）、`551 → binding.js:2`（应 `001_identity.sql:33`）、`576 → removal.js:1`（应 `:19`）、`579 → path-config.js:7`（应 `:8`）、`580 → path-config.js:25`（应 `:29`）、`582 → removal.js:21`（应 `:19/:23`，且标号错配 583）、`587 → presence.js:26 / removal.js:3`（应 `:34` 与「无删除路由」枚举）、`544 → repository.js:220`（方法体内，勉强可回查）、`553 → 001_identity.sql:31`（CHECK 行，注释标 544/553/561，可回查）。另 `586` 的 `main.js:79` 应为 `:75`。派单 (b) 若按字面「报告给的定位本身必须是符号」解释，这 9 条还额外构成 (b) 不满足，但其**状态仍应为待依赖**——因为可运行交付确实存在且有生产链，问题在定位字段写错，不在判错状态。

---

## 二、34 条降级逐条表

### 2.1 27 条「已实现 → 未实现」（全查）

| seq | id | 原判 | 现判 | 降级依据（fill.json ev 的 r7 追加） | 复核（对原件 + 代码） | 判定 |
|---|---|---|---|---|---|---|
| 72 | G-CAND-78 | 已实现 | 未实现 | `restoreAlias` `names.js:78` 生产调用方 0；names.js 仅 `renamePlatformAccount` 被 `binding.js:276` 调用 | 独立扫描：`applyArtistNames:22`、`falsifyAlias:68`、`restoreAlias:78`、`renameArtist:34` 全 0 生产调用方；原文要求证伪别名排除搜索/身份判断 + 撤销误标 + 可追溯，本批无生产入口 | **有据 ✔** |
| 148 | G-CAND-155 | 已实现 | 未实现 | `classifyObservation:8` 唯一引用方 `probe-runner.js:7`；runner 0 生产调用方 | runner 在 `routes.js:23` 被丢弃，传递性 0；原文「必须验证目标确系同一账号真实主页」判定面未接线 | **有据 ✔** |
| 149 | G-CAND-156 | 已实现 | 未实现 | 同 148 | 同 148 | **有据 ✔** |
| 151 | G-CAND-158 | 已实现 | 未实现 | `parseRetryAfterMs`/`planAfterVerdict` 的 Retry‑After 路径 `probe-plan.js:74/:84` 仅 probe-runner 引用 | 传递性 0；原文末「只记录规格，未运行」 | **有据 ✔** |
| 152 | G-CAND-159 | 已实现 | 未实现 | `classifyObservation` 0 | 同 148 | **有据 ✔** |
| 155 | G-CAND-162 | 已实现 | 未实现 | `classifyObservation` 0 | 同 148；原文「纯Grill未实现」 | **有据 ✔** |
| 156 | G-CAND-163 | 已实现 | 未实现 | `classifyObservation` 0 | 同 148；原文「GRILL ONLY」 | **有据 ✔** |
| 157 | G-CAND-164 | 已实现 | 未实现 | `classifyObservation` 0 | 同 148；原文「GRILL ONLY未实现」 | **有据 ✔** |
| 159 | G-CAND-166 | 已实现 | 未实现 | `applyProbeResult:54` 仅 probe-runner 引用 0；ev 自承「`decideAction` 的版本推进/pending 清零 :29-30 已生产，但本条 distinctive 行为在作废侧」 | `decideAction:29-30`（`version+1`、`pending:0`）确有生产链（`commitAction` ← `routes.js:39`）；作废判定/审计在 `applyProbeResult:54-69` 0 调用方。原文 M01=B 机制两半：版本推进已生产、作废判定未接线 | **有据（边缘 O1）** —— 按 r7 口径成立，但须主控确认是否应改 `待依赖 @B04`（可运行交付的一半已在生产链）；不计阻断 |
| 160 | G-CAND-167 | 已实现 | 未实现 | `applyProbeResult` audit 0 | 同 159 | **有据 ✔** |
| 164 | G-CAND-172 | 已实现 | 未实现 | `applyProbeResult`/`recoverByProbe` 0 | 同 159；原文「具体实现仍待Grill」 | **有据 ✔** |
| 165 | G-CAND-173 | 已实现 | 未实现 | `recoverByProbe:85` 仅 probe-runner 引用 0 | 传递性 0 | **有据 ✔** |
| 167 | G-CAND-175 | 已实现 | 未实现 | `autoCheckPaused:94` / `withinCooldown:103` 仅 probe-runner 引用 0 | 传递性 0（`autoCheckPaused` 不被 `commitAction` 链触及） | **有据 ✔** |
| 168 | G-CAND-176 | 已实现 | 未实现 | `applyProbeResult` 0 | 同 159 | **有据 ✔** |
| 171 | G-CAND-179 | 已实现 | 未实现 | `autoCheckPaused` 0 | 同 167 | **有据 ✔** |
| 539 | GM-003 | 已实现 | 未实现 | `autoAssociate:156` 0：无路由、binding.js 内亦无调用 | `identity/routes.js` 七端点不含；`autoAssociate` 仅定义 + 测试 | **有据 ✔** |
| 540 | GM-004 | 已实现 | 未实现 | `autoAssociate` + `classifyEvidence:14`（唯一调用点 `:157` 在 `autoAssociate` 体内）0 | 强弱分流未接入生产 | **有据 ✔** |
| 541 | GM-005 | 已实现 | 未实现 | `applyArtistNames:22` 0（仅定义与测试引用） | 原文「命名来源优先级 Y>D>P；别名仍保留」，无生产承载 | **有据 ✔** |
| 548 | GM-074 | 已实现 | 未实现 | `autoAssociate` 弱证据分支 0；ev 承认「人工确认待办展示落点在 B08，但本批交付符号本身无生产调用链」 | 与「待依赖 @B08」的界限正确：本批**无可运行交付**，故不记待依赖 | **有据 ✔** |
| 550 | GM-090 | 已实现 | 未实现 | names.js 检索三路 0：搜索入口未建 | 原文「支持当前名字、曾用名和模糊匹配」无生产承载 | **有据 ✔** |
| **557** | **GM-236** | 已实现 | **未实现** | 「承载符号 `requestArchive`/`archiveAccount`（`binding.js:226/:236`）生产调用方扫描 0（**全 src/ 无调用**），注销提示→用户决定归档的入口未接线」 | **事实错误**。生产链：`main.js:61 ...createIdentityRoutes({repo})` → `identity/routes.js:56` `PATCH /api/accounts/:id` → `binding.js:271 applyAccountChange` → `binding.js:264-269 ACCOUNT_CHANGES` Map → `:265 requestArchive(repo, accountId)` / `:267 archiveAccount(...)` / `:268 restoreAccount(...)`。即使词频扫描也会把 `:265/:267` 列为 USE（真实调用表达式）。原文 GM-236「可靠确认…永久注销后，提示用户由其决定是否将账户归档；不能直接自动归档」：`requestArchive` 置 `pending_archive` + `archive_requested` 事件、`archiveAccount` 要求 `confirmed` 否则抛 `archive_requires_confirmation`（`:239`），端到端满足；r1 用例 `repository.test.js:138` 绿。seq 558（待确认状态显示）为独立同批 `未实现` 行，不构成本行跨批依赖（depends 不得含 B03），不得借它重复降级 | **降级无据 → 应改 已实现（B1）** |
| 562 | GM-243 | 已实现 | 未实现 | `names.js:5` 起标准名优先级 0；YWiki 包外缺件 | 未接入生产 | **有据 ✔** |
| 563 | GM-294 | 已实现 | 未实现 | `renameArtist`/`newName` 检索（`names.js:33` 起）0 | 原文 distinctive「新旧名字都能找到同一画师、显示当前名字、不重复建档」的检索面 0；「不重复建档」由 `ensureArtistFromFolder:237` ← `scanner.js:86` 承载，但不覆盖本行主义务 | **有据 ✔** |
| 565 | GM-006 | 已实现 | 未实现 | `mergeArtistFolders:275` 0；renamer 仅 `clearForArtist` 经 `removal.js:30` ← `scanner.js:96` 生产 | `renamer` 从 `createLibraryServices` 返回但 `library/routes.js` 从不使用 | **有据 ✔** |
| 566 | GM-007 | 已实现 | 未实现 | `replaceArtistName` `naming.js:83` 唯一引用方 `renamer.js:89`（在 0 调用方的改名计划函数内） | 传递性 0 | **有据 ✔** |
| 567 | GM-008 | 已实现 | 未实现 | `renameArtistFolder:205` 0（`renamer.js:379/381` 仅工厂返回对象暴露） | 0 生产调用方 | **有据 ✔** |
| 593 | GM-293 | 已实现 | 未实现 | `renameArtistFolder`/改名计划 0，同 565/567 | 0 生产调用方 | **有据 ✔** |

**26/27 有据；557 无据（B1）。159 为边缘观察项 O1，不计阻断。** 无「仅凭测试没覆盖」就降级的情形——r7 依据是「生产调用方 0」，不是测试覆盖。

### 2.2 7 条「已实现 → 待依赖」小结

`146、147、543、568、573、581、586`。其中 **146/147/573 应改回 `已实现`**（(c) 不成立，见 B2/B3/B4）；`543、568、581、586` 经 §一 核对为合法待依赖。即 34 条降级中 **4 条判错**（3 条待依赖 + 1 条未实现）。

---

## 三、0 生产调用方复核结论

**扫描方法（`_r7_scan.mjs` 逐字读）不是调用方分析器，是词频列举器**：`defRe` 正则判 DEF/USE、`\b${s}\b` 逐行匹配、只走 `src/**/*.{js,vue,mjs}`、截断 14 命中；**不去注释/字符串、不区分测试与生产、不区分调用与引用、无 `obj.method(` 概念、无 Vue 模板绑定概念**。其 `USE` 行含注释与 import 列表，会**高估**调用方；`obj.method(` 因字面出现 `repo.method(` 仍会被列出（不系统性漏），但需人工剔除定义/注释/模板引用。

我用独立扫描（全 50 个 `src` 文件，剥离 `//` 注释、分 def / call / objcall / import / vue 模板 / other）复核，结论与 r7 在 26/27 行上一致，**唯一分歧是 557**。

- **动态调用 `obj.method(` 确实存在且被计入生产链**：`repo.setAccountFirstFullDone`(`binding.js:255`)、`repo.addFetchScope`(`:29`)、`identityRepo.clearForArtist`(`removal.js:11`)、`attributionRepo.clearForArtist`(`:17`)、`renamer.clearForArtist`(`:30`)、`removal.removeArtist`(`scanner.js:96`)、`pathConfig.stageRoot/commitRoot`(`routes.js:41/42`)、`library.presence.verifyPresence`(`main.js:75`)、`scanner.scan`(`routes.js:49`)。
- **r7 漏判的关键形态是 Map 分派**：`binding.js:264-269 ACCOUNT_CHANGES` 里 `['pending_archive', (repo, accountId) => requestArchive(repo, accountId)]` 既不是顶层直接调用也不是 `obj.method(`，而是 `Map.get(key)(...)` 经箭头函数间接调用 → 直接导致 557 被误判「全 src/ 无调用」。
- **Vue 模板引用**（`SourceButtons.vue:14 :style="buttonStyle(item)"`、`:17 @contextmenu.prevent="openMenu(item)"`、`:23 dotStyle()`、`:46/47 act('normal')`、`v-for`/`v-if` 绑定）是真实生产引用，r7 未计入；但本批被判 0 调用方的符号无一靠 Vue 模板承载，不影响 26 条结论。
- **`_r7_inventory.txt` 是 r6 快照**（70 已实现，仍把 146/147/543/568/573/581/586 列为 已实现），与送审 fill.json 不符；报告 §4 以其为 r7 扫描产物引用，属**证据锚点失效（O2）**。
- 承载符号 `registerArtist:45`、`confirmArtist:55`、`autoAssociate:156`、`applyArtistNames:22`、`mergeArtistFolders:275`、`renameArtistFolder:205`、`runProbe:65`、`checkArchivedAccounts:100`、`classifyObservation`、`applyProbeResult`、`recoverByProbe`、`autoCheckPaused` 均经独立扫描确认 **0 生产调用方**（后四者传递性 0，因 runner 在 `routes.js:23` 被丢弃），26 条降级成立。

---

## 四、CSV 回退 17 行核对表

覆盖 seq 状态：**15 行覆盖 `未实现`**（72/148/149/151/152/155/156/157/159/160/164/165/167/168/171）、**2 行覆盖 `待依赖`**（146/147）。报告 §5 写「14 行 + 3 行」，且 §5 第 119 行声称「3 行」却只列出 `G-CAND-153/154` 两个 id 后跟悬空「、——」——**分类与计数均错（应为 15 + 2）**。

| G 行 | 覆盖 seq | 现判 | c[8] 回退理由 | 回退成立？ | 过度回退？ |
|---|---|---|---|---|---|
| G-CAND-78 | 72 | 未实现 | 「改判未实现（生产调用方 0）」 | ✔ | 否 |
| **G-CAND-153** | **146** | **待依赖** | **「改判未实现（生产调用方 0）」** | **✘ 文本与权威状态冲突** | **是（应恢复勾选，B2/B5）** |
| **G-CAND-154** | **147** | **待依赖** | **「改判未实现（生产调用方 0）」** | **✘ 文本与权威状态冲突** | **是（应恢复勾选，B3/B5）** |
| G-CAND-155 | 148 | 未实现 | 「改判未实现（生产调用方 0）」 | ✔ | 否 |
| G-CAND-156 | 149 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-158 | 151 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-159 | 152 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-162 | 155 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-163 | 156 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-164 | 157 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-166 | 159 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-167 | 160 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-172 | 164 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-173 | 165 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-175 | 167 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-176 | 168 | 未实现 | 同上 | ✔ | 否 |
| G-CAND-179 | 171 | 未实现 | 同上 | ✔ | 否 |

- **B5 证据文本错误**：`G-CAND-153/154` 的 `c[6]` 写「待依赖 @B04：探活调度执行」、`c[8]` 却写「覆盖 seq 146/147 改判未实现（生产调用方 0）」；fill.json 为 `待依赖`，且两行 `stageIntervalMs` **有生产链（非 0 调用方）**。同一行 c[6]/c[8] 自相矛盾，c[8] 与 fill.json 权威状态冲突，与报告 §5「seq 改判待依赖」措辞也冲突。功能完整要求「实现位置／实际证据／状态三项齐全且**可回查**」，此二行的「实际证据」不可回查。
- 其余 15 行 c[6]/c[8] 一致（均写「生产调用链 0，r7 判未实现」）。
- **未回退的 23 已勾行**：`c[5]「适用规则与覆盖核验」` 是常量字符串「按现行规则及后发覆盖核验」，**CSV 内无机读的「覆盖 seq」字段**；「23 行全部对应全 seq 已实现」无法从 CSV 本身回查，只能依赖 `_r7_apply*.mjs` 的 ROLLBACK 映射与 r1—r6 账本外证（**O3**：功能完整「可回查」在 CSV 内无锚点）。`REQ-D019-2/3`（后发裁决收口判据）本轮未被触碰。
- 5 行「实现位置补写」（G-CAND-151/152/174/180/181）不改状态，经 `_r7_apply3.mjs` 写回，核对无误。

---

## 五、结构与一致性

- ✔ fill.json 196 键；`PASS T6 fill 键集合 — 196 键全部命中`、`PASS T7 fill 行对齐 — 已填行 id 全部对齐`、`PASS T5 状态与证据`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS V1–V7`。
- ✔ status 36/22/138 = 196，与报告一致；22 条 `depends` 全合法（见 §一）；CSV 状态仅两个合法值 `{未设计/未实现/未验收 532, 已实现/已验收 23}` = 555。
- **O4**：notes 24 条，`notes[23]` 仍是 r6 计数快照（70/126）；r7 改判 34 行**未追加 r7 notes 条目**，证据链缺口。
- **B6（工具/账本一致性阻断）**：`tools/export-batch-table.mjs` 在 r7 被改（`:46` 状态取值已加入「待依赖（须在 fill.json 写 depends 数组）」、`:64 cell(f.status)` 写状态列），但派生的 `artifacts/B03/rule-table.md` **未重跑**——mtime `2026-11-04 17:46`（fill.json 为 `2026-11-09 01:39`），表头 `:8` 仍是四值「已实现 / 不符 / 未实现 / 不涉及」，状态列实测 `{未实现: 196}` 全为「未实现」。`verify-batch-table.mjs B03` 打印「统计：未实现 196」仍 PASS，因为 T5/T6/T7 校验的是 **rule-table.md** 而非 fill.json 状态：该表上一行 `待依赖`/`已实现` 都没有 → **r7 新增的「待依赖 allowed 集合」与「待依赖定位校验」在本批真数据上从未被触发，属空校验**。且状态事实在 fill.json（36/22/138）与 rule-table.md（196 未实现）两处表示且值冲突。
- **O5**：`_r7_apply.mjs`（CSV 写回 bug：改 `c` 后未 `lines[i] = c.join(',')`）仍留在盘上，靠 `_r7_apply3.mjs`「修正版」覆盖；破损落账脚本未清理，形成双份脚本。
- 报告 §7 自认 `tests/integration/attribution/repair-flow.test.js` 6 例失败（归并行 M4 会话）、§9 报 `368/362/6 fail`；本轮不涉及 src/tests 改动，记为已知未闭环项，不计本轮阻断。

---

## 六、阻断清单（6 项）

| # | seq / 对象 | 问题 | 证据 | 应改状态 / 处置 |
|---|---|---|---|---|
| **B1** | **557** (GM-236) | 降级依据事实错误：称「`requestArchive`/`archiveAccount` 生产调用方 0（全 src/ 无调用）」 | `main.js:61 createIdentityRoutes` → `identity/routes.js:56 PATCH` → `binding.js:271 applyAccountChange` → `ACCOUNT_CHANGES:265/267/268` 真实调用；原文「提示用户由其决定是否归档；不能直接自动归档」由 `pending_archive` + `archive_requires_confirmation` 端到端满足；`repository.test.js:138` 绿 | **已实现**（恢复 r6 判；不得为未实现） |
| **B2** | **146** (G-CAND-153) | (c) 不成立：@B04 调度执行不是原文要求的完整行为 | 原文末「本轮仅更新Grill需求文件，不修改或启动任何原始源码」；`stageIntervalMs:18 ← initialPlan:40 ← decideAction ← commitAction ← routes.js:39` 已生产 + 用例 3 例；调度器为原文显式排除 | **已实现**；删 `depends` |
| **B3** | **147** (G-CAND-154) | (c) 不成立：同上 | 原文末「只记录需求，不实施调度器」；30/60/120 换算已由 `stageIntervalMs` + 生产链 + 用例交付 | **已实现**；删 `depends` |
| **B4** | **573** (GM-064) | (c) 不成立：纯否定型义务 B03 已端到端证明 | 原文「不乱移动、不猜测归属，也不直接塞进瀑布流」三项全否定；`scanner.js:33`「不记录、不移动、不改名、不入瀑布流，只进人工核对清单」+ `parsed===null → continue` 不 `upsertFile`；`scanner.test.js:51` 绿。B05 瀑布流不是证明该缺席所必需（第 2 项领域可脱离 UI） | **已实现**；删 `depends` |
| **B5** | **CSV G-CAND-153/154** | 实际证据列与权威状态冲突且事实错误 | c[6]「待依赖 @B04」vs c[8]「改判未实现（生产调用方 0）」；fill.json 为 `待依赖`，两行均有生产链；报告 §5 措辞也作「待依赖」 | 随 B2/B3 改 `已实现` 后**恢复勾选「已实现/已验收」**；若暂维持待依赖，须把 c[8] 改写为「回退：覆盖 seq 待依赖，非全部已实现」，不得写「改判未实现」 |
| **B6** | **`tools/export-batch-table.mjs` / `artifacts/B03/rule-table.md`** | 导出器已改但未重跑，派生规则账与 fill.json 状态冲突，r7 新增校验空转 | `:46` 已加待依赖、`:64` 写 `f.status`；rule-table.md mtime 11‑04、表头仍四值、状态列 `{未实现:196}`；`verify-batch-table.mjs B03` 输出「统计：未实现 196」仍 PASS | 重跑导出器使规则账与 fill.json 一致，并让新增的「待依赖 allowed + 定位校验」在真数据上实际触发；否则第 5 项「同一事实不得在多处重复表示」不成立 |

> 连带影响：B2/B3 落地后，CSV 已勾应由 23 → 25；B4/B1 落地后，fill.json 已实现由 36 → 40、`待依赖` 由 22 → 19、`未实现` 由 138 → 137；报告 §1/§5/§6 统计须同步重算。

---

## 七、五项表态

| 项 | 成立？ | 依据 |
|---|---|---|
| **1. 功能完整** | **不成立** | 勾选表 23 已勾 / 532 未勾，本批 G 行未勾满；146/147/573/557 四行判错使「实现位置／实际证据／状态三项可回查」不成立；CSV c[8] 与权威状态冲突（B5）；派生规则账未同步（B6）；CSV 内无「覆盖 seq」机读锚点（O3）。后发 SUP‑01…15 / REQ-D019-1…4 未在本轮补齐（REQ-D019-2/3 已勾，余项未动）。 |
| **2. 模块化** | **成立（本轮无反证）** | 域层可脱离 UI 测试（`probe-plan`/`human-actions`/`faults`/`scanner`/`removal`/`names` 均有 `node:test` 用例）；`main.js` 组合根单向注入；`createAccountHealthServices` 暴露 runner 但 `createAccountHealthRoutes` 只取 `{repo,clock,publish}`，域边界清晰。**但 573 的判定恰把「领域可脱离 UI 证明的否定型义务」错误外推给 B05 UI 面**，违背本项精神（已计入 B4）。 |
| **3. 禁止补丁套补丁** | **不成立** | 状态事实在 fill.json、CSV c[8]、rule-table.md 三处表示且值不一致；`G-CAND-153/154` 同一行 c[6]/c[8] 即冲突；`_r7_apply.mjs`（破损）与 `_r7_apply3.mjs`（修正）并存，以补丁修补丁方式留下双份落账脚本（O5）；`_r7_inventory.txt` 为 r6 旧锚点仍被 r7 报告引用（O2）。均属「同一事实多处表示 / 后置修缮基线」。 |
| **4. 禁止给不存在的东西加判定、校验** | **不成立** | 146/147/573 的 `depends` 指向原文**显式排除**（「不实施调度器」「不修改或启动任何原始源码」）或**纯否定型已证义务**（「不直接塞进瀑布流」）的「他批交付」，是为不存在的功能加判定；545/551/576/579/580/582/587 的 `loc` 指到注释行（不是符号）却据此登记 `depends`，亦属给不存在的承载加判定；`verify-batch-table.mjs` 新增的「待依赖定位校验」在无待依赖数据的表上为空校验（B6）。 |
| **5. 必须留下良好的修改空间** | **不成立** | 一次口径变更牵动 fill.json（34 行改判）、CSV（17 回退 + 5 补写）、两件工具、报告，且落账脚本分 3 个 `_r7_apply*.mjs` 串行、其中一份需「修正版」覆盖；状态事实在 fill.json / CSV c[8] / rule-table.md / notes 多处重复表示，一处改动须同步多处方能自洽（第 5 项「同一事实不得在多处重复表示」直接被违反）。 |

**结论：FAIL —— 需按 B1—B6 整改后回一审（同一会话 `--resume`），候选字节变化属内容层，须重新核对 22 条待依赖、27 条降级、17 行 CSV 回退及派生规则账一致性。**