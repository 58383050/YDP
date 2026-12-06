# CLOSING-27 一审 r1

- 批次：`B02`；seq：`1098`（按派单作为本任务记账锚点）
- 审核对象：`artifacts/closing-27/exec-report.md`、`artifacts/closing-27/dispatch-exec.md`
- 基线：本任务施工前 `HEAD`（`7c04364`）＋当前工作区未提交改动
- 方法：逐文件读实现与调用方；只读采样真实 `.data/r275.db`；在 `VACUUM INTO` 一致性副本上重放启动链；独立重跑定向/全量测试、体积检查、四支校验器、需求包核查与 E2E。红态以施工日志为据（未在工作区还原 `HEAD` 复跑，避免改动工作区），其断言与 `HEAD` 代码语义逐条核对一致。
- 说明：独立全量日志落在 `artifacts/closing-27/review-full-test.log`（审核过程证据，未提交）

判据 = 项目最高要求五项（`AGENTS.md`「最高要求」原文）。

---

## 1. D/Y 多标签作品指向同一账号自动建联

### 1.1 真实库事实（只读复核）

独立重跑 `node artifacts/closing-27/_inspect.mjs`（只读打开 `.data/r275.db`），与 `db-sample.log` 一致：

- `artist.id=5`（`2gong_(9ujin_)`）`status=pending_identity`；`account` 0 行；`identity_event` 中 `artist:5` 0 行。
- D 候选 `binding_candidate.id=1`：`platform=D`、`account_uid=237869`、`status=pending`，证据为 `catalog_tag` ＋ 作品 `10704654`、`10704709` 两条 `local_work_candidate`。
- Y 候选 `id=2`：`platform=Y`、`account_uid=40375`、`status=pending`，证据含作品 `1105060`、`1228113`。
- 本地文件同属画师 5：两件 D、两件 Y、一件 P。

即：两件不同作品已各自解析到同一账号，却停在候选队列——与用户截图一致。

### 1.2 根因与修复

根因成立。`src/server/identity/input-resolve.js:207-233` 的 `resolveNames` 在多标签时（`names.length>1`）不写入 `cross_link` 证据（`:230`），候选 `strength` 因此为 `weak`；旧 `reconcileSource` 只认「每件作品单候选且 `strong`」的 `verified`（`src/server/identity/startup-discovery.js:29-30`），跨作品已收敛到同一账号也不放行。

修复只在 `src/server/identity/startup-discovery.js:40-44` 增加跨作品共识，并复用原唯一绑定路径：

- 至少 2 件非重试作品各自解析出唯一账号；
- 全部作品都没有「一件作品多个账号」；
- 跨作品候选账号集合唯一；
- 仍受 `hasBindingRemoval` 与 `candidates.size===1` 约束。

命中后仍走 `autoAssociate`→`writeBinding`（`src/server/identity/binding.js:178-188`、`:101-175`），证据种类仍逐作品由 `local_work_candidate` 转 `local_work_author`，未新增第二套绑定实现。单件多标签、不同作品指向不同账号仍停在候选队列。

### 1.3 测试证据

- 新用例 `tests/integration/identity/1098-startup-source-discovery.test.mjs:327`：两件多标签作品收敛到 `D/237869` → `confirmed`；单件多标签 → 仍 `pending_identity`。
- 反例 `:352`：两件作品指向不同账号 → 仍 `pending_identity`，两个候选都在。
- 红态：`artifacts/closing-27/red-core.log` 显示该用例在还原 `HEAD` 源码后失败（`actual: 'pending_identity' expected: 'confirmed'`），与上述代码语义相符。
- 绿态：独立重跑 `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-per-artist-publish.test.mjs` → `tests 20 / pass 20 / fail 0`。

结论：本条功能落地，证据可运行。

---

## 2. 真实库选中画师无图（`crawl_work` 停在 `candidate`）

### 2.1 真实库事实（只读复核）

`node artifacts/closing-27/_inspect.mjs` 复核：

