# B12 M2 832 批改名场景矩阵（熔断重设计）

## 0. 权威来源与范围

本矩阵是 832 的唯一施工入口。先落盘，后改代码；未列入本矩阵的格子不得进入实现。

### 0.1 规则原文

| 来源 | 原文（逐字） |
|---|---|
| `PF_CURRENT.json` PF-004（seq 832） | `feature: 作者自动更名与原图同目录一致`<br>`status: LOCKED`<br>`refs: Q213/Q289/Q291/Q293;F08-PATH-01`<br>`note: 用户已有路径保护决定，重建数据库阶段不搬旧图` |
| `GM_F02.json` GM-006（seq 565） | `choice: A`<br>`rule: 同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。` |
| `GM_F02.json` GM-007（seq 566） | `choice: A`<br>`rule: 文件名出现旧画师名或已知旧别名时更新为标准画师名；无画师名则追加新名；同步配套旋转记录，其他文件不动。` |
| `GM_F02.json` GM-008（seq 567） | `choice: B`<br>`rule: 同一画师文件夹自动命名优先级可覆盖旧的人工文件夹名；须进行安全重命名。` |
| `GM_F02.json` GM-289（seq 589） | `choice: B`<br>`rule: 自动将该画师原文件夹改成新名，图片和后续下载沿用新目录` |
| `GM_F02.json` GM-290（seq 590） | `choice: A`<br>`rule: 短暂暂停文件保存，改名成功后自动继续下载` |
| `GM_F02.json` GM-291（seq 591） | `choice: A`<br>`rule: 继续使用旧目录正常下载，后台自动重试改名` |
| `GM_F02.json` GM-292（seq 592） | `choice: A`<br>`rule: 界面仍显示来源原名，本地文件夹名自动替换非法字符` |
| `GM_F02.json` GM-293（seq 593） | `choice: B`<br>`rule: 修改目录及已有图片文件名中的画师名，保留作品编号/格式/内容并同步路径` |
| `artifacts/requirements/R275-GRILL-D019.md` D019:36 | `画师目录下允许**一层**子目录（画师目录/<子目录>/<文件>）；不再向下递归。`；`子目录本身不产生图库记录，也不是展示单位；只有其内文件入库。` |
| `artifacts/requirements/R275-GRILL-D019.md` D019:42 | `画师改名：目录整体改名，一层子目录名与内部文件相对路径不变；文件名中的画师名按 seq 593 改为标准名。`；`两画师目录合并：按子目录名一一对应合并（A/2 与 B/2 → New/2；A/old 与 B/old → New/old）；仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层。` |
| `artifacts/requirements/R275-GRILL-D019.md` D019:43 | `子目录内同名文件冲突按既有 dedupeName 保留两份（GM-006：保留不同图片及原始编号、页码、格式），不得覆盖。` |

原文出处：`ledger/RULE_LEDGER.csv` 第 3176—3181、3224—3233 行；`_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json` 第 4 条；`artifacts/requirements/R275-GRILL-D019.md` §D019-2/§D019-3。规则原文不从散文方案转述。

### 0.2 r5—r13 点名场景回溯

| 报告 | 点名场景（按报告逐项登记） |
|---|---|
| r5 | 生产默认 `setTimeout` 下整批事务回滚后 stale `pendingRename` 再次搬盘，库名／`artist_folder.rel_path`／磁盘三者不一致 |
| r6 一审 | 批路径改走不武装重试的 `renameArtistFolderOnce`；`renameArtistFolder` 仍只承担单画师失败后的后台重试 |
| r6 二审 | 第二个旧目录缺失后，已成功项按旧名重新规划 `doRename`，库中原登记路径 `旧名/144510338 p0.jpg` 在磁盘只剩改名后的文件 |
| r7 | 目标占用、旧目录缺失、包根目标清理、同本地名回滚、预存包目标、空包根、空图库目录与空子目录的集中复跑 |
| r8 | 同名目标拒绝；`.mpkg`/`.bin` 包根文件逐字节复原；自建平层包目录清理；预存目录保留；cwd 哨兵不受空包根影响 |
| r9 | 预存空包根目标被误删；`packageRoot === ''` 时按标准名拼出 cwd 相对路径；`listSubdirs` 对 `''` 的不可达分支；第一个画师只有空目录仍须复原 |
| r10 | 多层包目录 `book/part/page` 回滚残留祖先目录；中间项显示名变化但本地名相同（`Middle:Local` → `Middle_Local`）时 `prior.moves is not iterable` |
| r11 | 自建包目录树按路径长度倒序先子后父清理；`renamed:false` 不进完成清单；三处 `Array.isArray` 归一在唯一调用链下不可达 |
| r12 一审 | 删除不可达归一；`link.discard()` 是包根自建目录唯一清理入口；图库目标清理与包根清理按根分离 |
| r12 二审 | 完成清单仍保留不可达兜底；真实空数组移动与缺省数组无法区分；⑩ 多层包目录、⑪ 同本地名单点回退分别变红 |
| r13 | 832 兜底清理已闭合；残留项转为 945 过期 `@state-holder` 标注（状态快照 `state=21`，须回到 20） |

