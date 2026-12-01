M2_R21_FIRST: FAIL

# B12 M2 r21 一审增量（同类扫净：不可达 / 仅测试可达）

判据 = 项目最高要求（五项原文，源 `AGENTS.md`「最高要求」）。本席只判本轮范围，不改码、不提交。

## §0 范围与候选

- 只判 832、945：扫描表完整性、每项处置是否成立、原 `routes.js:46` 是否已删且无替代分支、832／945 用例与全量门禁。
- 候选 `artifacts/B12/m2-832-matrix-r21.md`：135 行 / 17827 B / `80c108c4…2d7c5b9`，末行 `seq=2/2 gate=PASS`。
- 只读核验 `src/server/account-health/routes.js`（`fa9e3e8d…8a8eb0`）、`probe-runner.js`、`src/server/library/rename-undo.js`（`67d9eed1…54a8dfe`）、`renamer.js`、`src/server/main.js`、`src/server/wiring/download-domain.js`、`src/server/identity/binding.js` 及 832／945 用例。
- 独立变异镜像：`%TEMP%/b12-r21-mut-5afd70aa`（复制 `src`/`tests`/`package.json`/`dist`，`node_modules` 为 junction）。仓库内只写本报告。

## §1 判定总览

| 项 | 结论 |
|---|---|
| 原 `routes.js:46` 的 `settleArchivedReview`/`return 0` 已删，无替代分支 | PASS |
| S-05 `ctx.onChecked` 已删 | PASS |
| S-11 事后 `readdirSync` 已删 | PASS |
| 扫描表完整、保留项「生产写入点」成立 | **FAIL**（F-01、F-02） |
| 832／945 用例与全量门禁 | PASS |

## §2 F-01 · S-02/S-03 漏扫：`archiveConfirmedSince` 被 `isArchiveConfirmed` 完全吞并 —— FAIL（945）

**位置**：`src/server/account-health/routes.js:14-15`（参数）、`:25`（`isArchiveConfirmed`）、`:26-32`（`archiveConfirmedSince`）、`:41`（`currentEventId`）、`:42-44`（`isSettledDuringReview`）、`:50,55,63,66,72`（`startedEventId` 的产生与使用）；生产注入 `src/server/main.js:89-90`。

**判定**：

1. `isArchiveConfirmed(a) = archiveConfirmedOf(a)`（`routes.js:25`）。
2. `archiveConfirmedSince(a, s)` 首行即 `if (!archiveConfirmedOf(a)) return false;`（`:27`）。因此它只在 `archiveConfirmedOf(a)` 为真时可能为真；它为假时 `isArchiveConfirmed(a)` 也必为假。
3. 故 `archiveConfirmedSince(a, s) || isArchiveConfirmed(a)` 恒等于 `isArchiveConfirmed(a)`（A⊆B ⇒ A∨B＝B）。
4. 于是 `startedEventId`（`:50`、`:63`）、`currentEventId`（`:41`）、`archiveEvents`（`:15` 参数、`main.js:89` 注入）对任何输出都没有影响；`archiveEvents = null` 分支（`:28`）也被 OR 覆盖，行为上不可达。
5. 这不是本席新发现：r20 报告 §2「补充」已点名「`archiveConfirmedSince ⊆ isArchiveConfirmed`，整体恒等于 `isArchiveConfirmed`；`startedEventId`/`currentEventId`/`archiveEvents` 对判定无影响」。r21 的职责正是同类扫净。

**S-02 的保留理由不成立**：候选称「若删除会在响应返回后误写回 `active`」。在途确认归档时，`archive_confirmed` 与身份归档在同一事务写入（`binding.js:245`），`archiveConfirmedOf`（`main.js:90` 按同一事件判定）随即为真；删掉 OR 的第一个析取项后 `isSettledDuringReview` 仍为 `isArchiveConfirmed`，`probe-runner.js:121/139` 仍会 `continue`，不会写回 `active`。S-03 称 `archiveEvents` 是生产必需注入同样不成立：注入存在，但其值不改变任何判定。

**独立变异反证**：在镜像中删除 `archiveEvents` 参数、`archiveConfirmedSince`、`currentEventId` 及两处 `startedEventId` 局部，令 `isSettledDuringReview = (accountId) => isArchiveConfirmed(accountId)` 后：

```text
945 定向（tests/integration/b12/945-*.test.mjs + tests/unit/b12/945-*.test.mjs）
1..14 / # pass 14 / # fail 0

account-health 联动（tests/integration/account-health + tests/unit/account-health，9 个 test 文件）
1..122 / # pass 122 / # fail 0
```

整簇可删且行为不变，故它是本轮应扫净的同类项，而不是「保留（生产可达）」。

## §3 F-02 · S-12 保留理由不成立：`mkdir` 的 `existedAsDirectory && EEXIST` 折叠不可由生产写入点触发 —— FAIL（832）

**位置**：`src/server/library/rename-undo.js:30`（`existedAsDirectory`）、`:36-38`（catch 内 `existedAsDirectory && cause?.code === 'EEXIST'` 折叠为 `noop`）；生产 `fsOps` 为 `fs`（`renamer.js:25`）。