- `crawl_round` 仅 `id=1`、`kind=incremental`、`status=running`、`ended_at=null`；
- `crawl_work` 434 行全部 `release_state=candidate`、`settlement=pending_settle`；
- `crawl_task`：`done=22`、`failed_retryable=3`、`queued=37`、`running=1`；
- `hong_bai`（artist 293）`confirmed`，20 件作品，回执成功但未发布。

### 2.2 根因与修复

根因成立：旧 `engine.afterTask` 只在 `roundHasUnsettledTasks(roundId)===false` 时调用 `markScanComplete`（整轮门控），`gates.applySimilarity` 又以 `round.status==='settling'` 为前置；一轮跨 40+ 画师时，已完成画师被其余未定任务长期阻塞，违反 GM-138。

修复保持发布判定唯一在 `gates`：

- `src/server/crawl/repository.js:71-78` `artistHasUnsettledTasks`：同画师本轮是否仍有未定任务（含并入同轮的重扫）；
- `:80-90` `listSettledArtistIds`：本轮「有任务且无未定任务」的画师；
- `:92-98` `listPublishableRounds`：未关闭且（`settling` 或仍有 `gate_pending`）；
- `:100-102` `listActiveRounds`：启动补发枚举；
- `src/server/crawl/gates.js:18-25` `markScanComplete(roundId,{artistId})`：逐画师把候选转 `gate_pending`；仅整轮调用才置 `settling`；
- `:32-51` `applySimilarity`：去掉「整轮必须 `settling`」前置（未扫完画师仍是 `candidate`，天然不入流）；`partial_released` 只按**该画师自己**的 `gate_pending` 残留判定；
- `src/server/crawl/engine.js:214-226` `promoteArtist`/`afterTask`：本画师无未定任务即逐画师入待发布；
- `:229-236` `promoteSettledArtists`、`:238-243` `settlePublishing`、`:255` 启动补发入口；
- 删除已无调用方的 `repository.listRoundsByStatus`（`rg` 复核无残留引用）。

### 2.3 副本重放（独立复核）

用 `VACUUM INTO` 从只读连接生成一致性副本（真实库全程只读），执行 `_apply-startup.mjs`（与施工报告相同的 `engine.runTasks → promoteSettledArtists` 链），结果与 `copy-after-startup.log` 完全一致：

```
round: [{"id":1,"status":"running","ended_at":null}]
work:  gate_pending 93 / partial_released 41 / released 300
task:  done 22 / queued 40 / running 1
hong_bai released: 20
```

GM-325 边界不变量（`_verify-copy.mjs`）：

```
partial_without_own_pending: 0
released_with_own_pending:   0
```

另复核：`gate_pending` 作品中「所属画师仍有未定任务」=0、无 pair 回执=0；`candidate` 作品中「所属画师已无未定任务」=0。即副本上已无「已完成画师仍被卡在候选」的行。

### 2.4 真实启动链复核（补充）

施工报告的副本重放**未包含** `crawlStartup.register()`。按 `src/server/main.js:437-438` 的真实顺序（`register()` → `runTasks()`）在副本上复核：

- `register()` 前：settled artists=22，active tasks=38；
- `register()` 后：settled artists=0，active tasks=63（`startup.js:22-28` 复用未关闭轮，`scheduler.js:55-66` 为 22 个已完成画师及 3 个无任务画师新建任务）；
- 因此 `promoteSettledArtists` 在真实启动瞬间不会发布这 22 个画师的作品；
- 随后执行 `hong_bai` 的新启动任务（无新记录）→ `afterTask` 逐画师发布，`hong_bai` 20 件作品 `released`，轮次仍 `running`（其余任务未完成）。

即：用户可见症状在真实启动链下仍被修复（每个画师任务完成即发布，不再等整轮），但「真库重启即释放 22 个已完成画师的作品」这一表述不成立（见 W-02）。

### 2.5 测试证据