## 1. 场景矩阵（先落盘，不改代码）

口径：期望终态的四个字段固定为「SQLite `artist_folder.rel_path` ＋ 图库磁盘 ＋ 包根 ＋ 待重试任务」。「原样」指与操作前逐字节/逐目录快照一致；「不产生」指该路径从未被创建或已在同批逆序日志中撤销。「缺」表示矩阵落盘时没有以真实触发夹具覆盖该取值。

| 维度 | 取值 | 期望终态（库 rel_path ＋ 图库磁盘 ＋ 包根 ＋ 待重试） | 现有用例 | 结论 |
|---|---|---|---|---|
| 目标目录 | 不存在 | 成功：新 rel_path / 新目录与原文件字节 / 包根同批迁移 / 无 pending；失败：全部原样 / 无自建残留 / 原样 / 无 pending | `832-auto-rename-keeps-original-directory.test.mjs` | 已覆盖 |
| 目标目录 | 已存在（占用） | 全部原样，占用文件逐字节保留，不得覆盖或改名；无 pending | `832-name-order-atomic.test.mjs`（占用回退断言） | 已覆盖 |
| 目标目录 | 批内重名 | 仅首项完成；后续拒绝时首项按日志逆序复原，库/盘/包根均回到操作前；无 pending | `832-name-order-atomic.test.mjs`、`832-production-retry-consistency.test.mjs` | 已覆盖 |
| 目标目录 | 预存但不属本次 | 预存空目录保留，不因标准名推断而删除；库/包根无跨项改动；无 pending | `832-preexisting-package-target-root.test.mjs`、`832-empty-package-root-ignores-cwd.test.mjs` | 已覆盖 |
| 源目录 | 正常 | 成功为新路径；失败按操作日志逐项撤销，原路径与字节一致；无 pending | `832-auto-rename-keeps-original-directory.test.mjs`、`832-name-order-renames-folder.test.mjs` | 已覆盖 |
| 源目录 | 缺失 | 整批失败：库与图库逐字复原，包根无半成品；批路径不登记后台重试 | `832-missing-source.test.mjs`、`832-review-file-path.test.mjs`、`832-production-retry-consistency.test.mjs` | 已覆盖 |
| 源目录 | 空 | 空目录改名成功但无文件移动；失败时目录与空子目录按日志逆序复原；无 pending | `832-empty-first-directory-rollback.test.mjs` | 已覆盖 |
| 源目录 | 只有空子目录 | 空子目录随目录创建入日志；失败先删子后删父，旧侧先父后子重建；无 pending | `832-empty-first-directory-rollback.test.mjs` | 已覆盖 |
| 源目录 | 含多层子目录 | 本域只保留一层子目录结构；包根内多层目录按日志父先子后创建、子先父后删除；失败逐层复原，无残留 | `832-nested-package-target-cleanup.test.mjs`、`832-package-root-rollback.test.mjs` | 已覆盖（图库一层，包根多层） |
| 文件 | 正常 | 文件名按 566/593 替换后写库；失败按日志中 `(from,to)` 原样搬回；无 pending | `832-auto-rename-keeps-original-directory.test.mjs`、`832-review-file-path.test.mjs` | 已覆盖 |
| 文件 | 非法字符映射后同本地名 | `renamed:false` 不产生任何日志项、不进完成清单；后续失败时其余项仍全量复原；无 pending | `832-middle-same-local-name-rollback.test.mjs` | 已覆盖 |
| 文件 | 同名冲突需去重 | 目标名由 `dedupeName` 唯一化；失败按实际落盘名逆序搬回，不按显示名重规划；无 pending | `832-name-order-atomic.test.mjs`、`832-name-order-renames-folder.test.mjs` | 已覆盖 |
| 文件 | 带 `.rot` 边车 | 主图与边车同组规划、同日志移动；失败成对复原，角度记录不改；无 pending | `832-name-order-renames-folder.test.mjs` | 已覆盖 |
| 包根 | 未配置 | 包根侧零文件系统调用，cwd 同名目录不动；图库仍按日志回滚；无 pending | `832-empty-package-root-ignores-cwd.test.mjs` | 已覆盖 |
| 包根 | 已配置不可访问 | 整批在预检处拒绝；图库、包根、库均不发生写入；无 pending | `832-package-root-rollback.test.mjs` 的不可访问对照 | 已覆盖 |
| 包根 | 平层 | 文件按原名/替换名入日志；失败按日志搬回；自建目标清空、预存目标保留；无 pending | `832-package-root-rollback.test.mjs` | 已覆盖 |
| 包根 | 多层 | 目录创建与文件搬移同日志；失败先子后父删除、先父后子重建；无残留 | `832-nested-package-target-cleanup.test.mjs` | 已覆盖 |
| 包根 | 预存同名 | 目标已占用在预检拒绝；预存空目录不清理；库/盘/包根原样；无 pending | `832-preexisting-package-target-root.test.mjs` | 已覆盖 |
| 包根 | `.mpkg` 与 `.bin` | 两类边车按独立文件入日志；失败按 `(from,to)` 逐字节复原；无 pending | `832-package-root-rollback.test.mjs`、`832-nested-package-target-cleanup.test.mjs` | 已覆盖 |
| 调度 | 生产默认 `setTimeout` | 批事务失败后不武装 `pendingRename`；等待重试窗口后库/盘仍一致 | `832-production-retry-consistency.test.mjs` | 已覆盖 |
| 调度 | no-op | 失败只返回错误，不排队；库/盘/包根按日志复原 | `832-missing-source.test.mjs` 等 11 条批路径用例 | 已覆盖 |
| 调度 | 失败后重试窗口内 | 单画师人工改名保留 591 重试；批路径无 pending；窗口内不得二次搬盘 | `832-production-retry-consistency.test.mjs`、`832-auto-rename-keeps-original-directory.test.mjs` | 已覆盖 |
| 中断时机 | 预检后 | 预检失败零操作日志；库/盘/包根原样；无 pending | `832-name-order-atomic.test.mjs` | 已覆盖 |
| 中断时机 | 首个搬完 | 已完成项按日志逆序撤销；后续项不执行；无 pending | `832-name-order-atomic.test.mjs`、`832-missing-source.test.mjs` | 已覆盖 |
| 中断时机 | 第二个搬盘前 | 第一个按日志撤销，第二个无日志；库/盘/包根原样；无 pending | `832-middle-same-local-name-rollback.test.mjs` | 已覆盖 |
| 中断时机 | 搬完删旧目录时 | 文件搬回、旧目录重建、新目录按创建日志逆序删除；库事务回滚；无 pending | `832-empty-first-directory-rollback.test.mjs`、`832-review-file-path.test.mjs` | 已覆盖 |
| 中断时机 | 写库时 | 文件与目录按日志复原，事务回滚使 `rel_path` 与文件 `rel_path` 同回旧值；无 pending | `832-review-file-path.test.mjs`、`832-name-order-atomic.test.mjs` | 已覆盖 |

