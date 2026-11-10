# B03 账目回填整改 r7 报告——新增「待依赖」口径并重判 196 行

- 会话：workbuddy-cn1（换席自 intl1 `r275-b03-fillback2`，r1—r6 见 `artifacts/B03/fillback-*.md`，不重述）
- 日期：2026-11-09
- 开工核验：`artifacts/B03/fill.json` SHA256 `0938ea849a3b7b09a6f91ac9a6493b1069772f92963f3f9d634289e02c4eca8c`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` SHA256 `d0ef2d95ef38b28b77290133940353571927bf70f637ed847237bae6debae7e9`，与派单一致，无并行写。
- 判据 = 项目最高要求（五项原文见派单，本报告 §8 逐条表态）。

## 0. 判定口径（r7）

逐行重判，不带关键词先验。每个状态只用四值之一：

- **待依赖**三条同时成立才可用：(1) 归属批 B03；(2) 本批已有可运行交付，承载符号有**生产调用链**（`文件:行` + 调用点，不是只有定义/测试/导出）；(3) 原文完整行为中至少一项必须由其他批交付，能同时指出 (a) 原文条款 (b) 依赖批的交付范围。缺 (2) → 未实现；三条全不成立且本批可端到端满足原文 → 已实现。
- **生产调用方扫描**：对全部原 70 条「已实现」行逐一扫描其承载符号在 `src/` 的全部出现（区分定义/调用，覆盖 `obj.method(` 形态与 Vue 模板挂载），0 调用方一律改未实现。扫描脚本与中间产物：`artifacts/B03/_r7_scan.mjs`、`_r7_inventory.txt`；落账脚本 `_r7_apply.mjs`、`_r7_apply2.mjs`、`_r7_apply3.mjs`。
- 依赖批次号一律对照 `ledger/BATCH_PLAN.json` assignments.batch（B00—B12）校验，不含 B03 自身。
- fill.json 与 CSV 串行写：先 fill.json（`_r7_apply.mjs` → `_r7_apply2.mjs`），后 CSV（`_r7_apply3.mjs`）。

## 1. 状态分布表（重判后，总数 196）

| 状态 | 行数 | 变化 |
|---|---:|---|
| 已实现 | 36 | −34（原 70：27 条降级未实现，7 条改判待依赖） |
| 待依赖 | 22 | +22（原 0：7 条自已实现改判，15 条自未实现升级） |
| 未实现 | 138 | +12（27 条降级并入，15 条升级移出） |
| 不涉及 | 0 | 0 |
| **合计** | **196** | 0 |

已实现 36 行清单：11、12、56、58、67（schema/冲突）；154、161、162、163、169、170（人工处置，生产链 decideAction/commitAction ← routes.js:39）；174—183（SourceButtons 挂载 App.vue:9）；537、538、546、547、549、556（绑定写入 createArtist:binding.js:47/:195、addAccount:140、confirmCandidate ← routes.js:31、renamePlatformAccount:binding.js:276）；569、570、571、572、574、577、578、584、585（库域 presence/scanner/removal/path-config 生产链）。

## 2. 待依赖清单（22 行，一行一条）

| seq | depends | 已交付证据（文件:行） | 依赖点原文条款 | 依赖批交付范围 |
|---|---|---|---|---|
| 144 | B02+B12 | 淡红标色/右键正常停用/恢复原色：SourceButtons.vue:75（挂载 App.vue:9）+ 处置端点 account-health/routes.js:24 + e2e 6 例 | 「按钮左键继续打开该账号真正的原平台主页URL」（现实现与测试为不可跳转，与原文相反）；读取面不拼装 URL 已在 src/server/main.js:55-56 登记移交 | @B02 真实主页 URL 结构；@B12 功能清单回扫（PF 主页打开） |
| 145 | B04 | 停用持久化+按钮隐藏：human-actions.js:8（decideAction）← commitAction:39 ← routes.js:39；initialPlan 阶梯 probe-plan.js:35 | 「停用账号进入用户指定的1/2/4个月主页探活轮询；未来……重新出现在画师列表」 | @B04 抓取轮次与后台任务（ev 已登记「调度落点随 B04，与 GM-239/560 同组」） |
| 146 | B04 | 1→2→4→4…间隔序列：stageIntervalMs probe-plan.js:18 ← initialPlan:40 ← decideAction human-actions.js:16 ← routes.js:39 + 用例 3 例 | 「每一次正式探活之间的间隔依次是1个月、2个月、4个月、4个月……」 | @B04 调度执行（与 145/150/153 已登记调度落点同组） |
| 147 | B04 | 30/60/120 天固定换算：stageIntervalMs probe-plan.js:18 ← initialPlan:40 ← routes.js:39 + 用例 | 「一律按每个月单位固定30天换算，即首段30天、第二段60天、第三段及其后每段120天」 | @B04 调度执行（与 145/146 同组） |
| 166 | B04+B08 | 主待办归并与查询：faults.js:24/:69 ← routes.js:79 + 用例 3 例 | 「后续符合既有证据规则的每次新可信404作为独立时间顺序事件附在该主待办的历史中」；「复用既有F13路径」 | @B04 404 观察产生于抓取/探活轮次；@B08 F13 处理区（seq 1103 S10-2 登记） |
| 172 | B08 | 同一故障 ID 两处同读：faults.js sharedIssueId/resolveIssue ← routes.js:53/:79 + 用例 5 例 | 「只要一边处理了，另一边的提醒或变化也会一起消失」的另一入口 | @B08 F13 处理区；错误文案/标色/计数跨侧同步展示随批内 M5 |
| 173 | B08 | 暂态不进 F13、不标故障色判定与只读面：faults.js ← routes.js:79 + 用例 4 例 | 「达到现行可信故障条件后按已有流程办理」的既有流程载体 | @B08 F13 处理区（seq 1103 登记） |
| 543 | B04+B05 | 绑定后纳管抓取范围：afterBind binding.js:27 ← writeBinding:84 ← routes.js:45（repo.addFetchScope）+ 用例 2 例 | 「自动纳入既定抓取范围」；「勾选仅影响瀑布流展示」 | @B04 抓取调度（ev 已登记「抓取调度侧证据在 B04」）；@B05 勾选展示侧（seq 640 GM-016 登记） |
| 544 | B04 | 账号级 first_full_done 标记：repository.js:220（setAccountFirstFullDone ← binding.js 写路径 ← routes.js:45/:56）+ 用例 | 「新绑定的同一画师平台账号首次抓取全部历史作品」 | @B04 抓取执行面（ev 已登记「首轮全量抓取、完成后转增量、中断续跑随 B04」） |
| 545 | B04 | 首次收录登记全量任务：repository.js:208（scope 行 + first_full_pending 事件 ← binding.js createArtist 写路径）+ 用例 | 「第一次获取新画师时，全量抓取该画师可访问的历史作品」 | @B04 抓取执行（ev 已登记「全部可访问历史作品抓取执行与增量转接随 B04」） |
| 551 | B04 | 同画师同平台多账号并存与唯一键约束：repository 唯一键 + binding 写路径 ← routes.js:45 + 用例 | 「同一画师同一平台多账号并存、统一管理」的抓取遍历数量比对 | @B04（ev 已登记「抓取遍历数量比对随 B04」）；账号作品归属断言随批内 M4 |
| 553 | B04+B05 | 补扫范围按账号登记：binding.js:84 写路径 + 001_identity.sql:31（first_full_done=0、无 DPY 截断边界）+ 用例 | 「新增同平台账号补扫该账号全部历史」的补扫执行与结果准入去重入流 | @B04 补扫执行；@B05 DPY 标记点与补扫入候选（seq 752/755 登记） |
| 568 | B05 | 勾选只写选择面、不触碰抓取范围：setArtistSelection binding.js:19 ← routes.js:26 + 用例 | 「画师勾选只确定当前瀑布流显示哪些画师」 | @B05 瀑布流按勾选过滤展示 |
| 573 | B05 | 不可归属图片不收录不移动：scanner.js:33 ← scanner.scan routes.js:49 + 用例 | 「也不直接塞进瀑布流」 | @B05 瀑布流数据面 |
| 576 | B06 | 移除画师登记清理：removal.js（createRemoval ← routes.js:11；removeArtist ← scanner.js:96）+ 用例 | 「移除画师时同步删除该画师的普通封面缓存」 | @B06 封面缓存实现与淘汰（跨批引用登记 seq 740 GM-120） |
| 579 | B07 | 库路径切换闸门：path-config.js（config.root/stageRoot/commitRoot ← routes.js:33/:41/:42）+ 用例 | 「安全更新默认管理备份目录，不丢失已有备份记录」 | @B07 备份与迁移 GM_F11（ev 已登记移交） |
| 580 | B06 | 切换闸门语义：path-config.js ← routes.js:41/:42 + 用例 | 「暂时暂停受影响的正式图片下载，路径安全切换后自动恢复」 | @B06 下载暂停/恢复执行（ev 已登记移交，本批只裁闸门语义） |
| 581 | B04 | 移除入口与登记清理：removal.js ← routes.js:11；removeArtist ← scanner.js:96 + 用例 | 「移除某画师时只终止该画师的相关任务，不影响其他画师任务继续」 | @B04 抓取任务/轮次（RUN-01/S09/S14） |
| 582 | B05+B06 | 历史登记清理与可重入：removal.js ← scanner.js:96 + 用例 | 「同步清理该画师所有历史作品元数据、下载和相似关系记录」 | @B05 相似关系；@B06 下载记录（ev 已登记证据分别在 B05/B06） |
| 583 | B05 | 确认移除登记：removal.js + publish 面本批已备 + 用例 | 「确认画师目录被移除后立即从当前瀑布流及画师列表删除该画师内容，不要求重启」 | @B05 展示侧刷新机制（ev 已登记移交） |
| 586 | B06 | 核验放后台不阻塞：presence.js:34 ← main.js:79 与 routes.js:49 + 用例 | 「确认丢失后更新相应下载状态」 | @B06 下载状态机（跨批引用登记 seq 738 GM-317） |
| 587 | B06 | 不存在软件内删除入口（全 src/ 无删除原图路由）+ 缺失核实标记 presence ← main.js:79/routes.js:49 + 用例 | 「是否重新下载由用户主动发起（GM-251/252/264/317）」 | @B06 重新下载执行（seq 738 GM-317 登记） |

## 3. 派单点名的 18 条争议行逐条判定

**144（G-CAND-151，未实现 → 待依赖 [B02,B12]）**：单账号粒度淡红标色、右键仅「正常/停用」、恢复原色均已交付且有生产链（SourceButtons.vue:75 挂载 App.vue:9；POST /api/accounts/:id/action routes.js:24），e2e 6 例全绿。原文要求的「左键继续打开该账号真正的原平台主页URL」现实现与测试均为不可跳转（ev r2 登记「随 B02（真实主页来源登记 r6/B12）」）；读取面不拼装 URL 在 main.js:55-56 登记移交 B12。故本批交付成立、缺项可指到 (a)(b)，判待依赖。r6 预扫另列 B06，因指不出对应原文条款→批交付范围映射，不登记。

**145（G-CAND-152，未实现 → 待依赖 [B04]）**：停用持久化与按钮隐藏已交付（decideAction hideButton、SourceButtons、routes）且 r6 ev 明载「停用账号进入定期主页探活轮询的运行期触发未闭环（runProbe 生产调用方 0……）调度落点随 B04」。本批交付符号有生产链，缺项 (a)「进入1/2/4个月主页探活轮询；未来……重新出现」(b) B04 抓取轮次与后台任务，判待依赖。r6 因旧四值装不下只能记未实现；r7 口径下按其自身登记升级。

**150（G-CAND-157，维持未实现）**：补检算法（probe-plan.js:59/:91）已交付，但承载符号 planAfterCatchup 生产调用方 0（仅测试直接驱动；human-actions.js:72 恒调 planAfterVerdict），缺条件 (2)，按口径判未实现，不因「已登记随 B04」升为待依赖。

**153（G-CAND-160，维持未实现）**：r6 实测调用链行为与原文不符（applyProbeResult 输入停用第240天得 stage=1/nextDay=300，原件要求下一次第360天；仅未接入的 planAfterCatchup 才得 360），且 planAfterCatchup 生产调用方 0，缺条件 (2)，维持未实现。

**158（G-CAND-165，维持未实现）**：各平台真实主页结构识别未落地（profile.js:13 自造同一模板、:22 同构解析器套用全部平台），承载符号 homepageUrl/parseHomepageUrl/sameAccount 唯一引用方为 probe-runner（生产 0），缺条件 (2)；细则为原件 PENDING 项，ev 已登记移交 B02。维持未实现。

**166（G-CAND-174，未实现 → 待依赖 [B04,B08]）**：主待办合并与 404 附历史已交付（faults.js:24/:69 ← routes.js:79，用例 3 例）；r3 ev 明载「写入进入既有 F13 路径未落地（SourceButtons.vue:55-57 自述处理入口随 M4/B08）」。缺项 (a1) 新可信 404 事件来源 @B04、(a2) F13 处理区 @B08（seq 1103 登记），判待依赖。

**184（G-CAND-192，维持未实现）**：悬停精简提示已交付（SourceButtons.vue:33-36/:120，用例 3 例），但「详细记录继续右键进入既有F13处理入口」的入口自述「随 M4 提供」（r6/B14 批内移交）——余项在**批内** M4，不构成跨批依赖，缺条件 (3)，维持未实现，待 M4 收口后升级。

**542（GM-009，维持未实现）**：归属重算展示侧证据在 B05（ev 登记「作品归属重算移交 M4」），本批只裁绑定关系本身；归属重算实现落点 M1 出口移交 M4 且 M4 审核未收口，不能引用未收口代码作交付。维持未实现。

**544（GM-011，未实现 → 待依赖 [B04]）**：账号级 first_full_done 标记已交付（repository.js:220，setAccountFirstFullDone 在 binding.js 写路径内，生产链 routes.js:45/:56）；r2 ev 明载「首轮全量抓取、完成后转增量、中断续跑随 B04（抓取执行面未建）」。与 543 同型，判待依赖。

**545（GM-027，未实现 → 待依赖 [B04]）**：首次收录登记全量任务已交付（repository.js:208）；r2 ev 明载「全部可访问历史作品抓取执行与增量转接随 B04」。与 544 同型，判待依赖。

**555（GM-170，维持未实现）**：服务端入口面已实现（binding 写路径 ← routes.js:45），但「沿用现有操作界面」的锚定（裁定一：搜索框候选确认 seq 505 + 来源管理弹窗 seq 126）的 UI 展示面与入口枚举 E2E 未建随 M5——M5 是**批内**里程碑，不构成跨批依赖，维持未实现。

**559（GM-238，维持未实现）**：恢复后自动取消归档的承载符号 restoreAccount（binding.js:251）生产调用方 0（r6 ev 已详列：无定期调度、checkArchivedAccounts/runProbe 生产 0），缺条件 (2)，维持未实现；移交 B04 登记保留在 ev。

**560（GM-239，维持未实现）**：定期低频检查的承载符号 checkArchivedAccounts（probe-runner.js:100）生产调用方 0（仅工厂返回对象暴露，无调度），缺条件 (2)，维持未实现；移交 B04 登记保留。

**575（GM-080，维持未实现）**：手动刷新扫描已交付（scanner.scan ← routes.js:49），但「程序启动或手动刷新」中启动侧未接入（main.js:75 只调 verifyPresence，不能发现新增图片）——缺口在**批内**（启动接线属本批），不构成跨批依赖，缺条件 (3)，维持未实现。

**588（GM-288，维持未实现）**：重下触发端点无二次确认已交付（routes.test.js:47 用例登记），但下载执行面与状态机全在 B06（seq 738 GM-317 登记）；本批无可运行交付符号指向原文要求的「直接重新下载」行为本身，缺条件 (2)，维持未实现。

**589/590/591（GM-289/290/291，维持未实现）**：三条同一实现点 = renamer 改名执行（renameArtistFolder/重试），生产调用方 0（renamer 仅 clearForArtist 经 removal.js:30 被 scanner.js:96 调用，改名/重试无生产入口）；「后续下载落到新目录」另随 B06。缺条件 (2)，维持未实现。

**592（GM-292，维持未实现）**：本地目录名非法字符替换已交付（naming.js toFolderName 系，用例可核），但「界面仍显示来源原名」随 M5（界面未建，批内）；toFolderName 的唯一非 renamer 调用点在 attribution/ownership.js:110（M4 审核未收口，不可引用）。维持未实现。

**派单点名之外的补充升级（同族一致性）**：551（GM-130）多账号并存与唯一键已交付（生产链 ✓），ev 明载「抓取遍历数量比对随 B04」→ 待依赖 [B04]；553（GM-132）补扫范围登记已交付（生产链 ✓），ev 明载「补扫执行与结果准入去重入流随 B04」、DPY/候选登记 seq 752/755 @B05 → 待依赖 [B04,B05]。

## 4. 0 生产调用方清单（全量扫描结果）

| 符号（定义位置） | 涉及行 | 处置 |
|---|---|---|
| names.js applyArtistNames(:22) / falsifyAlias(:68) / restoreAlias(:78) / renameArtist(:34) | 72、541、550、562、563 | 已实现→未实现（names.js 仅 renamePlatformAccount:42 有生产调用 binding.js:276，与上述行无关） |
| binding.js registerArtist(:45) / confirmArtist(:55) / autoAssociate(:156) / requestArchive(:226) / archiveAccount(:236) / restoreAccount(:251) | 539、540、548、557（已实现→未实现）；559、560、561（原本未实现，维持） | 未实现 |
| binding.js classifyEvidence(:14)（唯一调用点 :157 在 autoAssociate 体内） | 543 所引文件的相邻符号（543 本行承载为 afterBind，有链） | 随 autoAssociate 记 0 |
| identity/repository.js countAccounts(:41) / getFetchScope(:212) / listAllAccounts(:156) / listEvents(:368) / listSelection(:231) | 无已实现行以其为承载（属读取面行，原判未实现维持） | 列出备查 |
| account-health probe-runner 全模块（runProbe:65、deliverResult、checkArchivedAccounts:100）——routes.js:23 仅解构 {repo,clock,publish} 丢弃 runner，全 src/ 无 setInterval/cron 探活调度 | 145、146、147、148、149、151、152、155、156、157、158、159、160、164、165、167、168、171 的缺项侧 | 交付符号有链者改待依赖（145/146/147），缺项侧符号即承载者判未实现（其余） |
| probe-plan.js cumulativeCheckDays(:24) / planAfterCatchup(:61) / parseRetryAfterMs(:74) / stageForElapsed(:49) / withinCooldown(:103) / isArchivedCheckDue(:108) / planAfterVerdict(:84，仅经 applyProbeResult) | 147（原 loc 引 cumulativeCheckDays 区，loc 已改指 stageIntervalMs:18 生产链）、150、153、151 | 147 待依赖；150/153/151 未实现 |
| probe-verdict.js classifyObservation(:8)；platform/profile.js homepageUrl(:13) / parseHomepageUrl(:22) / sameAccount(:36) | 148、149、152、155、156、157、158 | 已实现→未实现 |
| human-actions.js applyProbeResult(:54) / recoverByProbe(:85) / autoCheckPaused(:94) | 159、160、164、165、167、168、171 | 已实现→未实现 |
| account-health/repository.js countOpenFaults(:156) / listActions(:148) | 无已实现行以其为承载 | 列出备查 |
| renamer.js renameArtistFolder(:205) / mergeArtistFolders(:275) / retryPendingRename（renamer 仅 clearForArtist 经 removal.js:30 ← scanner.js:96 生产可达） | 565、566、567、593（已实现→未实现）；589、590、591（维持） | 未实现 |
| naming.js replaceArtistName(:83) / dedupeName(:71) / rotationSidecarOf(:49) / toFolderName(:28，唯一非 renamer 调用点 attribution/ownership.js:110 属 M4 未收口) | 566（已实现→未实现）；592（维持） | 未实现 |
| library/repository.js listFiles(:90)（生产调用的是 listAllFiles，不同符号） | 无已实现行以其为承载 | 列出备查 |
| removal.js cleanupCount(:26) | 570（本行承载符号为 removeArtist ← scanner.js:96，有链，维持已实现；cleanupCount 为审计计数属性，非本行承载） | 列出备查 |
| path-config.js history(:34) | 无行以其为承载 | 列出备查 |
| SourceButtons.vue 内部标识（act/data/cssVars 等，r6 预扫误报） | 162、174—183 | 非零调用方：组件挂载于 App.vue:9，SFC 内部绑定经模板使用，维持已实现 |

## 5. CSV 勾选变化（`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`）

- **新增勾 0 行**。本轮无任何 seq 升为「已实现」。
- **回退 17 行**（勾选 40 → 23），逐行理由：G 行可勾的条件是其覆盖 seq 全部已实现（不含待依赖）。回退行分两类——
  - **seq 降级未实现（生产调用方 0）14 行**：G-CAND-78（seq 72，names.js 0 调用方）、G-CAND-155/156/158/159/162/163/164（seq 148/149/151/152/155/156/157，classifyObservation/parseRetryAfterMs 链 0）、G-CAND-166/167/172/173/175/176/179（seq 159/160/164/165/167/168/171，applyProbeResult/recoverByProbe/autoCheckPaused 链 0）。
  - **seq 改判待依赖 3 行**：G-CAND-153/154（seq 146/147，探活调度随 B04）、——即覆盖 seq 不再全为已实现。
- **实现位置补写（不涉勾选变化）5 行**：G-CAND-151（144）、G-CAND-152（145）、G-CAND-174（166）、G-CAND-180（172）、G-CAND-181（173），按单写明「已交付到哪一步 + 待依赖 @Bxx + 依赖点」。
- GM-* 编号行不在本 G 矩阵（矩阵仅 G-CAND 536 行 + 后发 19 行），其待依赖改判不触及 CSV。
- REQ-D019-2/3 两行勾选与本单 fill 无对应行（fill.json 无 REQ/SUP 行），维持原状。

## 6. 交付文件哈希（改后）

```
d7dd546717e3443e14cfd34181479a675308cbd1ed593b9416846f606a17126e  artifacts/B03/fill.json
e8b4ab3a243adc0689873842c69418c5ea2cb3798bfdfaf99f78e78cf6a7881f  artifacts/acceptance/G_需求到新实现_验收矩阵.csv
```

fill.json：196 行，0 空 depends、22 条 depends 全部 ∈ {B02,B04,B05,B06,B07,B08,B12} 且不含 B03（脚本内校验）。

## 7. 本单改动范围与并行会话说明

- 本单只写：`tools/verify-batch-table.mjs`、`tools/export-batch-table.mjs`（任务 A）、`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、本报告及 `artifacts/B03/_r7_*` 中间产物。未触碰 `src/`、`tests/`、`ledger/`、`AGENTS.md`。
- 收尾时 `git status` 显示 src/tests 24 文件、AGENTS.md 有未提交改动——均属并行 M4 会话在途工作，非本单所为。
- 测试两次运行对比：r7 开工时（本单改动后、M4 新测试落地前）364/364 全绿；r7 收尾时 368 用例中 6 失败，全部位于 `tests/integration/attribution/repair-flow.test.js`（M4 归属与审核域，报 plan_mismatch），系并行会话在途改动所致，与本单改动无关（本单未触碰 src/tests；失败的域代码与测试均不在本单可写范围）。

## 8. 五项自证表态

1. **功能完整**：合规。196 行逐行重判、0 空判；本批已实现 36 行均有生产调用链证据；22 行待依赖逐行给出 (a) 原文条款 (b) 依赖批交付范围，登记于 fill.json 结构化 `depends` 字段；CSV 回退使勾选与 fill 状态严格一致（勾选行 23，全部对应全 seq 已实现）。G 行勾满待后续批按此表续勾。
2. **模块化**：合规。本轮只改账目与校验工具，不动代码；依赖单向——待依赖一律登记到下游批次（B02/B04/B05/B06/B07/B08/B12），无反向依赖、无跨域补丁。
3. **禁止补丁套补丁**：合规。本轮是**口径修正**而非修补：把 r1—r5 二审反复判为夸大的「本批交付+跨批缺项」行改成结构化待依赖，删除了硬选「已实现」的根因；未新建兼容层、未用文字（「局部实现」等）掩盖状态——状态列四值，解释只进 loc/ev 与报告。
4. **禁止给不存在的东西加判定、校验**：合规。方向相反——本轮把「给不存在的东西记已实现」的账纠正过来：27 个 0 生产调用方符号所系行全部降级；工具校验只加在真实数据上（待依赖必须带 depends 数组且批次号经 BATCH_PLAN.json 校验、实现位置必须可定位）。
5. **必须留下良好的修改空间**：合规。待依赖行自带 depends 数组，后续批收口时按批号直接过滤回查；CSV 实现位置列写明「已交付+待依赖 @Bxx+依赖点」，后续批无需重读历史报告；同一事实（依赖关系）只在 fill.json.depends 一处结构化表示，CSV 与报告仅引用不复算。

## 9. 验证实跑输出（r7 收尾）

```
$ node tools/verify-batch-table.mjs B00
PASS BATCH-TABLE B00
$ node tools/verify-batch-table.mjs B01
PASS BATCH-TABLE B01
$ node tools/verify-batch-table.mjs B02
PASS BATCH-TABLE B02
$ node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 368
ℹ pass 362
ℹ fail 6        ← 全部位于 tests/integration/attribution/repair-flow.test.js（M4 域，
                    并行会话在途改动；本单开工时同命令 364/364 全绿，见 §7）
```
