# 第二阶段全部问题独立定向验证报告（终态）

- 批次：B03
- 执行席：group/group（high；直接执行，不派子任务）
- 日期：2026-12-19
- 基线：`7562eb7` 及工作区既有未提交整改（产品只读；未提交、未推送）
- 判据：`AGENTS.md`「最高要求」五项（功能完整、模块化、禁止补丁套补丁、禁止给不存在的东西加判定、留下良好修改空间）

## 0. 边界与隔离

- 仅写本轮报告、归属快照及获准测试路径（`tests/integration/{identity,crawl,library,notifications,platform}/**`、`tests/unit/{b12,web}/**`）；产品、运行配置、共享 `dist/`、生产数据与真实图库只读。
- 所有用例使用内存库或每例独立临时目录，站点响应为注入的合成数据，不触外网、不读生产库、不启动服务、不写共享 `dist`。
- 未执行全仓回归、构建、真实桌面启动或实机验收（未获主控后续指令）；未提交、未暂存、未清理并行任务改动。

## 1. 输入依据

- `pending-user-requirements-20261219.md` 第二阶段、02-01～02-04、统一裁决 1–3。
- `report-astra-phase2-all-remediation.md`（实际文件清单与交验点）、`report-astra-phase2-product-remediation.md`。
- `report-group-phase2-old-issues-test-correction.md`、`report-group-phase2-new-rulings-tests-red.md`。
- `report-group-phase2-link-coverage-notification-tests.md`、`report-group-phase2-link-coverage-final-correction.md`。

## 2. 执行批次与去重统计

命令统一为 `node --test --test-concurrency=1 <文件>`，逐文件统计 `ℹ tests / pass / fail`。

| 文件 | 用例 | 结果 |
|---|---:|---|
| tests/integration/crawl/617-first-full.test.mjs | 5 | pass 5 |
| tests/integration/identity/25-coop-first-author.test.mjs | 7 | pass 7 |
| tests/integration/identity/25-empty-folder.test.mjs | 4 | pass 4 |
| tests/integration/identity/25-folder-discovery.test.mjs | 22 | pass 22 |
| tests/integration/identity/25-independent-backlinks.test.mjs | 3 | pass 3 |
| tests/integration/identity/25-independent-pending.test.mjs | 8 | pass 8 |
| tests/integration/identity/25-local-work-name-consensus.test.mjs | 10 | pass 10 |
| tests/integration/identity/25-partial-profiles.test.mjs | 2 | pass 2 |
| tests/integration/identity/25-pending-restart.test.mjs | 3 | pass 3 |
| tests/integration/identity/25-profile-retry.test.mjs | 3 | pass 3 |
| tests/integration/identity/25-real-pending-shapes.test.mjs | 3 | pass 3 |
| tests/integration/identity/25-selected-profiles.test.mjs | 4 | pass 4 |
| tests/integration/identity/25-startup-jobs-pending.test.mjs | 3 | pass 3 |
| tests/integration/identity/25-startup-throughput.test.mjs | 6 | pass 6 |
| tests/integration/identity/472-coop-waterfall.test.mjs | 14 | pass 14 |
| tests/integration/identity/472-site-circle.test.mjs | 7 | pass 7 |
| tests/integration/identity/539-external-profiles.test.mjs | 3 | pass 3 |
| tests/integration/identity/539-startup-unbound.test.mjs | 6 | pass 6 |
| tests/integration/identity/549-auto-credits.test.mjs | 1 | pass 1 |
| tests/integration/identity/549-deny-selection-preserved.test.mjs | 2 | pass 2 |
| tests/integration/identity/549-expired-candidate.test.mjs | 2 | pass 2 |
| tests/integration/identity/549-folder-conflict-message.test.mjs | 3 | pass 3 |
| tests/integration/identity/549-general-circle-identity.test.mjs | 16 | pass 16 |
| tests/integration/identity/549-independent-files.test.mjs | 16 | pass 16 |
| tests/integration/identity/549-manual-split-rollback.test.mjs | 2 | pass 2 |
| tests/integration/identity/549-repeat-scan-idempotent.test.mjs | 1 | pass 1 |
| tests/integration/identity/549-split-discovery.test.mjs | 3 | pass 3 |
| tests/integration/identity/551-multi-account.test.mjs | 7 | pass 7 |
| tests/integration/identity/835-coop-batch.test.mjs | 3 | pass 3 |
| tests/integration/identity/835-link-first-author.test.mjs | 2 | pass 2 |
| tests/integration/identity/835-link-import-chain.test.mjs | 12 | pass 12 |
| tests/integration/identity/835-manual-associate.test.mjs | 2 | pass 2 |
| tests/integration/identity/835-notification-timing.test.mjs | 3 | pass 3 |
| tests/integration/identity/1098-again-backlinks.test.mjs | 8 | pass 8 |
| tests/integration/identity/1098-artist-links.test.mjs | 13 | pass 13 |
| tests/integration/identity/1098-batch-rename-y-name.test.mjs | 3 | pass 3 |
| tests/integration/identity/1098-c28-link-arbitration.test.mjs | 15 | pass 15 |
| tests/integration/identity/1098-c28-local-work-promotion.test.mjs | 2 | pass 2 |
| tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs | 1 | pass 1 |
| tests/integration/identity/1098-cross-source-discovery.test.mjs | 21 | pass 21 |
| tests/integration/identity/1098-firstparty-multiple.test.mjs | 2 | pass 2 |
| tests/integration/identity/1098-startup-independent-platforms.test.mjs | 9 | pass 9 |
| tests/integration/identity/1098-startup-source-discovery.test.mjs | 17 | pass 17 |
| tests/integration/identity/1098-yande-corroboration.test.mjs | 10 | pass 10 |
| tests/integration/identity/binding.test.js | 13 | pass 13 |
| tests/integration/identity/routes.test.js | 9 | pass 9 |
| tests/integration/identity/conflicts.test.js | 12 | pass 12 |
| tests/integration/library/835-import-folder.test.mjs | 3 | pass 3 |
| tests/integration/notifications/1053-dpy-and-candidate-providers.test.js | 6 | pass 6 |
| tests/integration/platform/212-shared-image-routing.test.mjs | 12 | pass 12 |
| tests/integration/platform/594-gallery-native.test.mjs | 6 | pass 6 |
| tests/integration/platform/835-link-coverage.test.mjs | 16 | pass 16 |
| tests/unit/b12/1046-search-candidates-selection.test.mjs | 2 | pass 2 |
| tests/unit/b12/549-manual-split-dialog.test.mjs | 2 | pass 2 |
| tests/unit/b12/835-compact-prefix-inputs.test.mjs | 6 | pass 6 |
| tests/unit/b12/835-multi-candidate.test.mjs | 2 | pass 2 |
| tests/unit/web/835-coop-batch-import.test.mjs | 7 | pass 7 |