矩阵结论：27/27 取值均有真实触发夹具或明确不可达边界；`结论=缺` 为 0。统一实现必须保持上表终态，不得以单点补丁改变任一格。

## 2. 统一模型（实现事实）

### 2.1 操作日志

一份 `operations` 数组是改名／合并／包根联动／目录清理的唯一事实。每项为 `{from,to,kind}`，`kind` 仅允许：

| kind | 正向含义 | 日志中的逆项 | 逆序执行 |
|---|---|---|---|
| `mkdir` | 建目标目录（含多层父目录、空目录、包根目标组） | `{from:目录,to:'',kind:'mkdir'}` | `rmdirSync`；非空/ENOENT/ENOTEMPTY 不伪报成功 |
| `rmdir` | 删除已搬空的旧目录或包源目录 | `{from:'',to:目录,kind:'rmdir'}` | `mkdirSync(recursive)` |
| `move` | 文件从 `from` 移到 `to` | `{from:to,to:from,kind:'move'}` | `renameSync` |
| `barrier` | 图库搬移与包根搬移的分界，不产生文件系统调用 | 同一项 | 跳过 |
| `noop` | 预检发现目录已不存在，正向未操作 | 同一项 | 跳过 |

权威实现：`src/server/library/rename-undo.js:7`（`UndoFailure`）、`:15`（逆类型）、`:27`（`applyOperation` 正向执行并追加逆项）、`:58`（`undoOperations` 唯一逆序执行器）、`:78`（`moveAll` 仅复用同一执行器）。

