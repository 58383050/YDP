M2_R6_FIRST: PASS

# B12 M2 r6 一审增量（F-01 闭合 + 三条可删面处置）

范围：只判 `artifacts/B12/review/m2-r5-first.md` 的 F-01（832 生产重试路径）与
W-03／W-05／W-06，以及报告纪律 W-02；832／945 的直接消费方（`tests/unit/b12/**`、
`tests/integration/b12/**`、907 链路）只做联动回归，不重开 M1 与其它 seq。
判据＝项目最高要求五项（`AGENTS.md`「最高要求」原文）；结论以本轮独立实测为准。

## 1. 逐条判定

| 项 | 对象 | 判定 | 依据 |
|---|---|---|---|
| F-01 | 832 生产调度重试 | **已闭合** | 批事务唯一调用方改走不武装重试的 `renameArtistFolderOnce`；独立红/绿对照证明修复而非探针放水。见 §2。 |
| W-03 | 945 前后端复查资格 | **已闭合** | `health === undefined` 分支已删，前后端同读 health `disabled`；夹具补 `health`。见 §3。 |
| W-05 | `applyNameOrderRenames` 可删面 | **已闭合** | 默认参数与 `renamed` 返回值已删；唯一调用方显式传第三参。见 §4。 |
| W-06 | `transfer`／`stop()` 保留理由 | **成立（保留）** | `transfer` 是真实依赖注入点；`stop()` 是实例级定时器拆除，组合根未新增公开面。残留 `onStop` 零调用方另记 WARNING。见 §5。 |
| W-02 | 报告纪律 | **已闭合** | r6 给出当前 SHA-256、不再声称「原样复制」；五个哈希逐一复算一致。见 §6。 |

## 2. F-01 · 832 生产调度反例（独立复跑）

### 2.1 绿态：当前候选，生产默认调度（不注入 `schedule`）

命令：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-production-retry-consistency.test.mjs`

末行：`# tests 1 / # pass 1 / # fail 0 / # skipped 0`，exit 0。

该用例（`tests/unit/b12/832-production-retry-consistency.test.mjs:14-108`）走真实
`createRoutes` → `onNameOrder` → `withTransaction` → `applyNameOrderRenames` → `renameArtistFolderOnce`，
`createLibraryServices`（`:30`）不传 `schedule`，即 `renamer.js:30` 的默认 `setTimeout(fn,0)`。
失败后重建旧目录并等 150 ms，断言（`:98-107`）：

- `currentName(second)='other-old'`；
- `artist_folder.rel_path='other-old'`；
- 磁盘 `dirs=['other-old','旧名']`、`oldExists=true`、`newExists=false`；
- `pending=null`。

三种事实一致、`pending` 为空，满足本轮 F-01 的验收口径。

### 2.2 红态：把同一场景接回 r6 前的 `renameArtistFolder`（独立构造，非改仓库）

为证明绿态来自修复而非探针放水，我在 `%TEMP%\b12-r6-f01-red-repro.mjs` 里用**同一夹具**、
同一 `createPriorityResolver`，只把注入的改名函数换回 `renameArtistFolder`（r6 前路径），实测：

```
{"error":"ENOENT: no such file or directory, scandir '...\\other-old'",
 "secondName":"other-old","secondFolder":"free-target",
 "dirs":["free-target","旧名"],"pending":null}
```

即旧路径下后台重试把目录搬到 `free-target`，而库名仍是 `other-old`——正是 r5 §3.2 的失败形态，
且与 r6 报告红态逐字段一致。结论：绿态确由 `renameArtistFolderOnce` 切断，探针有区分力。

### 2.3 是否切在职责边界而非新增旁路

- `src/server/library/renamer.js:143-169` 的 `renameArtistFolderOnce`＝**单次搬盘**（校验→gate→`doRename`），
  失败只返回 `{ok:false, continueOnOldDir:true}`，不登记重试；
