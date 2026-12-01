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

BATCH=B12；SEQ=832,907,945；本轮关闭 `artifacts/B12/review/m2-r6-second.md` 的 F-01／F-03／F-04。账目由主控回填。

## §1 F-01 · 832 批量回滚后已登记原图路径失效

**二审实测引用**：`artifacts/B12/review/m2-r6-second.md` F-01 记录 `D:/tmp/b12-m2-r6-independent/probe` 的 `direct-832.tap` 输出 `diskAtRecordedPath=false`、`not ok 1 / # fail 1`；库仍指向 `旧名/144510338 p0.jpg`，磁盘只有 `144510338 p0 旧名.jpg`。

**根因**：`applyNameOrderRenames` 对已成功项以旧目录名再调 `doRename`；`rename-plan.js:23–35` 与 `naming.js:156–185` 会按当前身份重新规划文件名，回滚不是原 moves 的逆操作。

**改动文件:行**：`src/server/library/renamer.js:112–118` 的 `doRename` 成功结果带出本次实际 `moves`、来源目录与目标目录；`:180–212` 的 `applyNameOrderRenames` 只按这些原 moves 逆序复原文件、目录和库内 rel_path，不再调用 `doRename` 二次规划；`src/web/artist-panel/SourceManagerModal.vue` 不涉及；`src/server/http/routes.js:97–109` 原批事务调用边界不变。测试落 `tests/unit/b12/832-review-file-path.test.mjs:20`。

**红态**：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-review-file-path.test.mjs`，`D:/tmp/b12-r7-832-red.tap`：

```
# {"error":"ENOENT...other-old","recordedPath":"旧名/144510338 p0.jpg","diskAtRecordedPath":false,"filesAfter":["144510338 p0 旧名.jpg"]}
not ok 1 - 832 两画师同批改名时第二个旧目录缺失：整批回滚，库与磁盘一致
# tests 1 / # pass 0 / # fail 1
```

**绿态**：同一命令转绿，`D:/tmp/b12-r7-832-green.tap`：

```
# {"error":"ENOENT...other-old","recordedPath":"旧名/144510338 p0.jpg","diskAtRecordedPath":true,"filesAfter":["144510338 p0.jpg"]}
ok 1 - 832 两画师同批改名时第二个旧目录缺失：整批回滚，库与磁盘一致
# tests 1 / # pass 1 / # fail 0
```

二审原探针在 `D:/tmp/b12-m2-r6-independent/probe` 复跑，先贴其历史红态 `direct-832.tap`（`diskAtRecordedPath=false`），再用本轮 `renamer.js` 与探针用例覆盖到同一探针目录后转绿，`D:/tmp/b12-r7-832-probe-green.tap` 末行 `# fail 0`。

**反证点**：目标占用、旧目录缺失、生产默认调度三条既有反例保持绿：`832-name-order-atomic`、`832-missing-source`、`832-production-retry-consistency` 在 `D:/tmp/b12-r7-focused.tap` 的 16/16 中通过；改名器既有回退语义 `tests/integration/library/renamer-rollback-unique.test.js`、`renamer-rollback-undo.test.js`、`renamer-rollback-terminal.test.js` 在 `D:/tmp/b12-r7-renamer-regression.tap` 为 11/11 通过。

## §2 F-03 · 907 下载域 `onStop` 无提供方

**二审实测引用**：`artifacts/B12/review/m2-r6-second.md` F-03 记录 `rg -n -w onStop src tests` 仅命中 `domain.js:33` 默认值与 `:146` 调用，1 个生产装配点和 3 个测试装配点均未传回调。

**根因**：实例 `stop()` 的定时器拆除职责被附挂一个没有真实提供方的可选生命周期回调，违反最高要求第 4 项。

**改动文件:行**：`src/server/download/domain.js:20–33` 删除 `onStop` 参数，`:141–145` 的 `stop()` 只调用 `deferred.stop()`、清除并清空本实例定时器；没有新增替代公开面。

**红态（实存公共面）**：整改前 `rg -n -w onStop src tests` 输出 `src/server/download/domain.js:33: onStop = () => {},` 与 `src/server/download/domain.js:146: onStop();`，exit 0。二审该条为结构判定，无独立运行型探针。

**绿态**：整改后同一命令 `rg -n -w onStop src tests` 零命中，exit 1；`907-restart-force`、`907-deferred-force`、`907-manual-redownload-existing`、`907-ui-redownload-entry` 在 `D:/tmp/b12-r7-focused.tap` 全绿。

**反证点**：没有把 `stop()` 从实例删除，也没有把清理责任转嫁给组合根；`907-restart-force.test.mjs` 仍真实构造第二个下载域实例并调用 `stop()` 清理定时器，证明保留的生命周期职责有真实调用方。

