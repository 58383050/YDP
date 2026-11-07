# B03 / M2 本地图库施工收尾报告（r1）

- 批次：B03-02（M2 本地图库，seq 565—593，29 条）；性质：收尾核查 + 缺口核查 + 报告，不重做。
- 施工唯一依据：`artifacts/B03/construction-plan.md`（定稿 r2，59964 B / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD`）。
- 判据 = 项目最高要求五项原文（派单正文照抄），五项同时成立才 PASS；方案不作通过条件，逐条判据回 `artifacts/B03/rule-table.md` 各行 loc/plan 与 02 原件。
- 本席对 `src/`、`tests/`、`artifacts/B03/candidates/m02-tree.txt`、方案原件、审核报告、`fill.json`、`rule-table.md`、`m01-tree.txt`、snapshots/ 零写入；唯一写入为本报告文件。
- 同名既有文件（45560 B）为另一次派单的旧稿：其 §1 绑定 `remediation-plan-r8.md`（47640 B / `C5FC28B6…`），与本派单三项绑定不符，且缺 §3 缺口核查、§4 41 项对照、§7 负向核查、§8 五项表态。本文件按本派单结构整体重出，不沿用其任何数字与结论；下列数字全部来自本席自跑 stdout。

## 1. 开工哈希绑定（任一不匹配即 STOP）

实算方式：`Get-Item.Length` + `Get-FileHash -Algorithm SHA256`（PowerShell），工作目录 `d:/program files/tools/codeg-YDP/`。

| 文件 | 派单值（字节 / SHA256） | 实算（字节 / SHA256） | 结论 |
|---|---|---|---|
| `artifacts/B03/construction-plan.md` | 59964 / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | 59964 / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 / `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | 6159 / `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | 4132 / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | MATCH |

`m02-tree.txt` 60 项逐项实算与实盘比对（脚本 stdout 原文）：

```
TotalBytes=6159
HasBOM=False
HasCR=False
EndsWithLF=False
TrailingBlankLine=False
NonEmptyLines=60
Matched=60
BadCount=0
```

60/60 一致；分隔符为 LF（HasCR=False）、无 BOM、无末行多余空行（TrailingBlankLine=False；末行以 EOF 收尾、无终止换行，符合「末行无多余空行」）。本席无代码改动，故该文件保持原字节不动（UNCHANGED）。

前席产物清单实测字节（20 项，`Get-Item.Length` 逐项实算，任务派单值逐项吻合）：

| 文件 | 实测字节 | 文件 | 实测字节 |
|---|---:|---|---:|
| `src/server/library/naming.js` | 4147 | `tests/unit/library/naming.test.js` | 4290 |
| `src/server/library/path-config.js` | 3739 | `tests/unit/library/domain-boundary.test.js` | 2354 |
| `src/server/library/presence.js` | 1712 | `tests/integration/library/_fixture.js` | 3543 |
| `src/server/library/removal.js` | 1526 | `tests/integration/library/renamer.test.js` | 11470 |
| `src/server/library/renamer.js` | 9334 | `tests/integration/library/removal.test.js` | 8700 |
| `src/server/library/repair.js` | 4860 | `tests/integration/library/routes.test.js` | 8619 |
| `src/server/library/repository.js` | 4206 | `tests/integration/library/scanner.test.js` | 7021 |
| `src/server/library/routes.js` | 3681 | `tests/integration/library/path-config.test.js` | 4648 |
| `src/server/library/scanner.js` | 3639 | `tests/integration/library/presence.test.js` | 4197 |
| `src/server/identity/repository.js` | 13690 | `src/server/main.js` | 1211 |

```
count = 20
```

**STOP 判定：三项绑定全 MATCH，m02-tree 60/60 一致，无 BLOCKED。**

## 2. 29 条 seq 逐项对照表

「方案出处 §7 行」= `construction-plan.md` §7 逐条落点表的序号 / 文件行号（序号 150—178 对应 L524—552）。「实际改动」= 前席已落盘代码位置（本席零代码改动，所列均为实读落点）。「验证用例名」= `node --test` stdout 可检索串（§6 全量输出）。状态三值：已实现 / 补齐 / 不符。

| seq | 规则ID | 方案出处 §7 行 | 实际改动 文件:行 | 验证用例名 | 状态 |
|---:|---|---|---|---|---|
| 565 | GM-006 | 序号 150 / L524 | `src/server/library/renamer.js:167` `mergeArtistFolders`、`:17` `moveAll`（失败回退）；`naming.js:71` `dedupeName` | `565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图`；`565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项）`；`565/593 同名冲突按原始编号＋页码＋格式构造唯一名，不覆盖既有文件` | 已实现 |
| 566 | GM-007 | 序号 151 / L525 | `naming.js:83` `replaceArtistName`、`:45` `isRotationSidecar`、`:49` `rotationSidecarOf`；`renamer.js:34` `filePlan`（.rot 随主文件同步） | `566 文件名含旧名或已知旧别名时更新为标准名；无画师名则追加`；`566 旋转记录随改名同步更新，其他文件字节不变` | 已实现 |
| 567 | GM-008 | 序号 152 / L526 | `renamer.js:65` `doRename`（先建新名再切换、失败保留原名）、`:104` `renameArtistFolder` | `567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名` | 已实现 |
| 568 | GM-014 | 序号 153 / L527 | `src/server/identity/repository.js:224` `setSelection` / `:209` `addFetchScope` 两表各存、`001_identity.sql` 两表（M0/M1 基线，零改动，见 §4） | `568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取` | 已实现 |
| 569 | GM-025 | 序号 154 / L528 | `presence.js:26` 只回写 `present`、`005_library_columns.sql:12` `present` 列 | `569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下` | 已实现 |
| 570 | GM-061 | 序号 155 / L529 | `removal.js:17` `removeArtist`、`:10` `cleanups`；`identity/repository.js:248` `clearForArtist`（§3.3 接缝）；`scanner.js:76` 盘上缺席确认触发 | `570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师` | 已实现 |
| 571 | GM-062 | 序号 156 / L530 | `scanner.js:69` 调用 `ensureArtistFromFolder`；`identity/repository.js:237`（§3.3：`pending_identity` + 初始勾选 + 不入抓取集合） | `571 新建画师文件夹被扫描发现并收录，初始勾选，身份未确认保持待识别不抓取` | 已实现 |
| 572 | GM-063 | 序号 157 / L531 | `scanner.js:29` 可靠匹配→`owned=1`；`naming.js:55` `parseImageName`；`005:13` `owned` 列 | `572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下`；`572/573 文件名解析：可解析且可靠匹配的作品标识，无法归属的图片列为待人工核对` | 已实现 |
| 573 | GM-064 | 序号 158 / L532 | `scanner.js:23` 无法归属→`unattributed`（零文件操作）；`naming.js:22` `isImageFileName` | `573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看` | 已实现 |
| 574 | GM-079 | 序号 159 / L533 | `scanner.js:45` `scan`（文件夹级新增/移除；内部文件增删不纳入本条判据） | `574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据` | 已实现 |
| 575 | GM-080 | 序号 160 / L534 | `scanner.js:45` `scan`（不注册 watch）；`routes.js:47` rescan 时机；`domain-boundary.test.js:28` 静态扫描 | `575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记`；`575 不注册文件系统持续监听（监听注册枚举为空）` | 已实现 |
| 576 | GM-142 | 序号 161 / L535 | `removal.js:10` `cleanups`（只清本域在册登记、不删任何本地原图）；`repository.js:105` `deleteFilesForArtist` | `576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06）` | 已实现 |
| 577 | GM-143 | 序号 162 / L536 | `scanner.js:47` 路径不可访问冻结、不批量删除；`path-config.js:51` `pathAvailable` | `577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步` | 已实现 |
| 578 | GM-171 | 序号 163 / L537 | `path-config.js:57` `stageRoot`、`:72` `commitRoot`、`:65` `failRoot`；`005:4-8` 配置列 | `578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留`；`578 迁移失败或中断时配置与画师数据不丢损，失败如实呈现为未完成且不伪报完成` | 已实现 |
| 579 | GM-172 | 序号 164 / L538 | `path-config.js:8` `deriveBackupDir`、`:78` `backup_history` 追加；`005:5,8` | `579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置` | 已实现 |
| 580 | GM-173 | 序号 165 / L539 | `path-config.js:29` `gate`、`:60` `pause('switch')`、`:90` `resume('switch')` | `580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件` | 已实现 |
| 581 | GM-175 | 序号 166 / L540 | `removal.js:17` `removeArtist`（范围限 `artistId`、同一事务收敛、可重入）；`:10` `cleanups` | `581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂`（用例名宽于实现，属登记挂账，见 §7） | 已实现 |
| 582 | GM-226 | 序号 167 / L541 | `removal.js:22` `already_removed` 可重入、`:23` `transaction` 原子清 | `582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入` | 已实现 |
| 583 | GM-227 | 序号 168 / L542 | `removal.js:20` `confirmed` 闸门；`identity/repository.js:254` 删 `artist` 行→`listArtistPanel` 当前会话即不可见 | `583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除` | 已实现 |
| 584 | GM-228 | 序号 169 / L543 | 否定型：`removal.js` 等库域文件无关闭预览调用（`removal.test.js:146` 静态扫描 0 命中） | `584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用` | 已实现 |
| 585 | GM-251 | 序号 170 / L544 | `presence.js:35` `verifyPresence`；`main.js:30` 启动调用；`routes.js:48` 手动刷新调用；`domain-boundary.test.js:35` 调用链断言 | `585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查`；`585 浏览/渲染路径不发起存在性检查（调用链断言）` | 已实现 |
| 586 | GM-252 | 序号 171 / L545 | `presence.js:37` `setImmediate` 后台 + Promise 不阻塞、`:27` 只回写 `present` | `586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史` | 已实现 |
| 587 | GM-272 | 序号 172 / L546 | `routes.js:27` 五条端点无 DELETE；库域产品文件无 `unlinkSync`（`routes.test.js:41-45` 扫描）；`presence.js:27` 只标缺失（否定型，UI 主落点归 M5，见 §3） | `587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下` | 已实现 |
| 588 | GM-288 | 序号 173 / L547 | `routes.js:53` `redownload` 触发端点（`noConfirmation:true`、`pending:true`；执行归 B06） | `588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06）` | 已实现 |
| 589 | GM-289 | 序号 174 / L548 | `renamer.js:65` `doRename`（目录改名 + 图片改名 + `:87` `setFolderRelPath` 路径同步） | `589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录` | 已实现 |
| 590 | GM-290 | 序号 175 / L549 | `renamer.js:111` `gate.pause('rename')`、`:128` `finally` `resume` | `590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件` | 已实现 |
| 591 | GM-291 | 序号 176 / L550 | `renamer.js:13` `MAX_RENAME_RETRIES=3`、`:133` `retryPendingRename`、`:124` 失败登记 pending、`:126` `continueOnOldDir` | `591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移`；`591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务` | 已实现 |
| 592 | GM-292 | 序号 177 / L551 | `naming.js:12` `ILLEGAL_CHAR_MAP`（最小替换集）、`:28` `toFolderName`（sourceName/localName/replacements 可追溯） | `592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯` | 已实现 |
| 593 | GM-293 | 序号 178 / L552 | `renamer.js:65` `doRename`（`filePlan` 替换 + `dedupeName` 冲突 + `:90` `setFileRelPath` 路径同步） | `593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图`；`565/593 同名冲突按原始编号＋页码＋格式构造唯一名，不覆盖既有文件` | 已实现 |

统计：29 条 seq / 29 条规则ID / 29 条「已实现」/ 补齐 0 / 不符 0。用例名集合（Grep `test(` on `tests/**/library/**`）逐条含对应 seq；全量测试 132/132 pass（§6）。

## 3. 缺口核查与补齐记录

核查方法（先跑命令再动笔）：逐条实读 §7 序号 150—178（L524—552）主落点文件（`src/server/library/*.js` 全部 9 个 + `identity/repository.js`、`main.js`、`001_identity.sql`、`005_library_columns.sql`）；Grep 全 `tests/unit/library`、`tests/integration/library` 的 `test(` 名；实读 `removal.test.js`、`routes.test.js`、`domain-boundary.test.js` 断言体；全量 `node --test`（§6）。

核查结论：

- **29/29 代码落地**：§7 的库域主落点文件 9 个全部存在且含对应实现符号（§2 逐行列 `文件:行`）。
- **29/29 测试覆盖**：每条 seq 至少一条用例名含该 seq；否定型两条（584、587）以行为清单/端点枚举/静态扫描断言，符合 `rule-table.md` 「否定型规则，无正向实现位置」。
- **0 缺失、0 不符、0 冲突**：无需补齐，无 STOP / BLOCKED。

两处「看似缺口」经核查不构成缺失或冲突，按方案原文与候选树判定：

1. **seq 587 主落点 `src/web/artist-panel/ArtistRow.vue`、seq 583 次落点 `src/web/shell/store.js` 未在 M2 落盘**：`m02-tree.txt` 绑定的 60 项产品文件不含任何 `web/artist-panel/` 文件（实盘 `src/`+`tests/` 56 个文件与候选 56 项一一对应，额外 0 / 缺失 0）；§8 定义 M2 产物为「library 域、repair」、出口为「临时图库目录上的真实文件 I/O 用例绿」；`rule-table.md` 第 183 行明写 seq 587 为「否定型规则，无正向实现位置」，§7 表头注「一条规则只认定第一个文件为主落点；第二个文件是同一条规则的另一侧面，不构成第二实现」、且否定型规则的「实现位置」指核验其不存在的位置。M2 已由 `routes.js` 端点枚举 + 库域文件扫描验「无删除入口」，由 `listArtistPanel` 读模型验当前会话消失；UI 面归 M5 并按 §13.1 移交登记。故非 §7 明确要求而缺失的项，不补齐、不报 BLOCKED。
2. **seq 568 主落点在 M0/M1 基线**（`identity/repository.js` + `001_identity.sql`）：两文件本批零改动（§4 逐项 OK/CHANGED），实现点在基线已收口，M2 由 `routes.test.js:13` 用例给快照证据；符合 §8「次落点随该里程碑一并验」口径，不构成冲突。

补齐记录：**无**。本席对任何产品代码、测试、`m02-tree.txt` 零写入；`fill.json` 29 行 status 仍为「未实现」（内容层回填属 §9.5 后续收口，本派单明令不碰 `fill.json`），不因本报告改动。

## 4. M0/M1 零改动对照表（41 项逐项）

比对口径：`m01-tree.txt` 41 项逐项取当前磁盘 `Length` 与 `SHA256` 全值比较；`OK`＝字节与哈希全值一致；`CHANGED`＝仅 §3.3 明文接缝允许的两文件。脚本 stdout 汇总：`m01_items=41`、`m01_vs_disk_OK=39`、`m01_vs_disk_CHANGED=2`。

| # | 文件 | m01 基线字节 | 基线哈希前 8 | 结论 | 理由 |
|---:|---|---:|---|---|---|
| 1 | `package-lock.json` | 51869 | `de959f74` | OK | — |
| 2 | `package.json` | 860 | `a50b8a67` | OK | — |
| 3 | `playwright.config.js` | 533 | `c0f3e9c7` | OK | — |
| 4 | `src/server/artist-panel/query.js` | 1542 | `2e01cf92` | OK | — |
| 5 | `src/server/config.js` | 1210 | `f146bf1f` | OK | — |
| 6 | `src/server/db.js` | 1973 | `4b103d28` | OK | — |
| 7 | `src/server/db/migrations/001_identity.sql` | 3093 | `32da7085` | OK | — |
| 8 | `src/server/db/migrations/002_attribution.sql` | 543 | `a8e88fd5` | OK | — |
| 9 | `src/server/db/migrations/003_account_health.sql` | 397 | `ac3d06fe` | OK | — |
| 10 | `src/server/db/migrations/004_library.sql` | 446 | `5afe19bc` | OK | — |
| 11 | `src/server/errors.js` | 334 | `5887e938` | OK | — |
| 12 | `src/server/http.js` | 3931 | `dcc870ee` | OK | — |
| 13 | `src/server/identity/account-guard.js` | 812 | `7460fba0` | OK | — |
| 14 | `src/server/identity/binding.js` | 13396 | `90786297` | OK | — |
| 15 | `src/server/identity/conflicts.js` | 925 | `d8b71db0` | OK | — |
| 16 | `src/server/identity/names.js` | 4268 | `06ed5966` | OK | — |
| 17 | `src/server/identity/repository.js` | 12470 | `b230ebbe` | **CHANGED (§3.3 接缝)** | 基线 12470/`b230ebbe…` → 实盘 13690/`ba2c4b5e…`（与 `m02-tree.txt` 第 18 行一致）。增量＝两个 §3.3 明文方法：`ensureArtistFromFolder`（`:237`，注释 `// §3.3 跨域调用点`，供 `library/scanner.js:69` 建档）与 `clearForArtist`（`:248`，同注释，供 `library/removal.js:10` 分域清理）；表仍由本文件写，M1 既有逻辑零改写。 |
| 18 | `src/server/identity/routes.js` | 2070 | `5450cedb` | OK | — |
| 19 | `src/server/main.js` | 791 | `b5d1a2da` | **CHANGED (§3.3 接缝)** | 基线 791/`b5d1a2da…` → 实盘 1211/`db145097…`（与 `m02-tree.txt` 第 29 行一致）。增量＝派单明文的挂 library 路由与 presence 启动核查：`:7` import `createLibraryServices/createLibraryRoutes`、`:14` `createLibraryServices({db, identityRepo: repo, config})`、`:23` `...createLibraryRoutes({services: library})`、`:29-30` `library.presence.verifyPresence()`（注释标 585/586）。既有 `/api/health`（`:19`）等 M0/M1 逻辑零改写。 |
| 20 | `src/web/App.vue` | 526 | `a567c4af` | OK | — |
| 21 | `src/web/index.html` | 304 | `561377ea` | OK | — |
| 22 | `src/web/main.js` | 259 | `fc951cd5` | OK | — |
| 23 | `src/web/shell/AppBar.vue` | 297 | `93ed7e19` | OK | — |
| 24 | `src/web/shell/store.js` | 245 | `b000c004` | OK | — |
| 25 | `src/web/shell/theme.js` | 588 | `a4b2bed3` | OK | — |
| 26 | `src/web/shell/tokens.json` | 368 | `8455e8b7` | OK | — |
| 27 | `tests/e2e/smoke.spec.js` | 520 | `dcebd4c6` | OK | — |
| 28 | `tests/integration/identity/_fixture.js` | 3916 | `70e6f244` | OK | — |
| 29 | `tests/integration/identity/binding.test.js` | 11239 | `4cd853ac` | OK | — |
| 30 | `tests/integration/identity/conflicts.test.js` | 6777 | `1d2fb7be` | OK | — |
| 31 | `tests/integration/identity/names.test.js` | 9192 | `a03ec463` | OK | — |
| 32 | `tests/integration/identity/repository.test.js` | 11967 | `8eb60c16` | OK | — |
| 33 | `tests/integration/identity/routes.test.js` | 10682 | `ea2d3c20` | OK | — |
| 34 | `tests/integration/identity/schema-negative.test.js` | 6885 | `86a099e6` | OK | — |
| 35 | `tests/integration/identity/transaction.test.js` | 5208 | `b870f24e` | OK | — |
| 36 | `tests/integration/server/db.test.js` | 2722 | `9e3f5bd7` | OK | — |
| 37 | `tests/integration/server/http.test.js` | 4124 | `bd94ba2f` | OK | — |
| 38 | `tests/unit/identity/import-graph.test.js` | 2961 | `c58207f2` | OK | — |
| 39 | `tests/unit/identity/names.test.js` | 1078 | `08fc3bcb` | OK | — |
| 40 | `tests/unit/server/config.test.js` | 2482 | `36c7ad28` | OK | — |
| 41 | `vite.config.js` | 219 | `23a0be3c` | OK | — |

M2 新增文件（在 `m02-tree.txt`、不在 `m01-tree.txt`，共 19 项，非 M0/M1 改动）：`005_library_columns.sql`、library 域 9 个 js、library 集成测试 7 个 + `_fixture.js`、library 单元测试 2 个。实盘 `src/`+`tests/` 共 56 文件、候选 56 项、额外 0 / 缺失 0（见 §7）。

## 5. 每项改法自证不违反最高要求第 2—5 项（逐条表态）

本席**零代码改动**（改法数 = 0），故无新增改法需自证；下列为对前席已落地改法按第 2—5 项的逐条复核表态（证据取实读代码与 §6 自跑输出，非方案声称值）。

- **第 2 项 模块化**：成立。依赖单向：库域 9 个 js 的 import 仅 `node:path`/`node:crypto`/`node:fs`、`../errors.js`、`../db.js` 与库域内文件（§7 脚本 stdout 列出全部 import 行，无 identity / artist-panel / platform 反向 import）；跨域只经 §3.3 两处注入用例函数（`scanner.js:69` → `identityRepo.ensureArtistFromFolder`、`removal.js:10` → `identityRepo.clearForArtist`）；领域可脱离 UI 测试（单元 `naming.test.js`/`domain-boundary.test.js`、集成 7 文件全部驱动域函数 + 临时库 + 临时目录，无 `.vue`）；`R13b 身份域 import 图无环` 用例通过。
- **第 3 项 禁止补丁套补丁**：成立。同一规则单一权威实现：`present` 唯一写入口 `presence.js:27`（scanner 只置 `owned`）、命名唯一 `naming.js`、改名/合并/失败分支唯一 `renamer.js`、移除唯一 `removal.js:17`、路径切换唯一 `path-config.js`、扫描唯一 `scanner.js:45`、配置写唯一 `path-config.js` 经 `repository.setConfig`；`005_library_columns.sql` 只 `ALTER TABLE … ADD COLUMN`（只追加、不改 001—004），`db.js` 零改动、无后置迁移修缮基线；无覆写链/旁路/兼容层/兼容旧产物双读。
- **第 4 项 禁止给不存在的东西加判定、校验**：成立。`removal.js:10` `cleanups` 只含当前存在的 identity 与本域登记，注释保留「B04/B05/B06 建好后各自加一行」，不为未建任务/缓存/相似/下载记录加占位清理；`routes.js:53` 只发重下触发、`pending:true` 不伪报完成；`repair.js:55` 未批准即 0 文件操作；校验只在系统边界（路由入参 `badRequest`、目标路径安全、文件存在/摘要核验、`confirmed` 闸门），不对上层已保证的不变量重复校验，无不可达分支、无「以后可能」回退。
- **第 5 项 良好修改空间**：成立。改命名只动 `naming.js`、改改名/合并只动 `renamer.js`、改扫描时机只动 `scanner.js`、改移除清哪些数据只动 `removal.js:10` 的 `cleanups`、改路径策略只动 `path-config.js`、改表结构 = 新迁移 + 一个 `repository.js`；同一事实单一表示（`library_root` 只在 `library_config` 一行、`rel_path` 只在 `artist_folder`/`local_file`、`present` 只在 `local_file`、闸门态只在 `path-config.gate`、非法字符表只在 `naming.js:12`）；41 项 M0/M1 文件 39 项零改动，另 2 项为 §3.3 明文接缝（§4）。本席零改动、未建施工范围外文件。

**逐条表态：第 2 项 成立 / 第 3 项 成立 / 第 4 项 成立 / 第 5 项 成立。**（均针对已落地改法的复核；本席无新增改法。）

## 6. 自跑证据（照抄 stdout，工作目录 `d:/program files/tools/codeg-YDP/`）

运行时 `node --version` = `v24.21.0`。以下四段为裸命令实际 stdout 逐字照抄，未写方案声称值。

### 6.1 `node tools/verify-batch-plan.mjs`

```
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
判断性归属清单（需人工核对每条主题与批次是否匹配）：
  B00  F17-UI01-NAVIGATION-REGRILL-01     用户未选第3项，原版左主导航混乱，先分组专项Grill，再决定两侧栏层叠
  B06  G02                                Pixiv、Yande.re、Danbooru 的原文件/目录命名必须从旧代码或配置核实，不
  B06  G03                                正式发出下载任务后，失败持续自动无限重试；旧软件无单图或整队手动暂停，不新增暂停UI（Q31
  B04  G04                                所有前台加载、下载、排列、检索最高优先；抓取资料后封面缓存与相似检索后台持续进行。
  B04  G05                                按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用。
  B05  G06                                同PID不同页独立展示和下载、下载状态逐页独立、同PID页序归组；保存图片不等同瀑布流新增作
  B06  G07                                无本地图片可能是从未下载、主动删除或意外丢失，不能自行统一判定缺失并强制补回。
  B02  G09                                图片瀑布流来源优先级P>Y>D；画师名称来源优先级以更晚用户修订为Y>D>P。两套优先级适用
  B04  G11                                在确认作品真实尺寸并通过统一准入后才处理其封面候选及封面缓存，不为封面重复维护不同阈值。
  B11  G12                                用户明确旧项目没有作品标题内容。Q312原题已取消；Q297标题功能不适用；Q209仅就标签
  B05  G13                                标签在软件界面上的展示方式完整沿用旧项目实际已有的行为：旧版哪里显示就继续在哪里显示；如果旧
  B05  G14                                同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片
  B08  G15                                A01 已二次筛选选择A，按用户连续补充进一步Locked：同一画师相似度检索任务自开始起，
  B02  G16                                A02最终补充（覆盖先前P/Y/D均有登录的错误假设）：只有Pixiv(P)及Danboor
  B08  G17                                A03用户明确选择“普通区”，Locked：所有画师关联的平台账号被可靠确认永久注销、尚待人
  B08  G19                                A04 选择B（Locked），追加明确可点击进入处理：疑似同一画师的不同平台账号关联证据较
  B08  G22                                A06选择B，Locked：对主动补回原图时发现的疑似下载错图，遵守Q266人工判断、Q26
  B08  G24                                B01/B02/B03/B05/B06不额外进入侧栏；不是承诺有一个旧界面，必须核对旧版实况
  B08  G25                                B07不进入侧栏，不能由此推断旧项目存在专用本地缺失界面；B08—B12右侧普通区，业务安全
  B08  G26                                不额外加入右侧通知栏。此前用户明确Locked要求的任务处理、下载标记、占位、来源失效或必要
  B08  G27                                C01常规抓取完成、C02历史重扫完成、C03日常自动备份失败、D01设置历史标记点前确认、
  B08  G28                                34项中A01/A02/A09/A15置重要区，其余入普通区18项，不加入侧栏12项。重要区
  B08  G29                                重要提醒区自上而下固定按A02（仅Pixiv/Danbooru登录失效）>A01（相似度检索
  B08  G30                                N01-A同一对象同一错误类型合并更新次数/时间/真实状态（A03全体注销待办统一汇总为既有
  B08  G-N05-N08                          N05-A收起时显示未读数字、展开后未读标记；N06-B展开时仅当前真正可见条目标记为已读；
  B08  G-N09-N12                          N09-A新通知排普通区顶部，旧卡片状态更新不跳动；N10-B同类多对象折叠分组，具体对象状
  B08  G-N13-N16                          N13-A重要的状态改变重新变未读（进度百分比不算）；N14-A右侧浮层覆盖而不挤压瀑布流；
  B08  G-N17-N19                          N17=A 可见区域内的重要更新直接已读；N18=A 分组标题可见即整组已读；N19=A 未
  B08  G-SIDEBAR-SCROLL                   重要提醒只是在同一右侧通知内容流中排列在普通通知之前；重要区自身按A02＞A01＞A15＞A
  B06  DL-01                              安全下载大静态原图与32MiB版本选择
  B04  RUN-01                             新图/历史重扫入流批次
  B05  RUN-02                             相似结果全流重排及通知
  B05  RUN-03                             漏抓补录临时置顶
  B06  RUN-04                             手动暂停与自动任务恢复
  B07  RUN-05                             重启前待确认管理导入
  B02  RUN-06                             原图源与名称/标签源
  B05  RUN-07                             流加载与位置
  B11  RUN-08                             撤销旧错误前提
  B00  RUN-09                             旧审计Pending结案
  B00  RUN-10                             原脚本八组候选结案
  B00  RUN-11                             重复与撤销
  B04  RUN-12                             脱敏诊断包导出与日志页面
  B10  RUN-13                             个人自用与设置/快捷键
  B11  RUN-14                             作品标题伪概念
  B02  R09-CACHE-01                       Pixiv网络响应缓存安全回收
  B02  S03-1                              新版所有已实现且通过站点级实际验收的来源适配器默认处于启用状态，包括P/Y/D、K在验收通过
  B02  S03-2                              为图片展示来源、画师名称来源、标签来源维护三个彼此独立的可配置图源优先级。P/Y/D已有Lo
  B04  S04                                保留原项目独立抓取仪表盘和专属入口，用于集中查看画师抓取整体统计、当前抓取、等待/队列、失败
  B11  S05                                新版移除原项目独立的、可选的完整图片版本对照工具与用户入口，不再保留其叠图、左右并排对比模式
  B02  S06                                保留程序级网络健康监测、故障分类、可供本应用使用的代理线路验证与自动切换、失败安全回退功能，
  B02  S08                                不得将一次 D 选择解释为三个子功能都保留、取消或整合，也不得因页面拆分而覆盖现有登录/账号
  B02  S08-1                              不允许用户添加、修改登录账号的本地显示备注和人工改名；对应设置、按钮、编辑入口从新版移除。账
  B02  S08-2                              允许用户选择特定登录平台账号，经明确二次确认后停用该账号并安全移除本地有效登录凭据/会话配置
  B02  S08-3/Pixiv                        保留旧Pixiv专用浏览器辅助登录的用户体验：按平台选择登录时启动可控浏览器窗口，用户登录后
  B02  S08-3                              登录/重新授权入口整合到相应平台账号管理；取消多余的独立“登录浏览器”导航/管理入口。Pix
  B04  S09                                取消旧每日北京时间06:00可选新作品检查调度；取消用户手动触发新一轮增量查新及重新计算轮次
  B00  S10                                将“多来源核对进度/覆盖统计展示”和“必要人工核对、确认操作入口”分成 S10-1、S10-
  B04  S10-1                              撤销原来源核对页面中面向用户的独立进度/覆盖统计展示与单独统计导航；多来源检查与覆盖判定继续
  B08  S10-2                              将系统检测到、需要用户人工审核/裁决的待办统一汇入已有F13右侧通知边栏；通知为集中入口，点
  B04  S11                                不保留独立运行错误日志/技术诊断页面。完整错误日志、结构化抓取结果与排除原因、请求诊断、前端
  B10  S12                                新版须提供明确的「退出 Grill-me」操作。用户确认主动退出后，安全停止属于该应用的前端
  B11  S12-A                              新版取消旧“重启当前瀑布流”的手动重启按钮和独立操作入口。保留已Locked的「退出 Gri
  B11  S13                                取消“检查此画师的补充源”单画师手动触发按钮及其手动排队入口；不再通过旧web/ui.js的
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
```

### 6.2 `node tools/verify-schedule.mjs`

```
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS SCHEDULE（55 项 / 1120 条）
```

### 6.3 `node tools/verify-batch-table.mjs B03`

```
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 196
PASS BATCH-TABLE B03
```

### 6.4 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
✔ 537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃 (66.2049ms)
✔ 538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限 (61.686ms)
✔ 539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库 (67.7609ms)
✔ 539 强证据自动落库后可按账号读回当时的证据 (67.9608ms)
✔ 540 强弱两路分流互斥，同一账号对不重复处理 (72.9548ms)
✔ 542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4） (105.468ms)
✔ 543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取 (98.8297ms)
✔ 548 弱证据只入候选不写绑定，人工确认后写绑定并留痕 (100.2543ms)
✔ 549 否认只清候选不自动建档，独立建档由用户选择触发 (122.3942ms)
✔ 554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5） (75.8974ms)
✔ 自动绑定到已确认画师仍纳入抓取范围 (82.3842ms)
✔ 自动绑定到待识别画师不置确认也不纳入抓取范围 (126.7594ms)
✔ 证据强弱策略不导出且未知证据判弱 (67.0277ms)
✔ 58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒 (85.4737ms)
✔ 58 不同平台同名与同画师同平台多账号不产生提醒 (99.2623ms)
✔ 58 冲突提醒只读：检测前后绑定快照与事件数不变 (92.3995ms)
✔ 58 已撤销的跨画师错误关联不复活 (113.9926ms)
✔ 58 重复绑定同一账号不改变既有绑定快照 (105.7477ms)
✔ 58 真实样本同平台同名不同 UID 不产生冲突 (110.7073ms)
✔ 58 两个冲突键同时存在时返回两条且各带 members (136.1778ms)
✔ 58 改判到已占有该键的画师撞 UNIQUE 回滚且原行不动 (112.1375ms)
✔ 58 改判到第三画师该键仍两画师且冲突数仍 1 (166.6687ms)
✔ 58 人工解绑后该键零条且不复活，响应携判定结果 (142.1288ms)
✔ 58 绑定与归档响应携带本次键判定结果 (106.2845ms)
✔ 58 归档退出有效集后该键冲突解除 (121.8444ms)
✔ 541 各平台名全部作为别名保留且可检索 (61.945ms)
✔ 72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存 (75.8351ms)
✔ 550 当前名、曾用名与模糊三路检索，且检索不写绑定 (72.1143ms)
✔ 563 旧名命中同一画师并显示当前名，不重复建档 (78.2951ms)
✔ 564 悬停显示全部曾用名与其他平台名，无值时不显示空占位 (117.5485ms)
✔ 550 侧栏筛选任意位置子串且拉丁字母大小写不敏感 (84.8624ms)
✔ 550 侧栏筛选不按账号 UID 命中 (102.6479ms)
✔ 550 已证伪别名不命中侧栏筛选 (98.781ms)
✔ R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW (104.872ms)
✔ R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME (90.0137ms)
✔ R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉 (182.0266ms)
✔ R4SR-02 B01 绑定后直接改名仍取已知 Y 名 (102.4258ms)
✔ 543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立 (72.76ms)
✔ 544 首次全量标记按账号维度建立，互不覆盖 (77.5811ms)
✔ 545 新画师首次收录即登记全量任务 (54.9247ms)
✔ 546 重新添加生成新画师记录，不复活旧记录 (89.5249ms)
✔ 547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常 (86.0267ms)
✔ 551 同一画师同一平台多账号并存且统一管理 (96.3064ms)
✔ 553 新增同平台账号补扫该账号全部历史，不受画师边界截断 (97.9849ms)
✔ 556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留 (92.08ms)
✔ 557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定 (99.6741ms)
✔ 558 账号待确认状态随画师行显示，不落独立页面 (133.6074ms)
✔ 559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份 (115.5316ms)
✔ 561 恢复按有效账号数重算画师状态并重置账号级全量标记 (150.7927ms)
✔ 账号四读路径键集一致且证据恒为数组 (83.5829ms)
✔ 解绑归零后回待识别且画师行保留 (74.4712ms)
✔ 自动绑定待识别画师解绑其一后仍待识别 (67.8938ms)
✔ 555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中 (56.7921ms)
✔ 555 deny 独立建档不是第三条人工绑定入口 (76.3958ms)
✔ 555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径 (249.0794ms)
✔ 555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库 (120.1006ms)
✔ 555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed (95.2646ms)
✔ 555 成功 PATCH 的 getAccount 恰 2 次、404 路径 1 次（路由层 0 次） (138.7846ms)
✔ 56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力 (208.2317ms)
✔ 555 PATCH 无支持变更与归档未确认均按 400 返回 (114.8347ms)
✔ R12 PATCH 分派：混合变更/未知状态/归档未确认均按 400 返回 (104.3214ms)
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (61.3057ms)
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (124.2411ms)
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏 (77.8849ms)
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (55.6988ms)
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错 (57.9524ms)
✔ artist.status 值域拒收 pending_archive (66.0499ms)
✔ R2C-03 四个存在性错误码权威实现各一处 (16.9482ms)
✔ R2C-04 src/web 公开面与死字段收窄 (26.7697ms)
✔ R06 事件写失败：writeBinding 的账号/状态/scope/事件/冲突全部回滚 (76.7929ms)
✔ R06 插名失败：直接领域调用 renamePlatformAccount 名称/别名零残留 (80.7431ms)
✔ R06 事件写失败：直接领域调用 falsifyAlias 状态与审计同步回滚（不分裂） (95.7679ms)
✔ R06 事件写失败：直接领域调用 restoreAlias 状态与审计同步回滚（不分裂） (91.2133ms)
✔ R06 插名失败：直接领域调用 renameArtist 后 currentName 保持旧值、无半写入别名 (126.0077ms)
✔ R06 插名失败：直接领域调用 applyArtistNames 后 currentName 保持旧值、无半写入别名 (88.6621ms)
✔ 578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留 (150.928ms)
✔ 578 迁移失败或中断时配置与画师数据不丢损，失败如实呈现为未完成且不伪报完成 (144.4583ms)
✔ 579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置 (104.2776ms)
✔ 580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件 (125.9389ms)
✔ 569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下 (136.9581ms)
✔ 585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查 (240.0565ms)
✔ 586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史 (174.7008ms)
✔ 570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师 (226.4334ms)
✔ 576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06） (165.7389ms)
✔ 581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂 (216.5369ms)
✔ 582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入 (174.1909ms)
✔ 583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除 (148.7724ms)
✔ 584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用 (53.4549ms)
✔ 565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图 (209.593ms)
✔ 565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项） (161.9166ms)
✔ 567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名 (220.8674ms)
✔ 589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录 (198.535ms)
✔ 590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件 (99.5892ms)
✔ 591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移 (94.8065ms)
✔ 591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务 (60.4171ms)
✔ 593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图 (95.008ms)
✔ 568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取 (119.5034ms)
✔ 587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下 (138.926ms)
✔ 588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06） (280.2762ms)
✔ §5.1 library 端点恰为本批五条，负向端点 0 命中 (81.3918ms)
✔ repair 执行器批准后可在临时目录完成安全迁移并同步登记路径（seq 497 逐条验收归 M4） (160.8042ms)
✔ repair 模块与端点按 §2.5/§5.1 结构落盘，未批准零文件操作（seq 497 验收归 M4） (88.5232ms)
✔ 571 新建画师文件夹被扫描发现并收录，初始勾选，身份未确认保持待识别不抓取 (107.9135ms)
✔ 572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下 (180.5208ms)
✔ 573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看 (166.7467ms)
✔ 574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据 (213.0309ms)
✔ 575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记 (116.5328ms)
✔ 577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步 (85.5668ms)
✔ m0-db-migrate-applies-all-and-sets-user_version (110.7311ms)
✔ m0-db-migrate-is-repeatable (58.7186ms)
✔ m0-db-unique-constraints-enforced (79.1409ms)
✔ m0-http-json-route-404-and-csp (154.4529ms)
✔ m0-http-static-serves-index-and-404s-unknown (86.9169ms)
✔ m0-http-static-parent-is-file-returns-404 (22.9214ms)
✔ R13b 身份域关键模块均已落盘 (1.9895ms)
✔ R13b 身份域 import 图无环 (0.6168ms)
✔ R13b names.js 不 import binding.js (0.4983ms)
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding） (0.8126ms)
✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效 (2.4459ms)
✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P (0.4818ms)
✔ 裁定三 library 域无任何网络逻辑（静态 import / 调用扫描） (9.8085ms)
✔ 575 不注册文件系统持续监听（监听注册枚举为空） (9.837ms)
✔ 585 浏览/渲染路径不发起存在性检查（调用链断言） (7.6022ms)
✔ 592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯 (3.1002ms)
✔ 566 文件名含旧名或已知旧别名时更新为标准名；无画师名则追加 (1.1558ms)
✔ 566 旋转记录随改名同步更新，其他文件字节不变 (5.2643ms)
✔ 572/573 文件名解析：可解析且可靠匹配的作品标识，无法归属的图片列为待人工核对 (0.5512ms)
✔ 565/593 同名冲突按原始编号＋页码＋格式构造唯一名，不覆盖既有文件 (0.7436ms)
✔ m0-config-defaults (2.7837ms)
✔ m0-config-env-overrides (0.9998ms)
✔ m0-config-file-loads-and-env-overrides (7.3516ms)
✔ 配置路径是目录时不静默回退默认配置 (3.4165ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1951.7123
```

三校验末行：`PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条）` / `PASS BATCH-TABLE B03`；测试：`tests 132`、`pass 132`、`fail 0`。

## 7. 负向核查结论（§12 / 三个 `[选择]` / 裁定三 / 挂账）

- **§12 负向清单不建**：实盘 `src/`+`tests/` 共 56 文件，与 `m02-tree.txt` 的 56 项 src/tests 条目一一对应（脚本 stdout：`on-disk NOT in m02-tree = 0`、`m02-tree entries NOT on disk = 0`），未建瀑布流/卡片/预览/下载队列/封面缓存/相似度/S04/F13/设置页/来源适配器/排除项等额外文件；`package.json` 依赖仅 §2.4 所列 `vue@2.7.16`、`vuetify@2.7.2`、`vite`、`@vitejs/plugin-vue2`、`sass`、`@playwright/test`，`better-sqlite3 hits = 0`、`express/fastify hits = 0`、`identify-requests hits = 0`；`005_library_columns.sql` 只 `ALTER TABLE … ADD COLUMN`（只追加、不改 001—004），无兼容旧产物双读。结论：§12 各项未建、未回流。
- **三个 `[选择]` 不得改选**：A 账号离开画师不回清来源键 / B 空 `display_name` 登记空名 / C `writeBinding` 只登记不重算——载体 `src/server/identity/binding.js`（13396 / `90786297…`）与 `src/server/identity/names.js`（4268 / `06ed5966…`）在 §4 逐项比对均为 `OK`，与 `m01-tree.txt` 基线逐字节一致，故所选取不变、未改选；未新增 `[选择]` 标签（`binding.js:9` 仅 `notes[3](3)` 既有标签）。M2 代码中的 `[选择]` 均为方案/`rule-table.md` 已标项的沿用：`naming.js:9`(notes[3](6))、`renamer.js:12`(5)、`renamer.js:15/43`(10)、`renamer.js:64`(11)、`path-config.js:56/64/71`(12)。
- **不新增未标 `[选择]` 的工程决定**：本席零代码改动；前席库域落地无新的未标工程决定（上述 6 处均为已登记取舍，`005` 每列均有 §4 的 seq 组指得到）。
- **裁定三（library 域不得含任何网络逻辑）**：脚本 stdout `library js files = 9`、`hits = 0`（扫描 `node:http`/`node:https`/`http-get`/`fetch(`/`net`/`WebSocket`/`XMLHttpRequest`/`http(s)://`）；import 行清单仅 `node:path`/`node:crypto`/`node:fs` + `../errors.js` + `../db.js` + 库域内文件；`domain-boundary.test.js:19` 用例「裁定三 library 域无任何网络逻辑（静态 import / 调用扫描）」通过。界面操作只读本地记录、不触发网络请求。成立。
- **挂账不得顺带修**（逐项实测，全部未触碰、未宣布锁定/已实现）：
  - `seq 552`：`fill.json` `rows["552"].status = 未实现`（node 读 stdout `552=未实现`）。
  - `seq 539`：`rows["539"].status = 未实现`（stdout `539=未实现`）。
  - `identity_event` 未登 §4：`construction-plan.md` 全文 `identity_event` 命中 0，§4 表未登记；未改方案。
  - `/api/health` 未登 §5.1：方案全文 `-match '/api/health' = False`，`main.js:19` 仍存在（`= True`）；未删、未补登记。
  - 用例名宽于实现：如 `removal.test.js:76`「581 …只终止该画师相关任务」名称宽于本域实现（任务终止执行面归 B04），用例名保持原样、未改测试。

## 8. 五项逐条表态

| # | 最高要求 | 表态 | 依据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **成立** | 29/29 seq 代码落地 + 29/29 用例名含 seq（§2/§3）；全量 `pass 132 / fail 0`（§6.4）；三校验 PASS（§6.1—6.3）；无补齐、无不符、无 BLOCKED。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **成立** | 库域 import 单向、跨域仅 §3.3 两处注入、单元/集成脱离 UI（§5 第 2 项）。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **成立** | 单一权威实现点逐条可指（§5 第 3 项）；005 只追加、db.js 零改动；§4 39/41 基线零改动。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **成立** | 未建 B04/B05/B06 占位项、redownload 不伪报完成、repair 未批准 0 操作、校验只在边界（§5 第 4 项）。 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **成立** | 改动面收敛到单点、同一事实单一表示、41 项中 39 项零改动（§5 第 5 项）；本席零代码改动、未建范围外文件。 |

五项同时成立。本席仅做收尾核查、缺口核查与取证，未改任何判据、方案、`fill.json`、`rule-table.md`、产品代码或候选树；按 `AGENTS.md` §5，最终审核 PASS 由不同会话的一审/二审裁定，本席不自评最终 PASS。
