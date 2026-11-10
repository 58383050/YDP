# B03 M6 收口里程碑 · 施工报告（m06-build-report）

日期：2026-11-10 ｜ 执行：B03 任务作者会话（续） ｜ 依据：`artifacts/B03/construction-plan.md` §8 M6 行、§1.4、§9.3、§9.4、§9.5

## §0 快照与哈希链

| 件 | SHA-256 前 16 | 字节 | 说明 |
|---|---|---|---|
| `snapshots/fill-pre-m6.json` | `5b3ad05d82b6499a` | 335629 | 改前快照，与现件逐字节一致（脚本断言） |
| `snapshots/csv-pre-m6.csv` | `a589ce6abdd00e3c` | 279513 | 改前快照，与现件逐字节一致；**本轮 CSV 零触碰**（13 条为 F17 引用行，不在 G-CAND 勾选表，grep 0 命中） |
| `fill.json`（改后） | `a63049c9f4f69ab1` | 338597 | 变更字段恰 25（12×status + 13×ev），脚本断言无越界 |
| `rule-table.md`（重导出） | `1de4fef67a11a719` | 507273 | `export-batch-table.mjs B03` 重生成，未手写 |
| 冻结件 | `c2e1aee9f250f170` | 469175 | 前后一致，字节未变 |

状态分布：改前 82 已实现 / 44 待依赖 / 70 未实现 → 改后 **94 / 44 / 58**（12 条引用行随锚行转已实现；脚本断言）。

## §1 范围与逐 seq 落点

M6 = 13 条引用记录（1009、1010、1013、1019—1028）＋ B03-R1（seq 88 归属 B02）＋ SUP-11/13 ＋ §1.4 三条出口。全部回填遵循 §9.5「B03-04 的 13 条引用记录跟随其主记录回填，不另判」。

| seq | id | 锚行 | 状态 | 落点（引用行 loc 均写「跟随 seq N」，证据同锚行） |
|---|---|---|---|---|
| 1009 | F17-UI04-SOURCE-UI01 | 126 已实现 | **已实现** | `SourceManagerModal.vue`；e2e source-manager 用例组 |
| 1010 | F17-UI04-CLOSE-01 | 127 已实现 | **已实现** | `ArtistPanel.vue` scheduleLeave/cancelLeave；e2e panel-shell 127 |
| 1013 | F17-UI01-MAINNAV-CANCEL | 129 已实现 | **已实现** | 甲类缺席可证（grep 0 命中）＋ panel-host 唯一侧栏 |
| 1019—1027 | F17-UI04-ACCOUNT-COLOR V01—V10 | 175—183 均已实现 | **已实现**（9 行） | `tokens.json` + `SourceButtons.vue`；`account-buttons-visual.spec.js` 各 seq 命名用例 |
| 1028 | F17-UI04-ACCOUNT-COLOR-V11 | 184 **未实现**（局部） | **未实现**（跟随锚行） | 已交付段同锚行；缺段＝详细记录进 F13 处理入口（锚行登记） |

## §2 B03-R1（seq 88，归属 B02）——按 §9.3 两项

新测试 `tests/integration/identity/b03-r1-seq88.test.js`（4 例全绿）→ 证据 `artifacts/B03/evidence/m6-r1.txt`：

1. **画师人工确认路径**：弱证据候选（平台+UID，无 URL 结构可证）经 `POST /api/identify` 只入候选队列、**不产生 account 记录**（快照 0 行）；确认经入口① `POST /binding-candidates/:id/confirm` 写绑定（origin manual、画师转 confirmed）；入口② `POST /accounts` 建档。强证据自动关联（seq 539）走 `autoAssociate → writeBinding` 同一写路径（origin auto），非第三入口。
2. **禁错跨源关联**：同平台同 UID 挂两画师 → `detectConflicts` 只读输出（HTTP `GET /api/identity/conflicts` 前后账号快照与冲突输出逐字节相同，不合并/不拆分/不改身份）；自动路径遇人工绑定跳过留痕（538(3)）；跨平台同 UID 无证据不合并（两独立账号行、冲突 0 组）。

不验实例登记流水线本身（归 B02）。

## §3 SUP-11 / SUP-13（按 §9.4 原句收窄）

