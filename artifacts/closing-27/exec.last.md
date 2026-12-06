三项缺陷已修复并通过全量门禁，报告写入 `artifacts/closing-27/exec-report.md`，未提交 git。

**修复内容**
- D/Y 多标签作品未自动建联：`src/server/identity/startup-discovery.js:40` 增加跨作品共识——≥2 件作品各自解析成功且候选唯一、全部结果 `outcome=ok` 且候选数 ≤1、账号集合唯一时才自动绑定；不同账号/单作品多标签仍留候选。
- 真库作品不发布：`src/server/crawl/gates.js:18` 改为逐画师 `markScanComplete`，`:32` 去掉整轮 `settling` 前置、`partial_released` 只按本画师残留判定；`src/server/crawl/engine.js:214/221/229/238/255` 增加逐画师发布与启动补发；`repository.js:71/80/92/100` 提供派生查询，并删除已无调用方的 `listRoundsByStatus`。
- 右对齐：`src/web/artist-panel/ArtistRow.vue:227` 给 `.artist-row__sources` 加 `margin-left:auto`，同行/换行两档都贴右；`dist/web` 已重建（`index-BMOX9Qmn.css` 含该规则）。

**证据要点**
- 红态：`red-core.log`（20 tests / 17 pass / 3 fail）；UI 红态 `Received: 272.421875`。
- 绿态：身份 17/17、发布相关 50/50、E2E 1 passed / row-state 全量 9 passed。
- 真实库一致性副本（只读快照，用后删除）：434 `candidate` → **300 released / 41 partial_released / 93 gate_pending**，轮次仍 `running`，`hong_bai` 20 件全部发布；GM-325 边界不变量两项均为 0（`copy-after-startup.log`、`copy-invariants.log`）。
- 真库同构复现：`D 237869` 与 `Y 40375` 同时确认，无残留候选（`real-repro.log`）。

**门禁**
- `node --test --test-concurrency=1`：**2762 tests / 2761 pass / 0 fail / 1 skipped**（`full-test-final.log`）。
- 代码体积：`CODE_COUNT=0`。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1969`。
- 需求包：`PASS_PACKAGE_CHECKS_ONLY`（files 102 / G 536 / nonG 572）。

报告第 7 节已对三项改法逐条自证不违反最高要求第 2—5 项。未执行 `git add` / `commit` / `push`。