- `:131-139` 的 `renameArtistFolder`＝单次搬盘 + 失败登记 `pendingRename` + 调度重试，
  即「591 单画师后台重试」仍只此一处；两者是**组合**关系（前者被后者调用），不是复制业务逻辑；
- `:173-196` 的 `applyNameOrderRenames` 只负责批内成功项按旧名逆序收复，回滚仍由
  `routes.js:109` 的 `withTransaction` 单一权威承担；
- `src/server/http/routes.js:102-106` 是 `applyNameOrderRenames` 的唯一生产调用方，显式注入
  `renameArtistFolderOnce`，未新增第二条改名实现、未新增模块级可变状态。

因此选择 A 切在「重试」与「单次搬盘」的职责边界上，不是旁路或兼容层（最高要求 3）。

## 3. W-03 · 945 前后端资格同源

- `src/web/artist-panel/SourceManagerModal.vue:137-139` 现为
  `return account.health?.state === 'disabled';`；grep `health === undefined` 于该文件 **0 命中**（exit 1）。
- 后端单账号复查 `src/server/http/routes.js:200`
  `health.repo.getRecord(accountId).state !== 'disabled'` 直接返回 `{checked:0,restored:0}`；
  批量复查 `manualDisabledAccounts()`（`:125-134`）同样按 `state === 'disabled'` 过滤——前后端同源。
- 生产读面 `src/server/artist-panel/query.js:41-52` 在 `health !== null` 时给每个账号附
  `health:{state,faults}`，而 `routes.js:217` 恒传 `health.repo`，故 `undefined` 分支在生产不可达，删除正确。
- 夹具：`tests/unit/b12/945-ui-review-entry.test.mjs:28` 归档账号补 `health:{state:'disabled'}`、
  `:48` 待归档账号补 `health:{state:'active'}`；该组件只读 `health.state`（全文仅 `:138` 一处），
  未再固化生产不存在的形状。

联动：`945-ui-review-entry` `# tests 2 / # pass 2 / # fail 0`；`945-real-panel` `# tests 1 / # pass 1 / # fail 0`，
探针输出
`{"94501":{identity:active,health:disabled,review:1,displayed:"已归档"},"94502":{identity:archived,health:active,review:0,...},"94503":{...review:0},"94504":{identity:archived,health:disabled,review:1,...}}`，
与 r5 功能结论一致。

## 4. W-05 · 无可调用方的默认参数与返回值

- `src/server/library/renamer.js:173` 签名为 `applyNameOrderRenames(renames, renameArtist, oldNames)`，
  无默认值；grep `oldNames = renames` **0 命中**。
- `renamer.js`／`routes.js` 中 `renamed` 仅剩 `doRename` 的结果字段（`:56`、`:110`），
  `commitRenames` 已无 `renamed` 累加与返回（`routes.js:97-109` 无 `return`）。
- 唯一调用方 `routes.js:102-106` 显式传第三参
  `folderRenames.map(({artistId}) => library.repo.getFolder(artistId)?.rel_path)`；
  grep `applyNameOrderRenames` 在 `tests/` **0 命中**，不存在漏传第三参的调用。

## 5. W-06 · `transfer`／`stop()` 保留理由

- `transfer`：`src/server/download/domain.js:30` 的 `transfer: transferOverride` 是
  `createDownloadWorker` 的真实注入点（`:100-106` 生产默认 `createHttpTransfer`，测试注入稳定字节源）。
  移除会把网络通道写死进工厂，违反「依赖接口不依赖实现」；保留成立。
- `stop()`：`domain.js:142-147` 只清本实例 `deferred` 定时器与本地 `timers`，属实例生命周期；
  `src/server/wiring/download-domain.js:52-60` 的返回面**不含** `stop`／`transfer`／`onStop`，
  组合根未新增公开面，生产退出走 `lifecycle/routes.js:64` 的 `process.exit(0)`，不依赖该清理。
  保留理由成立。