- 新用例 `tests/integration/crawl/1098-per-artist-publish.test.mjs:7`：同轮兄弟任务仍 `queued` 时，已完成画师先发布，整轮未完成不关轮；
- `:30`：启动补发——已完成任务的作品在兄弟任务仍 `running` 时发布；
- `:58`：同画师重扫未完成时仍阻断该画师（作品保持 `candidate`）；
- 红态：`red-core.log` 中上述两条启动/逐画师用例失败（`actual: [] / 0`），与旧整轮门控语义相符；
- 绿态：定向 20/20 pass（见 §1.3）。

结论：本条功能落地；证据存在一处表述偏差（W-02），不影响用户可见修复。

---

## 3. 画师行 `Y D P` 与 `＋` 贴最右侧

### 3.1 实现

`src/web/artist-panel/ArtistRow.vue:226-227` 在 `.artist-row__sources` 增加 `margin-left: auto`。该组同时包含 `SourceButtons`（Y/D/P）、`其他来源`（条件）与 `＋`（`:48-66`），同一规则在同行与换行两档生效，不新增布局分支、不改模板结构。

`dist/web` 产物已包含该规则（`dist/web/index.html` 引用 `assets/index-BMOX9Qmn.css`）：

```
.artist-row__sources[data-v-d736c762]{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ap-gap);flex:0 0 auto;margin-left:auto}
```

### 3.2 E2E 证据（独立重跑）

- 新增断言 `tests/e2e/artist-panel/row-state.spec.js:235`：对 `seeds.scan`（同行）与 `seeds.wide`（换行）分别校验 `|sources.right − (row.right − paddingRight)| ≤ 1`。
- 红态：`red-ui.log` 在旧 CSS 下失败（`Received: 272.421875`）。
- 绿态（独立重跑，截图重定向到 `%TEMP%`，未改仓库证据目录）：

```
npx.cmd playwright test --config artifacts/closing-27/playwright.config.mjs artist-panel/row-state.spec.js --grep "CLOSING-27"
# 1 passed

npx.cmd playwright test --config artifacts/closing-27/playwright.config.mjs artist-panel/row-state.spec.js
# 9 passed（含既有 508 两档布局）
```

结论：本条功能落地。

---

## 4. 门禁复核（独立执行）

| 项 | 命令 | 独立结果 |
|---|---|---|
| 定向测试 | `node --test --test-concurrency=1 <1098 两个文件>` | `tests 20 / pass 20 / fail 0` |
| 全量测试 | `node --test --test-concurrency=1` | **2762 tests / 2761 pass / 0 fail / 1 skipped**（`review-full-test.log`） |
| 代码体积 | 代码扩展名口径 `src,tests` | **CODE_COUNT=0**；`engine.js=19,451 B`、`repository.js=17,612 B`、`gates.js=4,831 B`、`startup-discovery.js=8,231 B`、`ArtistRow.vue=7,826 B` |
| V1 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| V2 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| V3 | `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| V4 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1969` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files 102 / G 536 / nonG 572） |
| E2E | 见 §3.2 | 1 passed / 9 passed |

工作区改动仅 8 个已声明文件＋新增 `tests/integration/crawl/1098-per-artist-publish.test.mjs`；`dist/web` 为忽略目录，未提交。未发现与本任务无关的 `src/tests` 改动。

---

## 5. 最高要求五项逐条

