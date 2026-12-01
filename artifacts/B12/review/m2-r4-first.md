M2_R4_FIRST: PASS

# B12 M2 r4 整改一审（五项阻断复核）

范围：仅复核 `artifacts/B12/review/b12-closeout-second.md` 的 M2-01—M2-05 五项阻断、反例用例与红/绿证据、既有职责收敛、授权边界、门禁可复现性及相邻回归处置；不重开 M1 账目。

## 1. 五条阻断判定

| 阻断 / seq | 结论 | 证据 | 复现命令 |
|---|---|---|---|
| F-01 / 832 PF-004 | 已闭合 | 反例 `tests/unit/b12/832-name-order-atomic.test.mjs:20` 存在；报告 `artifacts/B12/m2-build-fix-r4.md:11-12` 为红态 `fail 1`、`:37-40` 为绿态 `pass 2 / fail 0`。`src/server/identity/names.js:25` 唯一枚举换名清单，`src/server/library/renamer.js:35` 在任何 mkdir/移动前预检整批目标，`src/server/http/routes.js:90` 先预检再落库与搬盘；实测 `node --test ...` 定向 27 例 `pass 27 / fail 0`。 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-name-order-atomic.test.mjs tests/unit/b12/832-name-order-renames-folder.test.mjs` |
| F-02 / 833 PF-005 | 已闭合 | 反例 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:79` 与 `:246` 存在；报告 `:73-75` 为红态 `pass 11 / fail 1`，`:80-83` 为绿态 `pass 14 / fail 0`。`src/server/attribution/confirm.js:27-52` 只认事项 evidence 中的来源事实，`src/server/attribution/review.js:152-154` 在顶层闸拒绝，`src/server/attribution/undo.js:7-14,38` 复用既有绑定写路径恢复 D 标签。 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` |
| F-03 / 884 PF-056 | 已闭合 | 反例 `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:121` 存在；报告 `:94-96` 为红态 `fullyDecodes=false / fail 1`，`:118-121` 为绿态 `pass 2 / fail 0`。`src/server/cover/generator.js:60` 的 `readUsableCache` 用 `decodeProbe(..., {full:true})` 整像素判定，`:94` 与 `:210` 两处消费同一判定，无独立缓存规则。 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs` |
| F-04 / 907 PF-079 | 已闭合 | 反例 `tests/integration/b12/907-deferred-force.test.mjs:25` 与 `tests/unit/b12/907-ui-redownload-entry.test.mjs:24,40,57,85` 存在；报告 `:135-137` 为红态 `tasks=1 / fail 1`，`:170-173` 为绿态 `pass 6 / fail 0`。`src/server/download/deferred-request.js:9,28,49` 随排队卡片保留 force 意图，`src/server/download/service.js:180` 仅人工 force 绕过 local_complete，`src/web/waterfall/download-actions.js:47` 统一发送 `/api/library/redownload {force:true}`；自动下载请求体无 force。 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/907-ui-redownload-entry.test.mjs tests/integration/b12/907-manual-redownload-existing.test.mjs tests/integration/b12/907-deferred-force.test.mjs` |
| F-05 / 945 PF-117 | 已闭合 | 反例 `tests/integration/b12/945-archived-account-review.test.mjs:25` 与 `tests/unit/b12/945-ui-review-entry.test.mjs:27,47` 存在；报告 `:186-188` 为红态 `manualAfter=disabled / fail 1`，`:221-229` 为绿态三段合计 `pass 16 / fail 0`。`src/server/http/routes.js:118-149` 只取 health state=disabled 的人工停用账号，`:184-203` 单账号入口经复查；`src/server/account-health/probe-runner.js:110-126` 走既有 `deliverResult → recoverByProbe`；`src/web/artist-panel/SourceManagerModal.vue:38-50,205-214` 归档账号不再直写 active。 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-archived-account-review.test.mjs tests/unit/b12/945-ui-review-entry.test.mjs` |

反例用例均存在，报告五节均含「阻断复现 → 反例用例 → 红态 → 绿态末行」，红态均给出 `fail 1`，绿态均给出 `fail 0`。本报告按派单要求只认报告实际输出与本地定向复跑，不认描述。

## 2. 门禁复核