### 2.2 回滚算法

1. 预检先完成：目标占用、源目录缺失、包根可用性、文件/组重名规划都在任何 `applyOperation` 之前完成；预检失败时 `operations` 为空。
2. 每个实际文件系统操作成功后立即追加逆项；失败发生在操作中途则不追加该项，因此只回滚真正做过的操作。
3. 任何后续失败都调用 `undoOperations` 一次，逆序消费同一份日志，不按名字重新规划。
4. 图库文件、包根文件、目标目录创建、源目录删除共用这份日志；`barrier` 只表达分组边界，不引入第二套清理器。
5. 只有 `doRename` 返回 `renamed:true` 的项才进入 `applyNameOrderRenames` 的完成集合；`renamed:false` 不产生完成清单且不回滚。
6. `UndoFailure` 是回退失败的单一信号；直接领域调用原样上抛，HTTP 组合边界可收敛为可观察错误结果。

### 2.3 规划职责

- `src/server/library/rename-plan.js:20` 规划目标目录与一层子目录创建，全部返回 `mkdir` 操作描述；`:32` 规划组内文件与 `.rot` 边车改名，`:58` 按组汇总图库改名。
- `src/server/library/package-link.js:28` 只规划包根 `{moves,targetDirs,sourceDirs}`；未配置包根时循环为空，不产生任何包根文件系统调用；根重叠时跳过与图库同一实体的源目录；目标占用即 `package_target_exists`，不覆盖、不另起名。
- `src/server/library/renamer.js:60` 单次改名、`:124` 不排队单次入口、`:154` 批量名称序事务、`:186` 后台重试、`:226` 合并均消费同一份日志；`:318` 起统一收敛回退失败。
- `src/server/http/routes.js:100` 生产回调把名称序清单交给 `applyNameOrderRenames`，`:107` 将名称序写入与目录搬移包进同一事务，`:108` 只在确有名称变化时发面板事件。

## 3. 实现映射（每格 → 文件:行 → 用例名）

下表逐项引用 §1 的 27 格；`用例名`列给出文件名:行号，测试断言在对应用例内。