1. **功能完整**：三条缺陷均有可运行证据（§1.3、§2.5、§3.2）；真实库副本与真实启动链均已复核。PASS。
2. **模块化**：无新增 `extends`；无新增未登记模块级可变状态；依赖仍为 `engine → gates → repository`；绑定写入仍唯一经 `binding.js`；发布判定仍唯一在 `gates.js`；代码体积 0 超限。单一职责与接口面未见新违规。PASS（W-03 为可维护性告警）。
3. **禁止补丁套补丁**：修改既有权威实现（`reconcileSource`、`markScanComplete`、`applySimilarity`、`afterTask`、`settlePublishing`），未新建旁路/兼容层，未新增第二套绑定或发布实现；删除无调用方的 `listRoundsByStatus`。PASS。
4. **禁止给不存在的东西加判定**：四个新查询均有真实调用方；`markScanComplete` 的可选 `artistId` 两档均有调用；未发现不可达分支；`promoteSettledArtists` 在 `wake()`/`resume()` 路径（`main.js:206/317`，不经 `register()`）仍可达，非死公开面。PASS（W-02 为启动链表述偏差）。
5. **必须留下良好的修改空间**：改动面小、事实集中；但「未定任务状态集」在 `repository.js` 三处 SQL 重复（W-03），`engine.js` 已接近 20 KB（W-05）。PASS（带整改建议）。

---

## 6. WARNING / 观察（不阻断）

- **W-01（证据表述）**：`artifacts/closing-27/_repro.test.mjs` 的 D/Y mock 均返回单标签（`tag_string_artist: '2gong_(9ujin_)'`、Y `tags: '2gong_(9ujin_)'`），走的是修复前就成立的 `strong` 路径，**未覆盖**多标签 `consensus` 路径；报告 §1.4 称其为「真实库同构场景复现」不准确。真正覆盖该路径的是 `1098-startup-source-discovery.test.mjs:327` 与 `red-core.log`。建议把 mock 改为 `'2gong_(9ujin_) 2gong'` 或改标签。
- **W-02（启动链表述）**：`engine.js:255` 注释与报告 §2.3/§2.5 的「真库重启即释放 22 个已完成画师的作品」不成立：`crawlStartup.register()` 会为这 22 个画师在复用轮中新建任务，`listSettledArtistIds` 在 `runTasks()` 前为 0（复核：22→0，active 38→63）。用户可见修复仍成立——`hong_bai` 启动任务完成后 `afterTask` 发布其 20 件作品（复核：20 released）。建议修正注释/报告，并补一条包含 `register()` 的启动链用例，或明确副本测试是「不含启动登记」。
- **W-03（同一事实多处表示）**：`repository.js:63-67`、`:71-78`、`:80-90` 三处重复 `('queued','running','yielding','failed_retryable')`。建议提取为模块内常量/共享 SQL 片段，避免状态集变更漏改。
- **W-04（报告措辞）**：报告 §2.5 称 93 件 `gate_pending` 为「相似度回执未成功或所在画师仍有未定任务」；副本复核该集合中「所属画师仍有未定任务」=0、无回执=0，全部是已结算画师的相似度失败残留。仅措辞需修正。
- **W-05（体积余量）**：`engine.js` 19,451 B，距 20,000 B 仅 549 B；后续任何新增须先按功能边界拆分，禁止压缩/生成绕过。
- **W-06（§6 粗口径）**：`Get-ChildItem src,tests -Recurse -File` 会列出既有 `pinyin-table.json`、`tag-cn.json` 与 E2E 截图（非代码）；按 `pre-commit` 扩展名口径为 0。报告已注明该口径，建议后续统一写成扩展名口径，避免歧义。
- **O-01（既有行为，不归本 Diff）**：同画师先 `partial_released` 的成功作品，在失败项后续成功时不会回写为 `released`；两种状态均进入瀑布流，无用户可见差异，且旧实现同样如此，不构成本轮阻断。
- **O-02（性能观察）**：`applySimilarity` 对每条回执调用一次 `listWorksByState`，当前 434 行规模无问题；若未来单轮作品数显著增大，可在不改变判定的前提下改为一次取集合。

---

## 7. 结论

三条缺陷的根因判断与修复均成立；定向/全量测试、体积、四支校验器、需求包核查与 E2E 独立复跑全部通过；最高要求五项同时成立。存在 6 条不阻断的表述/可维护性告警（W-01—W-06），其中 W-01、W-02 建议在收口前修正文字或补证据，不影响本轮功能验收。

CLOSING27_FIRST_R1: PASS
