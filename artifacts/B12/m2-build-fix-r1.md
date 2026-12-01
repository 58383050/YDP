B12_M2_FIX_R1: FAIL

## §833 · PF-005 证据闸

改的文件:行：

- `src/server/attribution/confirm.js:27-37`：明确证据判定改为只读事项自身 append-only `evidence`，不再读 `review_decision` 或「最近一条 applied 决策」。
- `src/server/attribution/confirm.js:39-45`：新增 PF-005 修正对象判定；P UID / D 标签修正要求事项 subject 为 `p:<id>` 或 `u-(p|d)-*`，D 标签 `confirm_artist` 另需 `dLabelCorrection=true` 修正语义，不误伤普通建关联。
- `src/server/attribution/confirm.js:103-107,182-191`、`src/server/attribution/review.js:150-154`：把空 effect 返回改成事务内 `badRequest('correction_evidence_required')`，被拦的 confirm 不写绑定、不置 resolved、不追加 applied 决策。
- `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:56-155`：新增三条负例与一条正例，全部真 HTTP + 同库；`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` 保留。

目标用例输出（`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs`，末行）：`# tests 6 / # pass 6 / # fail 0`。

- 负例①（无决策无证据直接 confirm）：`ok 1 - 833 无决策无证据直接 confirm 必须保持 open 且不写绑定`；`http=400 error=correction_evidence_required`，回读 `itemStatus=open`、账号绑定 `[]`、applied confirm `[]`。
- 负例②（`other_note` 后首次 confirm）：`ok 2 - 833 other_note 后首次 confirm 缺证据必须保持 open 且不写绑定`；同上。
- 负例③（随后再次 confirm）：`ok 3 - 833 other_note 后再次 confirm 缺证据仍必须保持 open 且不写绑定`；第二次仍 `400`，不因首次 confirm 被记 applied 而放行。
- 正例（带明确证据）：`ok 4 - 833 带明确证据的 confirm 正常写入并 resolved`，`http=200`，`itemStatus=resolved`，P UID 绑定建立；D 标签 `ok 6 - 833 标签修正带明确来源证据后 confirm_artist 正常写入`。
- 审核回归：`node --test ... decisions-confirm.test.js decisions-correct.test.js decisions-undo.test.js` → `# tests 24 / # pass 24 / # fail 0`。

反证点：把 `src/server/attribution/review.js:152` 的 `isCorrectionItem(item, payload)` 恒假后，三条负例立即写成 resolved 并产生绑定；把 `src/server/attribution/confirm.js:32` 的 source 证据判别删掉后，仅带无关 `sourceWorkId` 的事项会被误判有证据。上述两处均已按源码字面替换实测，随后恢复。

## §907 · PF-079 生产断链

生产链路改动点：`src/server/download/redownload.js:4-9` 的 `redownload({ artistId, relPath, force })` 现在把 `force` 透传给 `service.requestCard({ workId, pageKey, force })`。生产装配 `src/server/download/domain.js:139-142` 与 `src/server/library/routes.js:96-100` 不变，`force` 单一来源仍是人工请求体；`src/server/download/service.js:147,180` 仍只读 `card.force`。

用例改动：`tests/integration/b12/907-manual-redownload-existing.test.mjs:39-47` 去掉自造 lambda，改走生产 `createRedownload({ cardsOf, requestCard: f.service.requestCard })`；`tests/integration/download/588-redownload-triggers.test.js:139-160` 扩到「文件存在 + force」，保持该文件是唯一入口级适配器用例。

经生产装配实测（`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/907-manual-redownload-existing.test.mjs tests/integration/download/588-redownload-triggers.test.js`，末行）：`# tests 4 / # pass 4 / # fail 0`。