- **SUP-11**：`tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js`（1 例）→ `evidence/m6-sup11.txt`。触发 G200 归零（最后一条 open 待办经真实决策端点 `POST /review/items/:id/decision` 结项、open 集合归零）前后：画师勾选集快照完全相同；人工待办与审核历史 diff 恰＝操作者本次合法结项（1 条 status 变更 + 1 条决策审计），无其他变更；读取面连续轮询零领域写入事件。3 秒提示为会话级 UI（`shell/store.js`）无服务端持久表示——提示出现/消失不改持久数据的 UI 行为由 e2e seq 192/196 承载。**其余三类（抓取任务与历史成果 1092→B04、下载任务与已下载文件 738→B06、UI 偏好 282/128→B04/B05）按 §9.4 跨批登记，不代验、不计证据。**
- **SUP-13**：`tests/integration/artist-panel/sup-13-restart-snapshot.test.js`（1 例）→ `evidence/m6-sup13.txt`。关库后重开同一文件（真实重启）：两类快照逐项相同；库内无任何草稿/会话/关键词持久表（「搜索框为空、无草稿、不自动应用」的结构前提；UI 行为由 e2e seq 185/189 承载）。
- **SUP-06**：M4 出口已执行；证据文件 `evidence/m4-sup06.txt` 因并行会话产物未同步而缺盘，本轮以既有 M4 测试 `tests/integration/attribution/sup-06-coop-review-unique.test.js` **实跑**（2/2 pass）生成，未改测试、未重做实现——属 M6「证据索引」职责。

## §4 §1.4 三条出口逐条自证

1. **196 条逐条有 `文件:行` 或 `用例名`**：机械断言实跑（脚本扫 fill.json loc+ev）→ `无 文件:行/用例名 的行: 0`。运行证据在 `artifacts/B03/evidence/`（m0/m1/m2 系列、m6-r1/sup11/sup13、m4-sup06）+ `tests/` 用例可复跑（`node --test <文件>`）。
2. **独立记录**：B03-R1 → `evidence/m6-r1.txt`（4 例）；SUP-06 → `evidence/m4-sup06.txt`（2 例）；SUP-11 → `evidence/m6-sup11.txt`（1 例）；SUP-13 → `evidence/m6-sup13.txt`（1 例）——四份均实跑输出，非手写结论。
3. **三支校验器 PASS 且不读 src/tests**：`verify-batch-plan` PASS V1–V7、`verify-schedule` PASS、`verify-batch-table B03` PASS；grep 实证三支脚本对 `src/`、`tests/` 0 引用（它们只读 ledger/artifacts 数据结构）。

## §5 机检末行（作者实跑）

```
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=542
```

全量 `npm test`：**550 例 / 549 pass / 0 fail / 1 skipped**（基线 543 + 本轮新增 6 例：b03-r1 4 例 + sup-11/13 各 1 例）。首跑出现 1 例并行资源竞争抖动（seq 588 library 路由用例，同 port-pool 先例类），隔离复跑与全量复跑均绿，非本轮改动引入（该用例域本轮零触碰）。

## §6 五项自证

1. **功能完整**：13 条引用行按 §9.5 跟随锚行回填，不丢 seq 覆盖（196 键不变、196 条已判定）；B03-R1/SUP-11/13 三项各有实跑证据文件；无凑数——1028 如实跟随锚行保持未实现。
2. **模块化**：新增测试只经各域公开面（HTTP 端点 / 仓储函数 / 纯函数），artist-panel 测试夹具复用 attribution 夹具装配（组合根同型），未在领域间新增依赖。
3. **禁止补丁套补丁**：零产品代码改动（`src/**` 本轮零触碰，mtime 均在本轮之前）；缺盘证据以实跑既有测试补齐，未手写、未新建第二实现。
4. **禁止给不存在的东西加判定**：未建三类持久数据不做空真断言（§9.4 明文不计证据）；3 秒提示只断言其真实落点（会话级、无服务端表示），不虚构服务端断言。
5. **必须留下良好的修改空间**：SUP-11/13 快照助手与 1004—1008 引用行同口径；回填脚本 `_m6_backfill_apply.py` 留存可复算且内置防重复执行断言；一个小改动（13 行账目 + 3 个测试文件）不牵涉其他更改。

## §7 登记事项（只登记，不代实现）

1. **seq 184（1028 锚行）状态待复议**：其缺段「详细记录进入既有 F13 处理入口」登记为「随 M4 待提供」，而 M4 已收口——是否复判归 M5 账目范围，不在本轮 13 条引用行「不另判」授权内，提请主控裁定。
2. `evidence/m4-sup06.txt` 本轮实跑补齐（SUP-06 测试本体为 M4 交付，零改动）；如 M4 会话后续同步其原始证据文件，以实跑记录为准不冲突。
3. 全量首跑 1 例并行抖动（seq 588），已按同类先例登记，未改该域任何文件。

FINAL: DONE

## §8 整改 r1（M6S-E01/E02）