| # | 维度/取值 | 实现位置 | 用例名 |
|---|---|---|---|
| 1 | 目标目录·不存在 | `renamer.js:60` / `rename-plan.js:20` | `832-auto-rename-keeps-original-directory.test.mjs:20` |
| 2 | 目标目录·已存在占用 | `renamer.js:66` | `832-name-order-atomic.test.mjs:20`、`832-scenario-matrix.test.mjs:7` |
| 3 | 目标目录·批内重名 | `renamer.js:158` / `rename-undo.js:58` | `832-name-order-atomic.test.mjs:20`、`832-production-retry-consistency.test.mjs:14` |
| 4 | 目标目录·预存但不属本次 | `rename-undo.js:27` / `renamer.js:246` | `832-preexisting-package-target-root.test.mjs:27`、`832-empty-package-root-ignores-cwd.test.mjs:20`、`832-scenario-matrix.test.mjs:45` |
| 5 | 源目录·正常 | `renamer.js:60` / `rename-plan.js:58` | `832-auto-rename-keeps-original-directory.test.mjs:20`、`832-name-order-renames-folder.test.mjs:20` |
| 6 | 源目录·缺失 | `renamer.js:158` / `rename-undo.js:58` | `832-missing-source.test.mjs:20`、`832-review-file-path.test.mjs:20`、`832-production-retry-consistency.test.mjs:14` |
| 7 | 源目录·空 | `rename-plan.js:20` / `rename-undo.js:27` | `832-empty-first-directory-rollback.test.mjs:20` |
| 8 | 源目录·只有空子目录 | `rename-plan.js:20` / `rename-undo.js:27` | `832-empty-first-directory-rollback.test.mjs:20` |
| 9 | 源目录·含多层子目录 | `rename-plan.js:20` / `package-link.js:28` | `832-nested-package-target-cleanup.test.mjs:27`、`832-package-root-rollback.test.mjs:27` |
| 10 | 文件·正常 | `rename-plan.js:32` / `renamer.js:67` | `832-auto-rename-keeps-original-directory.test.mjs:20`、`832-review-file-path.test.mjs:20` |
| 11 | 文件·非法字符映射后同本地名 | `renamer.js:158` / `rename-undo.js:58` | `832-middle-same-local-name-rollback.test.mjs:24` |
| 12 | 文件·同名冲突需去重 | `rename-plan.js:32` / `renamer.js:277` | `832-name-order-atomic.test.mjs:20`、`832-name-order-renames-folder.test.mjs:20` |
| 13 | 文件·带 `.rot` 边车 | `rename-plan.js:32` | `832-name-order-renames-folder.test.mjs:20` |
| 14 | 包根·未配置 | `package-link.js:33` / `renamer.js:76` | `832-empty-package-root-ignores-cwd.test.mjs:20` |
| 15 | 包根·已配置不可访问 | `package-link.js:33` | `519-package-rename-link.test.js:52` |
| 16 | 包根·平层 | `package-link.js:44` / `rename-undo.js:27` | `832-package-root-rollback.test.mjs:27`、`519-package-rename-link.test.js:30` |
| 17 | 包根·多层 | `package-link.js:30` / `renamer.js:296` | `832-nested-package-target-cleanup.test.mjs:27` |
| 18 | 包根·预存同名 | `package-link.js:41` / `renamer.js:230` | `832-preexisting-package-target-root.test.mjs:27`、`832-scenario-matrix.test.mjs:25` |
| 19 | 包根·`.mpkg` 与 `.bin` | `package-link.js:28` / `rename-undo.js:27` | `832-package-root-rollback.test.mjs:27`、`832-nested-package-target-cleanup.test.mjs:27`、`519-package-rename-link.test.js:30` |
| 20 | 调度·生产默认 `setTimeout` | `renamer.js:43` / `http/routes.js:100` | `832-production-retry-consistency.test.mjs:14` |
| 21 | 调度·no-op | `renamer.js:128` / `renamer.js:158` | `832-missing-source.test.mjs:20` 等批路径用例 |
| 22 | 调度·失败后重试窗口内 | `renamer.js:128` / `renamer.js:190` | `832-production-retry-consistency.test.mjs:14`、`832-auto-rename-keeps-original-directory.test.mjs:20` |
| 23 | 中断·预检后 | `renamer.js:66` / `package-link.js:33` | `832-name-order-atomic.test.mjs:20` |
| 24 | 中断·首个搬完 | `renamer.js:67` / `rename-undo.js:58` | `832-name-order-atomic.test.mjs:20`、`832-missing-source.test.mjs:20` |
| 25 | 中断·第二个搬盘前 | `renamer.js:158` / `rename-undo.js:58` | `832-middle-same-local-name-rollback.test.mjs:24` |
| 26 | 中断·搬完删旧目录时 | `rename-undo.js:27` / `renamer.js:82` | `832-empty-first-directory-rollback.test.mjs:20`、`832-review-file-path.test.mjs:20` |
| 27 | 中断·写库时 | `renamer.js:96` / `http/routes.js:107` | `832-review-file-path.test.mjs:20`、`832-name-order-atomic.test.mjs:20` |

既有 12 条 `832-*.test.mjs` 全部保留；新增 `tests/unit/b12/832-scenario-matrix.test.mjs` 三条只补矩阵中原本靠间接夹具覆盖的边界。相关领域回归：`renamer-core.test.js:9/53/85/110/131/150/175/190`、`renamer-rollback-undo.test.js:9/38`、`renamer-rollback-terminal.test.js:9/54/110/163`、`renamer-rollback-unique.test.js:40/62/90/123/181`、`renamer-subdir.test.js:9/29/55/87/113/148`、`renamer-removal.test.js:9/76`、`519-package-rename-link.test.js:30/52/67/81/95`。

## 4. 945 过期 `@state-holder` 处置