- `AUTO created=false reason=local_complete`（`ok - 自动路径遇已拥有仍跳过`）。
- 人工入口 `created=true`、`taskId` 为真实任务行 id、`triggered=true`、`noConfirmation=true`。
- 新产物落替代名：`task.target_rel_path=画师甲/907 p0 画师甲 (1).png`（用例断言 `/画师甲\/907 p0 画师甲.*\.png$/` 且 `!=` 原名）。
- 原图字节不变：`assert.deepEqual(fs.readFileSync(原图), original)`，新产物字节等于新的 `transferBytes`。

反证点：把 `src/server/download/redownload.js:8` 改回 `requestCard({ workId, pageKey })` 后，`907-manual-redownload-existing` 与 `588 已存在文件显式 force...` 同时变红（实测 `# fail 2`），证明桩件假绿已消除。

## §884 · PF-056 建议项

两处判定失败时都落到「这一份缓存未命中」，但前置时序不同：`src/server/cover/generator.js:82-89` 在 `generateAndCache` 内，必须 `await decodeProbe` 后才决定继续本次生成；`:191-198` 在 `getCover` 入口，判定后还要同步读取 `inflight`/`retryEntries` 并决定前台入队，`tests/integration/import/783-cover-drain.test.js:25-26` 钉死了 `generator.getCover()` 调用后 `busyCount()` 立即为 1。抽公共 async 函数会把 `busyCount` 推迟一个微任务，实测使 783 用例失败，因此不是同义可收拢判定，保留现状并写明差异；`884-corrupt-cover-rebuilds.test.mjs` 仍 `# fail 0`，783 单跑 `# pass 1 / # fail 0`。未为此新建模块或加参数开关。

## 需扩范围（按派单停止）

`tests/unit/b11/1074-no-legacy-premises.test.mjs:22`：字面量正则 `/requestCard\(\{ workId: card\.workId, pageKey: card\.pageKey \}\)/` 钉死了旧适配器的精确源码文本。修复 PF-079 必须让生产适配器传 `force`，清单内文件无法承载「同时保留旧字面量」；改该文件才能把断言扩成允许 `force` 字段。未改该文件，故停下并按 FAIL 交付。

该文件是本轮全量唯一确定性失败：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2277 / # pass 2274 / # fail 2 / # skipped 1`，另一失败 `tests/integration/lifecycle/1105-exit.test.mjs` 为本轮全量偶发 `fetch failed`，同命令单跑 `# tests 14 / # pass 14 / # fail 0`。

## 技术出口

| 项 | 命令 | 末行 |
|---|---|---|
| 三条目标用例单跑 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs tests/integration/b12/907-manual-redownload-existing.test.mjs` | `# tests 8 / # pass 8 / # fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `# tests 2277 / # pass 2274 / # fail 2 / # skipped 1`（FAIL=1 扩范围 + 1 偶发） |
| 构建 | `node C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js run build` | `✓ built in 18.42s`，`BUILD_EXIT=0` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 个代码后缀且 `Length > 20000` | `CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1746` |
| 归属快照 | `node tools/export-contract.mjs --seqs 833,884,907 --out D:/tmp/b12-m2-fix-r1-contract.json` | `SNAPSHOT modules=434 seq=251/3 missing=0 state=20` |

显式声明：本轮 src 改动全部落在清单内（`confirm.js`、`review.js`、`redownload.js`；`generator.js` 已恢复到上一批 B12 M2 已验收的两处判定，仅试改后回退，无本轮净新增行为），测试改动落在 `tests/integration/b12/**`、`tests/unit/b12/833-**`、`tests/integration/download/588-redownload-triggers.test.js`；未新增 `extends`、未新增未登记模块级可变状态、未加兼容层；未提交。账目文件未改。

本次改法未违反最高要求第 2 项：函数经既有模块导出调用，依赖仍单向；未新增继承或状态。未违反第 3 项：833/907 均修根因，无覆写或旁路。未违反第 4 项：所有新判定都有真实调用方，未加不可达分支。未违反第 5 项：同一证据事实只保留一处；884 两处判定因时序契约不同保留，差异已写明；唯一剩余冲突按派单申报扩范围，未用桩绕过。

FAIL行=1/2 gate=FAIL