二审 `m06-second-review-r1.md` 判 FAIL/2，本轮只补测试与证据，零产品代码改动（`src/**`、`fill.json`、CSV、`ledger/**`、`tools/**` 零触碰，mtime 实测均在本轮之前）。

### M6S-E01 自动清零后「提示期间恢复并应用原草稿」

**落点偏差登记（按层如实施工）**：派单指定改法为在集成测试内预置草稿并断言恢复；但集成测试不运行 UI（二审原文亦指出此点），草稿是纯会话态（`src/web/shell/store.js`），「提示可见期间草稿已恢复、对应搜索结果已应用」的运行证据只能在运行 UI 的 e2e 层产生。为不以模拟 UI 行为充当证据，按真实载体落点施工：

- **e2e（主证据）** `tests/e2e/artist-panel/exception-filter.spec.js` 192/196 用例扩展：预置非空草稿（检索词「独一」→ 结果过滤 1 行 → 进入异常筛选，断言生效词清空、草稿留存）→ 走真实自动结项入口（`POST /api/accounts/:id/action` action=normal，解决主页故障并发布 panel-changed）→ 断言自动退出后**提示可见期间**：搜索框已恢复原词（`toHaveValue('独一')`）、过滤结果已应用（命中行可见、反例画师「普通 画师」0 行）。既有断言零放宽（自动退出、提示文本/位置、不滚动不抢焦点、3 秒消失全保留）。
- **集成（触发链领域侧）** `sup-11-...test.js` 追加断言：真实决策端点成功后 review 域事件已发布（`events.some(e => e.kind === 'review')`）——客户端「SSE → 重取 → 集合空 → 自动退出并恢复草稿」链路的唯一触发源。文件头注明分工：草稿恢复分支运行证据由 e2e 192/196 承载。

### M6S-E02 快照对比补全为逐字段

- `reviewSnapshot` 的 decision 映射补全全部持久列（`id/itemId/verdict/payload/before/supersedes/status/at`，对照 008 迁移列清单）；review_item 六列（id/kind/subjectKey/status/note/evidence）原已全覆盖。
- 变更行断言改为逐字段：`kind/subjectKey/note/evidence` 改写即失败（原实现只查 id/status/decisions），另加 `itemId` 归属、`supersedes=null`、`status='applied'`。全量深比较（`JSON.stringify(before)===(after)`）继续兜底任何未逐项点名的字段。
- 本节口径（替代 §3 原文相应表述）：**diff 恰＝本次合法结项（逐字段）＝1 条 status 变更 + 1 条决策审计新增，其余持久字段逐一相同**。

### 复跑（全部实跑，输出原文见 `evidence/m6-sup11.txt` 追加段）

```
node --test tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js  → 1 pass / 0 fail
npx playwright test tests/e2e/artist-panel/exception-filter.spec.js               → 5 passed
npx playwright test tests/e2e/artist-panel                                        → 40 passed
npm test                                                                          → 550 例 / 549 pass / 0 fail / 1 skipped
```

改动文件（2 个测试文件 + 1 个证据文件；SHA-256 前 16）：`sup-11-exception-exit-snapshot.test.js` `13eba57040125ed5`（8344 B）、`exception-filter.spec.js` `3260d07a6c131dee`（13889 B）、`evidence/m6-sup11.txt` `b1b067113a4198cc`（追加，旧段未改）。冻结件 SHA-256 仍 `c2e1aee9f250f170…`。

### 勘误登记（二审非阻断项）

§0 所列 CSV 快照（`snapshots/csv-pre-m6.csv`）实际字节数为 **280299 B**，§0 误写 279513 B（该值是 r3 后 rule-table 前的 CSV；哈希登记本身正确，以哈希为准）。

### 五项自证

1. **功能完整**：E01 缺口分支（自动清零 → 提示期间草稿恢复并应用）现有真实 UI 运行证据（e2e 192/196，预置→触发→断言恢复全链）；E02 快照断言补全为逐字段，非法改写不再可漏检。复跑全绿（上方末行）。
2. **模块化**：e2e 只经页面可观察行为与真实 HTTP 端点；集成只经仓储公开面与域事件记录器，未新增跨层依赖。
3. **禁止补丁套补丁**：零产品代码改动；两处补强都是既有断言职责内的补全（比对补字段、用例补分支），未新建第二套快照/第二套恢复逻辑。
4. **禁止给不存在的东西加判定**：未为集成层虚构草稿断言（无 UI 载体即不在该层断言，偏差如实登记）；未为「恢复」新造状态或接口。
5. **必须留下良好的修改空间**：一个测试文件各改一处断言块 + 一个 e2e 用例内插 3 组断言，不牵涉其他更改；报告旧结论文字未改，本节为追加。

FINAL: DONE