r13 一审 F-03 指向 `src/server/http/routes.js:120–123` 的 `archived-review` 标注；复查节流的真实持有者已迁至 `src/server/account-health/routes.js:20`，本组合只把 `reviewPublish` 注入健康域，不再持有该时间戳。处置：删除 `http/routes.js` 中过期 `@state-holder` 注释及其相邻的旧归属说明，不在该文件引入任何新状态；健康域登记保持不变。

## 5. 技术出口表

| 出口 | 命令 / 实际输出 | 结果 |
|---|---|---|
| 矩阵与定向回归 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-core.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-rollback-terminal.test.js tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js tests/integration/library/renamer-removal.test.js tests/integration/migration/519-package-rename-link.test.js` → `1..49 / # pass 49 / # fail 0` | PASS |
| B12 范围 | `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` → `1..68 / # pass 68 / # fail 0`；输出 `D:/tmp/b12-832-b12scope.tap` | PASS |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap`，输出 `D:/tmp/b12-832-matrix-full.tap`，末 12 行：`1..2312 / # tests 2312 / # suites 0 / # pass 2311 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 392512.0692` | PASS |
| 构建 | PowerShell 禁止 `npm.ps1`，改用同一脚本体 `cmd.exe /c 'node_modules\.bin\vite.cmd build'` → `✓ built in 26.08s`、`EXIT=0`；输出 `D:/tmp/b12-832-build.log` | PASS |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') -and $_.Length -gt 20000 }` → `COUNT=0` | PASS |
| 四校验器 | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1761` | PASS |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-832-matrix-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20 out=../../../tmp/b12-832-matrix-contract.json` | PASS |

`git diff --stat` 实际输出（矩阵文档为未跟踪新文件，故不在 diff stat 内）：

```text
 src/server/http/routes.js                          |  42 +++-
 src/server/library/package-link.js                 |  26 +-
 src/server/library/rename-plan.js                  |  13 +-
 src/server/library/rename-undo.js                  |  89 ++++++--
 src/server/library/renamer.js                      | 279 +++++++++++++--------
 tests/integration/library/renamer-rollback-unique.test.js |   6 +-
 6 files changed, 292 insertions(+), 163 deletions(-)
```

未跟踪新增文件：`artifacts/B12/m2-832-matrix.md`、`tests/unit/b12/832-scenario-matrix.test.mjs`（后者 `63` 行，新增 3 条矩阵边界用例）。

## 6. 最高要求五条逐条表态

1. **功能完整（可运行证据）**：§1 的 27 格全部由真实夹具或明确不可达边界覆盖，§3 给出逐格实现位置与用例名；运行证据为本文件 §5 的命令与实测输出：定向 49/49、B12 范围 68/68、串行全量 2311/0。账目由主控回填。
2. **模块化（逐子条）**：依赖接口不依赖实现——依赖保持 `routes → renamer → plan/package-link/undo` 单向，`rename-undo.js` 只接注入的 `fsOps`，不反向依赖 `renamer.js`；单一职责——规划函数只产出计划、日志执行器只执行和回滚、事务只在组合边界；组合优先于继承——本次无新增 `extends`，复用均为函数注入和组合根装配；状态纪律——无新增 `@state-holder`，过期 `archived-review` 标注已删除，快照 `state=20`；单文件上限——12 后缀 `COUNT=0`。
3. **禁止补丁套补丁**：搬移、包根、目录创建/删除、批内回滚与合并回滚统一为一份 `operations` 与一个 `undoOperations`，没有按名字重规划的第二套回滚，也没有覆写或兼容层。
4. **禁止给不存在的东西加判定、校验（无不可达分支/多余公开面）**：预检只检查真实调用方会遇到的目标占用、源缺失、包根不可用与同名冲突；`barrier`/`noop` 只表示日志分组或未操作，不新增公开职责；`renameArtistFolderOnce` 是生产回调的真实调用点，不是预留面；测试夹具只替换已有 `fs.rmdirSync` 与 repo 方法，产品代码无测试开关。
5. **必须留下良好的修改空间（单一表示）**：日志结构、逆序执行器、路径规划、上层事务边界分处四个已有职责文件；新增场景只需追加日志项规划与对应矩阵用例，无需改回滚器；同一事实只存在操作日志和由它生成的逆项中，不在多处重复表示。

seq=1/1 gate=PASS
