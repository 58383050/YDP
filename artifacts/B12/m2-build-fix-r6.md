判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

BATCH=B12；SEQ=832,945；本轮关闭 `artifacts/B12/review/m2-r5-first.md` 的 F-01，并处理 W-03／W-05／W-06。

## §1 F-01 · 832 生产重试破坏库／盘一致

**选择 A。** 理由：失败即整批回滚已经由 `withTransaction` 承担，若再让批内单画师失败武装 `pendingRename`，等于在事务外保留一个按已回滚事实工作的第二权威；B 方案需要在回滚时取消或重写任务，任务状态会跨两个职责边界，属于补丁套补丁。A 方案在职责边界上切开：单画师人工改名仍保留 591 的后台重试，批量名称序改名只调用不武装重试的单次边界，事务回滚后没有异构事实残留。

落点：`src/server/library/renamer.js:131-169` 把 `renameArtistFolder` 拆成「失败登记重试」与 `renameArtistFolderOnce`（`:143`，失败只返回 `continueOnOldDir:true`）；`:173` 的 `applyNameOrderRenames` 仍只负责批内成功项逆序收复。`src/server/http/routes.js:97-109` 的批事务唯一调用方改传 `renameArtistFolderOnce`。

新增生产调度反例：`tests/unit/b12/832-production-retry-consistency.test.mjs:14`。不传 `schedule`；第二个画师旧目录缺失使保存抛 `ENOENT`，立即重建旧目录，等 150 ms 后断言 `currentName`、`artist_folder.rel_path`、磁盘目录三者一致，且 `pending=null`。

红态（`D:/tmp/b12-r6-f01-red.tap`）：

```
not ok 1 - 832 生产调度下批内改名失败回滚后不得由后台重试破坏库盘一致
secondName: 'other-old', secondFolder: 'free-target'
dirs: ['free-target', '旧名'], oldExists: false, newExists: true
# tests 1 / # pass 0 / # fail 1
```

绿态（`D:/tmp/b12-r6-f01-green.tap`）：

```
ok 1 - 832 生产调度下批内改名失败回滚后不得由后台重试破坏库盘一致
1..1
# tests 1 / # pass 1 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0
```

相邻回归：`832-missing-source`（标题已按 W-01 修正，内容未动）、`832-name-order-atomic`、`832-name-order-renames-folder` 与 library 改名/重试/移除用例在定向 23 项中全绿。单画师 591 后台重试仍由 `renameArtistFolder` 承担，没有退化成「完全没有重试」。

W-08 崩溃窗口：批内仍是「逐项搬盘 + 外层事务回滚 + 已成功项按旧名逆序收复」。本轮未改变崩溃窗口的形状；唯一的改变是失败后不再武装后台重试，因此不会在崩溃/回滚后再多出一个跨职责的搬盘来源。该风险仍无用例覆盖，按一审裁定保留为未证实 WARNING，不借本轮扩成实现项。

## §2 W-03 · 945 前后端复查资格不同源

`src/web/artist-panel/SourceManagerModal.vue:137-139` 删除 `account.health === undefined ||` 分支，只保留 `account.health?.state === 'disabled'`，与 `src/server/http/routes.js:202` 的后端资格同源。`tests/unit/b12/945-ui-review-entry.test.mjs:28,47` 的归档与待归档夹具分别补 `health: { state: 'disabled' }` 与 `health: { state: 'active' }`。真实面板探针 `945-real-panel.test.mjs` 仍输出 `94501 ... review:1 displayed:'已归档'`、`94502 ... review:0`，功能断言不变。

## §3 W-05 · 无可调用方的默认参数与返回值

`src/server/library/renamer.js:173` 的 `applyNameOrderRenames(renames, renameArtist, oldNames)` 删除默认参数；唯一调用方 `src/server/http/routes.js:102-107` 始终显式传第三参。删除 `commitRenames` 的 `renamed` 累加与返回，`withTransaction` 调用方原本忽略该值；没有新增替代公开面。

## §4 W-06 · `transfer` 覆盖与 `stop()` 的生命周期结论

**保留 `transfer` 注入**：它是 `createDownloadWorker` 的真实依赖注入点，生产装配取 `createHttpTransfer`，测试以同一函数签名注入稳定字节源；移除它会把网络通道写死进工厂，违反「依赖接口不依赖实现」，也不利于领域脱离真实出网测试。`src/server/download/domain.js:30,99-105` 保持该覆盖面。