- 残留（WARNING，不阻断）：`domain.js:33` 的 `onStop = () => {}` 与 `:146` 的 `onStop()` 在
  `src`＋`tests` 全仓 **0 个调用方**（grep `onStop` 仅这两行）。这是 r5/r6 新增的可删面，
  r6 §4「不是为未来假设预留」与零调用方事实不符；建议删除参数与调用（`stop()` 只清定时器即可），
  或按真实消费者接线后再保留。属最高要求 4，按本链对 W-03／W-05 的同一口径记 WARNING。

## 6. W-02 · 报告纪律与哈希复核

r6 已给出当前 SHA-256 且明写「本轮不再称原样复制」（`m2-build-fix-r6.md:62-64`）。逐文件复算：

| 文件 | r6 声明 | 实测 | 一致 |
|---|---|---|---|
| `832-missing-source.test.mjs` | `200B92A0…BE6` | `200B92A0BDEAB0E674175A15A524D5D6BAB7D2B03CD82062ED441C91076A8BE6` | 是 |
| `907-restart-force.test.mjs` | `B72CA997…D7A` | `B72CA99733B59CFD3A5A104EA423F2072C263CE849BF65C0DF50306857344D7A` | 是 |
| `945-real-panel.test.mjs` | `2BE4F48C…09C` | `2BE4F48CC9D7A0E01014C9EC66C65AFB482FB72451564068697678525AEF609C` | 是 |
| `832-production-retry-consistency.test.mjs` | `B5F5CC0C…3F7` | `B5F5CC0C1625100F2EE556AEE02A068774889DB76476640557640EC15D5FC3F7` | 是 |
| `945-ui-review-entry.test.mjs` | `295ED36E…C45` | `295ED36EDF9998D815A59E20E087777F39828D92018D94B05840BC26990CAC45` | 是 |

`832-missing-source.test.mjs:20` 标题已改为「第二个旧目录缺失：整批回滚，库与磁盘一致」，断言未动。

## 7. 独立验证

### 7.1 生产调度反例单跑

`832-production-retry-consistency.test.mjs`：`# tests 1 / # pass 1 / # fail 0`，exit 0（§2.1）。

### 7.2 B12 全域

命令：`node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.mjs" "tests/integration/b12/**/*.test.mjs"`

```
1..53
# tests 53
# pass 53
# fail 0
# skipped 0
# duration_ms 32088.19
```

exit 0。832 四支直接消费方单跑：`# tests 4 / # pass 4 / # fail 0`。

### 7.3 串行全量

`node --test --test-concurrency=1 --test-reporter=tap` → `%TEMP%\b12-r6-review-full.tap`，末 12 行：

```
1..2297
# tests 2297
# suites 0
# pass 2296
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 345899.1424
```

exit 0。

### 7.4 构建、体积、四校验器、归属快照

| 项 | 命令 | 结果 |
|---|---|---|
| build | `npm.cmd run build` | exit 0；`✓ built in 16.63s`（chunk >500 kB 为既有 Vite 告警） |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse` 按后缀筛选 | `SCANNED=1238 CODE_COUNT=0 MAX=19912`；>20000 B 仅 `pinyin-table.json`／`tag-cn.json` 两个数据文件，不在后缀内 |
| batch-plan | `node tools/verify-batch-plan.mjs` | exit 0；`PASS V1–V7` |
| schedule | `node tools/verify-schedule.mjs` | exit 0；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| batch-table B12 | `node tools/verify-batch-table.mjs B12` | exit 0；`统计：已实现 148 / 待依赖 3 / 未实现 11`；`PASS BATCH-TABLE B12` |
| readers | `node tools/verify-readers.mjs` | exit 0；`PASS ZERO-READER keys=1758` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out %TEMP%\…` | exit 0；`SNAPSHOT modules=434 seq=251/2 missing=0 state=20` |

### 7.5 grep 反证（r6 声称已删除的两处）