## §3 F-04 · 945 待确认分支遮住人工停用的复查入口

**二审实测引用**：`artifacts/B12/review/m2-r6-second.md` F-04 记录 `direct-945.tap` 输出 `identity=pending_archive health=disabled review=0`，同账号后端复查 HTTP 200、`checked=1 restored=1`。

**根因**：`SourceManagerModal.vue` 把 `pending_archive` 的「恢复」与 `isReviewable(account)` 的「复查恢复」放在同一组 `v-if / v-else-if` 互斥链中，身份待确认先命中，健康 `disabled` 的复查入口被遮蔽。

**改动文件:行**：`src/web/artist-panel/SourceManagerModal.vue:37–50` 将复查按钮改为独立 `v-if="isReviewable(account)"`，恢复按钮仍仅在 `account.status === 'pending_archive'` 时出现；`:133–139` 的显示文案与资格判定保持同源。测试落 `tests/integration/b12/945-review-pending-disabled.test.mjs:26`。

**红态**：`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-review-pending-disabled.test.mjs`，`D:/tmp/b12-r7-945-red.tap`：

```
# {"94501":{"identity":"pending_archive","health":"disabled","restore":1,"review":0},"94502":{"identity":"active","health":"active","restore":0,"review":0}}
not ok 1 - 945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查
review: 0 !== 1
```

**绿态**：同一命令转绿，`D:/tmp/b12-r7-945-green.tap`：

```
# {"94501":{"identity":"pending_archive","health":"disabled","restore":1,"review":1},"94502":{"identity":"active","health":"active","restore":0,"review":0}}
ok 1 - 945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查
# tests 1 / # pass 1 / # fail 0
```

二审原探针在 `D:/tmp/b12-m2-r6-independent/probe` 复跑，先贴其历史红态 `direct-945.tap`（`review=0`），再用本轮 `SourceManagerModal.vue` 与探针用例覆盖到同一探针目录后转绿，`D:/tmp/b12-r7-945-probe-green.tap` 末行 `# fail 0`。

**反证点**：`945-real-panel`、`945-archived-account-review`、`945-ui-review-entry` 在 `D:/tmp/b12-r7-focused.tap` 保持绿；永久注销账号 `archived + health active` 在探针中仍 `review=0`；待归档确认但健康非 `disabled` 的既有用例仍只显示恢复入口。

## §4 技术出口

| # | 命令 | 实际结果 |
|---:|---|---|
| 1 | 三条二审探针复跑 | 832 历史红 `diskAtRecordedPath=false` → 绿 `true`；945 历史红 `review=0` → 绿 `review=1`；907 二审结构探针 `rg -n -w onStop src tests` 由两处命中 → 零命中 exit 1；详细见 §1—§3 |
| 2 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/** tests/integration/b12/**` | `D:/tmp/b12-r7-b12.tap`：`1..55 / # tests 55 / # pass 55 / # fail 0`，exit 0 |
| 3 | `node --test --test-concurrency=1 --test-reporter=tap` → `D:/tmp/b12-r7-full.tap` | exit 0；末 12 行：`1..2299 / # tests 2299 / # suites 0 / # pass 2298 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 342459.9134` |
| 4a | `npm.cmd run build` | exit 0；`✓ built in 16.75s`，Vite >500 kB 为既有非阻断提示 |
| 4b | 12 后缀 `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SCANNED=1278 CODE_COUNT=0` |
| 4c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1758` |
| 5 | `node tools/export-contract.mjs --seqs 832,907,945 --out D:/tmp/b12-r7-contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/3 missing=0 state=20` |

## §5 最高要求第 2—5 项表态

- **第 2 项**：未新增 `extends`，未新增模块级可变状态；832 只把 `doRename` 已产生的 moves/sourceDirs/targetDir 沿原调用链返回给唯一编排方，依赖方向不变；945 仍只用 SFC 自身 `isReviewable` 判定；12 后缀单文件 `CODE_COUNT=0`。
- **第 3 项**：832 的回滚只有原 moves 逆序复原一个权威实现，删除了按旧名二次 `doRename` 的第二条路径；没有覆写、兼容层或后置迁移。907 直接删除死参数，不开替代通道。
- **第 4 项**：907 删除零提供方 `onStop`，`stop()` 的每个保留动作都有真实调用方；945 没有为不存在的状态增加判定，恢复与复查分别由已存在的身份和健康事实驱动。
- **第 5 项**：三条改动都落在既有职责边界；没有复制状态，没有把同一事实分散到多处；同一事实（文件新名、目录、库 rel_path）只在 `doRename` 成功结果里产生一次并供回滚复用。

seq=3/3 gate=PASS