**判定**：

1. 真实 `fs.mkdirSync(existingDir, { recursive: true })` 对已存在目录不抛错。实测：`NO_THROW existing-dir`。
2. 目录 junction 亦不抛错。实测：`exists true / isDir true / isLink true` → `NO_THROW junction`。
3. 因此 `existedAsDirectory` 为真时，`EEXIST` 只能由 mocked `fsOps`（测试）或「检查后目录被替换为文件」的 TOCTOU 竞态触发；而竞态下把 `EEXIST` 折叠成 `noop` 反而会把「路径已不是目录」当成成功，语义不成立。
4. 候选 S-12 引用的 `tests/unit/b12/832-rmdir-outcome.test.mjs:39-49` 实际设置 `existsSync: () => false`，断言「操作前不存在却报 `EEXIST` 必须原样抛」——它覆盖的是 `existedAsDirectory` 的反例，不是保留分支本身。
5. r15 曾有的覆盖用例 `832 正向 mkdir 遇 EEXIST 目录时记 noop，回滚不删除预存目录`（`artifacts/B12/m2-832-matrix-r15.md:30`）在当前 `tests/` 已不存在（`rg -n "遇 EEXIST 目录|预存目录|不删除预存" tests` 退出码 1、零命中）。该分支现为零覆盖。

**独立变异反证**：在镜像中把 catch 折叠加 `throw cause` 整段删除后，832＋库侧联动仍 `1..40 / # pass 40 / # fail 0`。

故 S-12 的「保留（生产可达）」没有真实生产写入点支撑，属于本轮应扫净的「仅测试／竞态可达」同类项；候选把它列为保留项，扫描表与处置均不成立。

## §4 门禁表

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 945 定向（含真实 Chrome） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` | `1..14`、`# pass 14`、`# fail 0`、`duration_ms 11165.8821` |
| 832 定向＋库侧联动 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-subdir.test.js` | `1..40`、`# pass 40`、`# fail 0`、`duration_ms 10901.6312` |
| b12 unit 全量 | `node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12/**/*.test.mjs，29 文件>` | `# tests 46`、`# pass 46`、`# fail 0` |
| b12 integration 全量 | `node --test --test-concurrency=1 --test-reporter=tap <tests/integration/b12/**/*.test.mjs，26 文件>` | `# tests 39`、`# pass 39`、`# fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap`（输出 `%TEMP%/b12-r21-full.tap`） | `1..2329`、`# tests 2329`、`# pass 2328`、`# fail 0`、`# skipped 1`、`duration_ms 374408.9157`、exit 0 |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 16.36s`、`BUILD_EXIT=0`（仅 Sass 旧接口与 >500 kB chunk 告警） |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `COUNT12=0` |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | 末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r21-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=20`、`CONTRACT_EXIT=0` |

## §5 最高要求表态

- **功能完整**：832／945 用例与全量门禁均绿，但本轮契约是「同类扫净」；F-01、F-02 两个同类项未清，不能以「用例绿」替代结构义务。
- **模块化**：未新增 `extends`、未新增模块级可变状态；但 `isSettledDuringReview` 保留了被 `isArchiveConfirmed` 完全吞并的第二条输入链，属重复判定。
- **禁止补丁套补丁**：已做的三处删除落回既有职责、无兼容层；但保留死簇使「同一事实单一权威实现」未完成。
- **禁止给不存在的东西加判定、校验**：F-01 的 `archiveEvents`/`startedEventId` 与 F-02 的 `mkdir+EEXIST` 折叠正是此类，本轮未清。
- **必须留下良好的修改空间**：归档复查裁决应单点为 `isArchiveConfirmed`；`applyOperation` 的 mkdir 失败应只有「原样抛」一条语义，不应保留一条无法由生产写入点触发的 `noop` 折叠。

## §6 WARNING

- **W-01 · S-18 的概括过宽（非阻断）**：`createDownloadDomain` 的 `transfer`（`domain.js:30,99`）与 `createProbeRunner` 的 `fetchGet` 均未由生产组合根传入（`wiring/download-domain.js:37-51`、`main.js:83-91`），生产走默认实现，只有测试注入。它们是带生产默认值的测试缝，不是死分支，故不阻断；但「均有生产注入方或外部输入可达」的表述不应被读成「每个可选参数都有生产注入」。
- **W-02 · 832 用例以源码正则断言日志种类（非阻断）**：`tests/unit/b12/832-rmdir-outcome.test.mjs:101-103` 读取 `renamer.js` 源码文本、正则提取 `kind:` 字面量来断言种类集合。这是同一代码事实的第二处表示，易随无关格式变化误报；建议改为经 `applyOperation` 实际产出的日志断言。
- **W-03 · 构建诊断（沿用 r19 W-02 / r20 W-02）**：Sass 旧接口弃用与单 chunk >500 kB 告警仍在，构建正常退出，非阻断。

M2_R21_FIRST_END: closed=0/2 fail=2 warn=3