**保留 `stop()` 但收紧职责**：探针构造了两个生产下载域实例，`stop()` 清 `deferred` 定时器与本实例的 `timers`（`:142-147`），这是实例生命周期职责，不是「测试方便」的额外业务判定。充分证据是移除后 `907-restart-force.test.mjs` 在测试结束后出现后台定时器写已关闭数据库：`Error: database is not open`。本轮没有在组合根 `src/server/wiring/download-domain.js` 暴露 `stop`，也没有新增清理注册表；只有直接构造第二实例的探针持有并清理自己的实例。`onStop`（`:33`）是可选生命周期回调，默认空实现，生产路径不传，不是为未来假设预留的业务分支。

## §5 报告纪律

- W-01：`tests/unit/b12/832-missing-source.test.mjs:20` 标题改为「第二个旧目录缺失：整批回滚，库与磁盘一致」，断言与流程未改；当前 SHA-256 `200B92A0BDEAB0E674175A15A524D5D6BAB7D2B03CD82062ED441C91076A8BE6`，r4 原件 SHA-256 `7BFEF9D52CDFED39EF0FD594DDB07EF2A3FB1A03B2A3BD9FA2A4BC3F381049BA`，差异仅标题一行。
- W-02：`tests/integration/b12/907-restart-force.test.mjs` 当前 SHA-256 `B72CA99733B59CFD3A5A104EA423F2072C263CE849BF65C0DF50306857344D7A`；r5 报告写的 `C5A5E79B8CF4…` 已过期。当前文件相对 r4 原件新增 `transfer: stableTransfer` 与 `domain.stop()/restarted.stop()` 清理；业务断言 `tasks=2`、`originalIntact` 未变。本轮不再称「原样复制」。r4 原件路径 `D:/tmp/b12-m2-r4-second/variant/907-restart-force.test.mjs` 当前不存在，无法逐字节 diff，差异说明以 r5 一审 W-02 记载为准。
- 其它引用探针当前 SHA-256：`945-real-panel.test.mjs` = `2BE4F48CC9D7A0E01014C9EC66C65AFB482FB72451564068697678525AEF609C`（与 r5 报告一致）；新增 `832-production-retry-consistency.test.mjs` = `B5F5CC0C1625100F2EE556AEE02A068774889DB76476640557640EC15D5FC3F7`（r4 中不存在）；改动后的 `945-ui-review-entry.test.mjs` = `295ED36EDF9998D815A59E20E087777F39828D92018D94B05840BC26990CAC45`（相对 r4 仅两条夹具各补一个 health 字段）。

## §6 技术出口

| # | 命令 | 实际结果 |
|---:|---|---|
| 1 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-production-retry-consistency.test.mjs` | 红 `# fail 1` → 绿 `# tests 1 / # pass 1 / # fail 0` |
| 2 | B12 全部 `tests/unit/b12/**`、`tests/integration/b12/**` | `D:/tmp/b12-r6-b12.tap`：`1..53 / # tests 53 / # pass 53 / # fail 0`，exit 0 |
| 3 | `node --test --test-concurrency=1 --test-reporter=tap` → `D:/tmp/b12-r6-full-final.tap` | exit 0；末 12 行：`1..2297 / # tests 2297 / # suites 0 / # pass 2296 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 355768.109` |
| 4a | `npm.cmd run build` | exit 0，`✓ built in 17.09s`；Vite chunk >500 kB 提示为既有构建产物警告 |
| 4b | 12 个代码后缀 `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SCANNED=1238 CODE_COUNT=0 MAX=19912` |
| 4c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`；`PASS ZERO-READER keys=1758` |
| 5 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r6-contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/2 missing=0 state=20` |
| 补验 | W-06 收窄后的 907 链路 | `D:/tmp/b12-r6-w06-final.tap`：`# tests 5 / # pass 5 / # fail 0` |

第 §6 第 3 行的全量是在最终代码字节上重跑的结果；收窄 W-06 组合根接线后另用上表补验行覆盖 907 与相关下载入口。

## §7 最高要求第 2—5 项表态

- **第 2 项**：未新增 `extends`；`renameArtistFolderOnce` 是职责边界拆分（重试与单次搬盘共灭问题分开），批事务仍只依赖改名器的导出函数签名；没有新增模块级可变状态，既有 `@state-holder archived-review` 仍在原组合闭包；12 后缀单文件 `CODE_COUNT=0`。
- **第 3 项**：没有覆写、兼容层或后置迁移；832 只有批事务一个权威回滚点，945 前后端同读 health disabled，W-05 删除无调用方默认面而不是新增 wrapper。
- **第 4 项**：删除 W-03 不可达分支与 W-05 默认值/返回值；`onStop` 是实例停止时的可选生命周期回调且生产调用方不传，不作为业务不变量校验；没有不可达业务分支。
- **第 5 项**：W-01 只改标题不改内容；夹具只补真实生产必有的 health 字段；W-06 保留既有注入点并收紧到实例生命周期，未把同一停止事实复制到组合根公开面。

seq=2/2 gate=PASS