- **去重合计：57 个文件、385 个用例，385 pass / 0 fail。** 同一文件被多份报告引用只计一次。
- 覆盖旧 321 项组（含 `binding.test.js`/`routes.test.js`/`conflicts.test.js` 等相邻 29 文件）、首轮 42 例文件组、`1053` 6 例、`835-link-import-chain` 12 例及本轮新增边界。
- 首轮 10 个红态文件（`617-first-full`、`549-folder-conflict-message`、`835-coop-batch`、`835-link-first-author`、`835-manual-associate`、`835-notification-timing`、`835-import-folder`、`1053`、`835-link-coverage`、`web/835-coop-batch-import`）均在本轮复跑为绿。

### 2.1 代表性实际输出

```text
> node --test --test-concurrency=1 tests/integration/identity/835-link-import-chain.test.mjs
ℹ tests 12
ℹ pass 12
ℹ fail 0

> node --test --test-concurrency=1 tests/integration/crawl/617-first-full.test.mjs
ℹ tests 5
ℹ pass 5
ℹ fail 0

> node --test --test-concurrency=1 tests/unit/web/835-coop-batch-import.test.mjs
ℹ tests 7
ℹ pass 7
ℹ fail 0

> node --test --test-concurrency=1 tests/integration/identity/549-manual-split-rollback.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

## 3. 失败、旧断言冲突与裁决缺口

### 3.1 本轮直接运行的首个失败及修正（1046）

- **失败**：`tests/unit/b12/1046-search-candidates-selection.test.mjs` 初次运行 0/2，`TypeError: Cannot read properties of undefined (reading '0')`（渲染 `completed[i]`/`cooperative` 未定义）。
- **原因（测试夹具）**：夹具用 `options.data = () => ({ expanded, busy, error, targetId })` 整体覆盖了组件真实 `data()`，丢掉组件派生的 `cooperative/chosen/completed/failures`。
- **处置**：仅改测试夹具，保留组件原 `data()` 再合并覆写；断言未动。复跑 **2/2 pass**。
- 未发现需要放宽的产品断言。

### 3.2 前序会话已定位的失败与旧断言纠偏（保留原断言目的）

| 文件 | 旧预期 → 现行裁决依据 | 修正 |
|---|---|---|
| `835-compact-prefix-inputs` | 主动选择建档曾期望 `auto` → 裁决「显式选择/新建按人工绑定保护」；`link-import.js:41` `origin:'manual'` | 改 `manual`；多候选先展示证据按勾选逐项建档；重复导入复用原画师；既有画师搜索不自动绑定 |
| `835-multi-candidate` | 候选证据曾期望空数组 → 裁决「展示真实证据」 | 断言真实 `catalog_tag` + `work_credit`（`835-multi-candidate.test.mjs:39,48`） |
| `web/835-coop-batch-import` | 原夹具无 `rank` 却期望按名称/UID 推断首署 → astra 交付「缺顺位保留原顺序」，服务端 `link-credits.js:26` 统一赋 `rank` | 夹具补真实顺位 `2/1/0` 按 rank 排序；新增全体缺 rank 负例 |
| `library/835-import-folder` | 同名目录曾期望自动复用 → 裁决「先 409 确认」 | 先断言 `409/ownerArtistId`，再显式 `artistId: owner` 复用（`835-import-folder.test.mjs:46,64`） |
| `835-link-import-chain` | G 同名目录曾期望直接复用 → 同上 | 先 409 再复用（`835-link-import-chain.test.mjs:292-293`）；其余 10 例保留 |
| `1098-c28-link-arbitration` | 显式 `/api/identify createArtist:true` 曾期望自动 → 人工保护 | 显式选择路径改断言 `manual`，非显式自动证据仍保留 `auto` |
| `1098-startup-source-discovery` / `1098-artist-links` | 等待/重试期读旧候选 API | 改用公开 `repo.listArtistCandidates(artist)`，完成态仍用 `f.candidates()` |
| `549-general-circle-identity` | 旧「单任务」断言 → 裁决「新账号逐个首次全量」 | 断言两个账号各自一次 `full_history` 且 `first_full_done=1`（`:303`） |
| `1098-startup-independent-platforms` | 测试结束异步写库致 `statement finalized` | `await Promise.all(f.wakeups)`，9/9 绿 |

### 3.3 本轮新增的边界与负例（先落盘后运行，原用例保留）

1. `tests/unit/web/835-coop-batch-import.test.mjs:34`：**全体候选缺 `rank` 时保持服务端原顺序**（复核 astra「缺顺位保留原顺序」），通过。
2. `tests/integration/crawl/617-first-full.test.mjs`：**首次全量中部分详情失败不写完成位**（`yRecord` 一条 `onlineValidDetail:false`，对应 `engine.js:220` `fact.incomplete`）。任务按真实遍历收尾为 `done`，但 `first_full_done` 保持 0，通过。
3. **混排 rank 负例经核对后撤销**：`rank` 仅由 `link-credits.js:26` 统一生成（全有）或由 `resolveNames` 等非合作路径统一不生成（全无），不存在「部分有 rank、部分无 rank」的输入。按最高要求第 4 条不为不可达输入造用例；已撤销该用例。

### 3.4 观察项与未证实边界（产品只读，未改）

- **`src/server/identity/startup-samples.js:124` EOF 空行**：客观复核文件以 `}\n\n` 结尾，`git diff --check -- src/server/identity/startup-samples.js` 输出 `124: new blank line at EOF.`（退出码 2）。仅格式问题，产品只读未改，留主控决定是否派 astra 清理。
- **无业务裁决缺口**：原等待裁决的 `split-candidate.js` queued 分支中文提示已由 `549-folder-conflict-message`（3 例）与 `835-coop-batch`（中文 `CATALOG_LIMIT`）验证转绿，见 `binding.js:100,104`、`split-candidate.js:132`、`split-folder.js:9`。
- **合成响应不等于外网实测**：Y MD5 直链仅在合成 `/post.json` 响应下核实（`835-link-import-chain.test.mjs:333`）；真实 Yande.re MD5 与 P 直图实际外网未测。D/G/R34/S 及其他一手站直图反查能力产品未声明已证实，本轮未据此宣称通过，也未臆造 ID。

## 4. 五项最高要求核查

1. **功能完整：本单范围成立。** 57 文件 385 例去重全绿，覆盖 549/617/835/1046/1053/25/472/551/539/1098 的实际调用面（独立归属与社团拆分、mpkg/.rot/回滚、`549-manual-split-rollback`/`549-repeat-scan-idempotent`/`549-deny-selection-preserved`/`549-expired-candidate`、人工保护、首位个人与同站限制/中文提示、合作署名排序与证据展示、多选/Ctrl+A/批量/部分重试、同名目录先暂停再复用、重复导入幂等与首次全量、部分详情失败、查证耗尽前后通知）。证据为逐文件命令与实际 pass 数，未丢 seq。
2. **模块化：本席未改产品，新增测试只经导出接口。** 新模块直接消费者：
   - `candidate-evidence.js`（`mergeEvidence/evidenceIdentity/LOCAL_WORK_EVIDENCE`）→ `identity/binding.js:12-13`（并经 `binding.js` 被 `split-candidate.js:3`、`startup-arbitration.js:3` 复用）；
   - `candidate-review.js`（`finishCandidateReview`）→ `binding.js:4,218`、`startup-discovery.js:1`；
   - `first-full.js`（`createFirstFullState`）→ `identity/repository.js:1,243`、`crawl/repository.js:6,37`；
   - `link-import.js`（`importSelected`）→ `identify.js:7,26`；
   - `link-credits.js`（`presentCredits`）→ `input-resolve.js:15,288,296`；
   - `split-folder.js`（`folderConflict/withSplitFolder`）→ `link-import.js:2,37`、`split-candidate.js:8,132,181`、`download/local-placement.js:9`。
   观察项（非 FAIL）：`binding.js:13` 重导出 `mergeEvidence/LOCAL_WORK_EVIDENCE` 供下游复用，属公开导出面而非深引用内部字段，但形成一层转发依赖，建议后续统一直接依赖 `candidate-evidence.js`。
3. **禁止补丁套补丁：成立。** 本轮零产品改动；既有单一权威（`binding.js` 人工/自动绑定、`split-candidate.js` 拆分迁图、`engine.js` 完成位结算）；测试未新增旁路或覆写。
4. **禁止给不存在的东西加判定：成立。** 新增用例均针对已存在分支（`engine.js:220,237-238`、`link-import.js:37,41`、`link-credits.js:26`）；混排 `rank` 不可达负例已撤销；无无调用方公开面、无重复校验上层不变量。
5. **必须留下良好的修改空间：成立。** 每个缺失边界一个专门用例，改动局限在获准测试文件，未复制同一事实的多份权威表示；对应组件修复留在原职责模块。

### 4.1 状态纪律 / extends / 20KB / diff

- **状态持有者**：归属快照 `stateHolders` 共 43 项，均带 `@state-holder` 登记；本轮改动范围内仅见既有 `fetch-scope.js:3,5` 两项登记，未新增未登记全局可变状态。
- **extends**：对本次整改涉及的 identity/crawl/library/platform/web 组件与新增模块检索 `extends`，无新增继承（输出 `EXTENDS_DONE`，零匹配）。
- **20KB 扫描**：`tests` 下 `>20000` 字节脚本无输出；本次整改涉及的产品 32 个文件全部 `< 20000` 字节（输出 `ALL_UNDER_20000 (32 files)`）。
- **diff check**：
  - 测试：`git diff --check -- tests/unit/b12 tests/unit/web tests/integration/identity tests/integration/library tests/integration/notifications tests/integration/platform` → 退出码 0。
  - 产品：仅 `src/server/identity/startup-samples.js:124: new blank line at EOF.`（见 §3.4），其余无空白错误。
- **归属快照**：
  ```text
  > node tools/export-contract.mjs --out artifacts/B03/circle-y123-20261218/phase2-all-targeted-contract.json
  SNAPSHOT modules=591 seq=434/30 missing=2 state=43 out=artifacts/B03/circle-y123-20261218/phase2-all-targeted-contract.json
    missing seq: 124,125
  EXIT=0
  ```
  `missing seq: 124,125` 为快照全局既有缺口，不归因于本轮；快照只作检索索引。

## 5. 文件清单与未执行边界

- **本轮测试改动（获准范围内）**：在既有整改测试基础上，本席本轮修改
  - `tests/unit/b12/1046-search-candidates-selection.test.mjs`（夹具保留组件 `data()`）；
  - `tests/integration/crawl/617-first-full.test.mjs`（新增部分详情失败用例）；
  - `tests/unit/web/835-coop-batch-import.test.mjs`（新增全体缺 rank 保持顺序负例）。
  其余 54 个运行文件为前序已提交到工作区的整改测试，本轮只读运行并核对断言。
- **本轮写出的证据**：`report-group-phase2-all-targeted-green.md`、`phase2-all-targeted-contract.json`。
- **未执行**：全仓 Node 回归、`npm run build`、真实桌面/浏览器实机启动与 T+0/5/10/15 采样、真实外网站点请求、代码提交/推送。由主控按授权另行派发最终门禁。
- **未证实**：真实 Yande.re MD5 外网反查、P 之外各站直图反查能力；合成响应通过仅证明领域链与契约。