| 项 | 报告值 | 实测值 | 一致否 |
|---|---|---|---|
| B12 定向用例 | `# pass 48 / # fail 0`（报告 `:245`） | `1..48 / # tests 48 / # pass 48 / # fail 0 / # skipped 0`；命令 `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/b12/*.test.mjs" "tests/unit/b12/*.test.mjs"` | 是 |
| 全量 Node | `# tests 2292 / # pass 2291 / # fail 0 / # cancelled 0 / # skipped 1`（报告 `:246`） | `1..2292 / # tests 2292 / # pass 2291 / # fail 0 / # cancelled 0 / # skipped 1`；命令 `node --test --test-concurrency=1 --test-reporter=tap` | 是 |
| build | `BUILD_EXIT=0`（报告 `:247`） | `✓ built in 15.39s`；`BUILD_EXIT=0`；命令 `npm.cmd run build` | 是 |
| 单文件体积 | `SCANNED=1233 / CODE_COUNT=0`（报告 `:248`） | `SCANNED=1233 / CODE_COUNT=0`；12 个代码后缀递归扫描 | 是 |
| verify-batch-plan | `PASS V1–V7`（报告 `:249`） | `PASS V1–V7 / EXIT=0` | 是 |
| verify-schedule | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（报告 `:249`） | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19） / EXIT=0` | 是 |
| verify-batch-table B12 | `PASS BATCH-TABLE B12`（报告 `:249`） | `统计：已实现 148 / 待依赖 3 / 未实现 11`；`PASS BATCH-TABLE B12 / EXIT=0` | 是 |
| verify-readers | `PASS ZERO-READER keys=1755`（报告 `:249`） | `PASS ZERO-READER keys=1755 / EXIT=0` | 是 |
| 归属快照 | `modules=434 seq=251/5 missing=0 state=20`（报告 `:250`） | `SNAPSHOT modules=434 seq=251/5 missing=0 state=20 / EXIT=0`；命令 `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out D:/tmp/b12-m2-r4-first-contract.json` | 是 |

## 3. 越界与结构核对

- 施工单 `artifacts/dispatch/B12-m2-build.md` 的 `src` 清单为 9 个文件。本轮 r4 候选由 `artifacts/dispatch/B12-m2-build-fix-r4.md` 授权 19 个 `src` 文件；该扩权派单时间 `2026-11-29 23:03:57` 早于 `artifacts/B12/m2-build-fix-r4.md` 的 `23:40:04`，且 r4 报告逐节写明扩权后落点。
- `git status` 中另有大量 `src` 改动（如 `src/server/settings/routes.js:7`、`src/web/shell/SettingsDrawer.vue:128`、`src/web/shell/hotkeys.js:27`、`src/web/shell/store.js:21`），文件 mtime 集中在 `2026-11-28 10:01—17:29`，早于二审报告 `2026-11-29 23:03:24` 与 r4 派单 `23:03:57`；这些是工作区既有的 B10/B11 等批次改动，不属于本次 r4 施工越界。
- 本轮 r4 清单内新增可辨职责：换名枚举只在 `identity/names.js:25`；缓存可用性只在 `cover/generator.js:60`；人工 force 意图只在 `download/deferred-request.js:9`；归档复查对象筛选与单账号入口在 `http/routes.js:118-149,184-203`，健康写回只在 `probe-runner.js:110-126`。未发现覆写、旁路、兼容层或后置迁移。
- `http/routes.js:8` 的 `nameOrderRenames` 与 `:90` 的调用是公开导出/调用，不是深引用；归档复查经 `health.runner.checkArchivedAccounts` 与既有 `applyAccountChange`，不读写对方内部字段。
- `git diff` 在本轮 r4 相关 `src` 文件中未新增 `extends`。新增模块级可变状态仅 `http/routes.js:116` 的 `archivedCheckState`，代码内已有 `@state-holder archived-review` 登记，读写均在 `:117-149` 同一组合闭包；`deferred-request.js:9` 的 `forced` 是 `createDeferredRequests` 工厂闭包局部集合，非模块级。
- 相邻回归：`tests/integration/import/783-cover-drain.test.js:17` 仅把缓存桩 `write` 改为补齐契约要求的 `bytes`（`{ ...entry, bytes: entry.bytes ?? image }`）。生产 `cover/generator.js` 未为兼容该桩加分支；`readUsableCache` 覆盖真实缓存与健康缓存两类调用方。定向复跑 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/import/783-cover-drain.test.js tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs` 报告 `pass 3 / fail 0`，全量复跑未见 `not ok` 行。

## 4. WARNING 清单

- W-01：报告 `:19-25`、`:143-155`、`:197-205` 的行号相对当前文件有少量偏移（例如 `http/routes.js` 实际预检块在 `:89-103`，复查入口在 `:178-203`），属引用偏移，按 REVIEW.md §2 记 WARNING，不影响 FAIL 判定。
- W-02：报告 `:32-34`、`:91-92`、`:113-115`、`:165-166`、`:216-217` 的红态复用二审探针输出而非在整改前再次落盘，派单明确「只认报告里的实际输出」，故按报告输出采信；本地绿态已全部复跑。
- W-03：`verify-batch-table B12` 当前统计为 `148 / 3 / 11`，与二审报告当时的 `145 / 2 / 15` 不同；本轮派单只要求四校验器末行 PASS，未要求账目数字不变，且主控已回填，故仅作观察，不占 FAIL。

M2_R4_FIRST_END: closed=5/5 fail=0 warn=3