- `rg "health === undefined" src/web/artist-panel/SourceManagerModal.vue` → 0 命中（exit 1）。
- `rg "oldNames = renames|renamed" src/server/library/renamer.js src/server/http/routes.js` →
  仅 `doRename` 的结果字段 `renamed:true/false`（`:56`、`:110`），无默认参数、无 `commitRenames` 返回值。

## 8. 结构与账目

- **新增 extends**：r6 相关 `src` 改动无 `extends`。
- **依赖接口**：`routes.js` 只经 `library.renamer.renameArtistFolderOnce` 导出面调用；`applyNameOrderRenames`
  仍以函数参数注入改名器，未深引用内部字段。
- **状态纪律**：`pendingRename` 是 `createRenamer` 工厂闭包状态（非模块级）；r6 未新增模块级可变状态，
  `@state-holder archived-review`（`routes.js:123-124`）读写仍同闭包。
- **单一职责**：`renameArtistFolderOnce`（单次搬盘）与 `renameArtistFolder`（单次 + 重试）共灭问题分开，
  移走重试问题只失去 `renameArtistFolder` 的 pending 登记与调度，单次搬盘仍独立成立。
- **账目**：`fill.json` 的 832／945 仍为 `未实现`（`owed=B12-DEBT-02/03`），`debt.md` 未更新，
  `rule-table.md` 未再生——两载体彼此一致但仍是 r5 前状态。M 收口前必须 `node tools/export-batch-table.mjs B12`
  同时再生 `fill.json`／`rule-table.md` 并更新 `debt.md`（记 W-01，不阻断本轮功能判定）。

## 9. WARNING 清单（非阻断）

- **W-01 · 账目未回填**：见 §8；832／945 的实现位置与证据尚未进入 `fill.json`／`rule-table.md`／`debt.md`。
- **W-02 · `onStop` 零调用方**：`src/server/download/domain.js:33,146`；属最高要求 4 可删面，建议删参数与调用。
- **W-03 · `stop()` 名实范围**：`domain.js:142-147` 只清定时器、不停止 worker，名字覆盖大于实际职责；
  仅测试调用，生产退出靠 `process.exit`。建议注释或改名，不阻断。
- **W-04 · `renameArtistFolderOnce` 成功即清 `pendingRename`**：`renamer.js:160` 无条件清空，
  与 `clearForArtist`（`:349-351`，仅同画师）不一致；当前生产无单画师 pending 来源故不可达，
  但批内某画师成功会丢弃他人待重试任务，属未证实风险（既有行为，r6 扩大暴露面）。
- **W-05 · 832 崩溃窗口**：首个画师已搬、第二个未搬之间进程崩溃仍可能留半批，无用例覆盖（承 r5 W-08）。
- **W-06 · 945 批量复查无定期调度**：`routes.js:148-159,187-191` 仍只有测试调用；GM-239 跨批事项（承 r5 W-07）。
- **W-07 · 591 重试无生产入口**：`renameArtistFolder` 在 `src/` 无调用方，r6 §1「没有退化成完全没有重试」
  仅在函数层成立；生产自动改名现只走批内 `Once`（DEBT-02 语境，跨批核实）。
- **W-08 · 907 差异不可逐字节复核**：r4 原件 `D:/tmp/b12-m2-r4-second/variant/907-restart-force.test.mjs`
  当前不存在；报告已改为哈希 + 文字差异说明，纪律满足，但无法独立 diff。

## 10. 结论

832 的生产重试路径已由 `renameArtistFolderOnce` 在职责边界上切断，独立红/绿对照与
`currentName`／`rel_path`／磁盘三者一致＋`pending=null` 均实测成立；945 前后端复查资格同源，
W-05 可删面已删，W-06 保留理由成立，W-02 报告纪律满足。无新增 FAIL；
残留项为账目再生、`onStop` 零调用方与若干未证实风险，均记 WARNING。

M2_R6_FIRST_END: closed=2/2 fail=0 warn=8
